import { NextRequest, NextResponse } from 'next/server'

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

    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    })

    if (!response.ok) {
      const errorText = await response.text()
      console.error('n8n webhook error:', errorText)
      return NextResponse.json({ error: 'n8n webhook request failed', details: errorText }, { status: response.status })
    }

    let data
    const contentType = response.headers.get('content-type')
    if (contentType?.includes('application/json')) {
      data = await response.json()
    } else {
      data = await response.text()
    }

    return NextResponse.json({ success: true, data })
  } catch (error) {
    console.error('Error proxying to n8n:', error)
    return NextResponse.json({ error: 'Failed to proxy to n8n webhook' }, { status: 500 })
  }
}