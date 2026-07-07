import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl
    const status = searchParams.get('status')
    const projectId = searchParams.get('projectId')

    const where: Record<string, unknown> = {}
    if (status) where.status = status
    if (projectId) where.projectId = projectId

    const workflows = await db.workflow.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    })

    return NextResponse.json(workflows)
  } catch (error) {
    console.error('Error listing workflows:', error)
    return NextResponse.json({ error: 'Failed to list workflows' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { name, id, createdAt, updatedAt, ...rest } = body

    if (!name) {
      return NextResponse.json({ error: 'name is required' }, { status: 400 })
    }

    // Sanitize: only pass valid Workflow fields
    const data: Record<string, unknown> = { name }
    if (rest.projectId !== undefined && rest.projectId !== null) data.projectId = rest.projectId
    if (rest.description !== undefined) data.description = rest.description
    if (rest.webhookUrl !== undefined) data.webhookUrl = rest.webhookUrl
    if (rest.payload !== undefined) data.payload = rest.payload
    if (rest.trigger !== undefined) data.trigger = rest.trigger
    if (rest.status !== undefined) data.status = rest.status
    if (rest.lastRun !== undefined && rest.lastRun !== null) data.lastRun = rest.lastRun ? new Date(rest.lastRun) : null

    const workflow = await db.workflow.create({ data })

    return NextResponse.json(workflow, { status: 201 })
  } catch (error) {
    console.error('Error creating workflow:', error)
    const msg = error instanceof Error ? error.message : 'Failed to create workflow'
    return NextResponse.json({ error: msg }, { status: 500 })
  }
}