import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl
    const projectId = searchParams.get('projectId')
    const status = searchParams.get('status')
    const episode = searchParams.get('episode')
    const season = searchParams.get('season')

    const where: Record<string, unknown> = {}
    if (projectId) where.projectId = projectId
    if (status) where.status = status
    if (episode) where.episode = parseInt(episode, 10)
    if (season) where.season = parseInt(season, 10)

    const scenes = await db.scene.findMany({
      where,
      include: {
        _count: { select: { shots: true } },
        shots: { orderBy: { shotNumber: 'asc' } },
      },
      orderBy: [{ season: 'asc' }, { episode: 'asc' }, { sequence: 'asc' }],
    })

    return NextResponse.json(scenes)
  } catch (error) {
    console.error('Error listing scenes:', error)
    return NextResponse.json({ error: 'Failed to list scenes' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { projectId, tags, ...rest } = body

    if (!projectId) {
      return NextResponse.json({ error: 'projectId is required' }, { status: 400 })
    }

    const scene = await db.scene.create({
      data: {
        ...rest,
        projectId,
        tags: typeof tags === 'string' ? tags : JSON.stringify(tags || []),
      },
    })

    return NextResponse.json(scene, { status: 201 })
  } catch (error) {
    console.error('Error creating scene:', error)
    return NextResponse.json({ error: 'Failed to create scene' }, { status: 500 })
  }
}