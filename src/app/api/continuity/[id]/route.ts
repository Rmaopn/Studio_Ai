import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const entry = await db.continuityEntry.findUnique({ where: { id } })

    if (!entry) {
      return NextResponse.json({ error: 'Continuity entry not found' }, { status: 404 })
    }

    return NextResponse.json(entry)
  } catch (error) {
    console.error('Error fetching continuity entry:', error)
    return NextResponse.json({ error: 'Failed to fetch continuity entry' }, { status: 500 })
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()

    const entry = await db.continuityEntry.update({
      where: { id },
      data: body,
    })

    return NextResponse.json(entry)
  } catch (error) {
    console.error('Error updating continuity entry:', error)
    return NextResponse.json({ error: 'Failed to update continuity entry' }, { status: 500 })
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    await db.continuityEntry.delete({ where: { id } })
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error deleting continuity entry:', error)
    return NextResponse.json({ error: 'Failed to delete continuity entry' }, { status: 500 })
  }
}