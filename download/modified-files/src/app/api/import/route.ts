import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    // Support both flat import and wrapped export format ({ project: {...}, scenes: [...], ... })
    let importBody = body
    if (body._exportVersion && body.project) {
      const projectData = body.project
      importBody = {
        ...projectData,
        scenes: body.scenes || [],
        characters: body.characters || [],
        locations: body.locations || [],
        props: body.props || [],
        continuity: body.continuity || [],
        agents: body.agents || [],
        workflows: body.workflows || [],
      }
    }

    if (!importBody.name) {
      return NextResponse.json(
        { error: 'Le fichier JSON doit contenir un champ "name" (nom du projet).' },
        { status: 400 }
      )
    }

    const details: { type: string; count: number; items?: string[] }[] = []

    // Create project
    const project = await db.project.create({
      data: {
        name: importBody.name,
        type: importBody.type || 'film',
        status: importBody.status || 'draft',
        themes: typeof importBody.themes === 'string' ? importBody.themes : JSON.stringify(importBody.themes || []),
        visualStyle: importBody.visualStyle || '',
        language: importBody.language || 'fr',
        folderPath: importBody.folderPath || '',
      },
    })
    details.push({ type: 'Projet', count: 1, items: [project.name] })

    const projectId = project.id

    // Helper to strip unwanted fields
    const strip = (obj: any) => {
      const { id, createdAt, updatedAt, projectId: _pid, ...rest } = obj
      return rest
    }

    // Import characters
    if (Array.isArray(importBody.characters) && importBody.characters.length > 0) {
      const names: string[] = []
      for (const char of importBody.characters) {
        await db.character.create({ data: { projectId, ...strip(char) } })
        names.push(char.name || 'Sans nom')
      }
      details.push({ type: 'Personnages', count: names.length, items: names.slice(0, 8) })
    }

    // Import locations
    if (Array.isArray(importBody.locations) && importBody.locations.length > 0) {
      const names: string[] = []
      for (const loc of importBody.locations) {
        await db.location.create({ data: { projectId, ...strip(loc) } })
        names.push(loc.name || 'Sans nom')
      }
      details.push({ type: 'Lieux', count: names.length, items: names.slice(0, 8) })
    }

    // Import props
    if (Array.isArray(importBody.props) && importBody.props.length > 0) {
      const names: string[] = []
      for (const prop of importBody.props) {
        await db.prop.create({ data: { projectId, ...strip(prop) } })
        names.push(prop.name || 'Sans nom')
      }
      details.push({ type: 'Accessoires', count: names.length, items: names.slice(0, 8) })
    }

    // Import scenes + shots
    if (Array.isArray(importBody.scenes) && importBody.scenes.length > 0) {
      const names: string[] = []
      let totalShots = 0
      for (const scene of importBody.scenes) {
        const { shots, ...sceneData } = scene
        const cleanScene = strip(sceneData)
        const createdScene = await db.scene.create({
          data: {
            ...cleanScene,
            projectId,
            tags: typeof cleanScene.tags === 'string' ? cleanScene.tags : JSON.stringify(cleanScene.tags || []),
          },
        })
        names.push(scene.title || `Scène ${scene.sceneNumber || '?'}`)

        if (Array.isArray(shots) && shots.length > 0) {
          for (const shot of shots) {
            const { id: _sid, createdAt: _sca, updatedAt: _sup, sceneId: _snid, ...shotData } = shot
            await db.shot.create({ data: { ...shotData, sceneId: createdScene.id } })
          }
          totalShots += shots.length
        }
      }
      details.push({ type: 'Scènes', count: names.length, items: names.slice(0, 8) })
      if (totalShots > 0) details.push({ type: 'Plans', count: totalShots })
    }

    // Import continuity entries
    if (Array.isArray(importBody.continuity) && importBody.continuity.length > 0) {
      for (const entry of importBody.continuity) {
        await db.continuityEntry.create({ data: { projectId, ...strip(entry) } })
      }
      details.push({ type: 'Entrées Continuité', count: importBody.continuity.length })
    }

    // Import agents
    if (Array.isArray(importBody.agents) && importBody.agents.length > 0) {
      const names: string[] = []
      for (const agent of importBody.agents) {
        await db.agent.create({ data: { projectId, ...strip(agent) } })
        names.push(agent.name || 'Sans nom')
      }
      details.push({ type: 'Agents IA', count: names.length, items: names.slice(0, 8) })
    }

    // Import workflows
    if (Array.isArray(importBody.workflows) && importBody.workflows.length > 0) {
      const names: string[] = []
      for (const wf of importBody.workflows) {
        await db.workflow.create({ data: { projectId, ...strip(wf) } })
        names.push(wf.name || 'Sans nom')
      }
      details.push({ type: 'Workflows n8n', count: names.length, items: names.slice(0, 8) })
    }

    return NextResponse.json({
      success: true,
      message: `Projet "${project.name}" importé avec succès`,
      projectId: project.id,
      projectName: project.name,
      details,
      totalEntities: details.reduce((sum, d) => sum + d.count, 0),
    }, { status: 201 })
  } catch (error) {
    console.error('Error importing data:', error)
    return NextResponse.json({ error: "Échec de l'import", details: String(error) }, { status: 500 })
  }
}