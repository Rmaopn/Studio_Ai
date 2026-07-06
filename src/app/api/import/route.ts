import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    // Validate minimum requirements
    if (!body.name && !body.type) {
      return NextResponse.json(
        { error: 'Import data must have at minimum a "name" field (for project import) or "type" field (for partial import)' },
        { status: 400 }
      )
    }

    const results: Record<string, unknown> = {}

    // Project import
    if (body.name) {
      const project = await db.project.create({
        data: {
          name: body.name,
          type: body.type || 'film',
          status: body.status || 'draft',
          themes: typeof body.themes === 'string' ? body.themes : JSON.stringify(body.themes || []),
          visualStyle: body.visualStyle || '',
          language: body.language || 'fr',
          folderPath: body.folderPath || '',
        },
      })
      results.project = project
      const projectId = project.id

      // Import characters
      if (Array.isArray(body.characters)) {
        for (const char of body.characters) {
          await db.character.create({
            data: { projectId, ...char, id: undefined },
          })
        }
        results.charactersCount = body.characters.length
      }

      // Import locations
      if (Array.isArray(body.locations)) {
        for (const loc of body.locations) {
          await db.location.create({
            data: { projectId, ...loc, id: undefined },
          })
        }
        results.locationsCount = body.locations.length
      }

      // Import props
      if (Array.isArray(body.props)) {
        for (const prop of body.props) {
          await db.prop.create({
            data: { projectId, ...prop, id: undefined },
          })
        }
        results.propsCount = body.props.length
      }

      // Import scenes
      if (Array.isArray(body.scenes)) {
        for (const scene of body.scenes) {
          const { shots, ...sceneData } = scene
          const createdScene = await db.scene.create({
            data: {
              ...sceneData,
              id: undefined,
              projectId,
              tags: typeof sceneData.tags === 'string' ? sceneData.tags : JSON.stringify(sceneData.tags || []),
            },
          })

          if (Array.isArray(shots)) {
            for (const shot of shots) {
              await db.shot.create({
                data: { ...shot, id: undefined, sceneId: createdScene.id },
              })
            }
          }
        }
        results.scenesCount = body.scenes.length
      }

      // Import continuity entries
      if (Array.isArray(body.continuity)) {
        for (const entry of body.continuity) {
          await db.continuityEntry.create({
            data: { projectId, ...entry, id: undefined },
          })
        }
        results.continuityCount = body.continuity.length
      }
    }

    return NextResponse.json({ success: true, ...results }, { status: 201 })
  } catch (error) {
    console.error('Error importing data:', error)
    return NextResponse.json({ error: 'Failed to import data', details: String(error) }, { status: 500 })
  }
}