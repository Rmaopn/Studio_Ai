import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl
    const category = searchParams.get('category')
    const level = searchParams.get('level')
    const projectId = searchParams.get('projectId')
    const limit = parseInt(searchParams.get('limit') || '50', 10)

    const where: Record<string, unknown> = {}
    if (category) where.category = category
    if (level) where.level = level
    if (projectId) where.projectId = projectId

    const logs = await db.logEntry.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: limit,
    })

    return NextResponse.json(logs)
  } catch (error) {
    console.error('Error listing logs:', error)
    return NextResponse.json({ error: 'Failed to list logs' }, { status: 500 })
  }
}