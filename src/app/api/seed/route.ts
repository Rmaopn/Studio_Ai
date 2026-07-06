import { db } from '@/lib/db'
import { NextResponse } from 'next/server'

export async function POST() {
  try {
    // Check if data already exists
    const existingProject = await db.project.findFirst({
      where: { name: 'Série Néo-Noir - Les Ombres de la Ville' },
    })

    if (existingProject) {
      return NextResponse.json({ message: 'Demo data already seeded', projectId: existingProject.id })
    }

    // 1. Create Project
    const project = await db.project.create({
      data: {
        name: 'Série Néo-Noir - Les Ombres de la Ville',
        type: 'serie',
        status: 'active',
        themes: JSON.stringify(['noir', 'mystère', 'corruption', 'rédemption']),
        visualStyle: 'Cinéma néo-noir, contrastes élevés, ombres profondes, palette sombre avec éclats de néon',
        language: 'fr',
        folderPath: '/projects/neo-noir-ombres',
      },
    })

    const projectId = project.id

    // 2. Create 3 Characters
    const jamie = await db.character.create({
      data: {
        projectId,
        name: 'Jamie Voss',
        role: 'protagonist',
        age: 34,
        gender: 'F',
        appearance: 'Cheveux bruns courts, yeux verts perçants, cicatrice discrète sur la pommette droite',
        height: '1m70',
        style: 'Veste en cuir noire, jean sombre, bottes combat',
        personality: 'Déterminée, intuitive, parfois impulsivement courageuse, têtue',
        backstory: 'Ancienne détective de la brigade criminelle, a quitté après une affaire non résolue liée à un réseau politique. Travaille maintenant comme enquêtrice privée.',
        voice: 'Voix grave, calme, posée, parfois sarcastique',
        basePrompt: 'Femme, 34 ans, détective privée, veste cuir noir, néon urbain, film noir style, cinematic lighting',
        currentState: 'Enquête sur la disparition de son ancien partenaire',
      },
    })

    const marcus = await db.character.create({
      data: {
        projectId,
        name: 'Marcus Chen',
        role: 'protagonist',
        age: 42,
        gender: 'M',
        appearance: 'Crâne rasé, barbe de trois jours, sourire ironique, lunettes rondes',
        height: '1m82',
        style: 'Costume trois pièces sombre mais débraillé, montre ancienne',
        personality: 'Brillant, cynique mais loyal, humoristique noir, observateur méticuleux',
        backstory: 'Avocat pénaliste réputé, connaît tous les recoins sombres de la ville. Ami de longue date de Jamie.',
        voice: 'Voix chaude, articulée, avec un léger timbre ironique',
        basePrompt: 'Homme, 42 ans, avocat, costume sombre, lunettes rondes, ambiance bureau sombre, noir style',
        currentState: 'Défend un témoin clé dans une affaire de corruption municipale',
      },
    })

    const elena = await db.character.create({
      data: {
        projectId,
        name: 'Elena Torres',
        role: 'antagonist',
        age: 38,
        gender: 'F',
        appearance: 'Longs cheveux noirs lisses, yeux ambrés, allure sophistiquée',
        height: '1m75',
        style: 'Robes élégantes sombres, bijoux discrets, talons hauts',
        personality: 'Manipulatrice, intelligente, charismatique, impitoyable en affaires',
        backstory: 'PDG d\'une société d\'investissement, tire les ficelles de la corruption municipale depuis des années. Connexion secrète avec le passé de Jamie.',
        voice: 'Voix douce, mesurée, chaque mot est calculé',
        basePrompt: 'Femme, 38 ans, PDG, robe élégante noire, bureau luxueux, ambiance mystérieuse, noir style',
        currentState: 'Prépare une opération de blanchiment via un projet immobilier',
      },
    })

    // 3. Create 2 Locations
    await db.location.create({
      data: {
        projectId,
        name: 'Appartement Voss',
        type: 'interieur',
        description: 'Appartement en hauteur dans un immeuble ancien du centre-ville. Vue imprenable sur la ville illuminée la nuit. Décor épuré, livres partout, tableau blanc couvert de fils rouge.',
        atmosphere: 'Intime, mélancolique, concentration. La nuit, la lumière des néons filtre par les stores vénitiens.',
        lighting: 'Lampe de bureau tamisée, écran d\'ordinateur bleuté, lueur de la ville à travers la fenêtre',
        basePrompt: 'Appartement néo-noir, vue nocturne sur ville, lampe de bureau, tableau blanc avec fils, ambiance detective, film noir',
      },
    })

    await db.location.create({
      data: {
        projectId,
        name: 'Bureau Police',
        type: 'interieur',
        description: 'Open space de la brigade criminelle. Bureaux en désordre, murs couverts de photos et plans. Éclairage fluorescent',
        atmosphere: 'Tension constante, activité feutrée, rumeurs de couloir',
        lighting: 'Fluorescent froid, écrans d\'ordinateurs, lampes de bureau individuelles',
        basePrompt: 'Bureau de police, open space, murs avec photos, éclairage fluorescent, ambiance thriller, film noir',
      },
    })

    // 4. Create 5 Scenes
    await db.scene.create({
      data: {
        projectId,
        sequence: 1,
        sceneNumber: '01',
        title: 'Ouverture — Nuit sur la ville',
        description: 'Plan d\'ensemble de la ville la nuit. Pluie fine. Les néons se reflètent sur les trottoirs mouillés. La caméra descend vers une ruelle sombre.',
        intention: 'Établir l\'atmosphère néo-noir et le ton mélancolique de la série',
        sound: 'Pluie, sirènes lointaines, jazz instrumental doux',
        lighting: 'Néons réfléchis, ombres longues, lumière bleutée de la nuit',
        camera: 'Travelling aérien descendant, puis plan large au niveau de la rue',
        duration: '00:45',
        status: 'validated',
        priority: 'high',
        tags: JSON.stringify(['intro', 'atmosphère', 'noir']),
        episode: 1,
        season: 1,
      },
    })

    const scene2 = await db.scene.create({
      data: {
        projectId,
        sequence: 2,
        sceneNumber: '02',
        title: 'Appartement Voss — Réveil',
        description: 'Jamie se réveille sur son canapé, entourée de dossiers. Le matin se lève sur la ville. Elle consulte son téléphone — un message de Marcus.',
        intention: 'Présenter le personnage de Jamie et son obsession pour l\'enquête',
        sound: 'Réveil doux, ville qui s\'éveille, téléphone qui vibre',
        lighting: 'Lumière matinale dorée filtrant par les stores, contraste avec les ombres de l\'appartement',
        camera: 'Gros plan sur le visage, puis plan moyen de l\'appartement en désordre',
        duration: '01:30',
        status: 'in-progress',
        priority: 'high',
        tags: JSON.stringify(['Jamie', 'introduction', 'intime']),
        episode: 1,
        season: 1,
      },
    })

    await db.scene.create({
      data: {
        projectId,
        sequence: 3,
        sceneNumber: '03',
        title: 'Café du Centre — Rencontre Jamie & Marcus',
        description: 'Jamie et Marcus se retrouvent dans un café miteux. Marcus lui apporte des informations sur la disparition de son ancien partenaire. Tension entre amitié et secret.',
        intention: 'Installer la dynamique entre les deux protagonistes et avancer l\'intrigue',
        dialogue: 'Marcus révèle qu\'il a trouvé des documents liant la disparition à une société d\'investissement. Jamie est sceptique mais intéressée.',
        sound: 'Bruit de café, vaisselle, murmures de clients, musique de fond jazz',
        lighting: 'Lumière chaude du café, contre-jour par la vitre, ombres portées',
        camera: 'Plan italien alterné, gros plan sur les réactions',
        duration: '03:00',
        status: 'draft',
        priority: 'high',
        tags: JSON.stringify(['dialogue', 'intrigue', 'Jamie', 'Marcus']),
        episode: 1,
        season: 1,
      },
    })

    await db.scene.create({
      data: {
        projectId,
        sequence: 4,
        sceneNumber: '04',
        title: 'Tour Torres Corp — Premier contact avec Elena',
        description: 'Jamie se fait passer pour une consultante pour infiltrer les locaux de Torres Corp. Elle aperçoit Elena dans le hall.',
        intention: 'Première confrontation visuelle entre Jamie et Elena sans qu\'elles ne se parlent',
        sound: 'Ambiance d\'entreprise, pas feutrés, ascenseur, climatisation',
        lighting: 'Lumière froide d\'entreprise, verre et acier, contraste avec les ombres',
        camera: 'Plan subjectif de Jamie, travelling le long du hall, contre-plongée sur Elena',
        duration: '01:15',
        status: 'draft',
        priority: 'medium',
        tags: JSON.stringify(['Elena', 'infiltration', 'tension']),
        episode: 1,
        season: 1,
      },
    })

    // Scene 5 has shots
    const scene5 = await db.scene.create({
      data: {
        projectId,
        sequence: 5,
        sceneNumber: '05',
        title: 'Ruelle behind the Café — Découverte',
        description: 'Jamie sort du café par l\'arrière et découvre un graffiti frais — un symbole qu\'elle reconnaît. Elle prend une photo.',
        intention: 'Créer un cliffhanger et introduire un élément de mystère visuel',
        sound: 'Silence urbain, gouttes d\'eau, pas sur gravier',
        lighting: 'Néon clignotant d\'une enseigne, ombres dramatiques, lumière rasante',
        camera: 'Plan large de la ruelle, zoom lent sur le graffiti, gros plan sur le visage de Jamie',
        duration: '00:40',
        status: 'draft',
        priority: 'medium',
        tags: JSON.stringify(['mystère', 'cliffhanger', 'visuel']),
        episode: 1,
        season: 1,
      },
    })

    // Add shots to scene 5
    await db.shot.createMany({
      data: [
        { sceneId: scene5.id, shotNumber: '1A', description: 'Plan large de la ruelle sombre, néon clignotant', angle: 'wide', movement: 'static', lens: '24mm', duration: '00:10', notes: 'Établir la ruelle' },
        { sceneId: scene5.id, shotNumber: '1B', description: 'Jamie marche dans la ruelle, aperçoit quelque chose sur le mur', angle: 'medium', movement: 'dolly', lens: '50mm', duration: '00:12', notes: 'Mouvement lent vers le mur' },
        { sceneId: scene5.id, shotNumber: '2A', description: 'Insert du graffiti sur le mur — symbole mystérieux en rouge', angle: 'close-up', movement: 'static', lens: '85mm', duration: '00:05', notes: 'Le symbole doit être reconnaissable' },
        { sceneId: scene5.id, shotNumber: '2B', description: 'Gros plan sur le visage de Jamie, yeux écarquillés, elle sort son téléphone', angle: 'close-up', movement: 'slow push-in', lens: '100mm', duration: '00:08', notes: 'Réaction — reconnaissance du symbole' },
        { sceneId: scene5.id, shotNumber: '3A', description: 'Plan de dessus du téléphone prenant photo du graffiti', angle: 'overhead', movement: 'static', lens: '35mm', duration: '00:05', notes: 'Flash du téléphone, transition vers noir' },
      ],
    })

    // Also add a shot to scene 2 for variety
    await db.shot.create({
      data: {
        sceneId: scene2.id,
        shotNumber: '1A',
        description: 'Gros plan du visage de Jamie endormie sur le canapé, dossiers éparpillés autour',
        angle: 'close-up',
        movement: 'slow pull-out',
        lens: '85mm',
        duration: '00:15',
        notes: 'Lumière matinale douce sur le visage',
      },
    })

    // 5. Create 3 Props
    await db.prop.create({
      data: {
        projectId,
        name: 'Badge détective Voss',
        category: 'document',
        description: 'Ancien badge de la brigade criminelle de Jamie, légèrement usé',
        appearance: 'Badge métallique argenté, photo de Jamie, numéro 4072, traces d\'usure',
        owner: jamie.name,
        status: 'available',
        basePrompt: 'Badge de détective argenté, numéro 4072, usé, noir style, macro photography',
      },
    })

    await db.prop.create({
      data: {
        projectId,
        name: 'Montre ancienne de Marcus',
        category: 'other',
        description: 'Montre à gousset héritée de son grand-père, symbole de justice',
        appearance: 'Montre à gousset en or mat, cadran noir, aiguilles dorées',
        owner: marcus.name,
        status: 'available',
        basePrompt: 'Montre à gousset vintage, or mat, cadran noir, noir style, macro, details',
      },
    })

    await db.prop.create({
      data: {
        projectId,
        name: 'Dossier confidentiel Torres Corp',
        category: 'document',
        description: 'Dossier contenant des preuves de blanchiment lié à Torres Corp',
        appearance: 'Chemise kraft épaisse, documents imprimés, certains passages surlignés',
        owner: '',
        status: 'in-use',
        basePrompt: 'Dossier épais kraft, documents confidentiels, noir style, desk, lampe de bureau',
      },
    })

    // 6. Create 2 Continuity Entries
    await db.continuityEntry.create({
      data: {
        projectId,
        episode: 1,
        season: 1,
        sceneRef: '02',
        category: 'costume',
        entry: 'Jamie porte sa veste en cuir noire et un t-shirt gris foncé',
        checked: false,
      },
    })

    await db.continuityEntry.create({
      data: {
        projectId,
        episode: 1,
        season: 1,
        sceneRef: '03',
        category: 'prop',
        entry: 'Marcus a sa montre à gousset visible pendant la scène au café',
        checked: false,
      },
    })

    // 7. Create 1 Agent
    await db.agent.create({
      data: {
        projectId,
        name: 'Script Doctor IA',
        role: 'Assistance scénaristique',
        mission: 'Analyser et améliorer les scénarios, proposer des dialogues et des rebondissements cohérents avec le ton néo-noir de la série',
        context: 'Série néo-noir "Les Ombres de la Ville". Personnages principaux: Jamie Voss (détective privée), Marcus Chen (avocat), Elena Torres (PDG antagoniste). Ton: sombre, mélancolique, dialogues ciselés.',
        objectives: JSON.stringify(['Analyser la cohérence narrative', 'Proposer des améliorations de dialogues', 'Suggérer des rebondissements', 'Vérifier la continuité des personnages']),
        limits: JSON.stringify(['Ne pas changer le ton général', 'Respecter les personnalités des personnages', 'Garder le style néo-noir']),
        tools: JSON.stringify(['analyse_texte', 'generation_dialogue', 'continuity_check']),
        memory: 'Jamie et Marcus sont amis de longue date. Elena a un lien secret avec le passé de Jamie.',
        outputFormat: 'json',
        language: 'fr',
        status: 'active',
        systemPrompt: 'Tu es un script doctor expert en séries néo-noir. Analyse les scénarios et propose des améliorations cohérentes avec le ton et les personnages établis.',
      },
    })

    // 8. Create 1 Workflow
    await db.workflow.create({
      data: {
        projectId,
        name: 'Génération de Scène',
        description: 'Workflow complet pour générer une nouvelle scène avec analyse, dialogues et directions visuelles',
        webhookUrl: '',
        payload: JSON.stringify({ action: 'generate_scene', model: 'mistral-large-latest' }),
        trigger: 'manual',
        status: 'draft',
      },
    })

    return NextResponse.json({
      success: true,
      message: 'Demo data seeded successfully',
      projectId,
      stats: {
        characters: 3,
        locations: 2,
        scenes: 5,
        props: 3,
        continuityEntries: 2,
        agents: 1,
        workflows: 1,
      },
    })
  } catch (error) {
    console.error('Error seeding database:', error)
    return NextResponse.json({ error: 'Failed to seed database', details: String(error) }, { status: 500 })
  }
}