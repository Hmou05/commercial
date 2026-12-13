import { type NextRequest, NextResponse } from "next/server"
import { getSession } from "@/lib/auth"
import {
  updateDocumentStatus,
  isKnownDocumentType,
  type DocumentStatus,
} from "@/lib/document-status-manager"

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ type: string; id: string }> }) {
  const session = await getSession()
  if (!session?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    const { type, id: documentIdStr } = await params
    const documentId = Number(documentIdStr)
    const { status } = await req.json()

    // The type comes from the URL: only real document tables may be touched.
    if (!isKnownDocumentType(type)) {
      return NextResponse.json({ error: "Unknown document type" }, { status: 400 })
    }
    if (!documentId || Number.isNaN(documentId)) {
      return NextResponse.json({ error: "Invalid document id" }, { status: 400 })
    }

    const result = await updateDocumentStatus(
      type,
      documentId,
      status as DocumentStatus,
      session.id,
      req.headers.get("x-forwarded-for") || undefined,
    )

    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 400 })
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Error updating document status:", error)
    return NextResponse.json({ error: "Failed to update status" }, { status: 500 })
  }
}
