# Commercial ERP - Application Conception Document

## 1. Overview

**Application Name:** Commercial ERP System  
**Type:** Enterprise Resource Planning (ERP) - Commercial Management
**Technology Stack:**
- **Frontend:** Next.js 14, React, TypeScript, Radix UI, TailwindCSS
- **Backend:** Next.js API Routes, Server Actions
- **Database:** PostgreSQL with advanced triggers and functions
- **Authentication:** NextAuth.js

---

## 2. System Architecture
```mermaid
graph TB
    subgraph Client["Client Layer"]
        WEB["Web Browser"]
    end
    
    subgraph Frontend["Frontend Layer"]
        NEXT["Next.js Application"]
        UI["Radix UI Components"]
        STATE["React State Management"]
    end
    
    subgraph Backend["Backend Layer"]
        API["Next.js API Routes"]
        ACTIONS["Server Actions"]
        AUTH["NextAuth.js"]
    end
    
    subgraph Database["Database Layer"]
        PG["PostgreSQL"]
        TRIGGERS["Database Triggers"]
        FUNCTIONS["Stored Functions"]
    end
    
    WEB --> NEXT
    DESK --> NEXT
    NEXT --> UI
    NEXT --> STATE
    NEXT --> API
    NEXT --> ACTIONS
    API --> AUTH
    ACTIONS --> PG
    PG --> TRIGGERS
    PG --> FUNCTIONS
```

---

## 3. Functional Modules

### 3.1 Core Modules Hierarchy

```mermaid
mindmap
  root((Commercial ERP))
    Authentication
      Login/Logout
      User Roles
      Session Management
    Partner Management
      Customers
      Suppliers
      Workers/Employees
    Product Management
      Products
      Categories
      Tax Rates
    Inventory Management
      Warehouses
      Stock Levels
      Stock Movements
    Sales Module
      Quotes
      Delivery Notes
      Invoices
      Returns
      Customer Payments
    Purchase Module
      Purchase Orders
      Delivery Notes
      Invoices
      Returns
      Supplier Payments
    Budgeting
      Budget Categories
      Budgets
      Expenses
    Analytics
      Dashboard KPIs
      Reports
    Settings
      User Preferences
      System Settings
      Notifications
```

---

## 4. Entity-Relationship Diagram (ERD)

### 4.1 Complete ER Diagram

```mermaid
erDiagram
    %% Core Entities
    APPUSER ||--o{ CUSTOMERS : creates
    APPUSER ||--o{ SUPPLIERS : creates
    APPUSER ||--o{ WORKERS : creates
    APPUSER ||--o{ PRODUCTS : creates
    APPUSER ||--o{ NOTIFICATION : receives
    APPUSER ||--o{ NOTIFICATION_PREFERENCE : has
    APPUSER ||--o{ SETTINGS : has
    
    %% Product & Inventory
    CATEGORIES ||--o{ PRODUCTS : contains
    TAX ||--o{ PRODUCTS : "applies to"
    PRODUCTS ||--o{ STOCK : "stored in"
    PRODUCTS ||--o{ STOCK_MOVEMENTS : tracked
    WAREHOUSES ||--o{ STOCK : holds
    WAREHOUSES ||--o{ STOCK_MOVEMENTS : records
    
    %% Sales Documents
    CUSTOMERS ||--o{ QUOTES : "receives"
    CUSTOMERS ||--o{ SALES_DELIVERY_NOTES : "receives"
    CUSTOMERS ||--o{ SALES_INVOICES : "billed to"
    CUSTOMERS ||--o{ SALES_RETURNS : "returns from"
    
    QUOTES ||--o{ QUOTE_ITEMS : contains
    PRODUCTS ||--o{ QUOTE_ITEMS : "quoted in"
    
    SALES_DELIVERY_NOTES ||--o{ SALES_DELIVERY_NOTE_ITEMS : contains
    PRODUCTS ||--o{ SALES_DELIVERY_NOTE_ITEMS : "delivered"
    WAREHOUSES ||--o{ SALES_DELIVERY_NOTES : "ships from"
    
    SALES_INVOICES ||--o{ SALES_INVOICE_ITEMS : contains
    PRODUCTS ||--o{ SALES_INVOICE_ITEMS : "invoiced"
    WAREHOUSES ||--o{ SALES_INVOICES : "from"
    SALES_INVOICES ||--o{ CUSTOMER_PAYMENTS : "paid via"
    
    SALES_RETURNS ||--o{ SALES_RETURN_ITEMS : contains
    PRODUCTS ||--o{ SALES_RETURN_ITEMS : "returned"
    WAREHOUSES ||--o{ SALES_RETURNS : "returned to"
    
    %% Purchase Documents
    SUPPLIERS ||--o{ PURCHASE_ORDERS : "receives"
    SUPPLIERS ||--o{ PURCHASE_DELIVERY_NOTES : "delivers"
    SUPPLIERS ||--o{ PURCHASE_INVOICES : "bills"
    SUPPLIERS ||--o{ PURCHASE_RETURNS : "receives returns"
    
    PURCHASE_ORDERS ||--o{ PURCHASE_ORDER_ITEMS : contains
    PRODUCTS ||--o{ PURCHASE_ORDER_ITEMS : "ordered"
    
    PURCHASE_DELIVERY_NOTES ||--o{ PURCHASE_DELIVERY_NOTE_ITEMS : contains
    PRODUCTS ||--o{ PURCHASE_DELIVERY_NOTE_ITEMS : "received"
    WAREHOUSES ||--o{ PURCHASE_DELIVERY_NOTES : "receives at"
    
    PURCHASE_INVOICES ||--o{ PURCHASE_INVOICE_ITEMS : contains
    PRODUCTS ||--o{ PURCHASE_INVOICE_ITEMS : "invoiced"
    WAREHOUSES ||--o{ PURCHASE_INVOICES : "for"
    PURCHASE_INVOICES ||--o{ SUPPLIER_PAYMENTS : "paid via"
    
    PURCHASE_RETURNS ||--o{ PURCHASE_RETURN_ITEMS : contains
    PRODUCTS ||--o{ PURCHASE_RETURN_ITEMS : "returned"
    WAREHOUSES ||--o{ PURCHASE_RETURNS : "returned from"
    
    %% Budgeting
    BUDGET_CATEGORIES ||--o{ BUDGETS : "allocated to"
    BUDGET_CATEGORIES ||--o{ EXPENSES : "spent on"
    BUDGETS ||--o{ EXPENSES : "tracked against"
    
    %% Document Relationships
    DOCUMENT_RELATIONSHIPS }o--|| QUOTES : "links"
    DOCUMENT_RELATIONSHIPS }o--|| SALES_DELIVERY_NOTES : "links"
    DOCUMENT_RELATIONSHIPS }o--|| SALES_INVOICES : "links"
    
    %% Audit
    APPUSER ||--o{ AUDIT_LOGS : "triggers"

    %% Entity Definitions
    APPUSER {
        SERIAL id PK
        VARCHAR first_name
        VARCHAR last_name
        VARCHAR username
        VARCHAR email UK
        TEXT password
        VARCHAR role
        BOOLEAN is_active
        TIMESTAMP created_at
        TIMESTAMP updated_at
    }
    
    CUSTOMERS {
        SERIAL id PK
        VARCHAR name
        partner_type type
        NUMERIC ice
        VARCHAR phone
        VARCHAR email
        TEXT address
        INTEGER created_by FK
        INTEGER updated_by FK
        TIMESTAMP created_at
        TIMESTAMP updated_at
    }
    
    SUPPLIERS {
        SERIAL id PK
        VARCHAR name
        partner_type type
        NUMERIC ice
        VARCHAR phone
        VARCHAR email
        TEXT address
        INTEGER created_by FK
        INTEGER updated_by FK
        TIMESTAMP created_at
        TIMESTAMP updated_at
    }
    
    WORKERS {
        SERIAL id PK
        VARCHAR first_name
        VARCHAR last_name
        VARCHAR email
        VARCHAR phone
        VARCHAR role
        DECIMAL salary
        INTEGER created_by FK
        INTEGER updated_by FK
        TIMESTAMP created_at
        TIMESTAMP updated_at
    }
    
    CATEGORIES {
        SERIAL id PK
        VARCHAR name
        INTEGER created_by FK
        INTEGER updated_by FK
        TIMESTAMP created_at
        TIMESTAMP updated_at
    }
    
    TAX {
        SERIAL id PK
        VARCHAR name UK
        DECIMAL rate UK
        TIMESTAMP created_at
        TIMESTAMP updated_at
    }
    
    PRODUCTS {
        SERIAL id PK
        SERIAL category_id FK
        VARCHAR name
        NUMERIC buy_price_ht
        INTEGER tax_id FK
        NUMERIC buy_price_ttc
        pricing_method pricing
        NUMERIC percentage
        NUMERIC sell_price
        NUMERIC stock_alert
        INTEGER created_by FK
        INTEGER updated_by FK
        TIMESTAMP created_at
        TIMESTAMP updated_at
    }
    
    WAREHOUSES {
        SERIAL id PK
        VARCHAR name
        VARCHAR location
        INTEGER created_by FK
        INTEGER updated_by FK
        TIMESTAMP created_at
        TIMESTAMP updated_at
    }
    
    STOCK {
        INTEGER warehouse_id PK_FK
        INTEGER product_id PK_FK
        NUMERIC qty
    }
    
    STOCK_MOVEMENTS {
        SERIAL id PK
        INTEGER warehouse_id FK
        INTEGER product_id FK
        NUMERIC qty
        stock_movement_type type
        stock_movement_source source
        INTEGER reference_id
        TIMESTAMP created_at
    }
    
    QUOTES {
        SERIAL id PK
        INTEGER customer_id FK
        INTEGER quote_number UK
        DATE date
        INTEGER validity_days
        TEXT notes
        NUMERIC total_ht
        INTEGER tva FK
        NUMERIC total_ttc
        sales_quote_status status
        INTEGER created_by FK
        INTEGER updated_by FK
        TIMESTAMP created_at
        TIMESTAMP updated_at
    }
    
    QUOTE_ITEMS {
        SERIAL id PK
        INTEGER quote_id FK
        INTEGER product_id FK
        NUMERIC qty
        NUMERIC price
        NUMERIC total
        INTEGER order_no
    }
    
    SALES_DELIVERY_NOTES {
        SERIAL id PK
        INTEGER customer_id FK
        INTEGER warehouse_id FK
        INTEGER delivery_note_number UK
        DATE date
        NUMERIC total_ht
        NUMERIC tva
        NUMERIC total_ttc
        TEXT notes
        delivery_note_status status
        INTEGER created_by FK
        INTEGER updated_by FK
        TIMESTAMP created_at
        TIMESTAMP updated_at
    }
    
    SALES_DELIVERY_NOTE_ITEMS {
        SERIAL id PK
        INTEGER delivery_note_id FK
        INTEGER product_id FK
        NUMERIC qty
        NUMERIC price
        NUMERIC total
        INTEGER order_no
    }
    
    SALES_INVOICES {
        SERIAL id PK
        INTEGER warehouse_id FK
        INTEGER customer_id FK
        INTEGER invoice_number UK
        DATE date
        DATE due_date
        TEXT notes
        NUMERIC total_ht
        NUMERIC total_tva
        NUMERIC total_ttc
        NUMERIC amount_paid
        invoice_status status
        INTEGER created_by FK
        INTEGER updated_by FK
        TIMESTAMP created_at
        TIMESTAMP updated_at
    }
    
    SALES_INVOICE_ITEMS {
        SERIAL id PK
        INTEGER invoice_id FK
        INTEGER product_id FK
        NUMERIC qty
        NUMERIC price
        NUMERIC total
        INTEGER order_no
    }
    
    SALES_RETURNS {
        SERIAL id PK
        INTEGER return_number
        TIMESTAMP return_date
        INTEGER customer_id FK
        INTEGER warehouse_id FK
        TEXT reason
        NUMERIC total_ht
        NUMERIC total_tva
        NUMERIC total_ttc
        INTEGER created_by FK
        INTEGER updated_by FK
        TIMESTAMP created_at
        TIMESTAMP updated_at
    }
    
    SALES_RETURN_ITEMS {
        SERIAL id PK
        INTEGER return_id FK
        INTEGER product_id FK
        NUMERIC qty
        NUMERIC price
        NUMERIC total
        INTEGER order_no
    }
    
    PURCHASE_ORDERS {
        SERIAL id PK
        INTEGER supplier_id FK
        TEXT order_id
        INTEGER order_number UK
        DATE date
        INTEGER validity_days
        TEXT notes
        NUMERIC total_ht
        NUMERIC total_ttc
        purchase_order_status status
        INTEGER created_by FK
        INTEGER updated_by FK
        TIMESTAMP created_at
        TIMESTAMP updated_at
    }
    
    PURCHASE_ORDER_ITEMS {
        SERIAL id PK
        INTEGER order_id FK
        INTEGER product_id FK
        NUMERIC qty
        NUMERIC price
        INTEGER order_no
    }
    
    PURCHASE_DELIVERY_NOTES {
        SERIAL id PK
        INTEGER supplier_id FK
        INTEGER warehouse_id FK
        TEXT delivery_note_id
        INTEGER delivery_note_number UK
        DATE date
        NUMERIC total_ht
        NUMERIC total_ttc
        TEXT notes
        purchase_delivery_status status
        INTEGER created_by FK
        INTEGER updated_by FK
        TIMESTAMP created_at
        TIMESTAMP updated_at
    }
    
    PURCHASE_DELIVERY_NOTE_ITEMS {
        SERIAL id PK
        INTEGER delivery_note_id FK
        INTEGER product_id FK
        NUMERIC qty
        NUMERIC price
        NUMERIC total
        INTEGER order_no
    }
    
    PURCHASE_INVOICES {
        SERIAL id PK
        INTEGER warehouse_id FK
        INTEGER supplier_id FK
        TEXT invoice_id
        INTEGER invoice_number UK
        DATE date
        DATE due_date
        TEXT notes
        NUMERIC total_ht
        NUMERIC total_ttc
        NUMERIC amount_paid
        purchase_invoice_status status
        INTEGER created_by FK
        INTEGER updated_by FK
        TIMESTAMP created_at
        TIMESTAMP updated_at
    }
    
    PURCHASE_INVOICE_ITEMS {
        SERIAL id PK
        INTEGER invoice_id FK
        INTEGER product_id FK
        NUMERIC qty
        NUMERIC price
        NUMERIC total
        INTEGER order_no
    }
    
    PURCHASE_RETURNS {
        SERIAL id PK
        TEXT return_id
        INTEGER return_number
        TIMESTAMP return_date
        INTEGER supplier_id FK
        INTEGER warehouse_id FK
        TEXT reason
        NUMERIC total_ht
        NUMERIC total_tva
        NUMERIC total_ttc
        INTEGER created_by FK
        INTEGER updated_by FK
        TIMESTAMP created_at
        TIMESTAMP updated_at
    }
    
    PURCHASE_RETURN_ITEMS {
        SERIAL id PK
        INTEGER return_id FK
        INTEGER product_id FK
        NUMERIC qty
        NUMERIC price
        NUMERIC total
        INTEGER order_no
    }
    
    CUSTOMER_PAYMENTS {
        SERIAL id PK
        INTEGER invoice_id FK
        NUMERIC amount
        payment_method method
        TEXT notes
        INTEGER created_by FK
        INTEGER updated_by FK
        TIMESTAMP created_at
        TIMESTAMP updated_at
    }
    
    SUPPLIER_PAYMENTS {
        SERIAL id PK
        INTEGER invoice_id FK
        NUMERIC amount
        payment_method method
        TEXT notes
        INTEGER created_by FK
        INTEGER updated_by FK
        TIMESTAMP created_at
        TIMESTAMP updated_at
    }
    
    BUDGET_CATEGORIES {
        SERIAL id PK
        VARCHAR name UK
        TEXT description
        TIMESTAMP created_at
        TIMESTAMP updated_at
    }
    
    BUDGETS {
        SERIAL id PK
        INTEGER category_id FK
        NUMERIC amount
        DATE start_date
        DATE end_date
        TEXT notes
        INTEGER created_by FK
        TIMESTAMP created_at
        TIMESTAMP updated_at
    }
    
    EXPENSES {
        SERIAL id PK
        INTEGER category_id FK
        INTEGER budget_id FK
        VARCHAR type
        NUMERIC amount
        DATE date
        TEXT description
        payment_method payment_method
        VARCHAR reference_number
        INTEGER created_by FK
        TIMESTAMP created_at
        TIMESTAMP updated_at
    }
    
    DOCUMENT_RELATIONSHIPS {
        SERIAL id PK
        VARCHAR parent_document_type
        INTEGER parent_document_id
        VARCHAR child_document_type
        INTEGER child_document_id
        TIMESTAMP created_at
    }
    
    NOTIFICATION {
        SERIAL id PK
        INTEGER user_id FK
        VARCHAR title
        TEXT message
        VARCHAR notification_type
        VARCHAR related_entity_type
        INTEGER related_entity_id
        VARCHAR priority
        BOOLEAN is_read
        TIMESTAMP created_at
    }
    
    NOTIFICATION_PREFERENCE {
        SERIAL id PK
        INTEGER user_id FK
        VARCHAR notification_type
        BOOLEAN in_app_enabled
        BOOLEAN desktop_enabled
        BOOLEAN sound_enabled
        TIMESTAMP created_at
        TIMESTAMP updated_at
    }
    
    SETTINGS {
        SERIAL id PK
        INTEGER user_id FK
        VARCHAR category
        JSONB settings
        TIMESTAMP created_at
        TIMESTAMP updated_at
    }
    
    AUDIT_LOGS {
        SERIAL id PK
        TEXT table_name
        INTEGER record_id
        TEXT operation
        JSONB old_values
        JSONB new_values
        INTEGER changed_by FK
        VARCHAR ip_address
        TIMESTAMP changed_at
    }
```

---

## 5. UML Diagrams

### 5.1 Use Case Diagram - Core System

```mermaid
graph TB
    subgraph Actors
        ADMIN["👤 Administrator"]
        USER["👤 User"]
        SYSTEM["⚙️ System"]
    end
    
    subgraph "Authentication Use Cases"
        UC1["Login"]
        UC2["Logout"]
        UC3["Manage User Accounts"]
    end
    
    subgraph "Partner Management Use Cases"
        UC4["Manage Customers"]
        UC5["Manage Suppliers"]
        UC6["Manage Workers"]
    end
    
    subgraph "Product & Inventory Use Cases"
        UC7["Manage Products"]
        UC8["Manage Categories"]
        UC9["Manage Warehouses"]
        UC10["View Stock Levels"]
        UC11["Track Stock Movements"]
    end
    
    subgraph "Sales Use Cases"
        UC12["Create/Manage Quotes"]
        UC13["Create/Manage Delivery Notes"]
        UC14["Create/Manage Invoices"]
        UC15["Process Returns"]
        UC16["Record Customer Payments"]
    end
    
    subgraph "Purchase Use Cases"
        UC17["Create/Manage Purchase Orders"]
        UC18["Record Supplier Deliveries"]
        UC19["Process Supplier Invoices"]
        UC20["Process Purchase Returns"]
        UC21["Record Supplier Payments"]
    end
    
    subgraph "Budgeting Use Cases"
        UC22["Manage Budget Categories"]
        UC23["Allocate Budgets"]
        UC24["Track Expenses"]
    end
    
    subgraph "System Use Cases"
        UC25["Auto-Update Stock"]
        UC26["Auto-Calculate Pricing"]
        UC27["Auto-Update Payment Status"]
        UC28["Generate Audit Logs"]
    end
    
    %% Admin connections
    ADMIN --> UC1
    ADMIN --> UC2
    ADMIN --> UC3
    ADMIN --> UC4
    ADMIN --> UC5
    ADMIN --> UC6
    ADMIN --> UC7
    ADMIN --> UC8
    ADMIN --> UC9
    
    %% User connections
    USER --> UC1
    USER --> UC2
    USER --> UC4
    USER --> UC5
    USER --> UC10
    USER --> UC11
    USER --> UC12
    USER --> UC13
    USER --> UC14
    USER --> UC15
    USER --> UC16
    USER --> UC17
    USER --> UC18
    USER --> UC19
    USER --> UC20
    USER --> UC21
    USER --> UC22
    USER --> UC23
    USER --> UC24
    
    %% System automated actions
    SYSTEM --> UC25
    SYSTEM --> UC26
    SYSTEM --> UC27
    SYSTEM --> UC28
```

### 5.2 Class Diagram - Domain Model

```mermaid
classDiagram
    %% Base Classes
    class BaseEntity {
        <<abstract>>
        +SERIAL id
        +DateTime createdAt
        +DateTime updatedAt
        +SERIAL createdBy
        +SERIAL updatedBy
    }
    
    class AuditableEntity {
        <<interface>>
        +logCreate()
        +logUpdate()
        +logDelete()
    }
    
    %% Core Entities
    class AppUser {
        +String firstName
        +String lastName
        +String username
        +String email
        +String password
        +UserRole role
        +Boolean isActive
        +authenticate()
        +authorize()
    }
    
    class Customer {
        +String name
        +PartnerType type
        +String ice
        +String phone
        +String email
        +String address
    }
    
    class Supplier {
        +String name
        +PartnerType type
        +String ice
        +String phone
        +String email
        +String address
    }
    
    class Worker {
        +String firstName
        +String lastName
        +String email
        +String phone
        +String role
        +Decimal salary
    }
    
    %% Product & Inventory
    class Category {
        +String name
    }
    
    class Tax {
        +String name
        +Decimal rate
    }
    
    class Product {
        +String name
        +Decimal buyPriceHT
        +Decimal buyPriceTTC
        +PricingMethod pricing
        +Decimal percentage
        +Decimal sellPrice
        +Decimal stockAlert
        +calculateSellPrice()
        +calculateWAC()
    }
    
    class Warehouse {
        +String name
        +String location
    }
    
    class Stock {
        +Decimal qty
        +checkAvailability()
        +updateQuantity()
    }
    
    class StockMovement {
        +Decimal qty
        +StockMovementType type
        +StockMovementSource source
        +SERIAL referenceId
    }
    
    %% Document Base
    class Document {
        <<abstract>>
        +Integer documentNumber
        +Date date
        +String notes
        +Decimal totalHT
        +Decimal totalTTC
    }
    
    class DocumentItem {
        <<abstract>>
        +Decimal qty
        +Decimal price
        +Decimal total
        +Integer orderNo
    }
    
    %% Sales Documents
    class Quote {
        +Integer validityDays
        +SalesQuoteStatus status
        +accept()
        +reject()
    }
    
    class SalesDeliveryNote {
        +Decimal tva
        +DeliveryNoteStatus status
        +validate()
    }
    
    class SalesInvoice {
        +Date dueDate
        +Decimal totalTVA
        +Decimal amountPaid
        +InvoiceStatus status
        +markAsPaid()
        +calculateBalance()
    }
    
    class SalesReturn {
        +String reason
        +Decimal totalTVA
        +process()
    }
    
    %% Purchase Documents
    class PurchaseOrder {
        +String orderId
        +Integer validityDays
        +PurchaseOrderStatus status
        +confirm()
    }
    
    class PurchaseDeliveryNote {
        +String deliveryNoteId
        +PurchaseDeliveryStatus status
        +receive()
    }
    
    class PurchaseInvoice {
        +String invoiceId
        +Date dueDate
        +Decimal amountPaid
        +PurchaseInvoiceStatus status
        +markAsPaid()
    }
    
    class PurchaseReturn {
        +String returnId
        +String reason
        +Decimal totalTVA
        +process()
    }
    
    %% Payments
    class Payment {
        <<abstract>>
        +Decimal amount
        +PaymentMethod method
        +String notes
        +process()
    }
    
    class CustomerPayment {
        +applyToInvoice()
    }
    
    class SupplierPayment {
        +applyToInvoice()
    }
    
    %% Budgeting
    class BudgetCategory {
        +String name
        +String description
    }
    
    class Budget {
        +Decimal amount
        +Date startDate
        +Date endDate
        +String notes
        +calculateSpent()
        +calculateRemaining()
    }
    
    class Expense {
        +ExpenseType type
        +Decimal amount
        +Date date
        +String description
        +PaymentMethod paymentMethod
        +String referenceNumber
    }
    
    %% Relationships
    BaseEntity <|-- Customer
    BaseEntity <|-- Supplier
    BaseEntity <|-- Worker
    BaseEntity <|-- Category
    BaseEntity <|-- Product
    BaseEntity <|-- Warehouse
    BaseEntity <|-- Document
    BaseEntity <|-- Budget
    BaseEntity <|-- Expense
    
    AuditableEntity <|.. Customer
    AuditableEntity <|.. Supplier
    AuditableEntity <|.. Worker
    AuditableEntity <|.. Document
    
    Document <|-- Quote
    Document <|-- SalesDeliveryNote
    Document <|-- SalesInvoice
    Document <|-- SalesReturn
    Document <|-- PurchaseOrder
    Document <|-- PurchaseDeliveryNote
    Document <|-- PurchaseInvoice
    Document <|-- PurchaseReturn
    
    Payment <|-- CustomerPayment
    Payment <|-- SupplierPayment
    
    Category "1" --o "*" Product : contains
    Tax "1" --o "*" Product : applies
    Warehouse "1" --o "*" Stock : holds
    Product "1" --o "*" Stock : stored
    
    Customer "1" --o "*" Quote : has
    Customer "1" --o "*" SalesDeliveryNote : receives
    Customer "1" --o "*" SalesInvoice : billed
    Customer "1" --o "*" SalesReturn : returns
    
    Supplier "1" --o "*" PurchaseOrder : receives
    Supplier "1" --o "*" PurchaseDeliveryNote : delivers
    Supplier "1" --o "*" PurchaseInvoice : invoices
    Supplier "1" --o "*" PurchaseReturn : receives
    
    SalesInvoice "1" --o "*" CustomerPayment : paid
    PurchaseInvoice "1" --o "*" SupplierPayment : paid
    
    BudgetCategory "1" --o "*" Budget : allocated
    BudgetCategory "1" --o "*" Expense : tracked
    Budget "1" --o "*" Expense : spent
```

### 5.3 Sequence Diagram - Sales Invoice Process

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant UI as "Invoice Form"
    participant API as "Server Action"
    participant DB as "PostgreSQL"
    participant TRG as "DB Triggers"
    
    User->>UI: Create New Invoice
    UI->>UI: Fill Invoice Details
    UI->>UI: Add Line Items
    User->>UI: Submit Invoice
    
    UI->>API: createSalesInvoice(data)
    API->>DB: BEGIN TRANSACTION
    
    API->>DB: INSERT sales_invoices
    DB->>TRG: TRIGGER: set_sales_invoice_number()
    TRG-->>DB: Auto-generate invoice_number
    
    loop For Each Line Item
        API->>DB: INSERT sales_invoice_items
        DB->>TRG: TRIGGER: fn_sync_stock_common()
        TRG->>TRG: Check if direct invoice
        TRG->>DB: SELECT stock WHERE product_id
        alt Insufficient Stock
            TRG-->>DB: RAISE EXCEPTION
            DB-->>API: Error: Insufficient Stock
            API-->>UI: Display Error
        else Stock Available
            TRG->>DB: UPDATE stock (decrease qty)
        end
    end
    
    DB->>TRG: TRIGGER: audit_changes()
    TRG->>DB: INSERT audit_logs
    
    API->>DB: COMMIT TRANSACTION
    DB-->>API: Invoice Created
    API-->>UI: Success Response
    UI-->>User: Show Success Message
```

### 5.4 Sequence Diagram - Payment Process with Auto-Status Update

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant UI as "Payment Form"
    participant API as "Server Action"
    participant DB as "PostgreSQL"
    participant TRG as "DB Triggers"
    
    User->>UI: Record Payment
    UI->>UI: Select Invoice
    UI->>UI: Enter Amount & Method
    User->>UI: Submit Payment
    
    UI->>API: createCustomerPayment(data)
    API->>DB: BEGIN TRANSACTION
    
    API->>DB: INSERT customer_payments
    DB->>TRG: TRIGGER: update_invoice_payment_status()
    
    TRG->>DB: SELECT SUM(amount) FROM customer_payments
    TRG->>DB: SELECT total_ttc FROM sales_invoices
    
    alt Total Paid >= Invoice Total
        TRG->>DB: UPDATE status = 'paid'
    else Total Paid > 0
        TRG->>DB: UPDATE status = 'partial'
    else Total Paid = 0
        TRG->>DB: UPDATE status = 'unpaid'
    end
    
    TRG->>DB: UPDATE amount_paid = total_paid
    
    DB->>TRG: TRIGGER: audit_changes()
    TRG->>DB: INSERT audit_logs
    
    API->>DB: COMMIT TRANSACTION
    DB-->>API: Payment Recorded
    API-->>UI: Success Response
    UI-->>User: Show Updated Invoice Status
```

### 5.5 Sequence Diagram - Stock Management with WAC

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant UI as "Purchase Form"
    participant API as "Server Action"
    participant DB as "PostgreSQL"
    participant TRG as "DB Triggers"
    
    User->>UI: Create Purchase Delivery Note
    UI->>UI: Select Supplier & Warehouse
    UI->>UI: Add Products with Qty & Price
    User->>UI: Submit (Status: Received)
    
    UI->>API: createPurchaseDeliveryNote(data)
    API->>DB: BEGIN TRANSACTION
    
    API->>DB: INSERT purchase_delivery_notes
    DB->>TRG: TRIGGER: set_purchase_delivery_note_number()
    
    loop For Each Line Item
        API->>DB: INSERT purchase_delivery_note_items
        DB->>TRG: TRIGGER: fn_sync_stock_common()
        
        TRG->>TRG: Determine v_factor = +1 (purchase)
        TRG->>TRG: Call fn_calculate_wac()
        
        rect rgb(200, 220, 255)
            Note over TRG,DB: WAC Calculation
            TRG->>DB: SELECT SUM(qty) FROM stock
            TRG->>DB: SELECT buy_price_ht FROM products
            TRG->>TRG: new_wac = (stock*price + qty*new_price) / (stock + qty)
            TRG->>DB: UPDATE products SET buy_price_ht = new_wac
            DB->>TRG: TRIGGER: maintain_pricing_consistency()
            TRG->>TRG: Recalculate sell_price based on pricing method
            TRG->>DB: UPDATE products SET sell_price = calculated
        end
        
        TRG->>DB: INSERT/UPDATE stock (increase qty)
    end
    
    API->>DB: COMMIT TRANSACTION
    DB-->>API: Delivery Note Created
    API-->>UI: Success Response
    UI-->>User: Show Success & Updated Stock
```

### 5.6 State Diagram - Sales Invoice Lifecycle

```mermaid
stateDiagram-v2
    [*] --> Draft: Create Invoice
    
    Draft --> Unpaid: Validate Invoice
    Draft --> Draft: Edit Invoice
    Draft --> [*]: Delete Invoice
    
    Unpaid --> Partial: Partial Payment Received
    Unpaid --> Paid: Full Payment Received
    Unpaid --> Unpaid: Edit Invoice
    
    Partial --> Partial: Additional Payment
    Partial --> Paid: Remaining Payment
    
    Paid --> [*]: Invoice Completed
    
    note right of Draft
        Invoice can be edited
        No stock impact yet
    end note
    
    note right of Unpaid
        Stock reduced (if direct)
        Awaiting payment
    end note
    
    note right of Partial
        amount_paid > 0
        amount_paid < total_ttc
    end note
    
    note right of Paid
        amount_paid >= total_ttc
        Invoice settled
    end note
```

### 5.7 State Diagram - Sales Delivery Note Lifecycle

```mermaid
stateDiagram-v2
    [*] --> Draft: Create Delivery Note
    
    Draft --> Validated: Validate
    Draft --> Draft: Edit
    Draft --> [*]: Delete
    
    Validated --> Draft: Revert to Draft
    Validated --> [*]: Delete (with stock reversal)
    
    note right of Draft
        No stock impact
        Can be freely edited
    end note
    
    note right of Validated
        Stock decreased
        Can create Invoice
        Revert possible if stock allows
    end note
```

### 5.8 State Diagram - Purchase Order Lifecycle

```mermaid
stateDiagram-v2
    [*] --> Draft: Create PO
    
    Draft --> Ordered: Send to Supplier
    Draft --> Draft: Edit
    Draft --> [*]: Cancel
    
    Ordered --> Received: Goods Received
    Ordered --> Ordered: Partial Delivery
    
    Received --> [*]: Order Complete
    
    note right of Draft
        Internal preparation
        Not sent to supplier
    end note
    
    note right of Ordered
        Awaiting delivery
        Supplier notified
    end note
    
    note right of Received
        Goods in warehouse
        Ready for invoice
    end note
```

---

## 6. Data Flow Diagrams

### 6.1 Level 0 - Context Diagram

```mermaid
graph LR
    subgraph External
        CUST["👥 Customers"]
        SUPP["🏭 Suppliers"]
        BANK["🏦 Bank/Payment"]
    end
    
    ERP(("🏢 Commercial ERP System"))
    
    CUST -->|"Orders, Payments"| ERP
    ERP -->|"Quotes, Invoices, Delivery Notes"| CUST
    
    SUPP -->|"Deliveries, Invoices"| ERP
    ERP -->|"Purchase Orders, Payments"| SUPP
    
    ERP -->|"Payment Records"| BANK
    BANK -->|"Transaction Confirmations"| ERP
```

### 6.2 Level 1 - Main Processes

```mermaid
graph TB
    subgraph "Partner Management"
        P1["1.0<br>Manage<br>Partners"]
    end
    
    subgraph "Product & Inventory"
        P2["2.0<br>Manage<br>Products"]
        P3["3.0<br>Manage<br>Inventory"]
    end
    
    subgraph "Sales Process"
        P4["4.0<br>Process<br>Sales"]
    end
    
    subgraph "Purchase Process"
        P5["5.0<br>Process<br>Purchases"]
    end
    
    subgraph "Financial"
        P6["6.0<br>Process<br>Payments"]
        P7["7.0<br>Manage<br>Budgets"]
    end
    
    DS1[(Partners DB)]
    DS2[(Products DB)]
    DS3[(Inventory DB)]
    DS4[(Sales DB)]
    DS5[(Purchase DB)]
    DS6[(Payments DB)]
    DS7[(Budgets DB)]
    
    P1 --> DS1
    P2 --> DS2
    P3 --> DS3
    P4 --> DS4
    P5 --> DS5
    P6 --> DS6
    P7 --> DS7
    
    DS1 --> P4
    DS1 --> P5
    DS2 --> P3
    DS2 --> P4
    DS2 --> P5
    DS3 --> P4
    DS3 --> P5
    DS4 --> P6
    DS5 --> P6
```

---

## 7. Component Diagram

```mermaid
graph TB
    subgraph "Presentation Layer"
        PAGES["Next.js Pages"]
        COMPS["React Components"]
        UI_LIB["Radix UI Library"]
    end
    
    subgraph "Application Layer"
        ACTIONS["Server Actions"]
        API["API Routes"]
        HOOKS["Custom Hooks"]
        UTILS["Utilities"]
    end
    
    subgraph "Data Access Layer"
        DB_CLIENT["PostgreSQL Client"]
        QUERIES["SQL Queries"]
        TYPES["TypeScript Types"]
    end
    
    subgraph "Infrastructure Layer"
        AUTH["NextAuth.js"]
        PRISMA["Database Driver"]
        ELECTRON["Electron Main Process"]
    end
    
    PAGES --> COMPS
    COMPS --> UI_LIB
    COMPS --> HOOKS
    COMPS --> ACTIONS
    COMPS --> API
    
    ACTIONS --> DB_CLIENT
    API --> DB_CLIENT
    API --> AUTH
    
    DB_CLIENT --> QUERIES
    DB_CLIENT --> TYPES
    DB_CLIENT --> PRISMA
    
    ELECTRON --> PAGES
```

---

## 8. Database Design Principles

### 8.1 Enum Types

| Enum Name | Values | Purpose |
|-----------|--------|---------|
| `partner_type` | person, enterprise, association | Classify partners |
| `pricing_method` | fixed, percentage | Product pricing strategy |
| `sales_quote_status` | draft, accepted, rejected | Quote workflow |
| `delivery_note_status` | draft, validated | Delivery workflow |
| `invoice_status` | draft, paid, unpaid, partial | Sales invoice payment state |
| `purchase_order_status` | draft, ordered, received | PO workflow |
| `purchase_delivery_status` | received, pending | Purchase delivery state |
| `purchase_invoice_status` | unpaid, paid, partial | Purchase payment state |
| `stock_movement_type` | in, out | Stock direction |
| `stock_movement_source` | sale, purchase, manual | Movement origin |
| `payment_method` | cash, card, bank, cheque | Payment type |

### 8.2 Automated Database Functions

| Function | Purpose |
|----------|---------|
| `update_timestamp()` | Auto-update `updated_at` on record modification |
| `audit_changes()` | Log all CUD operations to audit_logs |
| `set_*_number()` | Auto-generate sequential document numbers |
| `manage_product_stock_lifecycle()` | Initialize stock records for new products |
| `update_invoice_payment_status()` | Auto-calculate invoice status based on payments |
| `maintain_pricing_consistency()` | Auto-calculate sell price or percentage |
| `fn_sync_stock_common()` | Unified stock management for all document types |
| `fn_calculate_wac()` | Weighted Average Cost calculation on purchases |
| `fn_on_document_status_change()` | Handle stock on delivery note validation/reversion |
| `fn_on_document_delete()` | Revert stock when deleting validated documents |

---

## 9. Security Model

```mermaid
graph TB
    subgraph "Authentication"
        LOGIN["Login Form"]
        AUTH["NextAuth.js"]
        SESSION["Session Management"]
    end
    
    subgraph "Authorization"
        ROLES["Role-Based Access"]
        ADMIN_ROLE["Admin Role"]
        USER_ROLE["User Role"]
    end
    
    subgraph "Data Protection"
        AUDIT["Audit Logging"]
        ENCRYPT["Password Encryption"]
        VALIDATE["Input Validation"]
    end
    
    LOGIN --> AUTH
    AUTH --> SESSION
    SESSION --> ROLES
    ROLES --> ADMIN_ROLE
    ROLES --> USER_ROLE
    
    ADMIN_ROLE --> AUDIT
    USER_ROLE --> AUDIT
    AUTH --> ENCRYPT
    LOGIN --> VALIDATE
```

---

## 10. Deployment Architecture

```mermaid
graph TB
    subgraph "Client Devices"
        BROWSER["Web Browser"]
        DESKTOP["Electron App"]
    end
    
    subgraph "Application Servers"
        NEXT_APP["Next.js Application"]
        STATIC["Static Assets"]
    end
    
    subgraph "Database"
        PG_PRIMARY["PostgreSQL Primary"]
    end
    
    subgraph "Development"
        DOCKER["Docker Compose"]
    end
    
    BROWSER --> NEXT_APP
    DESKTOP --> NEXT_APP
    NEXT_APP --> STATIC
    NEXT_APP --> PG_PRIMARY
    
    DOCKER --> NEXT_APP
    DOCKER --> PG_PRIMARY
```

---

## 11. Module Dependencies

```mermaid
graph LR
    subgraph "Foundation"
        AUTH_M["Authentication"]
        USERS["Users"]
    end
    
    subgraph "Core"
        PARTNERS["Partners<br>(Customers/Suppliers)"]
        PRODUCTS["Products"]
        INVENTORY["Inventory"]
    end
    
    subgraph "Operations"
        SALES["Sales Module"]
        PURCHASE["Purchase Module"]
    end
    
    subgraph "Financial"
        PAYMENTS["Payments"]
        BUDGETS["Budgeting"]
    end
    
    subgraph "Support"
        AUDIT["Audit Logs"]
        SETTINGS["Settings"]
        NOTIF["Notifications"]
    end
    
    AUTH_M --> USERS
    USERS --> PARTNERS
    USERS --> PRODUCTS
    PRODUCTS --> INVENTORY
    
    PARTNERS --> SALES
    PARTNERS --> PURCHASE
    INVENTORY --> SALES
    INVENTORY --> PURCHASE
    PRODUCTS --> SALES
    PRODUCTS --> PURCHASE
    
    SALES --> PAYMENTS
    PURCHASE --> PAYMENTS
    PURCHASE --> BUDGETS
    
    SALES --> AUDIT
    PURCHASE --> AUDIT
    PAYMENTS --> AUDIT
    
    USERS --> SETTINGS
    USERS --> NOTIF
```

---

## 12. Summary Statistics

| Category | Count |
|----------|-------|
| **Database Tables** | 32 |
| **Enum Types** | 11 |
| **Sequences** | 8 |
| **Triggers** | 25+ |
| **Functions** | 12 |
| **Indexes** | 25+ |
| **Frontend Modules** | 18 |
| **API Endpoints** | 20+ |

---

*Document generated on: January 2026*  
*Version: 1.0*

---
**Status: HISTORICAL — superseded as a faithful description by ARCHITECTURE.md.**<br/><br/>**Note (2026-12-13):** this document is kept for historical record. The implementation has diverged: no NextAuth (custom signed sessions), no Redis/BullMQ/S3, no Electron/Prisma, no transaction-scoped sequence diagrams (transactions now wrap server actions), and role names differ. The authoritative descriptions of what exists are ARCHITECTURE.md and the code. See also scripts/schema.sql for the real data model.
