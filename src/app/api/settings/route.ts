import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl
    const category = searchParams.get('category')

    const where: Record<string, unknown> = {}
    if (category) where.category = category

    const settings = await db.settings.findMany({
      where,
      orderBy: { category: 'asc' },
    })

    return NextResponse.json(settings)
  } catch (error) {
    console.error('Error listing settings:', error)
    return NextResponse.json({ error: 'Failed to list settings' }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json()
    const { key, value, category } = body

    if (!key) {
      return NextResponse.json({ error: 'key is required' }, { status: 400 })
    }

    const setting = await db.settings.upsert({
      where: { key },
      update: { value: value ?? '', category: category || 'general' },
      create: { key, value: value ?? '', category: category || 'general' },
    })

    return NextResponse.json(setting)
  } catch (error) {
    console.error('Error upserting setting:', error)
    return NextResponse.json({ error: 'Failed to upsert setting' }, { status: 500 })
  }
}