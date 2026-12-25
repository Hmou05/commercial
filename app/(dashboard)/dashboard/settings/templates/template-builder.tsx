"use client"

import { useState } from "react"
import { toast } from "sonner"
import { LayoutTemplate, Plus, Pencil, Copy, Trash2 } from "lucide-react"
import {
  DOC_TYPES,
  defaultTemplateSpec,
  docTypeLabel,
  minimalTemplateSpec,
  parseTemplateSpec,
  type DocType,
  type TemplateSpec,
} from "@/lib/document-templates"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { deleteTemplate } from "./actions"
import { TemplateEditor, type EditorTemplate } from "./template-editor"

export interface TemplateListItem {
  id: string
  name: string
  documentType: string
  contentHtml: string | null
  isDefault: boolean | null
  createdAt: string | null
}

/** Legacy prototype values (invoice/quote/delivery_note) → current ids. */
function normalizeDocType(value: string): DocType {
  if (DOC_TYPES.includes(value as DocType)) return value as DocType
  const legacy: Record<string, DocType> = {
    invoice: "sales_invoice",
    quote: "sales_quote",
    delivery_note: "sales_delivery_note",
  }
  return legacy[value] ?? "sales_invoice"
}

/** Parses stored content; broken rows still open with a working seed. */
export function parseStoredContent(raw: string | null, docType: DocType): TemplateSpec {
  if (raw) {
    try {
      const parsed = parseTemplateSpec(JSON.parse(raw))
      if (parsed) return parsed
    } catch {
      // fall through to the default seed
    }
  }
  return defaultTemplateSpec(docType)
}

export function TemplateBuilder({ initialTemplates }: { initialTemplates: TemplateListItem[] }) {
  const templates = initialTemplates
  const [editing, setEditing] = useState<EditorTemplate | null>(null)

  const openEditor = (t: {
    id: string | null
    name: string
    documentType: DocType
    isDefault: boolean
    content: string | null
  }) => {
    setEditing({
      id: t.id,
      name: t.name,
      documentType: t.documentType,
      isDefault: t.isDefault,
      isNew: t.id === null,
      spec: parseStoredContent(t.content, t.documentType),
    })
  }

  const handleNew = (preset: "classic" | "minimal") => {
    const docType: DocType = "sales_invoice"
    const spec = preset === "classic" ? defaultTemplateSpec(docType) : minimalTemplateSpec(docType)
    setEditing({
      id: null,
      name: preset === "classic" ? "Nouveau modèle" : "Modèle minimal",
      documentType: docType,
      isDefault: false,
      isNew: true,
      spec,
    })
  }

  const handleDuplicate = (t: TemplateListItem) => {
    const docType = normalizeDocType(t.documentType)
    openEditor({
      id: null,
      name: `${t.name} (copie)`,
      documentType: docType,
      isDefault: false,
      content: t.contentHtml,
    })
  }

  const handleDelete = async (id: string) => {
    if (!confirm("Supprimer ce modèle ?")) return
    const res = await deleteTemplate(id)
    if (res.success) toast.success("Modèle supprimé")
    else toast.error(res.error ?? "Échec de la suppression")
  }

  if (editing) {
    return <TemplateEditor template={editing} onBack={() => setEditing(null)} />
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap justify-between items-center gap-2 p-4 rounded-xl border bg-card">
        <div>
          <h3 className="font-semibold text-lg">Vos modèles</h3>
          <p className="text-muted-foreground text-sm">
            Un modèle par design ; le modèle par défaut de chaque type est utilisé à l&apos;impression.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => handleNew("minimal")}>
            <Plus className="h-4 w-4 mr-2" /> Minimal
          </Button>
          <Button onClick={() => handleNew("classic")}>
            <Plus className="h-4 w-4 mr-2" /> Nouveau modèle
          </Button>
        </div>
      </div>

      {templates.length === 0 && (
        <div className="p-8 border rounded-xl bg-card text-center text-muted-foreground">
          Aucun modèle enregistré. Créez-en un ou laissez le design classique par défaut.
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {templates.map((t) => (
          <Card key={t.id} className="hover:border-primary transition-colors">
            <CardContent className="p-6">
              <div className="flex justify-between items-start mb-4">
                <div className="bg-primary/10 p-3 rounded-lg text-primary">
                  <LayoutTemplate className="h-6 w-6" />
                </div>
                {t.isDefault && <Badge>Défaut</Badge>}
              </div>
              <h3 className="font-bold text-lg mb-1">{t.name}</h3>
              <p className="text-muted-foreground text-sm mb-4">{docTypeLabel(normalizeDocType(t.documentType))}</p>
              <div className="flex gap-2">
                <Button variant="outline" className="w-full" onClick={() => openEditor({ id: t.id, name: t.name, documentType: normalizeDocType(t.documentType), isDefault: !!t.isDefault, content: t.contentHtml })}>
                  <Pencil className="h-4 w-4 mr-2" /> Modifier
                </Button>
                <Button variant="outline" size="icon" title="Dupliquer" onClick={() => handleDuplicate(t)}>
                  <Copy className="h-4 w-4" />
                </Button>
                <Button variant="ghost" size="icon" className="text-red-500" onClick={() => handleDelete(t.id)}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
