import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl
    const projectId = searchParams.get('projectId')
    const type = searchParams.get('type')

    const where: Record<string, unknown> = {}
    if (projectId) where.projectId = projectId
    if (type) where.type = type

    const exports = await db.exportBundle.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    })

    return NextResponse.json(exports)
  } catch (error) {
    console.error('Error listing exports:', error)
    return NextResponse.json({ error: 'Failed to list exports' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { projectId, name, ...rest } = body

    if (!projectId || !name) {
      return NextResponse.json({ error: 'projectId and name are required' }, { status: 400 })
    }

    const exportBundle = await db.exportBundle.create({
      data: {
        projectId,
        name,
        ...rest,
        data: typeof rest.data === 'string' ? rest.data : JSON.stringify(rest.data || {}),
      },
    })

    return NextResponse.json(exportBundle, { status: 201 })
  } catch (error) {
    console.error('Error creating export bundle:', error)
    return NextResponse.json({ error: 'Failed to create export bundle' }, { status: 500 })
  }
}