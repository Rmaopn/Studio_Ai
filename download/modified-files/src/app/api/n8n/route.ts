import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

// Helper: get a setting value from DB
async function getSetting(key: string, fallback: string = ''): Promise<string> {
  try {
    const s = await db.settings.findUnique({ where: { key } })
    return s?.value ?? fallback
  } catch {
    return fallback
  }
}

// GET /api/n8n/test — test connection to local n8n instance
export async function GET() {
  try {
    const baseUrl = await getSetting('n8n_base_url', 'http://localhost:5678')
    const timeout = parseInt(await getSetting('n8n_timeout', '30'), 10) * 1000

    // Clean up base URL
    const cleanUrl = baseUrl.replace(/\/+$/, '')

    // Try to reach n8n's health endpoint or root
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), timeout)

    try {
      const response = await fetch(`${cleanUrl}/healthz`, {
        method: 'GET',
        signal: controller.signal,
        headers: { 'Accept': 'application/json' },
      })

      clearTimeout(timer)

      if (response.ok) {
        const data = await response.json().catch(() => ({}))
        return NextResponse.json({
          connected: true,
          url: cleanUrl,
          status: 'healthy',
          info: data,
        })
      }

      // n8n may not have /healthz, try root
      const rootRes = await fetch(cleanUrl, {
        method: 'GET',
        signal: AbortSignal.timeout(5000),
      })

      if (rootRes.ok || rootRes.status === 200) {
        return NextResponse.json({
          connected: true,
          url: cleanUrl,
          status: 'reachable',
          note: 'Instance n8n détectée (endpoint santé non standard). Les webhooks sont prêts.',
        })
      }

      return NextResponse.json({
        connected: false,
        url: cleanUrl,
        error: `HTTP ${rootRes.status}`,
      })
    } catch (fetchError) {
      clearTimeout(timer)

      if (fetchError instanceof DOMException && fetchError.name === 'AbortError') {
        return NextResponse.json({
          connected: false,
          url: cleanUrl,
          error: `Timeout après ${timeout / 1000}s — n8n est-il démarré ?`,
        })
      }

      return NextResponse.json({
        connected: false,
        url: cleanUrl,
        error: `Impossible de joindre n8n à ${cleanUrl}. Vérifiez que l'instance est démarrée et accessible.`,
      })
    }
  } catch (error) {
    return NextResponse.json({
      connected: false,
      error: error instanceof Error ? error.message : 'Erreur inattendue',
    })
  }
}

// POST /api/n8n — proxy a webhook call to n8n
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { webhookUrl, payload } = body

    if (!webhookUrl) {
      return NextResponse.json({ error: 'webhookUrl is required' }, { status: 400 })
    }

    if (!payload) {
      return NextResponse.json({ error: 'payload is required' }, { status: 400 })
    }

    const timeout = parseInt(await getSetting('n8n_timeout', '30'), 10) * 1000
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), timeout)

    try {
      const response = await fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: controller.signal,
      })

      clearTimeout(timer)

      if (!response.ok) {
        const errorText = await response.text()
        console.error('n8n webhook error:', errorText)
        return NextResponse.json({ error: 'n8n webhook request failed', details: errorText }, { status: response.status })
      }

      const contentType = response.headers.get('content-type')
      let data
      if (contentType?.includes('application/json')) {
        data = await response.json()
      } else {
        data = await response.text()
      }

      return NextResponse.json({ success: true, data })
    } catch (fetchError) {
      clearTimeout(timer)
      if (fetchError instanceof DOMException && fetchError.name === 'AbortError') {
        return NextResponse.json({ error: `n8n webhook timeout après ${timeout / 1000}s` }, { status: 504 })
      }
      const msg = fetchError instanceof Error ? fetchError.message : 'Unknown error'
      // Detect common Docker/localhost issues
      let hint = ''
      if (msg.includes('ECONNREFUSED') || msg.includes('ENOTFOUND') || msg.includes('fetch failed')) {
        hint = ' | Hint: Si n8n est dans Docker, utilisez l\'IP locale au lieu de localhost (ex: 192.168.x.x:5678)'
      }
      return NextResponse.json(
        { error: `n8n webhook unreachable: ${msg}${hint}` },
        { status: 502 }
      )
    }
  } catch (error) {
    console.error('Error proxying to n8n:', error)
    const msg = error instanceof Error ? error.message : 'Failed to proxy to n8n webhook'
    return NextResponse.json({ error: msg }, { status: 500 })
  }
}