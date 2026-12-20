# Document flow (sales and purchase)

## Overview

The document pipeline for both mirrored trees: sales (quotes, delivery notes, invoices, payments, with returns and a journal) and purchase (orders, delivery notes, invoices, payments, with returns and a journal). This doc covers the `sales/` and `purchase/` trees only; the rest of this folder has no rules here. The two trees mirror each other file by file, so a change on one side usually wants the same change on the other.

## Key files

| File | Owns |
|---|---|
| [sales/](<./sales/>) | source side: quotes, delivery notes, invoices, payments, returns, journal |
| [purchase/](<./purchase/>) | mirror side: orders, delivery notes, invoices, payments, returns, journal |
| [lib/document-status-manager.ts](<../../../lib/document-status-manager.ts>) | document status transitions shared by both sides |
| [hooks/use-line-items.ts](<../../../hooks/use-line-items.ts>) | client state for editing document line items |
| [lib/line-items-math.ts](<../../../lib/line-items-math.ts>) | the only money math for line items (totals, tax) |
| [components/documents/line-items-table.tsx](<../../../components/documents/line-items-table.tsx>) | the shared line item editor used by every document form |
| [components/documents/template-document-print.tsx](<../../../components/documents/template-document-print.tsx>) | template-driven print sheet: renders a saved spec (blocks + theme) for both window.print and the PDF snapshot; payment receipts render the same engine with mode="inline" |
| [lib/document-templates.ts](<../../../lib/document-templates.ts>) | pure template spec: block registry with per-block options, classic/minimal default specs, tolerant parsing; the DB read lives in lib/document-template-store.ts (kept off the client bundle) |
| [api/documents/[type]/[id]/status/route.ts](<../../api/documents/[type]/[id]/status/route.ts>) | document status change endpoint |
| [purchase/invoices/actions.ts](<./purchase/invoices/actions.ts>) | canonical server action with a transaction and trigger error handling |

## Conventions

- Chain of custody: quote leads to delivery note leads to invoice on sales, purchase order leads to delivery note leads to invoice on purchase. A document created from a source keeps a reference to it, and tax and totals are computed exactly once on the server.
- Line item editing goes through `hooks/use-line-items` and `components/documents/line-items-table`; column layout is unified across every document type, and all money math lives in `lib/line-items-math` with no rounding layer.
- Status changes go through `lib/document-status-manager` and the status endpoint, never through ad hoc UPDATE statements in a form action.

## Gotchas

- Document numbering is assigned by Postgres triggers on INSERT (sequences with BEFORE-INSERT hooks), never in TypeScript.
- Every INSERT, UPDATE, or DELETE on document rows fires triggers: stock sync, kit expansion, WAC repricing on purchase intake, payment status recompute, audit rows. Know which triggers fire before writing rows directly.
- Tax was once double charged on invoices created from delivery notes (fixed December 2026). When touching source to target creation, verify tax applies exactly once.
- Trigger exceptions reach server actions as query errors; match messages such as "Insufficient stock" and surface them in the `{ success, error }` envelope, never swallow them.
- Multi step document writes wrap in `withTransaction()`; inside its callback, `query()` is routed to the transaction client automatically.

_Drafted by /audit from the repo, worth a quick human pass. Edit freely: once a line stops matching this draft, later runs treat it as curated and will flag rather than overwrite it._
