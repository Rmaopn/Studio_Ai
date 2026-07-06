'use client'

import { useEffect, useState } from 'react'
import {
  Film,
  LayoutGrid,
  Users,
  Bot,
  Plus,
  Upload,
  Settings,
  Clock,
  ArrowRight,
  Activity,
  ChevronRight,
} from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useStudioStore } from '@/lib/store'
import type { Project, LogEntry, Scene } from '@/lib/store'

// ── Helpers ──────────────────────────────────────────────────────────────────

function relativeTime(dateStr: string): string {
  const now = Date.now()
  const then = new Date(dateStr).getTime()
  const diffMs = now - then
  const seconds = Math.floor(diffMs / 1000)
  if (seconds < 60) return "à l'instant"
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `il y a ${minutes} min`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `il y a ${hours}h`
  const days = Math.floor(hours / 24)
  if (days < 7) return `il y a ${days}j`
  return new Date(dateStr).toLocaleDateString('fr-FR')
}

function statusColor(status: string) {
  switch (status) {
    case 'active':
      return 'bg-emerald-500'
    case 'draft':
      return 'bg-amber-500'
    case 'archived':
      return 'bg-zinc-400'
    case 'completed':
      return 'bg-teal-500'
    default:
      return 'bg-zinc-400'
  }
}

function levelBadge(level: string) {
  switch (level) {
    case 'info':
      return (
        <Badge className="bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300 border-blue-200 dark:border-blue-800 text-[10px] px-1.5 py-0">
          info
        </Badge>
      )
    case 'warn':
      return (
        <Badge className="bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300 border-amber-200 dark:border-amber-800 text-[10px] px-1.5 py-0">
          warn
        </Badge>
      )
    case 'error':
      return (
        <Badge className="bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300 border-red-200 dark:border-red-800 text-[10px] px-1.5 py-0">
          error
        </Badge>
      )
    default:
      return (
        <Badge variant="outline" className="text-[10px] px-1.5 py-0">
          {level}
        </Badge>
      )
  }
}

// ── Skeleton Loaders ─────────────────────────────────────────────────────────

function StatCardSkeleton() {
  return (
    <div className="bg-card border border-border rounded-xl p-5">
      <Skeleton className="h-8 w-8 rounded-lg mb-3" />
      <Skeleton className="h-7 w-16 mb-1" />
      <Skeleton className="h-4 w-24" />
    </div>
  )
}

function StatCard({
  icon: Icon,
  label,
  value,
  iconBg,
  iconColor,
}: {
  icon: React.ElementType
  label: string
  value: number
  iconBg: string
  iconColor: string
}) {
  return (
    <div className="bg-card border border-border rounded-xl p-5 flex items-start gap-4">
      <div className={`rounded-lg p-2.5 ${iconBg}`}>
        <Icon className={`size-5 ${iconColor}`} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-2xl font-bold tracking-tight">{value}</p>
        <p className="text-xs text-muted-foreground mt-0.5">{label}</p>
      </div>
    </div>
  )
}

function ProjectRowSkeleton() {
  return (
    <div className="flex items-center gap-3 py-2.5 px-1">
      <Skeleton className="h-2.5 w-2.5 rounded-full shrink-0" />
      <div className="flex-1 min-w-0 space-y-1">
        <Skeleton className="h-4 w-36" />
        <Skeleton className="h-3 w-20" />
      </div>
      <Skeleton className="h-5 w-14 rounded-md" />
    </div>
  )
}

function LogRowSkeleton() {
  return (
    <div className="flex items-start gap-3 py-2.5 px-1">
      <Skeleton className="h-4 w-16 shrink-0 mt-0.5" />
      <div className="flex-1 min-w-0 space-y-1">
        <Skeleton className="h-4 w-48" />
        <Skeleton className="h-3 w-24" />
      </div>
      <Skeleton className="h-5 w-12 rounded-md shrink-0" />
    </div>
  )
}

// ── Main Component ───────────────────────────────────────────────────────────

export default function DashboardPanel() {
  const { setActiveView, setActiveProjectId } = useStudioStore()

  const [projects, setProjects] = useState<Project[]>([])
  const [logs, setLogs] = useState<LogEntry[]>([])
  const [scenes, setScenes] = useState<Scene[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    async function fetchData() {
      try {
        const [projRes, logRes, sceneRes] = await Promise.all([
          fetch('/api/projects'),
          fetch('/api/logs?limit=10'),
          fetch('/api/scenes'),
        ])
        if (cancelled) return
        const projData = await projRes.json()
        const logData = await logRes.json()
        const sceneData = await sceneRes.json()
        setProjects(Array.isArray(projData) ? projData : projData?.data ?? [])
        setLogs(Array.isArray(logData) ? logData : logData?.data ?? [])
        setScenes(Array.isArray(sceneData) ? sceneData : sceneData?.data ?? [])
      } catch {
        // silently ignore — skeletons will be replaced by empty state
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    fetchData()
    return () => {
      cancelled = true
    }
  }, [])

  // ── Computed stats ─────────────────────────────────────────────────────────
  const totalProjects = projects.length
  const activeScenes = scenes.filter((s) => s.status !== 'archived').length
  const totalCharacters = projects.reduce(
    (sum, p) => sum + (p._count?.characters ?? 0),
    0
  )
  const totalAgents = projects.reduce(
    (sum, p) => sum + (p._count?.agents ?? 0),
    0
  )

  const recentProjects = [...projects]
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
    .slice(0, 5)

  const recentLogs = [...logs]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 10)

  // ── Handlers ───────────────────────────────────────────────────────────────
  function handleOpenProject(id: string) {
    setActiveProjectId(id)
    setActiveView('storyboard')
  }

  function handleQuickAction(view: string) {
    setActiveView(view as never)
  }

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <div className="space-y-6 p-1">
      {/* ── Stat Cards ──────────────────────────────────────────────────────── */}
      <section
        aria-label="Statistiques"
        className="grid grid-cols-2 lg:grid-cols-4 gap-4"
      >
        {loading ? (
          <>
            <StatCardSkeleton />
            <StatCardSkeleton />
            <StatCardSkeleton />
            <StatCardSkeleton />
          </>
        ) : (
          <>
            <StatCard
              icon={Film}
              label="Total Projets"
              value={totalProjects}
              iconBg="bg-amber-100 dark:bg-amber-900/30"
              iconColor="text-amber-600 dark:text-amber-400"
            />
            <StatCard
              icon={LayoutGrid}
              label="Scènes Actives"
              value={activeScenes}
              iconBg="bg-emerald-100 dark:bg-emerald-900/30"
              iconColor="text-emerald-600 dark:text-emerald-400"
            />
            <StatCard
              icon={Users}
              label="Personnages"
              value={totalCharacters}
              iconBg="bg-violet-100 dark:bg-violet-900/30"
              iconColor="text-violet-600 dark:text-violet-400"
            />
            <StatCard
              icon={Bot}
              label="Agents IA"
              value={totalAgents}
              iconBg="bg-cyan-100 dark:bg-cyan-900/30"
              iconColor="text-cyan-600 dark:text-cyan-400"
            />
          </>
        )}
      </section>

      {/* ── Middle: Recent Projects + Activity ──────────────────────────────── */}
      <section
        aria-label="Détails récents"
        className="grid grid-cols-1 lg:grid-cols-2 gap-4"
      >
        {/* Recent Projects */}
        <Card className="py-0 gap-0">
          <div className="flex items-center justify-between px-5 pt-5 pb-3">
            <div className="flex items-center gap-2">
              <Film className="size-4 text-muted-foreground" />
              <h2 className="text-sm font-semibold">Projets Récents</h2>
            </div>
            <Button
              variant="ghost"
              size="sm"
              className="text-xs gap-1 text-muted-foreground"
              onClick={() => setActiveView('projects')}
            >
              Voir tout <ArrowRight className="size-3" />
            </Button>
          </div>
          <CardContent className="px-2 pb-4">
            {loading ? (
              <div className="space-y-1">
                {Array.from({ length: 5 }).map((_, i) => (
                  <ProjectRowSkeleton key={i} />
                ))}
              </div>
            ) : recentProjects.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">
                Aucun projet pour le moment
              </p>
            ) : (
              <div className="space-y-0.5 max-h-96 overflow-y-auto">
                {recentProjects.map((project) => (
                  <button
                    key={project.id}
                    type="button"
                    onClick={() => handleOpenProject(project.id)}
                    className="flex items-center gap-3 w-full py-2.5 px-3 rounded-lg hover:bg-accent/50 transition-colors text-left group"
                  >
                    <span
                      className={`shrink-0 size-2.5 rounded-full ${statusColor(project.status)}`}
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate group-hover:text-foreground">
                        {project.name}
                      </p>
                    </div>
                    <Badge variant="outline" className="text-[10px] px-1.5 py-0 capitalize shrink-0">
                      {project.type}
                    </Badge>
                    <span className="text-xs text-muted-foreground shrink-0 tabular-nums">
                      {project._count?.scenes ?? 0} sc.
                    </span>
                    <ChevronRight className="size-3.5 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                  </button>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent Activity */}
        <Card className="py-0 gap-0">
          <div className="flex items-center justify-between px-5 pt-5 pb-3">
            <div className="flex items-center gap-2">
              <Activity className="size-4 text-muted-foreground" />
              <h2 className="text-sm font-semibold">Activité Récente</h2>
            </div>
            <Button
              variant="ghost"
              size="sm"
              className="text-xs gap-1 text-muted-foreground"
              onClick={() => setActiveView('logs')}
            >
              Voir tout <ArrowRight className="size-3" />
            </Button>
          </div>
          <CardContent className="px-2 pb-4">
            {loading ? (
              <div className="space-y-1">
                {Array.from({ length: 6 }).map((_, i) => (
                  <LogRowSkeleton key={i} />
                ))}
              </div>
            ) : recentLogs.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">
                Aucune activité récente
              </p>
            ) : (
              <div className="space-y-0.5 max-h-96 overflow-y-auto">
                {recentLogs.map((log) => (
                  <div
                    key={log.id}
                    className="flex items-start gap-3 py-2.5 px-3 rounded-lg hover:bg-accent/50 transition-colors"
                  >
                    <span className="text-[11px] text-muted-foreground shrink-0 mt-0.5 flex items-center gap-1 tabular-nums">
                      <Clock className="size-3" />
                      {relativeTime(log.createdAt)}
                    </span>
                    <p className="flex-1 text-sm truncate min-w-0">
                      {log.action}
                    </p>
                    {levelBadge(log.level)}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </section>

      {/* ── Quick Actions ───────────────────────────────────────────────────── */}
      <section aria-label="Actions rapides">
        <h2 className="text-sm font-semibold mb-3 flex items-center gap-2">
          <Clock className="size-4 text-muted-foreground" />
          Actions Rapides
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <Button
            variant="outline"
            className="h-auto py-4 px-4 flex-col gap-2 rounded-xl border-dashed hover:border-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/30 transition-colors"
            onClick={() => setActiveView('projects')}
          >
            <div className="rounded-lg bg-amber-100 dark:bg-amber-900/40 p-2">
              <Plus className="size-5 text-amber-600 dark:text-amber-400" />
            </div>
            <span className="text-xs font-medium">Nouveau Projet</span>
          </Button>

          <Button
            variant="outline"
            className="h-auto py-4 px-4 flex-col gap-2 rounded-xl border-dashed hover:border-cyan-400 hover:bg-cyan-50 dark:hover:bg-cyan-950/30 transition-colors"
            onClick={() => handleQuickAction('import-export')}
          >
            <div className="rounded-lg bg-cyan-100 dark:bg-cyan-900/40 p-2">
              <Upload className="size-5 text-cyan-600 dark:text-cyan-400" />
            </div>
            <span className="text-xs font-medium">Importer JSON</span>
          </Button>

          <Button
            variant="outline"
            className="h-auto py-4 px-4 flex-col gap-2 rounded-xl border-dashed hover:border-purple-400 hover:bg-purple-50 dark:hover:bg-purple-950/30 transition-colors"
            onClick={() => handleQuickAction('agents')}
          >
            <div className="rounded-lg bg-purple-100 dark:bg-purple-900/40 p-2">
              <Bot className="size-5 text-purple-600 dark:text-purple-400" />
            </div>
            <span className="text-xs font-medium">Générer Agent</span>
          </Button>

          <Button
            variant="outline"
            className="h-auto py-4 px-4 flex-col gap-2 rounded-xl border-dashed hover:border-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors"
            onClick={() => handleQuickAction('settings')}
          >
            <div className="rounded-lg bg-zinc-100 dark:bg-zinc-800 p-2">
              <Settings className="size-5 text-zinc-600 dark:text-zinc-400" />
            </div>
            <span className="text-xs font-medium">Paramètres</span>
          </Button>
        </div>
      </section>
    </div>
  )
}