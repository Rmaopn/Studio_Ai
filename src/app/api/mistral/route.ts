import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { prompt, system } = body

    if (!prompt) {
      return NextResponse.json({ error: 'prompt is required' }, { status: 400 })
    }

    // Read API key from Settings
    const setting = await db.settings.findUnique({
      where: { key: 'mistral_api_key' },
    })

    if (!setting || !setting.value) {
      return NextResponse.json({ error: 'Mistral API key not configured' }, { status: 400 })
    }

    const messages = []
    if (system) {
      messages.push({ role: 'system', content: system })
    }
    messages.push({ role: 'user', content: prompt })

    const response = await fetch('https://api.mistral.ai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${setting.value}`,
      },
      body: JSON.stringify({
        model: 'mistral-large-latest',
        messages,
      }),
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