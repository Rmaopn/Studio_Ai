import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const workflow = await db.workflow.findUnique({ where: { id } })

    if (!workflow) {
      return NextResponse.json({ error: 'Workflow not found' }, { status: 404 })
    }

    return NextResponse.json(workflow)
  } catch (error) {
    console.error('Error fetching workflow:', error)
    return NextResponse.json({ error: 'Failed to fetch workflow' }, { status: 500 })
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()

    // Sanitize: only pass valid Workflow fields
    const { id: _id, createdAt, updatedAt, ...rest } = body
    const data: Record<string, unknown> = {}
    if (rest.name !== undefined) data.name = rest.name
    if (rest.projectId !== undefined) data.projectId = rest.projectId === null ? null : rest.projectId
    if (rest.description !== undefined) data.description = rest.description
    if (rest.webhookUrl !== undefined) data.webhookUrl = rest.webhookUrl
    if (rest.payload !== undefined) data.payload = rest.payload
    if (rest.trigger !== undefined) data.trigger = rest.trigger
    if (rest.status !== undefined) data.status = rest.status
    if (rest.lastRun !== undefined) data.lastRun = rest.lastRun ? new Date(rest.lastRun) : null

    const workflow = await db.workflow.update({
      where: { id },
      data,
    })

    return NextResponse.json(workflow)
  } catch (error) {
    console.error('Error updating workflow:', error)
    const msg = error instanceof Error ? error.message : 'Failed to update workflow'
    return NextResponse.json({ error: msg }, { status: 500 })
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    await db.workflow.delete({ where: { id } })
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error deleting workflow:', error)
    return NextResponse.json({ error: 'Failed to delete workflow' }, { status: 500 })
  }
}