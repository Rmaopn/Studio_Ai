#!/usr/bin/env python3
"""
Dramaia Storyboard → AI Cinema Studio Import Converter
Convertit les fichiers JSON du repo GitHub Rmaopn/storyboard
en un fichier JSON compatible avec l'import de l'application.
"""

import json
import os

BASE = "/tmp/dramaia-source"

def load(path):
    with open(path, "r", encoding="utf-8") as f:
        return json.load(f)

def safe_load(path):
    try:
        data = load(path)
        if isinstance(data, dict) and len(data) == 0:
            return {}
        return data
    except:
        return {}

# ─── Load all source files ───────────────────────────────────────
config = load(f"{BASE}/00_CORE/STUDIO_CONFIG.json")
bible = load(f"{BASE}/01_SERIES/SERIES_BIBLE.json")
story_engine = load(f"{BASE}/01_SERIES/STORY_ENGINE.json")
prod_rules = load(f"{BASE}/00_CORE/PRODUCTION_RULES.json")
continuity = load(f"{BASE}/05_CONTINUITY/CONTINUITY_TRACKER.json")
props = load(f"{BASE}/04_PROPS/KEY_ITEMS.json")

# ─── Build Project ───────────────────────────────────────────────
project = {
    "name": "Dramaia: The Unwritten Pages",
    "type": "serie",
    "status": "in-progress",
    "themes": json.dumps(bible.get("core_themes", []), ensure_ascii=False),
    "visualStyle": json.dumps({
        "color_grading": config.get("visual_identity", {}).get("color_grading", ""),
        "lighting_style": config.get("visual_identity", {}).get("lighting_style", ""),
        "camera_aesthetic": config.get("visual_identity", {}).get("camera_aesthetic", ""),
        "aspect_ratio": prod_rules.get("production_rules", {}).get("cinematography_standards", {}).get("aspect_ratio", "2.39:1"),
        "color_palette": bible.get("visual_and_audio_style", {}).get("color_palette", {}),
    }, ensure_ascii=False),
    "language": "fr",
    "folderPath": "",
}

# ─── Build Characters ────────────────────────────────────────────
characters = []

# Anthony (file was empty — extract from continuity tracker)
cs = continuity.get("character_states", {}).get("Anthony", {})
if cs:
    characters.append({
        "name": "Anthony",
        "role": "protagonist",
        "age": "",
        "gender": "",
        "appearance": f"Tenue : {cs.get('wardrobe', 'Non spécifié')}",
        "personality": f"État émotionnel : {cs.get('emotional_state', '')}",
        "backstory": f"Ce qu'il sait : {cs.get('knowledge', '')}",
        "voice": "",
        "basePrompt": "Cinematic portrait of a man, warm domestic lighting, amber tones, deep browns, soft shadows, photorealistic, 8k, anamorphic lens, film grain, neo-noir aesthetic --ar 2.39:1 --style raw --v 6.1",
        "currentState": f"Location : {cs.get('location', '')}. Émotion : {cs.get('emotional_state', '')}. Tenue : {cs.get('wardrobe', '')}. Possessions : {', '.join(cs.get('key_possessions', []))}",
        "image": "",
    })

# Jamie (full data)
data = load(f"{BASE}/02_CHARACTERS/Jamie.json")
phy = data.get("physical_profile", {})
psy = data.get("psychological_profile", {})
behav = data.get("behavioral_engine", {})
ai_c = data.get("ai_production_constraints", {})
eyes = phy.get("eyes", {})
hair = phy.get("hair", {})
body = phy.get("body", {})
features = phy.get("distinctive_features", [])

appearance = "\n".join([
    f"Visage : {phy.get('face_shape', '')}",
    f"Peau : {phy.get('skin_tone', '')}",
    f"Yeux : {eyes.get('shape', '')}, {eyes.get('color', '')} — {eyes.get('expression', '')}",
    f"Cheveux : {hair.get('style', '')}, {hair.get('color', '')}",
    f"Corpulence : {body.get('build', '')}, {body.get('height_cm', '')} cm",
    f"Traits : {', '.join(features)}" if features else "",
])

personality = "\n".join([
    f"Traits : {', '.join(psy.get('core_traits', []))}" if psy.get('core_traits') else "",
    f"État actuel : {psy.get('current_state', '')}",
    f"Peurs : {psy.get('fears', '')}",
    f"Motivations : {psy.get('motivations', '')}",
])

backstory_parts = [f"Relation avec {k} : {v}" for k, v in data.get("relationships", {}).items()]
for ep_k, ep_v in data.get("story_arc_data", {}).items():
    backstory_parts.append(f"{ep_k} : {ep_v}")

cam = ai_c.get("camera_preferences", {})
base_prompt = "Cinematic close-up of a young Sub-Saharan African woman, box braids in a bun, dark brown almond eyes, high cheekbones, " + ", ".join(ai_c.get("master_prompt_keywords", [])) + f", {cam.get('angle', 'eye-level')} angle, anamorphic lens, film grain, color graded, neo-noir aesthetic --ar 2.39:1 --style raw --v 6.1"

cs_j = continuity.get("character_states", {}).get("Jamie", {})
characters.append({
    "name": "Jamie",
    "role": "protagonist",
    "age": data.get("age_range", ""),
    "gender": "",
    "appearance": appearance,
    "personality": personality,
    "backstory": "\n".join(backstory_parts),
    "voice": f"{behav.get('voice_tone', '')}. {behav.get('speech_patterns', '')}",
    "basePrompt": base_prompt,
    "currentState": f"Location : {cs_j.get('location', '')}. Émotion : {cs_j.get('emotional_state', '')}. Tenue : {cs_j.get('wardrobe', '')}. Possessions : {', '.join(cs_j.get('key_possessions', []))}",
    "image": "",
})

# Franz (full data)
data = load(f"{BASE}/02_CHARACTERS/Franz.json")
phy = data.get("physical_profile", {})
psy = data.get("psychological_profile", {})
behav = data.get("behavioral_engine", {})
ai_c = data.get("ai_production_constraints", {})
eyes = phy.get("eyes", {})
hair = phy.get("hair", {})
body = phy.get("body", {})
features = phy.get("distinctive_features", [])

appearance = "\n".join([
    f"Visage : {phy.get('face_shape', '')}",
    f"Peau : {phy.get('skin_tone', '')}",
    f"Yeux : {eyes.get('shape', '')}, {eyes.get('color', '')} — {eyes.get('expression', '')}",
    f"Cheveux : {hair.get('style', '')}, {hair.get('color', '')}",
    f"Corpulence : {body.get('build', '')}, {body.get('height_cm', '')} cm",
    f"Traits : {', '.join(features)}" if features else "",
])

personality = "\n".join([
    f"Traits : {', '.join(psy.get('core_traits', []))}" if psy.get('core_traits') else "",
    f"État actuel : {psy.get('current_state', '')}",
    f"Peurs : {psy.get('fears', '')}",
    f"Motivations : {psy.get('motivations', '')}",
])

backstory_parts = [f"Relation avec {k} : {v}" for k, v in data.get("relationships", {}).items()]
for ep_k, ep_v in data.get("story_arc_data", {}).items():
    backstory_parts.append(f"{ep_k} : {ep_v}")

cam = ai_c.get("camera_preferences", {})
base_prompt = "Cinematic portrait of a Mediterranean man, short textured wavy hair, green-hazel eyes, 2-3 day stubble, athletic build, " + ", ".join(ai_c.get("master_prompt_keywords", [])) + f", {cam.get('angle', 'low-angle')} angle, anamorphic lens, film grain, color graded, neo-noir aesthetic --ar 2.39:1 --style raw --v 6.1"

cs_f = continuity.get("character_states", {}).get("Franz", {})
characters.append({
    "name": "Franz",
    "role": "antagonist",
    "age": data.get("age_range", ""),
    "gender": "",
    "appearance": appearance,
    "personality": personality,
    "backstory": "\n".join(backstory_parts),
    "voice": f"{behav.get('voice_tone', '')}. {behav.get('speech_patterns', '')}",
    "basePrompt": base_prompt,
    "currentState": f"Location : {cs_f.get('location', '')}. Émotion : {cs_f.get('emotional_state', '')}. Tenue : {cs_f.get('wardrobe', '')}",
    "image": "",
})

# ─── Build Locations ─────────────────────────────────────────────
locations = []
data = load(f"{BASE}/03_LOCATIONS/Jamie_Apartment.json")
vis = data.get("global_visual_rules", {})
rooms = data.get("rooms", {})

desc_parts = [f"Type : {data.get('type', '')}", f"Atmosphère : {data.get('atmosphere', '')}"]
if vis.get("color_palette"):
    desc_parts.append(f"Palette : {', '.join(vis['color_palette'])}")

rooms_desc = []
all_room_props = []
for rn, rd in rooms.items():
    room_label = rn.replace('_', ' ').title()
    rooms_desc.append(f"• {room_label} : {rd.get('description', '')}")
    if rd.get("key_props"):
        rooms_desc.append(f"  Accessoires : {', '.join(rd['key_props'])}")
        all_room_props.extend(rd['key_props'])

if rooms_desc:
    desc_parts.append("\nPièces :\n" + "\n".join(rooms_desc))

lighting_parts = []
if vis.get("lighting_base"):
    lighting_parts.append(f"Base : {vis['lighting_base']}")
for rn, rd in rooms.items():
    if rd.get("lighting"):
        lighting_parts.append(f"{rn.replace('_', ' ').title()} : {rd['lighting']}")

atmo_parts = []
if vis.get("camera_style"):
    atmo_parts.append(f"Caméra : {vis['camera_style']}")
for rn, rd in rooms.items():
    if rd.get("sound_profile"):
        atmo_parts.append(f"Son {rn.replace('_', ' ').title()} : {rd['sound_profile']}")

bp = f"Cinematic wide shot, jamie's apartment interior, {vis.get('lighting_base', '')}, {', '.join(vis.get('color_palette', []))}, anamorphic lens, film grain, photorealistic, 8k, neo-noir aesthetic --ar 2.39:1 --style raw --v 6.1"

locations.append({
    "name": data.get("name", "Jamie's Apartment"),
    "type": "interieur",
    "description": "\n".join(desc_parts),
    "atmosphere": "\n".join(atmo_parts) if atmo_parts else data.get("atmosphere", ""),
    "lighting": "\n".join(lighting_parts) if lighting_parts else vis.get("lighting_base", ""),
    "props": json.dumps(all_room_props, ensure_ascii=False),
    "basePrompt": bp,
    "image": "",
})

# ─── Build Props ─────────────────────────────────────────────────
props_list = []
for prop_key, prop_data in props.get("critical_props", {}).items():
    desc = prop_data.get("description", prop_key)
    name = desc.split(",")[0].strip()
    
    category = "other"
    dl = desc.lower()
    if "phone" in dl or "smartphone" in dl:
        category = "tech"
    elif "bathrobe" in dl or "robe" in dl:
        category = "clothing"
    
    status = "available"
    cs_text = prop_data.get("continuity_status", "").lower()
    if "shattered" in cs_text or "broken" in cs_text:
        status = "destroyed"
    elif "worn" in cs_text:
        status = "in-use"
    
    owner = ""
    if "anthony" in prop_key.lower():
        owner = "Anthony"
    elif "jamie" in prop_key.lower():
        owner = "Jamie"
    
    props_list.append({
        "name": name,
        "category": category,
        "description": desc,
        "appearance": f"Règle visuelle : {prop_data.get('visual_rules', '')}",
        "owner": owner,
        "status": status,
        "basePrompt": f"Cinematic still life, {desc}, dramatic lighting, photorealistic, 8k, shallow depth of field --ar 16:9 --style raw --v 6.1",
        "image": "",
    })

# ─── Build Scenes (episodes) ────────────────────────────────────
scenes = []
for ep_key, ep_data in bible.get("episode_log", {}).items():
    ep_num = ep_key.replace("episode_", "")
    scenes.append({
        "sequence": int(ep_num),
        "sceneNumber": int(ep_num),
        "title": ep_data.get("title", f"Épisode {ep_num}"),
        "description": ep_data.get("summary", ""),
        "intention": " | ".join(ep_data.get("key_beats", [])),
        "dialogue": "",
        "sound": json.dumps(bible.get("visual_and_audio_style", {}).get("sound_design", {}), ensure_ascii=False),
        "lighting": "",
        "camera": f"2.39:1 anamorphic, 4K, 24fps",
        "duration": f"{config.get('production_rules', {}).get('max_episode_length_minutes', 5)} min",
        "status": "validated" if ep_data.get("status") == "Published" else "draft",
        "priority": "high" if int(ep_num) <= 4 else "medium",
        "tags": json.dumps(ep_data.get("key_beats", []), ensure_ascii=False),
        "episode": ep_num,
        "season": "1",
        "shots": [],
    })

# ─── Build Continuity ────────────────────────────────────────────
continuity_entries = []
last_ep = str(continuity.get("continuity_metadata", {}).get("last_updated_episode", 4))

for cn, cs in continuity.get("character_states", {}).items():
    continuity_entries.append({
        "episode": last_ep,
        "season": "1",
        "sceneRef": f"Fin Épisode {last_ep}",
        "category": "Personnage",
        "entry": f"{cn} — Émotion : {cs.get('emotional_state', '')}. Location : {cs.get('location', '')}. Tenue : {cs.get('wardrobe', '')}. Possessions : {', '.join(cs.get('key_possessions', []))}. Savoir : {cs.get('knowledge', '')}",
        "checked": False,
    })

for en, ed in continuity.get("environmental_states", {}).items():
    parts = [f"{k}: {v}" if isinstance(v, str) else f"{k}: {', '.join(v)}" for k, v in ed.items()]
    continuity_entries.append({
        "episode": last_ep,
        "season": "1",
        "sceneRef": f"Fin Épisode {last_ep}",
        "category": "Lieu",
        "entry": f"{en} — " + ". ".join(parts),
        "checked": False,
    })

for pn, pd in continuity.get("prop_tracking", {}).items():
    note = f" Note : {pd.get('continuity_note', '')}" if pd.get("continuity_note") else ""
    continuity_entries.append({
        "episode": last_ep,
        "season": "1",
        "sceneRef": f"Fin Épisode {last_ep}",
        "category": "Prop",
        "entry": f"{pn} — Statut : {pd.get('status', '')}. Location : {pd.get('location', '')}.{note}",
        "checked": False,
    })

for qa in continuity.get("qa_checklist_for_ep5_generation", []):
    continuity_entries.append({
        "episode": "5",
        "season": "1",
        "sceneRef": "Pré-production Épisode 5",
        "category": "Action",
        "entry": f"CHECKLIST EP5 : {qa}",
        "checked": False,
    })

# ─── Assemble ────────────────────────────────────────────────────
import_data = {
    "_exportVersion": "1.0",
    "_exportDate": "2026-07-07T00:00:00.000Z",
    "_source": "Dramaia Storyboard — github.com/Rmaopn/storyboard",
    "project": project,
    "characters": characters,
    "locations": locations,
    "props": props_list,
    "scenes": scenes,
    "continuity": continuity_entries,
    "agents": [],
    "workflows": [],
}

output_path = "/home/z/my-project/download/dramaia-import.json"
with open(output_path, "w", encoding="utf-8") as f:
    json.dump(import_data, f, indent=2, ensure_ascii=False)

print(f"Fichier créé : {output_path}")
print(f"\nContenu :")
print(f"  Projet      : {project['name']}")
print(f"  Personnages : {len(characters)} ({', '.join(c['name'] for c in characters)})")
print(f"  Lieux       : {len(locations)}")
print(f"  Accessoires : {len(props_list)}")
print(f"  Scenes      : {len(scenes)} (episodes)")
print(f"  Continuité  : {len(continuity_entries)} entrées")