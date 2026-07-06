import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl
    const projectId = searchParams.get('projectId')
    const category = searchParams.get('category')
    const episode = searchParams.get('episode')
    const checked = searchParams.get('checked')

    const where: Record<string, unknown> = {}
    if (projectId) where.projectId = projectId
    if (category) where.category = category
    if (episode) where.episode = parseInt(episode, 10)
    if (checked !== null) where.checked = checked === 'true'

    const entries = await db.continuityEntry.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    })

    return NextResponse.json(entries)
  } catch (error) {
    console.error('Error listing continuity entries:', error)
    return NextResponse.json({ error: 'Failed to list continuity entries' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { projectId, ...rest } = body

    if (!projectId) {
      return NextResponse.json({ error: 'projectId is required' }, { status: 400 })
    }

    const entry = await db.continuityEntry.create({
      data: { projectId, ...rest },
    })

    return NextResponse.json(entry, { status: 201 })
  } catch (error) {
    console.error('Error creating continuity entry:', error)
    return NextResponse.json({ error: 'Failed to create continuity entry' }, { status: 500 })
  }
}