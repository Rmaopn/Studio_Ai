import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl
    const status = searchParams.get('status')

    const where: Record<string, unknown> = {}
    if (status) where.status = status

    const projects = await db.project.findMany({
      where,
      include: {
        _count: {
          select: {
            scenes: true,
            characters: true,
            locations: true,
            agents: true,
          },
        },
      },
      orderBy: { updatedAt: 'desc' },
    })

    return NextResponse.json(projects)
  } catch (error) {
    console.error('Error listing projects:', error)
    return NextResponse.json({ error: 'Failed to list projects' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { name, type, status, themes, visualStyle, language, folderPath } = body

    if (!name) {
      return NextResponse.json({ error: 'Name is required' }, { status: 400 })
    }

    const project = await db.project.create({
      data: {
        name,
        type: type || 'film',
        status: status || 'draft',
        themes: typeof themes === 'string' ? themes : JSON.stringify(themes || []),
        visualStyle: visualStyle || '',
        language: language || 'fr',
        folderPath: folderPath || '',
      },
    })

    return NextResponse.json(project, { status: 201 })
  } catch (error) {
    console.error('Error creating project:', error)
    return NextResponse.json({ error: 'Failed to create project' }, { status: 500 })
  }
}