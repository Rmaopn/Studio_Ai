'use client'

import { useEffect, useRef, useCallback, useState } from 'react'
import {
  LayoutDashboard,
  Film,
  LayoutGrid,
  Users,
  MapPin,
  Box,
  GitBranch,
  Bot,
  GitFork,
  ArrowLeftRight,
  ScrollText,
  Settings,
  Search,
  ChevronLeft,
  ChevronRight,
  Download,
  Upload,
  PanelLeftClose,
  PanelLeft,
  KeyRound,
  Save,
  Sparkles,
} from 'lucide-react'
import { useStudioStore, type ViewType } from '@/lib/store'
import { useIsMobile } from '@/hooks/use-mobile'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Separator } from '@/components/ui/separator'
import { Tooltip, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

// ─── Navigation config ─────────────────────────────────────────────────────────

interface NavItem {
  view: ViewType
  label: string
  icon: React.ElementType
  shortcut?: string
}

interface NavSection {
  title: string
  items: NavItem[]
}

const NAV_SECTIONS: NavSection[] = [
  {
    title: 'PRODUCTION',
    items: [
      { view: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, shortcut: '1' },
      { view: 'projects', label: 'Projets', icon: Film, shortcut: '2' },
      { view: 'storyboard', label: 'Storyboard', icon: LayoutGrid, shortcut: '3' },
      { view: 'characters', label: 'Personnages', icon: Users, shortcut: '4' },
      { view: 'locations', label: 'Lieux', icon: MapPin, shortcut: '5' },
      { view: 'props', label: 'Props', icon: Box, shortcut: '6' },
      { view: 'continuity', label: 'Continuité', icon: GitBranch, shortcut: '7' },
    ],
  },
  {
    title: 'AUTOMATION',
    items: [
      { view: 'agents', label: 'Agents IA', icon: Bot, shortcut: '8' },
      { view: 'workflows', label: 'Workflows n8n', icon: GitFork, shortcut: '9' },
    ],
  },
  {
    title: 'SYSTEM',
    items: [
      { view: 'import-export', label: 'Import / Export', icon: ArrowLeftRight },
      { view: 'logs', label: 'Journal', icon: ScrollText },
      { view: 'settings', label: 'Paramètres', icon: Settings },
    ],
  },
]

const VIEW_LABELS: Record<ViewType, string> = Object.fromEntries(
  NAV_SECTIONS.flatMap((s) => s.items.map((i) => [i.view, i.label]))
) as Record<ViewType, string>

// ─── Placeholder Panel ─────────────────────────────────────────────────────────

function PlaceholderPanel({ view }: { view: ViewType }) {
  const Icon = NAV_SECTIONS.flatMap((s) => s.items).find((i) => i.view === view)?.icon ?? LayoutDashboard
  return (
    <div className="flex flex-col items-center justify-center h-full min-h-[400px] gap-4 text-muted-foreground select-none">
      <div className="rounded-2xl border border-border/50 bg-card/50 p-8 flex flex-col items-center gap-3">
        <Icon className="size-10 opacity-40" />
        <p className="text-sm font-medium">{VIEW_LABELS[view]}</p>
        <p className="text-xs opacity-60">Panel coming soon</p>
      </div>
    </div>
  )
}

// ─── Panel components ──────────────────────────────────────────────────────
import DashboardPanel from '@/components/studio/DashboardPanel'
import ProjectsPanel from '@/components/studio/ProjectsPanel'
import StoryboardPanel from '@/components/studio/StoryboardPanel'
import CharactersPanel from '@/components/studio/CharactersPanel'
import LocationsPanel from '@/components/studio/LocationsPanel'
import PropsPanel from '@/components/studio/PropsPanel'
import ContinuityPanel from '@/components/studio/ContinuityPanel'
import AgentsPanel from '@/components/studio/AgentsPanel'
import WorkflowsPanel from '@/components/studio/WorkflowsPanel'
import ImportExportPanel from '@/components/studio/ImportExportPanel'
import LogsPanel from '@/components/studio/LogsPanel'
import SettingsPanel from '@/components/studio/SettingsPanel'

// ─── Top Bar ───────────────────────────────────────────────────────────────────

function TopBar() {
  const searchRef = useRef<HTMLInputElement>(null)
  const { searchQuery, setSearchQuery, setActiveView, sidebarCollapsed, toggleSidebar } =
    useStudioStore()

  // Cmd+K → focus search
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault()
        searchRef.current?.focus()
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [])

  return (
    <header className="glass-panel fixed top-0 left-0 right-0 z-40 flex h-14 items-center gap-3 px-4">
      {/* Sidebar toggle (mobile always, desktop when collapsed) */}
      <Button
        variant="ghost"
        size="icon"
        className="shrink-0"
        onClick={toggleSidebar}
        aria-label="Toggle sidebar"
      >
        {sidebarCollapsed ? <PanelLeft className="size-4" /> : <PanelLeftClose className="size-4" />}
      </Button>

      {/* Logo */}
      <div className="flex items-center gap-2 shrink-0">
        <Sparkles className="size-5 text-primary" />
        <h1 className="text-sm font-bold tracking-wide bg-gradient-to-r from-amber-400 to-cyan-400 bg-clip-text text-transparent hidden sm:block">
          AI CINEMA STUDIO
        </h1>
        <Badge variant="secondary" className="text-[10px] px-1.5 py-0 h-4 font-mono">
          v1
        </Badge>
      </div>

      {/* Active project indicator */}
      <ActiveProjectChip />

      {/* Spacer */}
      <div className="flex-1" />

      {/* Search */}
      <div className="relative max-w-xs w-full hidden sm:block">
        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground pointer-events-none" />
        <Input
          ref={searchRef}
          placeholder="Search…  ⌘K"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="h-8 pl-8 pr-3 text-sm bg-background/50 border-border/50 focus-visible:border-primary/50"
        />
      </div>

      {/* Export / Import */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="sm" className="gap-1.5 text-muted-foreground">
            <Download className="size-3.5" />
            <span className="hidden md:inline">Export</span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onClick={() => setActiveView('import-export')}>
            <Download className="size-4 mr-2" />
            Exporter le projet
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="sm" className="gap-1.5 text-muted-foreground">
            <Upload className="size-3.5" />
            <span className="hidden md:inline">Import</span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onClick={() => setActiveView('import-export')}>
            <Upload className="size-4 mr-2" />
            Importer un projet
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  )
}

// ─── Active project chip ───────────────────────────────────────────────────────

function ActiveProjectChip() {
  const { activeProjectId, setActiveProjectId, setActiveView } = useStudioStore()
  const [projectName, setProjectName] = useState<string | null>(null)
  const projectNameRef = useRef<string | null>(null)

  useEffect(() => {
    if (!activeProjectId) {
      projectNameRef.current = null
      return
    }
    // Fetch project name from API
    fetch(`/api/projects/${activeProjectId}?XTransformPort=3000`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        const name = data?.name || 'Project'
        projectNameRef.current = name
        setProjectName(name)
      })
      .catch(() => {
        projectNameRef.current = 'Project'
        setProjectName('Project')
      })
  }, [activeProjectId])

  // Derive display value: ref keeps last known name even after clearing activeProjectId
  const displayName = activeProjectId ? projectName : null

  if (!activeProjectId || !displayName) return null

  return (
    <Badge
      variant="outline"
      className="hidden md:inline-flex items-center gap-1.5 text-xs cursor-pointer hover:border-primary/50 transition-colors max-w-[180px] truncate"
      onClick={() => setActiveView('projects')}
    >
      <Film className="size-3 shrink-0 text-primary" />
      <span className="truncate">{displayName}</span>
      <button
        className="ml-0.5 hover:text-destructive transition-colors shrink-0"
        onClick={(e) => {
          e.stopPropagation()
          setActiveProjectId(null)
        }}
        aria-label="Clear active project"
      >
        ×
      </button>
    </Badge>
  )
}

// ─── Sidebar ───────────────────────────────────────────────────────────────────

function Sidebar() {
  const { activeView, setActiveView, sidebarCollapsed, toggleSidebar } = useStudioStore()
  const isMobile = useIsMobile()
  const [apiKey, setApiKey] = useState(() => {
    if (typeof window === 'undefined') return ''
    return localStorage.getItem('mistral_api_key') ?? ''
  })
  const [apiSaved, setApiSaved] = useState(false)
  const [saving, setSaving] = useState(false)

  // Collapse on mobile
  useEffect(() => {
    if (isMobile && !sidebarCollapsed) toggleSidebar()
  }, [isMobile, sidebarCollapsed, toggleSidebar])

  // Load key from DB settings on mount
  useEffect(() => {
    async function loadKeyFromDB() {
      try {
        const res = await fetch('/api/settings?category=api')
        if (res.ok) {
          const settings: { key: string; value: string }[] = await res.json()
          const mistralKey = settings.find(s => s.key === 'mistral_api_key')
          if (mistralKey?.value) {
            setApiKey(mistralKey.value)
            localStorage.setItem('mistral_api_key', mistralKey.value)
          }
        }
      } catch { /* silent */ }
    }
    loadKeyFromDB()
  }, [])

  const handleSaveApiKey = useCallback(async () => {
    if (apiKey.trim()) {
      setSaving(true)
      localStorage.setItem('mistral_api_key', apiKey.trim())
      // Also sync to DB so the API routes can use it
      try {
        await fetch('/api/settings', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ key: 'mistral_api_key', value: apiKey.trim(), category: 'api' }),
        })
      } catch { /* silent — localStorage is the primary store for sidebar */ }
      setApiSaved(true)
      setSaving(false)
      setTimeout(() => setApiSaved(false), 2000)
    }
  }, [apiKey])

  return (
    <aside
      className={cn(
        'fixed top-14 left-0 bottom-0 z-30 bg-sidebar border-r border-sidebar-border flex flex-col transition-all duration-300 ease-in-out',
        sidebarCollapsed ? 'w-14' : 'w-[260px]',
        // On mobile: overlay style
        isMobile && !sidebarCollapsed && 'shadow-2xl shadow-black/40'
      )}
    >
      {/* Nav items */}
      <nav className="flex-1 overflow-y-auto py-2 px-1.5" aria-label="Main navigation">
        {NAV_SECTIONS.map((section, si) => (
          <div key={section.title} className={cn(si > 0 && 'mt-4')}>
            {/* Section title */}
            {!sidebarCollapsed && (
              <p className="px-3 mb-1.5 text-[10px] font-semibold tracking-widest text-muted-foreground/60 uppercase select-none">
                {section.title}
              </p>
            )}
            {sidebarCollapsed && si > 0 && <Separator className="my-2 bg-sidebar-border/50" />}

            {section.items.map((item) => {
              const isActive = activeView === item.view
              const Icon = item.icon

              const button = (
                <button
                  key={item.view}
                  onClick={() => setActiveView(item.view)}
                  className={cn(
                    'w-full flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-all duration-150',
                    'hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring',
                    'border-l-[3px] border-l-transparent',
                    isActive && 'nav-active',
                    sidebarCollapsed && 'justify-center px-0'
                  )}
                  aria-current={isActive ? 'page' : undefined}
                  title={sidebarCollapsed ? item.label : undefined}
                >
                  <Icon className={cn('size-4 shrink-0', isActive ? 'text-primary' : 'text-muted-foreground')} />
                  {!sidebarCollapsed && (
                    <span className="truncate">{item.label}</span>
                  )}
                  {!sidebarCollapsed && item.shortcut && (
                    <kbd className="ml-auto text-[10px] font-mono text-muted-foreground/50 bg-sidebar-accent/40 px-1.5 py-0.5 rounded">
                      ⌘{item.shortcut}
                    </kbd>
                  )}
                </button>
              )

              // Wrap in tooltip when collapsed
              if (sidebarCollapsed) {
                return (
                  <Tooltip key={item.view}>
                    <TooltipTrigger asChild>{button}</TooltipTrigger>
                    <TooltipContent side="right" sideOffset={8}>
                      {item.label}
                      {item.shortcut && (
                        <span className="ml-2 text-muted-foreground/70">⌘{item.shortcut}</span>
                      )}
                    </TooltipContent>
                  </Tooltip>
                )
              }
              return button
            })}
          </div>
        ))}
      </nav>

      {/* Bottom: Mistral API key */}
      {!sidebarCollapsed && (
        <div className="border-t border-sidebar-border p-3 space-y-2">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <KeyRound className="size-3.5 text-primary" />
            <span className="font-medium">Mistral API Key</span>
          </div>
          <div className="flex gap-1.5">
            <Input
              type="password"
              placeholder="sk-…"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              className="h-7 text-xs bg-sidebar-accent/30 border-sidebar-border focus-visible:border-primary/50"
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleSaveApiKey()
              }}
            />
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 shrink-0"
              onClick={handleSaveApiKey}
              disabled={saving}
              aria-label="Save API key"
            >
              <Save className={cn('size-3.5', apiSaved && 'text-green-400', saving && 'animate-pulse')} />
            </Button>
          </div>
          {apiSaved && (
            <p className="text-[10px] text-green-400">Clé synchronisée (localStorage + DB)</p>
          )}
        </div>
      )}

      {/* Collapse toggle at bottom */}
      <button
        onClick={toggleSidebar}
        className="flex items-center justify-center h-9 border-t border-sidebar-border text-muted-foreground hover:text-foreground hover:bg-sidebar-accent/60 transition-colors"
        aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
      >
        {sidebarCollapsed ? (
          <ChevronRight className="size-4" />
        ) : (
          <ChevronLeft className="size-4" />
        )}
      </button>
    </aside>
  )
}

// ─── Main Content ──────────────────────────────────────────────────────────────

function MainContent() {
  const { activeView } = useStudioStore()

  const renderPanel = () => {
    switch (activeView) {
      case 'dashboard':
        return <DashboardPanel />
      case 'projects':
        return <ProjectsPanel />
      case 'project-detail':
        return <ProjectsPanel />
      case 'storyboard':
        return <StoryboardPanel />
      case 'characters':
        return <CharactersPanel />
      case 'locations':
        return <LocationsPanel />
      case 'props':
        return <PropsPanel />
      case 'continuity':
        return <ContinuityPanel />
      case 'agents':
        return <AgentsPanel />
      case 'workflows':
        return <WorkflowsPanel />
      case 'import-export':
        return <ImportExportPanel />
      case 'logs':
        return <LogsPanel />
      case 'settings':
        return <SettingsPanel />
      default:
        return <DashboardPanel />
    }
  }

  return (
    <main className="flex-1 overflow-y-auto">
      <div className="p-6">
        {renderPanel()}
      </div>
    </main>
  )
}

// ─── Page (root SPA shell) ────────────────────────────────────────────────────

export default function Home() {
  const { setActiveView, toggleSidebar, sidebarCollapsed } = useStudioStore()
  const isMobile = useIsMobile()

  // Global keyboard shortcuts
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const isMeta = e.metaKey || e.ctrlKey

      // Cmd+B → toggle sidebar
      if (isMeta && e.key === 'b') {
        e.preventDefault()
        toggleSidebar()
        return
      }

      // Cmd+1–9 → switch views
      if (isMeta && e.key >= '1' && e.key <= '9') {
        e.preventDefault()
        const idx = parseInt(e.key, 10) - 1
        const allItems = NAV_SECTIONS.flatMap((s) => s.items)
        if (allItems[idx]) setActiveView(allItems[idx].view)
      }
    }

    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [setActiveView, toggleSidebar])

  return (
    <div className="h-screen overflow-hidden flex flex-col bg-background text-foreground">
      <TopBar />

      <div className="flex flex-1 pt-14">
        {/* Mobile overlay backdrop */}
        {isMobile && !sidebarCollapsed && (
          <div
            className="fixed inset-0 z-20 bg-black/50 backdrop-blur-sm"
            onClick={toggleSidebar}
            aria-hidden
          />
        )}

        <Sidebar />

        {/* Main content shifts with sidebar */}
        <div
          className={cn(
            'flex-1 flex flex-col transition-all duration-300 ease-in-out',
            sidebarCollapsed ? 'ml-14' : 'ml-[260px]',
            isMobile && (sidebarCollapsed ? 'ml-0' : 'ml-0')
          )}
        >
          <MainContent />
        </div>
      </div>
    </div>
  )
}