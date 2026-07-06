import { create } from 'zustand'

// ============ TYPES ============
export interface Project {
  id: string; name: string; type: string; status: string;
  themes: string; visualStyle: string; language: string; folderPath: string;
  version: number; createdAt: string; updatedAt: string;
  _count?: { scenes: number; characters: number; locations: number; agents: number };
}

export interface Scene {
  id: string; projectId: string; sequence: number; sceneNumber: string;
  title: string; description: string; intention: string; dialogue: string;
  sound: string; lighting: string; camera: string; duration: string;
  status: string; priority: string; tags: string; episode: number; season: number;
  createdAt: string; updatedAt: string;
  shots?: Shot[];
  _count?: { shots: number };
}

export interface Shot {
  id: string; sceneId: string; shotNumber: string; description: string;
  angle: string; movement: string; lens: string; duration: string; notes: string;
  createdAt: string; updatedAt: string;
}

export interface Character {
  id: string; projectId: string; name: string; role: string; age: number;
  gender: string; appearance: string; height: string; style: string;
  personality: string; backstory: string; voice: string; basePrompt: string;
  currentState: string; image: string; createdAt: string; updatedAt: string;
}

export interface Location {
  id: string; projectId: string; name: string; type: string;
  description: string; atmosphere: string; lighting: string;
  props: string; basePrompt: string; image: string; createdAt: string; updatedAt: string;
}

export interface Prop {
  id: string; projectId: string; name: string; category: string;
  description: string; appearance: string; owner: string;
  status: string; basePrompt: string; image: string; createdAt: string; updatedAt: string;
}

export interface ContinuityEntry {
  id: string; projectId: string; episode: number; season: number;
  sceneRef: string; category: string; entry: string; checked: boolean;
  createdAt: string; updatedAt: string;
}

export interface Agent {
  id: string; projectId: string | null; name: string; role: string;
  mission: string; context: string; objectives: string; limits: string;
  tools: string; memory: string; outputFormat: string; language: string;
  status: string; version: number; systemPrompt: string;
  createdAt: string; updatedAt: string;
}

export interface Workflow {
  id: string; projectId: string | null; name: string; description: string;
  webhookUrl: string; payload: string; trigger: string; status: string;
  lastRun: string | null; createdAt: string; updatedAt: string;
}

export interface LogEntry {
  id: string; projectId: string | null; action: string; category: string;
  level: string; message: string; metadata: string; createdAt: string;
}

export interface ExportBundle {
  id: string; projectId: string; name: string; type: string;
  format: string; data: string; version: number;
  createdAt: string; updatedAt: string;
}

export type ViewType =
  | 'dashboard' | 'projects' | 'project-detail'
  | 'storyboard' | 'characters' | 'locations' | 'props'
  | 'continuity' | 'agents' | 'workflows'
  | 'import-export' | 'logs' | 'settings'

export type StoryboardView = 'grid' | 'list' | 'sequence' | 'scene' | 'shot' | 'pipeline'

// ============ STORE ============
interface StudioStore {
  // Navigation
  activeView: ViewType
  setActiveView: (view: ViewType) => void

  // Active project
  activeProjectId: string | null
  setActiveProjectId: (id: string | null) => void

  // Storyboard view mode
  storyboardView: StoryboardView
  setStoryboardView: (view: StoryboardView) => void

  // Selected items
  selectedSceneId: string | null
  setSelectedSceneId: (id: string | null) => void
  selectedCharacterId: string | null
  setSelectedCharacterId: (id: string | null) => void

  // Search
  searchQuery: string
  setSearchQuery: (q: string) => void

  // Filters
  statusFilter: string
  setStatusFilter: (s: string) => void
  priorityFilter: string
  setPriorityFilter: (p: string) => void

  // Sidebar collapsed
  sidebarCollapsed: boolean
  toggleSidebar: () => void

  // Command palette
  commandOpen: boolean
  setCommandOpen: (open: boolean) => void
}

export const useStudioStore = create<StudioStore>((set) => ({
  activeView: 'dashboard',
  setActiveView: (view) => set({ activeView: view }),
  activeProjectId: null,
  setActiveProjectId: (id) => set({ activeProjectId: id }),
  storyboardView: 'grid',
  setStoryboardView: (view) => set({ storyboardView: view }),
  selectedSceneId: null,
  setSelectedSceneId: (id) => set({ selectedSceneId: id }),
  selectedCharacterId: null,
  setSelectedCharacterId: (id) => set({ selectedCharacterId: id }),
  searchQuery: '',
  setSearchQuery: (q) => set({ searchQuery: q }),
  statusFilter: 'all',
  setStatusFilter: (s) => set({ statusFilter: s }),
  priorityFilter: 'all',
  setPriorityFilter: (p) => set({ priorityFilter: p }),
  sidebarCollapsed: false,
  toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
  commandOpen: false,
  setCommandOpen: (open) => set({ commandOpen: open }),
}))