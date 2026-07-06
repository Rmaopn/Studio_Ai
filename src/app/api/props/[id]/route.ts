import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const prop = await db.prop.findUnique({ where: { id } })

    if (!prop) {
      return NextResponse.json({ error: 'Prop not found' }, { status: 404 })
    }

    return NextResponse.json(prop)
  } catch (error) {
    console.error('Error fetching prop:', error)
    return NextResponse.json({ error: 'Failed to fetch prop' }, { status: 500 })
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()

    const prop = await db.prop.update({
      where: { id },
      data: body,
    })

    return NextResponse.json(prop)
  } catch (error) {
    console.error('Error updating prop:', error)
    return NextResponse.json({ error: 'Failed to update prop' }, { status: 500 })
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    await db.prop.delete({ where: { id } })
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error deleting prop:', error)
    return NextResponse.json({ error: 'Failed to delete prop' }, { status: 500 })
  }
}