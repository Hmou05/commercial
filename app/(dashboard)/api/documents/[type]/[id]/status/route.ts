import { type NextRequest, NextResponse } from "next/server"
import { getSession } from "@/lib/auth"
import { updateDocumentStatus, type DocumentType, type DocumentStatus } from "@/lib/document-status-manager"

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ type: string; id: string }> }) {
  const session = await getSession()
  if (!session?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    const { type, id: documentIdStr } = await params
    const documentId = Number(documentIdStr)
    const { status } = await req.json()
    const documentType = type as DocumentType

    const result = await updateDocumentStatus(
      documentType,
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
