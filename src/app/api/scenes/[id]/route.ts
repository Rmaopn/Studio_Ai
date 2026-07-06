import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const scene = await db.scene.findUnique({
      where: { id },
      include: {
        shots: { orderBy: { shotNumber: 'asc' } },
      },
    })

    if (!scene) {
      return NextResponse.json({ error: 'Scene not found' }, { status: 404 })
    }

    return NextResponse.json(scene)
  } catch (error) {
    console.error('Error fetching scene:', error)
    return NextResponse.json({ error: 'Failed to fetch scene' }, { status: 500 })
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()

    const scene = await db.scene.update({
      where: { id },
      data: {
        ...body,
        tags: typeof body.tags === 'string' ? body.tags : body.tags ? JSON.stringify(body.tags) : undefined,
      },
    })

    return NextResponse.json(scene)
  } catch (error) {
    console.error('Error updating scene:', error)
    return NextResponse.json({ error: 'Failed to update scene' }, { status: 500 })
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    await db.scene.delete({ where: { id } })
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error deleting scene:', error)
    return NextResponse.json({ error: 'Failed to delete scene' }, { status: 500 })
  }
}