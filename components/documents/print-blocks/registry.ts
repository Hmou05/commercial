import type { ComponentType } from "react"
import type { BlockId } from "@/lib/document-templates"
import type { BlockProps } from "./shared"
import { CompanyHeaderBlock } from "./company-header"
import { DocumentTitleBlock } from "./document-title"
import { InfoBoxesBlock } from "./info-boxes"
import { ItemsTableBlock } from "./items-table"
import { TotalsBlock } from "./totals"
import { AmountWordsBlock } from "./amount-words"
import { DocumentSummaryBlock } from "./document-summary"
import { PaymentDetailsBlock } from "./payment-details"
import { PaymentBankBlock } from "./payment-bank"
import { SignaturesBlock } from "./signatures"
import { NotesBlock } from "./notes"
import { LegalFooterBlock } from "./legal-footer"

/** Block id → renderer. Blocks render null when their data is absent. */
export const blockRegistry: Record<BlockId, ComponentType<BlockProps>> = {
  company_header: CompanyHeaderBlock,
  document_title: DocumentTitleBlock,
  info_boxes: InfoBoxesBlock,
  items_table: ItemsTableBlock,
  totals: TotalsBlock,
  amount_words: AmountWordsBlock,
  document_summary: DocumentSummaryBlock,
  payment_details: PaymentDetailsBlock,
  payment_bank: PaymentBankBlock,
  signatures: SignaturesBlock,
  notes: NotesBlock,
  legal_footer: LegalFooterBlock,
}
