Commercial ERP System - Product Specification
1. Executive Summary
1.1 Purpose and Scope
This document defines the complete product specification for a Commercial Enterprise Resource Planning (ERP) system designed to manage commercial operations including sales, purchases, inventory, accounting, and partner relationships. The system is built as a modern web application leveraging Next.js 14 for the frontend and backend, PostgreSQL for data persistence with advanced business logic implemented through database triggers and functions, and NextAuth.js for secure authentication.

The Commercial ERP System targets small to medium-sized businesses requiring comprehensive management of their commercial activities, from product management and inventory control to sales invoicing and financial reporting. The system provides a unified platform that integrates all core business processes, enabling organizations to streamline operations, improve accuracy, and gain real-time visibility into their commercial activities.

1.2 Target Users
The ERP system serves multiple user roles within an organization. Sales teams utilize the system to manage customer relationships, create quotes, process delivery notes, generate invoices, and track payments. Purchasing departments manage supplier relationships, create purchase orders, receive goods, and process supplier invoices. Warehouse staff track inventory levels, manage stock movements, and maintain warehouse records. Finance teams monitor budgets, track expenses, manage payments, and generate financial reports. Administrators configure system settings, manage user accounts, and oversee system security.

2. Technical Architecture
2.1 Technology Stack Overview
The system employs a modern, scalable technology stack designed for performance, maintainability, and user experience. The frontend utilizes Next.js 14 with React and TypeScript, providing a robust framework for building a responsive and interactive user interface. Radix UI serves as the component library foundation, offering accessible and customizable primitives that can be styled with TailwindCSS to achieve the desired visual design. This combination ensures that the application is both developer-friendly and end-user accessible.

The backend leverages Next.js API Routes and Server Actions to create a unified development experience where both frontend and backend code reside in the same repository. This architecture simplifies deployment and maintenance while providing the flexibility to implement complex business logic. Server Actions enable direct server-side function calls from the frontend, reducing client-side JavaScript and improving performance.

PostgreSQL serves as the primary database, chosen for its reliability, feature richness, and excellent support for complex queries. The database schema implements advanced features including triggers for automatic business logic execution, views for simplified data access, and custom functions for calculations such as weighted average cost (WAC) for inventory valuation. This database-centric approach ensures data integrity and reduces application complexity.

2.2 System Architecture Diagram
┌─────────────────────────────────────────────────────────────────┐
│                        Client Layer                              │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │           Next.js 14 Application (Frontend)             │   │
│  │  • React Components  • TailwindCSS Styling              │   │
│  │  • Radix UI Primitives  • Server Actions                │   │
│  └─────────────────────────────────────────────────────────┘   │
└────────────────────────────┬────────────────────────────────────┘
                             │
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│                       API Layer                                 │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │              Next.js API Routes                         │   │
│  │  • RESTful Endpoints  • Authentication Middleware       │   │
│  │  • Request Validation  • Error Handling                 │   │
│  └─────────────────────────────────────────────────────────┘   │
└────────────────────────────┬────────────────────────────────────┘
                             │
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│                    Database Layer                               │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │              PostgreSQL Database                        │   │
│  │  • Tables (Users, Products, Documents, etc.)           │   │
│  │  • Views (v_products, v_stock_details, etc.)          │   │
│  │  • Triggers (Audit, Stock Sync, Numbering)             │   │
│  │  • Functions (WAC, Status Updates, Calculations)       │   │
│  │  • Sequences (Document Numbering)                      │   │
│  └─────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────┘
2.3 Authentication and Authorization
NextAuth.js provides the authentication infrastructure for the system. The authentication system supports multiple credential-based authentication with secure password hashing. User sessions are managed through JWT tokens that provide secure, stateless authentication across the application. The authorization model implements role-based access control (RBAC) with distinct user roles including administrator, manager, and staff, each with specific permissions governing their access to system features and data.

3. Data Model Specification
3.1 Core Entities
3.1.1 Users and Authentication
The appuser table stores all system users with essential profile information including first name, last name, username, email, and hashed password. The role field implements the RBAC system, determining user permissions throughout the application. Additional fields track user status (active/inactive) and timestamps for creation and modification. The system includes automatic timestamp updates through database triggers, ensuring audit Trail accuracy.

Field	Type	Constraints	Description
id	SERIAL	PRIMARY KEY	Unique identifier
first_name	VARCHAR(20)	NOT NULL	User's first name
last_name	VARCHAR(20)	NOT NULL	User's last name
username	VARCHAR(150)	NOT NULL	Unique username
email	VARCHAR(150)	UNIQUE, NOT NULL	User's email address
password	TEXT	NOT NULL	Hashed password
role	VARCHAR(10)	NOT NULL	User role (admin, manager, staff)
is_active	BOOLEAN	DEFAULT TRUE	Account status
created_at	TIMESTAMP	DEFAULT NOW()	Creation timestamp
updated_at	TIMESTAMP	DEFAULT NOW()	Last modification
3.1.2 Partners: Customers and Suppliers
The system manages two types of partners: customers and suppliers. Both share similar structures supporting different partner types (person, enterprise, association) through the partner_type enum. Partner records include name, tax identification numbers (ICE), contact information (phone, email), and address. The balance field tracks financial standing, while audit fields record creation and modification metadata. A key feature implemented through database triggers is partner versioning: when documents are created, the system automatically snapshots the partner's current name and address, preserving historical accuracy even if partner details change later.

The customers and suppliers tables share the following structure:

Field	Type	Constraints	Description
id	SERIAL	PRIMARY KEY	Unique identifier
name	VARCHAR(200)	NOT NULL	Partner name
type	partner_type		Enum: person, enterprise, association
balance	NUMERIC(20,2)	DEFAULT 0	Current balance
ice	NUMERIC(15)		Tax identification number
phone	VARCHAR(50)		Contact phone
email	VARCHAR(150)		Contact email
address	TEXT		Physical address
created_by	INTEGER	REFERENCES appuser(id)	Creating user
updated_by	INTEGER	REFERENCES appuser(id)	Last modifying user
created_at	TIMESTAMP	DEFAULT NOW()	Creation timestamp
updated_at	TIMESTAMP	DEFAULT NOW()	Last modification
3.1.3 Workers/Employees
The workers table maintains employee records including personal information (first name, last name, email, phone), role within the organization, and salary information. These records are used for internal workforce management and can be integrated with payroll or budgeting modules.

3.2 Product Management
3.2.1 Products
The products table forms the core of the inventory management system. Products are categorized with support for four distinct product types defined through the product_type enum: simple (standard products), composed (kits or bundles), service (non-physical offerings), and box (packaged product sets). Each product stores pricing information including buy price (both HT and TTC - excluding and including tax), selling price, and pricing method (fixed or percentage-based). The tax reference links products to applicable tax rates, while the stock_alert threshold enables low-stock notifications.

Field	Type	Constraints	Description
id	SERIAL	PRIMARY KEY	Unique identifier
category_id	INTEGER	REFERENCES categories	Product category
name	VARCHAR(200)	NOT NULL	Product name
image_url	TEXT		Product image URL
image_data	BYTEA		Product image binary
product_type	product_type	NOT NULL, DEFAULT 'simple'	Type enum
buy_price_ht	NUMERIC(20,2)	NOT NULL	Purchase price excluding tax
tax_id	INTEGER	REFERENCES tax	Applicable tax rate
buy_price_ttc	NUMERIC(20,2)	NOT NULL	Purchase price including tax
pricing	pricing_method	NOT NULL	Pricing method enum
percentage	NUMERIC(5,2)	DEFAULT -1	Percentage for pricing
sell_price	NUMERIC(20,2)	NOT NULL	Selling price
stock_alert	NUMERIC(20,2)	DEFAULT 0	Low stock threshold
installation_cost	NUMERIC(20,2)	DEFAULT 0	Installation cost if applicable
created_by	INTEGER	REFERENCES appuser(id)	Creating user
updated_by	INTEGER	REFERENCES appuser(id)	Last modifying user
created_at	TIMESTAMP	DEFAULT NOW()	Creation timestamp
updated_at	TIMESTAMP	DEFAULT NOW()	Last modification
3.2.2 Categories and Tax
The categories table provides hierarchical organization for products with name and audit fields. The tax table stores tax rates with unique rate values, enabling consistent tax calculations across the system. Both tables support the audit logging system for complete change tracking.

3.2.3 Product Variants: Boxes and Composed Products
The system supports two advanced product types requiring special handling. Composed products (kits) are defined through the product_components table, which establishes relationships between a kit product and its constituent components with quantities. This enables the system to manage complex product offerings while maintaining accurate inventory tracking at the component level.

Box products represent pre-packaged sets of simple products. The boxes table links a simple product to a box product variant, storing the quantity of simple products in each box. Database triggers automatically synchronize box product details with their simple product counterparts, updating names and prices based on component changes.

3.3 Inventory and Warehousing
3.3.1 Warehouses
The warehouses table defines storage locations within the organization. Each warehouse has a name, optional location description, and audit fields. Warehouses serve as the context for all stock operations, enabling multi-location inventory management.

3.3.2 Stock Management
The stock table implements quantity tracking per product per warehouse using a composite primary key (warehouse_id, product_id). The qty field stores current stock levels with a check constraint ensuring non-negative values. This design supports real-time inventory visibility across multiple warehouse locations.

The stock_movements table provides complete audit trail of all stock changes, recording the product, warehouse, quantity change, movement type (in/out), source (sale, purchase, manual), and reference to the originating document. This historical data enables sophisticated reporting and analysis of inventory trends.

3.3.3 Stock Calculation Views
The v_products view presents products with computed total_stock values that differ based on product type. For simple products, total_stock is the sum across all warehouses. Box products calculate virtual stock as the floor division of simple product stock by box quantity. Composed products display the minimum available stock across their components, reflecting the limiting factor in kit availability.

The v_stock_details view provides a comprehensive inventory status report including product name, warehouse name, current quantity, stock alert threshold, and computed status (IN_STOCK, LOW_STOCK, OUT_OF_STOCK). This view supports dashboard displays and alert systems.

3.4 Document Management
3.4.1 Sales Documents
The sales document flow consists of four interconnected document types representing the progression from quote to final sale.

Quotes serve as preliminary sales documents capturing customer requests with product offerings, quantities, and prices. The quote includes validity period (days), status tracking (draft, accepted, rejected), and totals (HT, TVA, TTC). Quote items reference products with quantities, prices, and computed totals. The system auto-generates quote numbers through database sequences.

Sales delivery notes represent goods shipped to customers. They reference the originating warehouse, customer, and include all delivery details with line items. Delivery notes track status (draft, validated) and can be marked as invoiced. Stock is automatically reduced when delivery notes are validated through database triggers.

Sales invoices are the primary billing documents capturing the financial transaction. Invoices include date, due date for payment, customer reference, and complete financial totals (HT, TVA, TTC). The status field tracks payment state (draft, paid, unpaid, partial) with automatic updates through payment triggers. Invoices can be created directly or generated from delivery notes through document relationships.

Sales returns handle customer returns, creating stock adjustments and financial credits. Returns reference the originating customer, warehouse, reason, and include complete return details with financial totals.

3.4.2 Purchase Documents
The purchase document flow mirrors the sales flow but with reversed financial and inventory implications.

Purchase orders represent requests to suppliers for goods. They include supplier reference, order validity, status tracking (draft, ordered, received), and financial totals. Order items specify products, quantities, and prices.

Purchase delivery notes record goods received from suppliers. They reference the supplier, receiving warehouse, and include line items with quantities and prices. Status indicates receipt state (pending, received). Validated delivery notes trigger stock increases through database triggers.

Purchase invoices represent supplier billing for received goods. They track payment status (draft, unpaid, paid, partial) with automatic updates as payments are recorded. Invoice items record products, quantities, and prices for accurate accounting.

Purchase returns handle returns to suppliers with appropriate stock and financial adjustments.

3.4.3 Document Numbering
The system implements automatic document numbering through PostgreSQL sequences starting at 1000 for each document type. Database triggers automatically assign numbers on insert if not provided, ensuring consistent, gap-free numbering. Separate sequences exist for quotes, sales invoices, sales delivery notes, sales returns, purchase orders, purchase delivery notes, purchase invoices, and purchase returns.

3.5 Financial Management
3.5.1 Payments
Customer payments record payments against sales invoices with amount, payment method (cash, card, bank, cheque), and optional notes. Database triggers automatically update invoice status based on payment totals, transitioning from unpaid to partial or paid as appropriate.

Supplier payments mirror customer payments for purchase invoices, tracking amounts, methods, and updating invoice status accordingly.

3.5.2 Budget Management
The budgeting module enables financial planning and expense tracking. Budget categories define organizational expense categories with descriptions. Budgets establish spending limits for specific categories within date ranges, enabling period-based financial control. Expenses record actual expenditures against categories and budgets, supporting one-time or monthly recurring expense types.

4. Functional Specification
4.1 Authentication and Authorization
The authentication system provides secure access control through NextAuth.js integration. Users authenticate with username and password, receiving JWT sessions for subsequent requests. The role-based authorization system defines three primary roles:

Administrator users have full system access including user management, system configuration, and all operational features. Manager users can access operational features and reporting but cannot modify system configuration or manage other users. Staff users have limited access focused on their daily operational tasks such as creating quotes, processing deliveries, or recording payments.

Session management includes automatic token refresh, secure logout that clears all session data, and optional session timeout for enhanced security. The system logs authentication events for security auditing.

4.2 Dashboard and Navigation
The dashboard provides a centralized view of business operations with key performance indicators and quick access to common tasks. Dashboard components include today's activities summary showing pending orders, recent invoices, and low-stock alerts. Financial overview displays current period revenue, outstanding payments, and budget status. Quick action buttons enable rapid access to frequent tasks like creating new quotes, invoices, or processing deliveries.

The navigation system organizes functionality into logical groupings: Dashboard, Sales (quotes, delivery notes, invoices, returns), Purchases (orders, delivery notes, invoices, returns), Inventory (products, stock, warehouses), Partners (customers, suppliers), Finance (payments, budgets, expenses), and Settings (users, categories, tax rates).

4.3 Sales Management
4.3.1 Quote Management
Users create quotes by selecting a customer and adding products with quantities. The system calculates prices based on product pricing configuration and applies appropriate tax rates. Quote validity periods default to 30 days but can be customized. Users can add notes and terms to quote documents.

The quote listing displays all quotes with filtering by status (draft, accepted, rejected) and date range. Users can modify draft quotes, convert accepted quotes to delivery notes or invoices, and print or export quotes in standard formats. Quote acceptance workflow updates status and creates audit records.

4.3.2 Delivery Note Processing
Delivery notes can be created standalone or generated from accepted quotes. When creating from quotes, the system transfers line items automatically. Users select the warehouse from which goods will be shipped and confirm quantities.

Upon validation, the delivery note status changes and database triggers automatically reduce stock levels in the specified warehouse. The system records stock movements with source reference for complete traceability. Delivery notes can be marked as invoiced when billing is processed.

4.3.3 Invoice Management
Sales invoices represent the financial core of sales transactions. They can be created directly or generated from validated delivery notes, maintaining document relationships for audit purposes. Invoice creation captures customer details as of the invoice date (partner versioning), ensuring historical accuracy.

The invoice includes comprehensive financial calculations: subtotal (HT), tax amounts by rate, and grand total (TTC). Due dates support payment term management. Invoice status automatically reflects payment state as payments are recorded.

The invoice listing supports filtering by status, customer, and date range. Users can record payments against invoices, print or export invoices, and track payment history. Overdue invoice tracking enables collection management.

4.3.4 Sales Returns
Sales returns process customer returns, reversing the inventory and financial impact of original sales. Returns require specification of the return reason and can optionally reference the original invoice or delivery note. Validated returns restore stock to the specified warehouse and create audit records.

4.4 Purchase Management
4.4.1 Purchase Order Processing
Purchase orders initiate the procurement process by capturing supplier, products, quantities, and negotiated prices. Orders can include validity periods and notes for supplier communication. Status tracking progresses from draft through ordered to received.

The purchase order listing displays orders with filtering by status and supplier. Users can modify draft orders, send orders to suppliers, and track order fulfillment. Order receipt transitions status and enables subsequent receiving processes.

4.4.2 Purchase Receiving
Purchase delivery notes record goods received from suppliers. They reference the supplier, specify the receiving warehouse, and list received products with quantities and prices. Validation processes the receipt into inventory through database triggers that increase stock levels.

The receiving workflow supports partial receiving, where orders can be received in multiple shipments. Full receiving transitions the purchase order to received status. Received goods are available for immediate sale or processing.

4.4.3 Supplier Invoices
Purchase invoices capture billing from suppliers for received goods. They can be created directly or linked to purchase delivery notes, maintaining document relationships. Financial totals include subtotal and grand total (TTC) calculations.

Invoice payment processing mirrors sales invoices but in the supplier direction. Recording supplier payments updates invoice status automatically. The system tracks accounts payable balances per supplier.

4.4.4 Purchase Returns
Purchase returns handle returns to suppliers, reducing inventory and creating supplier credits. Returns specify the supplier, warehouse from which goods are returned, and reason documentation. Validation processes returns through inventory adjustments.

4.5 Inventory Management
4.5.1 Product Catalog
The product catalog provides comprehensive product management with support for multiple product types. Simple products represent standard inventory items with buy and sell pricing, tax configuration, and category assignment. Composed products (kits) define bundles with component lists, enabling kit pricing and inventory management at the component level. Service products represent non-physical offerings with pricing but no inventory tracking. Box products define packaged sets of simple products with automatic synchronization.

Product listing supports filtering by category, type, and stock status. Search functionality enables quick product location. Product details display full information including pricing, stock levels across warehouses, and related documents.

4.5.2 Stock Operations
Stock management provides visibility into inventory across all warehouses. The stock overview displays current quantities, status indicators (in-stock, low-stock, out-of-stock), and alert thresholds. Detailed views show per-warehouse stock levels enabling location-specific inventory decisions.

Stock movement history provides complete audit trail of all inventory changes, enabling traceability and analysis. Movements are automatically recorded for all sales, purchases, and returns, with optional manual adjustments supported.

4.5.3 Warehouse Management
Warehouse configuration defines storage locations with names and descriptions. Multi-warehouse support enables geographic distribution, consignment inventory, and location-specific stock control. Default warehouse selection simplifies routine operations while enabling transfers between locations.

4.6 Partner Management
4.6.1 Customer Management
Customer records maintain comprehensive information including contact details, tax identification (ICE), type classification, and financial standing. Customer listing enables searching and filtering by name, type, or balance. Customer detail views display related quotes, orders, invoices, payments, and account history.

Customer-specific pricing and discount structures can be configured through the pricing method and percentage fields. Balance tracking provides visibility into customer payment history and outstanding amounts.

4.6.2 Supplier Management
Supplier records parallel customer structure with supplier-specific information. Supplier listing supports procurement planning and supplier evaluation. Supplier detail views display purchase history, outstanding invoices, and payment records.

4.7 Financial Management
4.7.1 Payment Processing
Payment recording captures customer and supplier payments with amount, method, and reference information. Payment methods include cash, card, bank transfer, and cheque. Automatic invoice status updates reflect payment impact, simplifying receivable and payable management.

Payment listing enables reconciliation and reporting. Filter options support date range, customer/supplier, and payment method analysis. Payment receipts can be printed or exported for customer records.

4.7.2 Budget Management
Budget categories define organizational expense classifications. Budgets establish spending limits per category with start and end dates, enabling period-based financial control. Expense recording tracks actual expenditures against budgets, providing variance analysis and overspend alerts.

Budget reporting displays planned versus actual spending, enabling informed financial decisions. Status indicators highlight categories approaching or exceeding budget limits.

4.8 Reporting and Analytics
The system provides reporting capabilities across all modules. Sales reports include revenue by period, customer analysis, product performance, and invoice aging. Purchase reports cover supplier analysis, spending patterns, and procurement efficiency. Inventory reports show stock levels, movement analysis, and turnover rates. Financial reports encompass profit margins, tax summaries, and budget status.

Report generation supports date range selection, filtering, and export formats. Dashboard visualizations present key metrics with charts and graphs for at-a-glance business intelligence.

5. Business Logic Implementation
5.1 Database Triggers
The PostgreSQL database implements extensive business logic through triggers, ensuring data integrity and automating routine operations.

Timestamp Management Triggers automatically update the updated_at field on record modification. Triggers attached to all major tables ensure audit timestamps are always current without application-level code.

Audit Logging Triggers capture all data modifications in the audit_logs table. Triggers fire after INSERT, UPDATE, and DELETE operations, recording the table name, operation type, old and new values (as JSON), and the user responsible. This comprehensive audit trail supports compliance and troubleshooting.

Document Numbering Triggers automatically assign sequential numbers to new documents. Triggers check for null document numbers and assign values from appropriate sequences, ensuring consistent numbering without application logic.

Partner Versioning Triggers snapshot customer and supplier details when sales or purchase documents are created. This preserves historical accuracy, ensuring that printed documents reflect the partner information as of the document date even if partner records are later modified.

5.2 Stock Management Functions
Stock Lifecycle Management triggers initialize stock records for new products in all warehouses, ensuring every product has inventory records from creation. This automatic initialization prevents stock lookup errors.

Weighted Average Cost (WAC) Calculation function computes inventory cost based on purchase history. The function calculates new average cost when purchases occur, using the formula: (current_stock × current_price + new_qty × new_price) / (current_stock + new_qty). This provides accurate cost of goods sold for financial reporting.

Unified Stock Synchronization function handles all stock changes through a comprehensive trigger function. It determines stock impact based on document type (sales reduce stock, purchases increase stock), validates document status before processing (only validated documents affect stock), handles composed products by adjusting component stock levels, and records all movements in the stock_movements table for traceability.

Invoice Status Update Functions automatically transition invoice status based on payment records. Sales invoice status changes to paid when total payments equal or exceed the invoice total, partial when payments exist but are insufficient, and remains unpaid when no payments are recorded. Purchase invoice status updates follow the same logic for supplier invoices.

5.3 Box Product Synchronization
The system implements automatic box product management through triggers. When a new box is created from a simple product, the trigger automatically creates the corresponding box product with calculated pricing. Box name updates synchronize across the relationship when simple product names change. Quantity modifications update box pricing accordingly. Product deletion cascades to remove associated box products.

6. User Interface Specification
6.1 Design System
The user interface employs TailwindCSS for styling with a design system built on Radix UI primitives. The color scheme uses a professional palette suitable for business applications, with primary actions in blue tones, destructive actions in red, and success states in green. The typography system uses a clean sans-serif font with clear hierarchy through size and weight variations.

Component design follows accessibility standards with proper contrast ratios, keyboard navigation, and screen reader support. The interface supports both light and dark modes through TailwindCSS configuration.

6.2 Layout Structure
The application uses a consistent layout with sidebar navigation, top header bar, and main content area. The sidebar provides persistent navigation with collapsible sections for mobile responsiveness. The header includes user menu, notifications, and quick actions. The content area adapts to screen size with responsive grids and appropriate spacing.

6.3 Forms and Data Entry
Forms use consistent styling with clear labels, validation feedback, and logical field grouping. Required field indicators and validation messages appear inline. Data tables provide sortable columns, pagination, and row actions. Search and filter controls appear contextually near relevant data.

6.4 Responsive Design
The interface adapts to various screen sizes from mobile phones to large desktop monitors. Navigation collapses to hamburger menus on smaller screens. Tables become scrollable or transform to card layouts on mobile. Touch-friendly targets ensure usability on tablet devices.

7. Security and Compliance
7.1 Data Security
Password hashing protects user credentials using industry-standard algorithms. Session management through JWT tokens provides secure, stateless authentication. Role-based access control limits data visibility and operation permissions based on user roles.

7.2 Audit Trail
Comprehensive audit logging captures all data modifications with user attribution and timestamps. The audit_logs table stores JSON representations of before and after states, enabling complete change tracking. Document relationships preserve transaction history and support reconciliation.

7.3 Data Integrity
Database constraints enforce data validity at the storage level. Foreign key relationships maintain referential integrity. Check constraints prevent invalid data entry (e.g., negative stock quantities). Trigger-based logic ensures business rules are consistently applied regardless of entry point.

8. Non-Functional Requirements
8.1 Performance
The system should respond to user interactions within acceptable timeframes. Database queries should be optimized through appropriate indexing. The application should handle concurrent users efficiently through session management and connection pooling.

8.2 Scalability
The architecture supports growth through horizontal scaling capabilities. Database design accommodates increased data volumes through proper indexing and query optimization. The modular structure enables feature expansion without major refactoring.

8.3 Maintainability
Code organization follows Next.js best practices with clear separation of concerns. Database schema includes documentation through comments and naming conventions. The trigger and function architecture centralizes business logic, reducing duplication and ensuring consistency.

9. Future Considerations
9.1 Potential Enhancements
Future development may include multi-company support for organizations with multiple legal entities. Currency and exchange rate management would enable international operations. Enhanced reporting with customizable report builder and scheduled report generation. Integration capabilities with third-party systems through API development. Mobile applications for warehouse and field operations.

9.2 Extension Points
The database schema design includes extension points for additional functionality. The notification system provides infrastructure for alerts and workflows. The settings table supports user preference storage. Document relationship modeling enables complex workflow automation.

10. Appendix
10.1 Database Schema Summary
Category	Tables	Key Features
Authentication	appuser	User management, roles
Partners	customers, suppliers	Partner versioning, balance tracking
Products	products, categories, tax	Multiple product types, pricing methods
Inventory	warehouses, stock, stock_movements	Multi-warehouse, movement tracking
Sales	quotes, sales_delivery_notes, sales_invoices, sales_returns	Complete sales flow
Purchases	purchase_orders, purchase_delivery_notes, purchase_invoices, purchase_returns	Complete purchase flow
Finance	customer_payments, supplier_payments, budgets, expenses	Payment tracking, budgeting
System	audit_logs, document_relationships, notification	Audit, relationships, notifications
10.2 Enumerated Types
Type	Values	Usage
partner_type	person, enterprise, association	Customer/supplier classification
pricing_method	fixed, percentage	Product pricing approach
sales_quote_status	draft, accepted, rejected	Quote workflow
delivery_note_status	draft, validated	Delivery processing
invoice_status	draft, paid, unpaid, partial	Payment tracking
purchase_order_status	draft, ordered, received	Order fulfillment
stock_movement_type	in, out	Movement direction
stock_movement_source	sale, purchase, manual	Movement origin
payment_method	cash, card, bank, cheque	Payment types
product_type	simple, composed, service, box	Product classification

---
**Status: HISTORICAL — superseded as a faithful description by ARCHITECTURE.md.**<br/><br/>**Note (2026-12-13):** this document is kept for historical record. The implementation has diverged: no NextAuth (custom signed sessions), no Redis/BullMQ/S3, no Electron/Prisma, no transaction-scoped sequence diagrams (transactions now wrap server actions), and role names differ. The authoritative descriptions of what exists are ARCHITECTURE.md and the code. See also scripts/schema.sql for the real data model.
