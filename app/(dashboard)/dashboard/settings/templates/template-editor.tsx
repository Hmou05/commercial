"use client"

import { useEffect, useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import {
  GripVertical,
  Plus,
  Save,
  Settings2,
  Trash2,
} from "lucide-react"
import {
  PRINT_FONT_STACKS,
  blocksForDocType,
  defaultTemplateSpec,
  docTypeLabel,
  getBlockDef,
  minimalTemplateSpec,
  DOC_TYPES,
  type BlockId,
  type BlockField,
  type DocType,
  type TemplateSpec,
} from "@/lib/document-templates"
import { samplePrintData } from "@/lib/sample-document-data"
import { blockRegistry } from "@/components/documents/print-blocks/registry"
import { saveTemplate } from "./actions"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

export interface EditorTemplate {
  id: string | null
  name: string
  documentType: DocType
  isDefault: boolean
  spec: TemplateSpec
  /** New templates can switch their starting preset. */
  isNew: boolean
}

type DragSource = { kind: "canvas"; index: number } | { kind: "library"; blockId: BlockId }

function coerceNumber(value: unknown, fallback = 0): number {
  const parsed = typeof value === "number" ? value : Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

export function TemplateEditor({ template, onBack }: { template: EditorTemplate; onBack: () => void }) {
  const router = useRouter()
  const [name, setName] = useState(template.name)
  const [documentType, setDocumentType] = useState<DocType>(template.documentType)
  const [isDefault, setIsDefault] = useState(template.isDefault)
  const [spec, setSpec] = useState<TemplateSpec>(() => ({
    blocks: template.spec.blocks.map((b) => ({ ...b, options: { ...b.options } })),
    theme: { ...template.spec.theme },
  }))
  const [selected, setSelected] = useState<number | null>(null)
  const [drag, setDrag] = useState<DragSource | null>(null)
  const [saving, setSaving] = useState(false)
  const [preset, setPreset] = useState<"classic" | "minimal">("classic")
  const isNew = template.isNew && template.id === null

  const blocksAvailable = useMemo(() => blocksForDocType(documentType), [documentType])
  // The preview shows the signed-in user's company identity (logo, name,
  // legal fields) fetched from the system settings, over sample documents.
  const [companySettings, setCompanySettings] = useState<unknown>(null)
  useEffect(() => {
    let cancelled = false
    fetch("/api/settings?category=company")
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (!cancelled && json?.data) setCompanySettings(json.data)
      })
      .catch(() => undefined)
    return () => {
      cancelled = true
    }
  }, [])
  const data = useMemo(() => samplePrintData(documentType, companySettings), [documentType, companySettings])
  const selectedDef = selected !== null ? blocksAvailable.find((b) => b.id === spec.blocks[selected]?.id) : undefined

  /* -------------------- spec mutations -------------------- */

  const setBlockOption = (index: number, key: string, value: unknown) => {
    setSpec((current) => {
      const blocks = [...current.blocks]
      blocks[index] = { ...blocks[index], options: { ...blocks[index].options, [key]: value } }
      return { ...current, blocks }
    })
  }

  const setTheme = (patch: Partial<TemplateSpec["theme"]>) => {
    setSpec((current) => ({ ...current, theme: { ...current.theme, ...patch } }))
  }

  const removeBlock = (index: number) => {
    setSpec((current) => ({ ...current, blocks: current.blocks.filter((_, i) => i !== index) }))
    if (selected === index) setSelected(null)
    else if (selected !== null && selected > index) setSelected(selected - 1)
  }

  const applyDocumentType = (next: DocType) => {
    setDocumentType(next)
    setSelected(null)
    setSpec((current) => ({
      ...current,
      // Drop blocks that do not apply to the chosen document type.
      blocks: current.blocks.filter((b) => blocksForDocType(next).some((d) => d.id === b.id)),
    }))
  }

  const reseedPreset = (preset: "classic" | "minimal") => {
    const seeded = preset === "classic" ? defaultTemplateSpec(documentType) : minimalTemplateSpec(documentType)
    setSpec(seeded)
    setSelected(null)
  }

  /* -------------------- drag & drop -------------------- */

  const handleDrop = (atIndex: number) => {
    if (!drag) return
    setSpec((current) => {
      const blocks = [...current.blocks]
      if (drag.kind === "canvas") {
        const [moved] = blocks.splice(drag.index, 1)
        const target = atIndex > drag.index ? atIndex - 1 : atIndex
        blocks.splice(target, 0, moved)
        if (selected === drag.index) setSelected(target)
      } else {
        blocks.splice(atIndex, 0, { id: drag.blockId, options: { ...getBlockDef(drag.blockId)!.defaultOptions } })
      }
      return { ...current, blocks }
    })
    setDrag(null)
  }

  /* -------------------- save -------------------- */

  const handleSave = async () => {
    if (!name.trim()) {
      toast.error("Donnez un nom au modèle.")
      return
    }
    if (spec.blocks.length === 0) {
      toast.error("Ajoutez au moins un bloc.")
      return
    }

    setSaving(true)
    const payload = {
      id: template.id,
      name: name.trim(),
      documentType,
      isDefault,
      spec: {
        theme: {
          accent: (spec.theme.accent || "#000000").toLowerCase(),
          header: (spec.theme.header || "#21374A").toLowerCase(),
          font: spec.theme.font,
          marginMm: Math.min(60, Math.max(0, coerceNumber(spec.theme.marginMm))),
        },
        blocks: spec.blocks.map((block) => ({
          id: block.id,
          options: Object.fromEntries(
            Object.entries(block.options).map(([key, raw]) => {
              const field = blocksAvailable
                .find((d) => d.id === block.id)
                ?.fields.find((f) => f.key === key)
              return field?.type === "number" ? [key, coerceNumber(raw)] : [key, raw]
            }),
          ),
        })),
      },
    }

    const res = await saveTemplate(payload)
    if (res.success) {
      toast.success("Modèle enregistré")
      router.refresh()
      onBack()
    } else {
      toast.error(res.error ?? "Échec de l'enregistrement")
      setSaving(false)
    }
  }

  /* -------------------- render -------------------- */

  const previewShellStyle = {
    fontFamily: PRINT_FONT_STACKS[spec.theme.font],
    width: "210mm",
    padding: `5mm ${Math.min(60, Math.max(0, coerceNumber(spec.theme.marginMm)))}mm`,
  }

  return (
    <div className="flex flex-col h-[calc(100vh-10rem)]">
      {/* Topbar */}
      <div className="flex flex-wrap justify-between items-center gap-2 mb-4 bg-card p-4 rounded-xl border">
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="ghost" onClick={onBack}>
            ← Retour
          </Button>
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Nom du modèle"
            className="w-56 font-semibold"
          />
          <Select value={documentType} onValueChange={(v) => applyDocumentType(v as DocType)}>
            <SelectTrigger className="w-[190px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {DOC_TYPES.map((t) => (
                <SelectItem key={t} value={t}>
                  {docTypeLabel(t)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <div className="flex items-center gap-2 px-2">
            <Switch id="tpl-default" checked={isDefault} onCheckedChange={setIsDefault} />
            <Label htmlFor="tpl-default" className="text-sm cursor-pointer">
              Modèle par défaut
            </Label>
          </div>
          {isNew && (
            <Select value={preset} onValueChange={(v) => { setPreset(v as "classic" | "minimal"); reseedPreset(v as "classic" | "minimal") }}>
              <SelectTrigger className="w-[160px]" title="Réinitialiser la mise en page">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="classic">Design classique</SelectItem>
                <SelectItem value="minimal">Design minimal</SelectItem>
              </SelectContent>
            </Select>
          )}
        </div>
        <Button onClick={handleSave} disabled={saving}>
          <Save className="h-4 w-4 mr-2" />
          Enregistrer
        </Button>
      </div>

      {/* Workarea */}
      <div className="flex flex-1 gap-6 overflow-hidden">
        {/* Library */}
        <aside className="w-72 shrink-0 bg-card rounded-xl border p-4 flex flex-col h-full overflow-y-auto">
          <h4 className="font-semibold text-sm mb-1 flex items-center leading-none">
            <Settings2 className="h-4 w-4 mr-2" /> Bibliothèque de blocs
          </h4>
          <p className="text-xs text-muted-foreground mb-4">
            Glissez un bloc dans l&apos;aperçu, ou cliquez pour l&apos;ajouter.
          </p>
          <div className="space-y-3">
            {blocksAvailable.map((block) => (
              <button
                key={block.id}
                type="button"
                draggable
                onDragStart={() => setDrag({ kind: "library", blockId: block.id })}
                onDragEnd={() => setDrag(null)}
                onClick={() => setSpec((current) => ({ ...current, blocks: [...current.blocks, { id: block.id, options: { ...block.defaultOptions } }] }))}
                className="bg-background border p-3 rounded-lg text-left shadow-sm cursor-grab active:cursor-grabbing hover:border-primary/50 w-full"
              >
                <div className="font-semibold text-sm flex items-center">
                  {block.title}
                  <Plus className="h-3.5 w-3.5 ml-auto text-muted-foreground" />
                </div>
                <div className="text-[11px] text-muted-foreground mt-1">{block.desc}</div>
              </button>
            ))}
          </div>
        </aside>

        {/* Live preview */}
        <div className="flex-1 bg-muted rounded-xl border p-8 overflow-auto flex justify-center">
          <div
            className="bg-white text-black flex flex-col shadow-xl border min-h-[297mm] h-fit"
            style={previewShellStyle}
          >
            {spec.blocks.length === 0 && (
              <div className="flex-1 flex flex-col items-center justify-center text-muted-foreground py-24">
                <p className="text-sm">Glissez des blocs pour composer la mise en page.</p>
              </div>
            )}
            {spec.blocks.map((block, index) => {
              const Renderer = blockRegistry[block.id as keyof typeof blockRegistry]
              return (
                <div
                  key={`${block.id}-${index}`}
                  draggable
                  onDragStart={() => setDrag({ kind: "canvas", index })}
                  onDragEnd={() => setDrag(null)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault()
                    handleDrop(index)
                  }}
                  onClick={() => setSelected(index)}
                  className={`relative cursor-grab active:cursor-grabbing m-1 p-1 ${
                    selected === index
                      ? "outline-2 outline-primary outline-dashed"
                      : "outline-1 outline-transparent outline-dashed hover:outline-slate-300"
                  }`}
                >
                  <div
                    className={`absolute -left-3 -top-0 z-10 flex gap-1 opacity-0 transition-opacity ${
                      selected === index ? "opacity-100" : "hover:opacity-100"
                    } group`}
                  >
                    <div className="bg-primary text-primary-foreground p-1 rounded-sm cursor-grab shadow">
                      <GripVertical className="h-4 w-4" />
                    </div>
                    <div
                      className="bg-destructive text-destructive-foreground p-1 rounded-sm cursor-pointer shadow"
                      onClick={(e) => {
                        e.stopPropagation()
                        removeBlock(index)
                      }}
                    >
                      <Trash2 className="h-4 w-4" />
                    </div>
                  </div>

                  {/* Drop hint line */}
                  {drag?.kind === "canvas" && drag.index !== index && (
                    <div className="absolute top-0 left-0 right-0 h-1 bg-primary/60 rounded -mb-1" />
                  )}

                  {Renderer ? <Renderer data={data} theme={spec.theme} options={block.options} /> : null}
                </div>
              )
            })}
          </div>
        </div>

        {/* Options panel */}
        <aside className="w-80 shrink-0 bg-card rounded-xl border p-4 h-full overflow-y-auto">
          {!selectedDef && (
            <p className="text-sm text-muted-foreground">
              Sélectionnez un bloc dans l&apos;aperçu pour régler ses options.
            </p>
          )}
          {selectedDef && (
            <BlockOptions
              fields={selectedDef.fields}
              options={spec.blocks[selected!]?.options ?? {}}
              onChange={(key, value) => setBlockOption(selected!, key, value)}
              title={selectedDef.title}
            />
          )}
        </aside>
      </div>

      {/* Theme panel */}
      <div className="bg-card border rounded-xl p-4 mt-4">
        <h4 className="font-semibold text-sm mb-3">Thème</h4>
        <div className="flex flex-wrap items-end gap-6">
          <div className="space-y-1">
            <Label htmlFor="tpl-accent" className="text-xs text-muted-foreground">
              Couleur d&apos;accentuation
            </Label>
            <div className="flex gap-2">
              <Input
                id="tpl-accent"
                type="color"
                value={spec.theme.accent}
                onChange={(e) => setTheme({ accent: e.target.value })}
                className="h-9 w-12 p-1"
              />
              <Input
                value={spec.theme.accent}
                onChange={(e) => setTheme({ accent: e.target.value })}
                className="h-9 w-32 font-mono uppercase"
                placeholder="#20603A"
              />
            </div>
          </div>
          <div className="space-y-1">
            <Label htmlFor="tpl-header" className="text-xs text-muted-foreground">
              Couleur structurante (titres, pied)
            </Label>
            <div className="flex gap-2">
              <Input
                id="tpl-header"
                type="color"
                value={spec.theme.header || "#21374A"}
                onChange={(e) => setTheme({ header: e.target.value })}
                className="h-9 w-12 p-1"
              />
              <Input
                value={spec.theme.header || ""}
                onChange={(e) => setTheme({ header: e.target.value })}
                className="h-9 w-32 font-mono uppercase"
                placeholder="#21374A"
              />
            </div>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Police</Label>
            <Select value={spec.theme.font} onValueChange={(v) => setTheme({ font: v as TemplateSpec["theme"]["font"] })}>
              <SelectTrigger className="w-40 h-9">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="serif">Serif</SelectItem>
                <SelectItem value="sans">Roboto</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Marge (mm)</Label>
            <Input
              type="number"
              min={0}
              max={60}
              value={String(coerceNumber(spec.theme.marginMm))}
              onChange={(e) => setTheme({ marginMm: coerceNumber(e.target.value) })}
              className="h-9 w-24"
            />
          </div>
        </div>
      </div>
    </div>
  )
}

/** Options form for the selected block, driven by the block registry. */
function BlockOptions({
  fields,
  options,
  onChange,
  title,
}: {
  fields: BlockField[]
  options: Record<string, unknown>
  onChange: (key: string, value: unknown) => void
  title: string
}) {
  return (
    <div className="space-y-4">
      <h4 className="font-semibold text-sm">{title}</h4>
      {fields.length === 0 && <p className="text-xs text-muted-foreground">Ce bloc n&apos;a pas d&apos;option.</p>}
      {fields.map((field) => {
        const id = `opt-${field.key}`
        if (field.type === "boolean") {
          return (
            <div key={field.key} className="flex items-center justify-between gap-2">
              <Label htmlFor={id} className="text-sm">
                {field.label}
              </Label>
              <Switch id={id} checked={Boolean(options[field.key])} onCheckedChange={(v) => onChange(field.key, v)} />
            </div>
          )
        }
        if (field.type === "select") {
          return (
            <div key={field.key} className="space-y-1">
              <Label htmlFor={id} className="text-xs text-muted-foreground">
                {field.label}
              </Label>
              <Select value={String(options[field.key] ?? "")} onValueChange={(v) => onChange(field.key, v)}>
                <SelectTrigger id={id} className="h-9">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(field.choices ?? []).map((choice) => (
                    <SelectItem key={choice.value} value={choice.value}>
                      {choice.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )
        }
        if (field.type === "number") {
          return (
            <div key={field.key} className="space-y-1">
              <Label htmlFor={id} className="text-xs text-muted-foreground">
                {field.label}
              </Label>
              <Input
                id={id}
                type="number"
                min={0}
                value={String(typeof options[field.key] === "number" ? options[field.key] : "")}
                onChange={(e) => onChange(field.key, e.target.value === "" ? 0 : Number(e.target.value))}
                className="h-9"
              />
            </div>
          )
        }
        return (
          <div key={field.key} className="space-y-1">
            <Label htmlFor={id} className="text-xs text-muted-foreground">
              {field.label}
            </Label>
            <Input
              id={id}
              value={String(options[field.key] ?? "")}
              placeholder={field.placeholder}
              onChange={(e) => onChange(field.key, e.target.value)}
              className="h-9"
            />
          </div>
        )
      })}
    </div>
  )
}
