'use client'

import { useState, useCallback, useRef, useEffect } from 'react'
import { useStudioStore, type Project } from '@/lib/store'
import { toast } from 'sonner'
import {
  Upload, Download, FileJson, FolderOpen, CheckCircle, XCircle,
  AlertTriangle, History, Package, ArrowRight, FolderSearch,
  ChevronDown, ChevronUp, Copy, RefreshCw
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Label } from '@/components/ui/label'
import { Card } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { Alert, AlertDescription } from '@/components/ui/alert'

const EXPORT_TYPES = [
  { key: 'full', label: 'Projet Complet' },
  { key: 'scenes', label: 'Scènes' },
  { key: 'characters', label: 'Personnages' },
  { key: 'locations', label: 'Lieux' },
  { key: 'props', label: 'Props' },
  { key: 'continuity', label: 'Continuité' },
  { key: 'agents', label: 'Agents' },
  { key: 'workflows', label: 'Workflows' },
]

interface ExportRecord { id: string; name: string; type: string; createdAt: string }

interface ImportResult {
  success: boolean
  message?: string
  error?: string
  details?: string
  projectId?: string
  projectName?: string
  detailsList?: { type: string; count: number; items?: string[] }[]
  totalEntities?: number
}

const TYPE_ICONS: Record<string, string> = {
  'Projet': '📁',
  'Personnages': '👤',
  'Lieux': '🏢',
  'Accessoires': '🎭',
  'Scènes': '🎞️',
  'Plans': '🎬',
  'Entrées Continuité': '📋',
  'Agents IA': '🤖',
  'Workflows n8n': '⚙️',
}

export default function ImportExportPanel() {
  const { activeProjectId, setActiveProjectId, setActiveView } = useStudioStore()
  const [projects, setProjects] = useState<Project[]>([])
  const [selectedProject, setSelectedProject] = useState('')
  const [exportTypes, setExportTypes] = useState<string[]>(['full'])
  const [importData, setImportData] = useState<any>(null)
  const [importPreview, setImportPreview] = useState<string>('')
  const [showPreview, setShowPreview] = useState(false)
  const [exports, setExports] = useState<ExportRecord[]>([])
  const [loading, setLoading] = useState(false)
  const [importResult, setImportResult] = useState<ImportResult | null>(null)
  const [showImportDetails, setShowImportDetails] = useState(false)
  const [dragOver, setDragOver] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  const fetchProjects = useCallback(async () => {
    try {
      const res = await fetch('/api/projects')
      if (res.ok) setProjects(await res.json())
    } catch { /* silent */ }
  }, [])

  const fetchExports = useCallback(async () => {
    try {
      const params = activeProjectId ? `?projectId=${activeProjectId}` : ''
      const res = await fetch(`/api/exports${params}`)
      if (res.ok) setExports(await res.json())
    } catch { /* silent */ }
  }, [activeProjectId])

  useEffect(() => { fetchProjects(); fetchExports() }, [fetchProjects, fetchExports])

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setImportResult(null) // clear previous result
    const reader = new FileReader()
    reader.onload = (ev) => {
      try {
        const data = JSON.parse(ev.target?.result as string)
        setImportData(data)
        setImportPreview(JSON.stringify(data, null, 2).substring(0, 3000))
        setShowPreview(true)
      } catch {
        toast.error('Fichier JSON invalide')
      }
    }
    reader.readAsText(file)
  }

  const handleImport = async () => {
    if (!importData) return
    setLoading(true)
    setImportResult(null)
    try {
      const res = await fetch('/api/import', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(importData),
      })
      const result = await res.json()
      if (res.ok) {
        setImportResult({
          success: true,
          message: result.message,
          projectId: result.projectId,
          projectName: result.projectName,
          detailsList: result.details,
          totalEntities: result.totalEntities,
        })
        toast.success(`Import réussi : ${result.message}`)
        setImportData(null); setImportPreview(''); setShowPreview(false)
        fetchProjects(); fetchExports()
      } else {
        setImportResult({
          success: false,
          error: result.error,
          details: result.details,
        })
        toast.error(`Erreur import : ${result.error || 'inconnue'}`)
      }
    } catch (err) {
      setImportResult({
        success: false,
        error: 'Erreur réseau — vérifiez que le serveur est accessible',
      })
      toast.error('Erreur réseau')
    }
    finally { setLoading(false) }
  }

  const goToProject = () => {
    if (importResult?.projectId) {
      setActiveProjectId(importResult.projectId)
      setActiveView('storyboard')
    }
  }

  const resetImport = () => {
    setImportResult(null)
    setImportData(null)
    setImportPreview('')
    setShowPreview(false)
    if (fileRef.current) fileRef.current.value = ''
  }

  const handleExport = async () => {
    if (!selectedProject) { toast.error('Sélectionnez un projet'); return }
    if (exportTypes.length === 0) { toast.error('Sélectionnez au moins un type'); return }
    setLoading(true)
    try {
      const exportData: any = { _exportVersion: '1.0', _exportDate: new Date().toISOString(), project: {} as any }

      const projRes = await fetch(`/api/projects/${selectedProject}`)
      if (projRes.ok) exportData.project = await projRes.json()

      const fetchAndAdd = async (endpoint: string, key: string) => {
        const res = await fetch(`${endpoint}?projectId=${selectedProject}`)
        if (res.ok) exportData[key] = await res.json()
      }

      const promises: Promise<void>[] = []
      if (exportTypes.includes('full') || exportTypes.includes('scenes')) promises.push(fetchAndAdd('/api/scenes', 'scenes'))
      if (exportTypes.includes('full') || exportTypes.includes('characters')) promises.push(fetchAndAdd('/api/characters', 'characters'))
      if (exportTypes.includes('full') || exportTypes.includes('locations')) promises.push(fetchAndAdd('/api/locations', 'locations'))
      if (exportTypes.includes('full') || exportTypes.includes('props')) promises.push(fetchAndAdd('/api/props', 'props'))
      if (exportTypes.includes('full') || exportTypes.includes('continuity')) promises.push(fetchAndAdd('/api/continuity', 'continuity'))
      if (exportTypes.includes('full') || exportTypes.includes('agents')) promises.push(fetchAndAdd('/api/agents', 'agents'))
      if (exportTypes.includes('full') || exportTypes.includes('workflows')) promises.push(fetchAndAdd('/api/workflows', 'workflows'))

      await Promise.all(promises)

      const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `ai-cinema-studio-export-${Date.now()}.json`
      a.click()
      URL.revokeObjectURL(url)

      await fetch('/api/exports', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectId: selectedProject, name: `Export ${new Date().toLocaleDateString('fr-FR')}`, type: exportTypes.join(','), format: 'json', data: '{}' }),
      })

      toast.success('Export téléchargé')
      fetchExports()
    } catch { toast.error('Erreur export') }
    finally { setLoading(false) }
  }

  const toggleType = (key: string) => {
    setExportTypes(prev => {
      if (key === 'full') return ['full']
      const next = prev.filter(t => t !== 'full' && t !== key)
      if (prev.includes(key)) return next.length > 0 ? next : ['full']
      return [...prev.filter(t => t !== 'full'), key]
    })
  }

  return (
    <div className="space-y-6">
      {/* ============ IMPORT RESULT BANNER ============ */}
      {importResult && (
        <Card className={`p-0 overflow-hidden border-2 ${importResult.success ? 'border-emerald-500/50' : 'border-red-500/50'}`}>
          {/* Success header */}
          {importResult.success ? (
            <>
              <div className="bg-emerald-500/10 px-5 py-4 flex items-center gap-3">
                <div className="size-10 rounded-full bg-emerald-500/20 flex items-center justify-center shrink-0">
                  <CheckCircle className="size-5 text-emerald-400" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-emerald-300 text-sm">
                    Import réussi !
                  </p>
                  <p className="text-sm text-emerald-200/70 mt-0.5">
                    {importResult.message}
                  </p>
                </div>
                <Badge className="bg-emerald-500/20 text-emerald-300 border-emerald-500/30 shrink-0">
                  {importResult.totalEntities} éléments
                </Badge>
              </div>

              {/* Details */}
              {importResult.detailsList && importResult.detailsList.length > 0 && (
                <div className="px-5 py-3 border-t border-emerald-500/20">
                  <button
                    onClick={() => setShowImportDetails(!showImportDetails)}
                    className="flex items-center gap-2 text-xs text-emerald-300/70 hover:text-emerald-300 transition-colors w-full"
                  >
                    {showImportDetails ? <ChevronUp className="size-3.5" /> : <ChevronDown className="size-3.5" />}
                    Détails de l&apos;import
                  </button>
                  {showImportDetails && (
                    <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {importResult.detailsList.map((d, i) => (
                        <div
                          key={i}
                          className="flex items-start gap-2.5 bg-emerald-500/5 rounded-lg px-3 py-2.5"
                        >
                          <span className="text-base shrink-0">{TYPE_ICONS[d.type] || '📄'}</span>
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-emerald-200">
                              {d.type} <span className="text-emerald-400/60 font-normal">({d.count})</span>
                            </p>
                            {d.items && d.items.length > 0 && (
                              <p className="text-xs text-emerald-300/50 mt-0.5 truncate">
                                {d.items.join(' · ')}{d.count > d.items.length ? ` +${d.count - d.items.length} autres` : ''}
                              </p>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Actions */}
              <div className="px-5 py-3 border-t border-emerald-500/20 bg-emerald-500/5 flex items-center gap-3 flex-wrap">
                <Button
                  size="sm"
                  onClick={goToProject}
                  className="bg-emerald-600 hover:bg-emerald-500 text-white gap-1.5"
                >
                  <FolderSearch className="size-3.5" />
                  Ouvrir le projet
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={resetImport}
                  className="gap-1.5"
                >
                  <RefreshCw className="size-3.5" />
                  Nouvel import
                </Button>
                <div className="flex-1" />
                <p className="text-[10px] text-muted-foreground/60">
                  Le projet est aussi visible dans <span className="text-muted-foreground/80">Projets</span> et <span className="text-muted-foreground/80">Dashboard</span>
                </p>
              </div>
            </>
          ) : (
            /* Error state */
            <div className="bg-red-500/10 px-5 py-4 flex items-start gap-3">
              <div className="size-10 rounded-full bg-red-500/20 flex items-center justify-center shrink-0 mt-0.5">
                <XCircle className="size-5 text-red-400" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-red-300 text-sm">Échec de l&apos;import</p>
                <p className="text-sm text-red-200/70 mt-1">{importResult.error}</p>
                {importResult.details && (
                  <p className="text-xs text-red-300/50 mt-1 font-mono bg-red-500/5 rounded px-2 py-1.5 overflow-x-auto">
                    {importResult.details}
                  </p>
                )}
              </div>
              <Button size="sm" variant="outline" onClick={resetImport} className="shrink-0 gap-1.5">
                <RefreshCw className="size-3.5" /> Réessayer
              </Button>
            </div>
          )}
        </Card>
      )}

      {/* ============ MAIN GRID ============ */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Import Section */}
        <Card className="p-6 border border-border space-y-4">
          <div className="flex items-center gap-2">
            <Upload className="size-5 text-cyan-400" />
            <h3 className="text-lg font-semibold">Importer</h3>
          </div>
          <Separator />

          {/* How it works */}
          <div className="bg-cyan-500/5 border border-cyan-500/20 rounded-lg px-4 py-3 space-y-2">
            <p className="text-xs font-semibold text-cyan-300">Comment ça marche ?</p>
            <ol className="text-xs text-cyan-200/60 space-y-1 list-decimal list-inside">
              <li>Glissez ou sélectionnez un fichier JSON exporté depuis le studio</li>
              <li>Vérifiez l&apos;aperçu du contenu</li>
              <li>Cliquez &quot;Valider l&apos;import&quot; — un <strong className="text-cyan-200/80">nouveau projet</strong> sera créé</li>
              <li>Après l&apos;import, cliquez &quot;Ouvrir le projet&quot; pour le voir dans le Storyboard</li>
            </ol>
          </div>

          {/* Drop zone */}
          <div
            className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all ${
              dragOver
                ? 'border-cyan-400 bg-cyan-500/10 scale-[1.01]'
                : 'border-border hover:border-primary/50'
            }`}
            onClick={() => fileRef.current?.click()}
            onDragOver={e => { e.preventDefault(); setDragOver(true) }}
            onDragLeave={() => setDragOver(false)}
            onDrop={e => {
              e.preventDefault(); setDragOver(false)
              const file = e.dataTransfer.files[0]
              if (file && file.name.endsWith('.json')) {
                const dt = new DataTransfer(); dt.items.add(file)
                if (fileRef.current) fileRef.current.files = dt.files
                fileRef.current?.dispatchEvent(new Event('change'))
              } else {
                toast.error('Seuls les fichiers .json sont acceptés')
              }
            }}
          >
            <FileJson className={`size-8 mx-auto mb-2 transition-colors ${dragOver ? 'text-cyan-400' : 'text-muted-foreground'}`} />
            <p className="text-sm text-muted-foreground">
              Glissez un fichier JSON ici ou cliquez pour sélectionner
            </p>
            <p className="text-[10px] text-muted-foreground/50 mt-1">
              Format accepté : export AI Cinema Studio (.json)
            </p>
            <input ref={fileRef} type="file" accept=".json" className="hidden" onChange={handleFileSelect} />
          </div>

          {showPreview && importData && (
            <div className="space-y-3">
              {/* File info bar */}
              <div className="flex items-center gap-2 flex-wrap">
                <Label className="text-xs text-emerald-400 flex items-center gap-1.5">
                  <CheckCircle className="size-3.5" /> JSON valide
                </Label>
                {importData.name && (
                  <Badge variant="secondary" className="text-[10px]">
                    Projet : {importData.name}
                  </Badge>
                )}
                {importData._exportVersion && (
                  <Badge variant="outline" className="text-[10px]">
                    Export v{importData._exportVersion}
                  </Badge>
                )}
              </div>

              {/* Content summary */}
              <div className="grid grid-cols-3 gap-2 text-center">
                {[
                  { key: 'scenes', label: 'Scènes', icon: '🎞️' },
                  { key: 'characters', label: 'Personnages', icon: '👤' },
                  { key: 'locations', label: 'Lieux', icon: '🏢' },
                ].map(item => {
                  const arr = importData[item.key] || (importData.project?.[item.key]) || []
                  return (
                    <div key={item.key} className="bg-card rounded-lg px-3 py-2">
                      <span className="text-sm">{item.icon}</span>
                      <p className="text-lg font-bold mt-0.5">{Array.isArray(arr) ? arr.length : 0}</p>
                      <p className="text-[10px] text-muted-foreground">{item.label}</p>
                    </div>
                  )
                })}
              </div>

              {/* Preview toggle */}
              <button
                onClick={() => setShowPreview(!showPreview)}
                className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
              >
                {showPreview ? <ChevronUp className="size-3.5" /> : <ChevronDown className="size-3.5" />}
                Aperçu JSON brut
              </button>
              {showPreview && (
                <ScrollArea className="h-40 w-full rounded-lg bg-black/50 p-3">
                  <pre className="text-xs font-mono text-muted-foreground whitespace-pre-wrap">{importPreview}</pre>
                </ScrollArea>
              )}

              <Alert>
                <AlertTriangle className="size-4" />
                <AlertDescription className="text-xs">
                  L&apos;import créera un <strong>nouveau projet</strong> avec toutes les données incluses.
                  Les projets existants ne seront pas modifiés.
                </AlertDescription>
              </Alert>

              <Button onClick={handleImport} disabled={loading} className="w-full bg-cyan-600 hover:bg-cyan-500 gap-1.5">
                {loading ? (
                  <><RefreshCw className="size-4 animate-spin" /> Import en cours...</>
                ) : (
                  <><Upload className="size-4" /> Valider l&apos;import</>
                )}
              </Button>
            </div>
          )}
        </Card>

        {/* Export Section */}
        <Card className="p-6 border border-border space-y-4">
          <div className="flex items-center gap-2">
            <Download className="size-5 text-amber-400" />
            <h3 className="text-lg font-semibold">Exporter</h3>
          </div>
          <Separator />

          <div className="space-y-3">
            <Label>Projet</Label>
            <Select value={selectedProject} onValueChange={setSelectedProject}>
              <SelectTrigger><SelectValue placeholder="Sélectionnez un projet" /></SelectTrigger>
              <SelectContent>
                {projects.map(p => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Données à exporter</Label>
            <div className="grid grid-cols-2 gap-2">
              {EXPORT_TYPES.map(t => (
                <label key={t.key} className="flex items-center gap-2 p-2 rounded-lg hover:bg-card cursor-pointer">
                  <Checkbox checked={exportTypes.includes(t.key)} onCheckedChange={() => toggleType(t.key)} />
                  <span className="text-sm">{t.label}</span>
                </label>
              ))}
            </div>
          </div>

          <Button onClick={handleExport} disabled={loading || !selectedProject} className="w-full bg-gradient-to-r from-amber-500 to-amber-600 gap-1.5">
            <Download className="size-4" /> Exporter en JSON
          </Button>

          {/* Export History */}
          {exports.length > 0 && (
            <div className="mt-6 space-y-2">
              <Label className="text-xs text-muted-foreground flex items-center gap-1.5">
                <History className="size-3" /> Historique des exports
              </Label>
              <ScrollArea className="max-h-40">
                <div className="space-y-1">
                  {exports.slice(0, 10).map(exp => (
                    <div key={exp.id} className="flex items-center gap-2 text-xs p-2 rounded bg-card">
                      <Package className="size-3 text-amber-400" />
                      <span className="flex-1 truncate">{exp.name}</span>
                      <Badge variant="secondary" className="text-[10px]">{exp.type}</Badge>
                      <span className="text-muted-foreground">{new Date(exp.createdAt).toLocaleDateString('fr-FR')}</span>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </div>
          )}
        </Card>
      </div>
    </div>
  )
}