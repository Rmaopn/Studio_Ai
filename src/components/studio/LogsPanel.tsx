'use client'

import { useState, useEffect, useCallback } from 'react'
import { toast } from 'sonner'
import {
  ScrollText, Trash2, Filter, Clock, AlertCircle, Info, AlertTriangle, Bug, RefreshCw, ChevronDown, ChevronRight
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Label } from '@/components/ui/label'
import { Card } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog'

interface LogEntry { id: string; action: string; category: string; level: string; message: string; metadata: string; createdAt: string }

const LEVEL_COLORS: Record<string, string> = {
  info: 'bg-cyan-500/20 text-cyan-400', warn: 'bg-amber-500/20 text-amber-400',
  error: 'bg-red-500/20 text-red-400', debug: 'bg-zinc-500/20 text-zinc-400',
}
const CATEGORY_LABELS: Record<string, string> = {
  system: 'Système', user: 'Utilisateur', api: 'API', import: 'Import', export: 'Export', agent: 'Agent',
}

function relativeTime(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return "à l'instant"
  if (mins < 60) return `il y a ${mins}min`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `il y a ${hours}h`
  const days = Math.floor(hours / 24)
  return `il y a ${days}j`
}

const LEVEL_ICONS: Record<string, any> = { info: Info, warn: AlertTriangle, error: AlertCircle, debug: Bug }

export default function LogsPanel() {
  const [logs, setLogs] = useState<LogEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [category, setCategory] = useState('all')
  const [level, setLevel] = useState('all')
  const [limit, setLimit] = useState('50')
  const [expanded, setExpanded] = useState<Set<string>>(new Set())

  const fetchLogs = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (category !== 'all') params.set('category', category)
      if (level !== 'all') params.set('level', level)
      params.set('limit', limit)
      const res = await fetch(`/api/logs?${params}`)
      if (res.ok) setLogs(await res.json())
    } catch { /* silent */ }
    finally { setLoading(false) }
  }, [category, level, limit])

  useEffect(() => { fetchLogs() }, [fetchLogs])

  // Auto-refresh every 30s
  useEffect(() => {
    const interval = setInterval(fetchLogs, 30000)
    return () => clearInterval(interval)
  }, [fetchLogs])

  const toggleExpand = (id: string) => {
    const next = new Set(expanded)
    if (next.has(id)) { next.delete(id) } else { next.add(id) }
    setExpanded(next)
  }

  const clearLogs = () => toast.info('Les logs sont en lecture seule dans cette version')

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="text-2xl font-bold flex items-center gap-2">
          <ScrollText className="size-6" /> Journal d&apos;Activité
        </h2>
        <div className="flex items-center gap-1 ml-auto">
          <Button variant="ghost" size="sm" onClick={fetchLogs}><RefreshCw className="size-3.5 mr-1" /> Rafraîchir</Button>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="ghost" size="sm" className="text-destructive"><Trash2 className="size-3.5 mr-1" /> Vider</Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Vider les logs ?</AlertDialogTitle>
                <AlertDialogDescription>Les logs sont stockés en base de données. Cette action supprimera tout l&apos;historique.</AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Annuler</AlertDialogCancel>
                <AlertDialogAction onClick={clearLogs}>Confirmer</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2 p-3 bg-card rounded-xl border border-border">
        <Filter className="size-3.5 text-muted-foreground" />
        <Select value={category} onValueChange={setCategory}>
          <SelectTrigger className="w-[130px] h-8 text-xs"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Toutes catégories</SelectItem>
            {Object.entries(CATEGORY_LABELS).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={level} onValueChange={setLevel}>
          <SelectTrigger className="w-[110px] h-8 text-xs"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tous niveaux</SelectItem>
            <SelectItem value="info">Info</SelectItem>
            <SelectItem value="warn">Warning</SelectItem>
            <SelectItem value="error">Error</SelectItem>
            <SelectItem value="debug">Debug</SelectItem>
          </SelectContent>
        </Select>
        <Select value={limit} onValueChange={setLimit}>
          <SelectTrigger className="w-[80px] h-8 text-xs"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="25">25</SelectItem>
            <SelectItem value="50">50</SelectItem>
            <SelectItem value="100">100</SelectItem>
          </SelectContent>
        </Select>
        <Badge variant="secondary" className="text-[10px] ml-auto">{logs.length} entrée(s)</Badge>
      </div>

      {/* Log entries */}
      <ScrollArea className="max-h-[65vh]">
        <div className="space-y-1">
          {loading ? (
            <div className="flex items-center justify-center py-12 text-muted-foreground text-sm">Chargement des logs...</div>
          ) : logs.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
              <ScrollText className="size-8 opacity-30 mb-2" />
              <p className="text-sm">Aucun log pour cette sélection</p>
            </div>
          ) : (
            logs.map(log => {
              const Icon = LEVEL_ICONS[log.level] || Info
              const hasMetadata = log.metadata && log.metadata !== '{}'
              return (
                <Collapsible key={log.id} open={expanded.has(log.id)} onOpenChange={() => toggleExpand(log.id)}>
                  <CollapsibleTrigger className="w-full">
                    <div className="flex items-center gap-3 px-4 py-2.5 rounded-lg hover:bg-card transition-colors">
                      {expanded.has(log.id) ? <ChevronDown className="size-3.5 text-muted-foreground" /> : <ChevronRight className="size-3.5 text-muted-foreground" />}
                      <Icon className="size-3.5 shrink-0" />
                      <Badge className={cn('text-[10px] shrink-0', LEVEL_COLORS[log.level])}>{log.level}</Badge>
                      <Badge variant="outline" className="text-[10px] shrink-0">{CATEGORY_LABELS[log.category] || log.category}</Badge>
                      <span className="text-sm font-medium truncate flex-1 text-left">{log.action}</span>
                      <span className="text-[10px] text-muted-foreground shrink-0 flex items-center gap-1">
                        <Clock className="size-3" /> {relativeTime(log.createdAt)}
                      </span>
                    </div>
                  </CollapsibleTrigger>
                  <CollapsibleContent>
                    <div className="ml-10 mr-4 mb-2 p-3 bg-card/50 rounded-lg border border-border space-y-2">
                      {log.message && <p className="text-sm text-muted-foreground">{log.message}</p>}
                      {hasMetadata && (
                        <pre className="text-xs font-mono text-muted-foreground/70 bg-black/30 p-2 rounded overflow-x-auto">
                          {JSON.stringify(JSON.parse(log.metadata), null, 2)}
                        </pre>
                      )}
                    </div>
                  </CollapsibleContent>
                </Collapsible>
              )
            })
          )}
        </div>
      </ScrollArea>
    </div>
  )
}

function cn(...classes: (string | boolean | undefined)[]) {
  return classes.filter(Boolean).join(' ')
}