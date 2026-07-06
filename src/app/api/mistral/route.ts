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

// GET /api/mistral — validate current key (used by Settings "Test" button)
export async function GET() {
  try {
    const apiKey = await getSetting('mistral_api_key')
    if (!apiKey) {
      return NextResponse.json({ valid: false, error: 'Aucune clé API configurée' })
    }

    const model = await getSetting('mistral_model', 'mistral-large-latest')
    const temperature = parseFloat(await getSetting('mistral_temperature', '0.65'))

    const response = await fetch('https://api.mistral.ai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature,
        messages: [
          { role: 'user', content: 'Réponds uniquement par : "Connexion OK"' },
        ],
      }),
    })

    if (!response.ok) {
      const errorText = await response.text()
      let errorMsg = 'Erreur de connexion'
      try {
        const errJson = JSON.parse(errorText)
        errorMsg = errJson?.error?.message || errJson?.message || errorMsg
      } catch { /* use default */ }
      return NextResponse.json({
        valid: false,
        error: `HTTP ${response.status} — ${errorMsg}`,
      })
    }

    const data = await response.json()
    const content = data.choices?.[0]?.message?.content || ''

    return NextResponse.json({
      valid: true,
      model: data.model || model,
      response: content,
    })
  } catch (error) {
    return NextResponse.json({
      valid: false,
      error: error instanceof Error ? error.message : 'Erreur réseau',
    })
  }
}

// POST /api/mistral — proxy a chat completion to Mistral
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { prompt, system } = body

    if (!prompt) {
      return NextResponse.json({ error: 'prompt is required' }, { status: 400 })
    }

    const apiKey = await getSetting('mistral_api_key')
    if (!apiKey) {
      return NextResponse.json({ error: 'Mistral API key not configured. Configurez votre clé dans Paramètres ou la barre latérale.' }, { status: 400 })
    }

    const model = await getSetting('mistral_model', 'mistral-large-latest')
    const temperature = parseFloat(await getSetting('mistral_temperature', '0.65'))

    const messages = []
    if (system) {
      messages.push({ role: 'system', content: system })
    }
    messages.push({ role: 'user', content: prompt })

    const response = await fetch('https://api.mistral.ai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({ model, temperature, messages }),
    })

    if (!response.ok) {
      const errorText = await response.text()
      console.error('Mistral API error:', errorText)
      return NextResponse.json({ error: 'Mistral API request failed', details: errorText }, { status: response.status })
    }

    const data = await response.json()
    const content = data.choices?.[0]?.message?.content || ''

    return NextResponse.json({ content, raw: data })
  } catch (error) {
    console.error('Error proxying to Mistral:', error)
    return NextResponse.json({ error: 'Failed to proxy to Mistral API' }, { status: 500 })
  }
}