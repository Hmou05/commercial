# Architecture Overview

This document shows a high-level architecture overview for the commercial ERP built with Next.js and TypeScript. It highlights the main runtime components, data stores, background workers, and external integrations.

```mermaid
flowchart LR
  subgraph Clients[Clients]
    Browser[Web Browser (Next.js React UI)]
    Mobile[Mobile App / PWA]
  end

  Browser -->|HTTPS| CDN[CDN / Edge Cache]
  Mobile -->|HTTPS| CDN

  CDN --> Next[Next.js (Frontend, SSR/SSG, API Routes)\n(TypeScript)]
  Next -->|Server-side / Server Actions| AppServer[App Server / Edge Runtime]

  AppServer -->|reads/writes| DB[(PostgreSQL)]
  DB -->|stored procedures| PLpgSQL[PL/pgSQL (business logic / triggers)]

  AppServer -->|cache| Redis[(Redis Cache)]
  AppServer -->|enqueue jobs| Queue[(Job Queue - Redis / BullMQ)]
  Queue --> Workers[Background Workers (TypeScript) - processing jobs]

  AppServer -->|object storage| S3[(S3-compatible Object Storage)]
  AppServer -->|external APIs| External[External Services (Payments, Email, SMS, 3rd-party Integrations)]

  CI[CI / CD (GitHub Actions)] --> Next

  subgraph Users[User Roles]
    Admin[Admin]
    Sales[Sales]
    Inventory[Inventory]
    Accounting[Accounting]
  end

  Admin --> Browser
  Sales --> Browser
  Inventory --> Browser
  Accounting --> Browser

  classDef infra fill:#f9f,stroke:#333,stroke-width:1px;
  class CDN,AppServer,DB,Redis,Queue,S3,External,CI infra;

  %% Notes
  %% - AppServer represents Next.js server/edge runtime handling SSR, API routes, and server actions.
  %% - PL/pgSQL is used for stored procedures / triggers and represents the database-side business logic.
  %% - Background workers handle long-running tasks (reports, imports/exports, async processing).
```

Notes
- Primary language: TypeScript; database uses PostgreSQL with some PL/pgSQL.
- This is a conceptual overview — adjust component names and details to match the repo's actual implementation.
