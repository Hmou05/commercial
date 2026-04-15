"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Play, Plus, Save, Trash2, LayoutTemplate, Copy, Settings, GripVertical } from "lucide-react"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { saveTemplate, deleteTemplate } from "./actions"
import { toast } from "sonner"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

const AVAILABLE_BLOCKS = [
  { id: "header_logo", title: "Header w/ Logo", desc: "Company logo and contact info on top right" },
  { id: "document_title", title: "Document Title & ID", desc: "e.g. INVOICE #1024" },
  { id: "partner_info", title: "Partner Details", desc: "Customer/Supplier billing and shipping address" },
  { id: "items_table", title: "Line Items Table", desc: "Quantity, description, unit price, total" },
  { id: "financial_totals", title: "Financial Totals", desc: "Subtotal, Tax, Final Amount" },
  { id: "payment_instructions", title: "Payment Info", desc: "Bank details for wire transfers" },
  { id: "footer_legal", title: "Legal Footer", desc: "ICE, RC, Patente at bottom of page" },
]

export function TemplateBuilder({ initialTemplates }: { initialTemplates: any[] }) {
  const [templates, setTemplates] = useState(initialTemplates)
  const [activeTemplate, setActiveTemplate] = useState<any | null>(null)
  
  // Editor State
  const [blocks, setBlocks] = useState<string[]>([])
  const [templateName, setTemplateName] = useState("")
  const [documentType, setDocumentType] = useState("invoice")
  const [isDefault, setIsDefault] = useState(false)
  const [draggedBlock, setDraggedBlock] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const handleEdit = (tmpl: any) => {
    setActiveTemplate(tmpl)
    setTemplateName(tmpl.name)
    setDocumentType(tmpl.document_type)
    setIsDefault(tmpl.is_default)
    
    try {
      const parsed = JSON.parse(tmpl.content_html)
      setBlocks(Array.isArray(parsed) ? parsed : [])
    } catch {
      setBlocks([])
    }
  }

  const handleNew = () => {
    setActiveTemplate({ id: null })
    setTemplateName("New Template")
    setDocumentType("invoice")
    setIsDefault(false)
    setBlocks(["header_logo", "document_title", "partner_info", "items_table", "financial_totals", "footer_legal"])
  }

  const confirmSave = async () => {
    setSaving(true)
    const payload = {
      id: activeTemplate?.id,
      name: templateName,
      document_type: documentType,
      is_default: isDefault,
      content_html: JSON.stringify(blocks)
    }

    const res = await saveTemplate(payload)
    if (res.success) {
      toast.success("Template saved")
      setTimeout(() => window.location.reload(), 1000)
    } else {
      toast.error(res.error)
      setSaving(false)
    }
  }

  const handleDelete = async (id: number) => {
    if (!confirm("Delete this template?")) return
    const res = await deleteTemplate(id)
    if (res.success) {
      toast.success("Deleted")
      setTemplates(templates.filter(t => t.id !== id))
    }
  }

  const removeBlock = (index: number) => setBlocks(blocks.filter((_, i) => i !== index))
  
  const handleDragStartCanvas = (e: React.DragEvent, index: number) => {
    e.dataTransfer.setData("canvas_index", index.toString())
  }
  
  const handleDropCanvas = (e: React.DragEvent, dropIndex: number) => {
    e.preventDefault()
    const fromIndex = e.dataTransfer.getData("canvas_index")
    const fromSidebarID = e.dataTransfer.getData("sidebar_id")
    
    const newBlocks = [...blocks]
    if (fromIndex !== "") {
      // Reorder
      const i = parseInt(fromIndex)
      const element = newBlocks[i]
      newBlocks.splice(i, 1)
      newBlocks.splice(dropIndex, 0, element)
    } else if (fromSidebarID) {
      // Insert new
      newBlocks.splice(dropIndex, 0, fromSidebarID)
    }
    setBlocks(newBlocks)
  }

  if (!activeTemplate) {
    return (
      <div className="space-y-4">
        <div className="flex justify-between items-center bg-white dark:bg-black p-4 rounded-xl border">
          <div>
            <h3 className="font-semibold text-lg">Your Templates</h3>
            <p className="text-muted-foreground text-sm">Create specific layouts for invoices, quotes, etc.</p>
          </div>
          <Button onClick={handleNew}><Plus className="h-4 w-4 mr-2" /> Create Template</Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {templates.map(t => (
            <Card key={t.id} className="hover:border-primary/50 transition-colors">
              <CardContent className="p-6">
                <div className="flex justify-between items-start mb-4">
                  <div className="bg-primary/10 p-3 rounded-lg text-primary">
                    <LayoutTemplate className="h-6 w-6" />
                  </div>
                  {t.is_default && <Badge>Default</Badge>}
                </div>
                <h3 className="font-bold text-lg mb-1">{t.name}</h3>
                <p className="text-muted-foreground text-sm mb-4">Type: {t.document_type.toUpperCase()}</p>
                <div className="flex gap-2">
                  <Button variant="outline" className="w-full" onClick={() => handleEdit(t)}>Edit Canvas</Button>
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

  return (
    <div className="flex flex-col h-[calc(100vh-8rem)]">
      {/* Editor Topbar */}
      <div className="flex justify-between items-center mb-4 bg-white dark:bg-slate-900 p-4 rounded-xl border">
        <div className="flex items-center gap-4">
          <Button variant="ghost" onClick={() => setActiveTemplate(null)}>← Back</Button>
          <div className="flex gap-2">
            <Input value={templateName} onChange={(e) => setTemplateName(e.target.value)} placeholder="Template Name" className="w-64 font-bold" />
            <Select value={documentType} onValueChange={setDocumentType}>
              <SelectTrigger className="w-[180px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="invoice">Invoice</SelectItem>
                <SelectItem value="quote">Quote</SelectItem>
                <SelectItem value="delivery_note">Delivery Note</SelectItem>
              </SelectContent>
            </Select>
            <Button 
                variant={isDefault ? "default" : "outline"} 
                onClick={() => setIsDefault(!isDefault)}
            >
                {isDefault ? "Current Default" : "Set as Default"}
            </Button>
          </div>
        </div>
        <Button onClick={confirmSave} disabled={saving}><Save className="h-4 w-4 mr-2" /> Save Layout</Button>
      </div>

      {/* Editor Workarea */}
      <div className="flex flex-1 gap-6 overflow-hidden">
        {/* Sidebar Components */}
        <div className="w-80 bg-slate-50 dark:bg-slate-900/50 rounded-xl border p-4 flex flex-col h-full overflow-y-auto">
          <h4 className="font-semibold text-sm mb-4 flex items-center leading-none"><Settings className="h-4 w-4 mr-2"/> Blocks Component Library</h4>
          <p className="text-xs text-muted-foreground mb-4">Drag these blocks into the canvas to build your ultimate print layout.</p>
          <div className="space-y-3">
            {AVAILABLE_BLOCKS.map(block => (
              <div 
                key={block.id}
                draggable
                onDragStart={(e) => e.dataTransfer.setData("sidebar_id", block.id)}
                className="bg-white dark:bg-black border p-3 rounded-lg shadow-sm cursor-grab active:cursor-grabbing hover:border-primary/50"
              >
                <div className="font-semibold text-sm">{block.title}</div>
                <div className="text-[10px] text-muted-foreground line-clamp-2 mt-1">{block.desc}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Builder Canvas */}
        <div className="flex-1 bg-slate-100 dark:bg-black/30 rounded-xl border p-8 overflow-y-auto flex justify-center">
            <div className="w-full max-w-[800px] min-h-full bg-white dark:bg-slate-900 shadow-xl border overflow-hidden flex flex-col relative pb-32">
                {blocks.length === 0 && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-muted-foreground">
                        <LayoutTemplate className="h-16 w-16 mb-4 opacity-20" />
                        <p>Drag components here</p>
                    </div>
                )}
                
                {blocks.map((blockId, idx) => {
                    const blockDef = AVAILABLE_BLOCKS.find(b => b.id === blockId)
                    return (
                        <div 
                            key={idx}
                            draggable
                            onDragStart={(e) => handleDragStartCanvas(e, idx)}
                            onDragOver={(e) => e.preventDefault()}
                            onDrop={(e) => handleDropCanvas(e, idx)}
                            className="group relative border-2 border-transparent hover:border-primary/50 border-dashed m-4 p-4 transition-all duration-200"
                        >   
                            {/* Drag Handle & Delete */}
                            <div className="absolute -left-3 -top-3 opacity-0 group-hover:opacity-100 transition-opacity flex gap-1 z-10">
                                <div className="bg-primary text-primary-foreground p-1 rounded-sm cursor-grab shadow-md">
                                    <GripVertical className="h-4 w-4" />
                                </div>
                                <div className="bg-destructive text-destructive-foreground p-1 rounded-sm cursor-pointer shadow-md" onClick={() => removeBlock(idx)}>
                                    <Trash2 className="h-4 w-4" />
                                </div>
                            </div>
                            
                            {/* Block Mockup Representation */}
                            <div className="bg-slate-50 dark:bg-slate-800 rounded-lg h-24 flex items-center justify-center text-muted-foreground pointer-events-none border">
                                <LayoutTemplate className="h-5 w-5 mr-2 opacity-50" />
                                {blockDef ? blockDef.title : "Missing Block"}
                            </div>
                        </div>
                    )
                })}

                {/* Bottom Drop Zone Dropcatcher */}
                <div 
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => handleDropCanvas(e, blocks.length)}
                    className="h-32 m-4 border-2 border-transparent hover:border-primary/30 border-dashed rounded-lg flex items-center justify-center text-transparent hover:text-primary transition-all duration-200"
                >
                    Drop to append at bottom
                </div>
            </div>
        </div>
      </div>
    </div>
  )
}
