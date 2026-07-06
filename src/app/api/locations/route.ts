import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl
    const projectId = searchParams.get('projectId')

    const where: Record<string, unknown> = {}
    if (projectId) where.projectId = projectId

    const locations = await db.location.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    })

    return NextResponse.json(locations)
  } catch (error) {
    console.error('Error listing locations:', error)
    return NextResponse.json({ error: 'Failed to list locations' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { projectId, name, ...rest } = body

    if (!projectId || !name) {
      return NextResponse.json({ error: 'projectId and name are required' }, { status: 400 })
    }

    const location = await db.location.create({
      data: { projectId, name, ...rest },
    })

    return NextResponse.json(location, { status: 201 })
  } catch (error) {
    console.error('Error creating location:', error)
    return NextResponse.json({ error: 'Failed to create location' }, { status: 500 })
  }
}