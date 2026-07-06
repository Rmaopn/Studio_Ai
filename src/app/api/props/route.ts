import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl
    const projectId = searchParams.get('projectId')
    const category = searchParams.get('category')

    const where: Record<string, unknown> = {}
    if (projectId) where.projectId = projectId
    if (category) where.category = category

    const props = await db.prop.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    })

    return NextResponse.json(props)
  } catch (error) {
    console.error('Error listing props:', error)
    return NextResponse.json({ error: 'Failed to list props' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { projectId, name, ...rest } = body

    if (!projectId || !name) {
      return NextResponse.json({ error: 'projectId and name are required' }, { status: 400 })
    }

    const prop = await db.prop.create({
      data: { projectId, name, ...rest },
    })

    return NextResponse.json(prop, { status: 201 })
  } catch (error) {
    console.error('Error creating prop:', error)
    return NextResponse.json({ error: 'Failed to create prop' }, { status: 500 })
  }
}