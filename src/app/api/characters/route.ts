import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl
    const projectId = searchParams.get('projectId')
    const role = searchParams.get('role')

    const where: Record<string, unknown> = {}
    if (projectId) where.projectId = projectId
    if (role) where.role = role

    const characters = await db.character.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    })

    return NextResponse.json(characters)
  } catch (error) {
    console.error('Error listing characters:', error)
    return NextResponse.json({ error: 'Failed to list characters' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { projectId, name, ...rest } = body

    if (!projectId || !name) {
      return NextResponse.json({ error: 'projectId and name are required' }, { status: 400 })
    }

    const character = await db.character.create({
      data: { projectId, name, ...rest },
    })

    return NextResponse.json(character, { status: 201 })
  } catch (error) {
    console.error('Error creating character:', error)
    return NextResponse.json({ error: 'Failed to create character' }, { status: 500 })
  }
}