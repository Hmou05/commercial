-- Current sql file was generated after introspecting the database
-- If you want to run this migration please uncomment this code before executing migrations
/*
CREATE TYPE "public"."cheque_status" AS ENUM('unclaimed', 'claimed', 'cancelled');--> statement-breakpoint
CREATE TYPE "public"."delivery_note_status" AS ENUM('draft', 'validated');--> statement-breakpoint
CREATE TYPE "public"."invoice_status" AS ENUM('draft', 'paid', 'unpaid', 'partial', 'overdue');--> statement-breakpoint
CREATE TYPE "public"."partner_type" AS ENUM('person', 'enterprise', 'association');--> statement-breakpoint
CREATE TYPE "public"."payment_method" AS ENUM('cash', 'card', 'bank', 'cheque', 'LCN');--> statement-breakpoint
CREATE TYPE "public"."pricing_method" AS ENUM('fixed', 'percentage');--> statement-breakpoint
CREATE TYPE "public"."product_type" AS ENUM('simple', 'composed', 'service');--> statement-breakpoint
CREATE TYPE "public"."purchase_delivery_status" AS ENUM('received', 'pending');--> statement-breakpoint
CREATE TYPE "public"."purchase_invoice_status" AS ENUM('draft', 'unpaid', 'paid', 'partial', 'overdue');--> statement-breakpoint
CREATE TYPE "public"."purchase_order_status" AS ENUM('draft', 'ordered', 'received');--> statement-breakpoint
CREATE TYPE "public"."sales_quote_status" AS ENUM('draft', 'accepted', 'rejected');--> statement-breakpoint
CREATE TYPE "public"."stock_movement_source" AS ENUM('sale', 'purchase', 'manual');--> statement-breakpoint
CREATE TYPE "public"."stock_movement_type" AS ENUM('in', 'out');--> statement-breakpoint
CREATE SEQUENCE "public"."sales_quotes_number_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1000 CACHE 1;--> statement-breakpoint
CREATE SEQUENCE "public"."sales_invoices_number_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1000 CACHE 1;--> statement-breakpoint
CREATE SEQUENCE "public"."sales_delivery_notes_number_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1000 CACHE 1;--> statement-breakpoint
CREATE SEQUENCE "public"."sales_returns_number_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1000 CACHE 1;--> statement-breakpoint
CREATE SEQUENCE "public"."purchase_order_number_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1000 CACHE 1;--> statement-breakpoint
CREATE SEQUENCE "public"."purchase_delivery_note_number_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1000 CACHE 1;--> statement-breakpoint
CREATE SEQUENCE "public"."purchase_invoice_number_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1000 CACHE 1;--> statement-breakpoint
CREATE SEQUENCE "public"."purchase_return_number_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1000 CACHE 1;--> statement-breakpoint
CREATE TABLE "appuser" (
	"id" serial PRIMARY KEY NOT NULL,
	"first_name" varchar(20) NOT NULL,
	"last_name" varchar(20) NOT NULL,
	"username" varchar(150) NOT NULL,
	"email" varchar(150) NOT NULL,
	"password" varchar(60) NOT NULL,
	"role" varchar(10) NOT NULL,
	"is_active" boolean DEFAULT true,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	CONSTRAINT "appuser_email_key" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "customers" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" varchar(200) NOT NULL,
	"type" "partner_type",
	"balance" numeric(20, 2) DEFAULT '0',
	"ice" numeric(15, 0),
	"phone" varchar(50),
	"email" varchar(150),
	"address" text,
	"created_by" integer,
	"updated_by" integer,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "suppliers" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" varchar(200) NOT NULL,
	"type" "partner_type",
	"balance" numeric(20, 2) DEFAULT '0',
	"ice" numeric(15, 0),
	"phone" varchar(50),
	"email" varchar(150),
	"address" text,
	"created_by" integer,
	"updated_by" integer,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "categories" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" varchar(150) NOT NULL,
	"created_by" integer,
	"updated_by" integer,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "tax" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" varchar(50) NOT NULL,
	"rate" numeric(5, 2) NOT NULL,
	"created_by" integer,
	"updated_by" integer,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	CONSTRAINT "tax_name_key" UNIQUE("name")
);
--> statement-breakpoint
CREATE TABLE "products" (
	"id" serial PRIMARY KEY NOT NULL,
	"category_id" integer,
	"name" varchar(200) NOT NULL,
	"image_url" text,
	"image_data" "bytea",
	"product_type" "product_type" DEFAULT 'simple' NOT NULL,
	"buy_price_ht" numeric(20, 2) NOT NULL,
	"tax_id" integer,
	"buy_price_ttc" numeric(20, 2) NOT NULL,
	"pricing" "pricing_method" NOT NULL,
	"percentage" numeric(5, 2) DEFAULT '-1',
	"sell_price" numeric(20, 2) NOT NULL,
	"stock_alert" numeric(20, 2) DEFAULT '0',
	"installation_cost" numeric(20, 2) DEFAULT '0',
	"created_by" integer,
	"updated_by" integer,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	CONSTRAINT "products_stock_alert_check" CHECK (stock_alert >= (0)::numeric)
);
--> statement-breakpoint
CREATE TABLE "product_components" (
	"id" serial PRIMARY KEY NOT NULL,
	"kit_product_id" integer NOT NULL,
	"component_product_id" integer NOT NULL,
	"quantity" numeric(20, 3) DEFAULT '1' NOT NULL,
	"created_at" timestamp DEFAULT now(),
	CONSTRAINT "product_components_kit_product_id_component_product_id_key" UNIQUE("kit_product_id","component_product_id"),
	CONSTRAINT "product_components_quantity_check" CHECK (quantity > (0)::numeric)
);
--> statement-breakpoint
CREATE TABLE "warehouses" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" varchar(150) NOT NULL,
	"location" varchar(200),
	"created_by" integer,
	"updated_by" integer,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "stock_movements" (
	"id" serial PRIMARY KEY NOT NULL,
	"warehouse_id" integer,
	"product_id" integer,
	"qty" numeric(12, 3) NOT NULL,
	"type" "stock_movement_type" NOT NULL,
	"source" "stock_movement_source" NOT NULL,
	"reference_id" integer,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "quotes" (
	"id" serial PRIMARY KEY NOT NULL,
	"customer_id" integer,
	"partner_name" varchar(200),
	"partner_address" text,
	"quote_number" integer,
	"date" date NOT NULL,
	"validity_days" integer DEFAULT 30,
	"notes" text,
	"total_ht" numeric NOT NULL,
	"tva" integer,
	"total_ttc" numeric NOT NULL,
	"status" "sales_quote_status" DEFAULT 'draft' NOT NULL,
	"created_by" integer,
	"updated_by" integer,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	CONSTRAINT "quotes_quote_number_key" UNIQUE("quote_number")
);
--> statement-breakpoint
CREATE TABLE "quote_items" (
	"id" serial PRIMARY KEY NOT NULL,
	"quote_id" integer,
	"product_id" integer,
	"qty" numeric(20, 3) DEFAULT '0' NOT NULL,
	"price" numeric(20, 2) DEFAULT '0' NOT NULL,
	"total" numeric(20, 2) NOT NULL,
	"order_no" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sales_delivery_notes" (
	"id" serial PRIMARY KEY NOT NULL,
	"customer_id" integer,
	"partner_name" varchar(200),
	"partner_address" text,
	"warehouse_id" integer,
	"delivery_note_number" integer,
	"date" date NOT NULL,
	"total_ht" numeric NOT NULL,
	"tva" numeric NOT NULL,
	"total_ttc" numeric NOT NULL,
	"notes" text,
	"status" "delivery_note_status" DEFAULT 'draft' NOT NULL,
	"invoiced" boolean DEFAULT false,
	"created_by" integer,
	"updated_by" integer,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	CONSTRAINT "sales_delivery_notes_delivery_note_number_key" UNIQUE("delivery_note_number")
);
--> statement-breakpoint
CREATE TABLE "sales_delivery_note_items" (
	"id" serial PRIMARY KEY NOT NULL,
	"delivery_note_id" integer,
	"product_id" integer,
	"qty" numeric(20, 3) NOT NULL,
	"price" numeric(20, 2),
	"total" numeric(20, 2),
	"order_no" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sales_invoices" (
	"id" serial PRIMARY KEY NOT NULL,
	"warehouse_id" integer,
	"customer_id" integer,
	"partner_name" varchar(200),
	"partner_address" text,
	"invoice_number" integer,
	"date" date NOT NULL,
	"due_date" date,
	"notes" text,
	"total_ht" numeric NOT NULL,
	"total_tva" numeric NOT NULL,
	"total_ttc" numeric NOT NULL,
	"amount_paid" numeric(20, 2) DEFAULT '0',
	"status" "invoice_status" DEFAULT 'unpaid' NOT NULL,
	"created_by" integer,
	"updated_by" integer,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	CONSTRAINT "sales_invoices_invoice_number_key" UNIQUE("invoice_number")
);
--> statement-breakpoint
CREATE TABLE "sales_invoice_items" (
	"id" serial PRIMARY KEY NOT NULL,
	"invoice_id" integer,
	"product_id" integer,
	"qty" numeric(20, 3) NOT NULL,
	"price" numeric(20, 2) NOT NULL,
	"total" numeric(20, 2) NOT NULL,
	"order_no" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sales_returns" (
	"id" serial PRIMARY KEY NOT NULL,
	"return_number" integer,
	"return_date" timestamp DEFAULT now(),
	"customer_id" integer,
	"partner_name" varchar(200),
	"partner_address" text,
	"warehouse_id" integer,
	"status" "delivery_note_status" DEFAULT 'draft' NOT NULL,
	"reason" text,
	"total_ht" numeric NOT NULL,
	"total_tva" numeric NOT NULL,
	"total_ttc" numeric NOT NULL,
	"created_by" integer,
	"updated_by" integer,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	CONSTRAINT "sales_returns_return_number_key" UNIQUE("return_number")
);
--> statement-breakpoint
CREATE TABLE "sales_return_items" (
	"id" serial PRIMARY KEY NOT NULL,
	"return_id" integer,
	"product_id" integer,
	"qty" numeric(20, 3) NOT NULL,
	"price" numeric(20, 2) NOT NULL,
	"total" numeric(20, 2) NOT NULL,
	"order_no" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "purchase_orders" (
	"id" serial PRIMARY KEY NOT NULL,
	"supplier_id" integer,
	"partner_name" varchar(200),
	"partner_address" text,
	"order_id" text NOT NULL,
	"order_number" integer,
	"date" date NOT NULL,
	"validity_days" integer DEFAULT 30,
	"notes" text,
	"total_ht" numeric NOT NULL,
	"total_ttc" numeric NOT NULL,
	"status" "purchase_order_status" DEFAULT 'draft' NOT NULL,
	"created_by" integer,
	"updated_by" integer,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	CONSTRAINT "purchase_orders_order_number_key" UNIQUE("order_number")
);
--> statement-breakpoint
CREATE TABLE "purchase_order_items" (
	"id" serial PRIMARY KEY NOT NULL,
	"order_id" integer,
	"product_id" integer,
	"qty" numeric(20, 3) NOT NULL,
	"price" numeric(20, 2) NOT NULL,
	"order_no" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "purchase_delivery_notes" (
	"id" serial PRIMARY KEY NOT NULL,
	"supplier_id" integer,
	"partner_name" varchar(200),
	"partner_address" text,
	"warehouse_id" integer,
	"delivery_note_id" text NOT NULL,
	"delivery_note_number" integer,
	"date" date NOT NULL,
	"total_ht" numeric NOT NULL,
	"total_ttc" numeric NOT NULL,
	"notes" text,
	"status" "purchase_delivery_status" DEFAULT 'pending' NOT NULL,
	"invoiced" boolean DEFAULT false,
	"created_by" integer,
	"updated_by" integer,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	CONSTRAINT "purchase_delivery_notes_delivery_note_number_key" UNIQUE("delivery_note_number")
);
--> statement-breakpoint
CREATE TABLE "purchase_delivery_note_items" (
	"id" serial PRIMARY KEY NOT NULL,
	"delivery_note_id" integer,
	"product_id" integer,
	"qty" numeric(20, 3) NOT NULL,
	"price" numeric(20, 2),
	"total" numeric(20, 2),
	"order_no" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "purchase_invoices" (
	"id" serial PRIMARY KEY NOT NULL,
	"warehouse_id" integer,
	"supplier_id" integer,
	"partner_name" varchar(200),
	"partner_address" text,
	"invoice_id" text NOT NULL,
	"invoice_number" integer,
	"date" date NOT NULL,
	"due_date" date,
	"notes" text,
	"total_ht" numeric NOT NULL,
	"total_ttc" numeric NOT NULL,
	"amount_paid" numeric(20, 2) DEFAULT '0',
	"status" "purchase_invoice_status" DEFAULT 'unpaid' NOT NULL,
	"created_by" integer,
	"updated_by" integer,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	CONSTRAINT "purchase_invoices_invoice_number_key" UNIQUE("invoice_number")
);
--> statement-breakpoint
CREATE TABLE "purchase_invoice_items" (
	"id" serial PRIMARY KEY NOT NULL,
	"invoice_id" integer,
	"product_id" integer,
	"qty" numeric(20, 3) NOT NULL,
	"price" numeric(20, 2) NOT NULL,
	"total" numeric(20, 2) NOT NULL,
	"order_no" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "purchase_returns" (
	"id" serial PRIMARY KEY NOT NULL,
	"return_number" integer,
	"return_date" timestamp DEFAULT now(),
	"supplier_id" integer,
	"partner_name" varchar(200),
	"partner_address" text,
	"warehouse_id" integer,
	"status" "delivery_note_status" DEFAULT 'draft' NOT NULL,
	"reason" text,
	"total_ht" numeric NOT NULL,
	"total_tva" numeric NOT NULL,
	"total_ttc" numeric NOT NULL,
	"created_by" integer,
	"updated_by" integer,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	CONSTRAINT "purchase_returns_return_number_key" UNIQUE("return_number")
);
--> statement-breakpoint
CREATE TABLE "purchase_return_items" (
	"id" serial PRIMARY KEY NOT NULL,
	"return_id" integer,
	"product_id" integer,
	"qty" numeric(20, 3) NOT NULL,
	"price" numeric(20, 2) NOT NULL,
	"total" numeric(20, 2) NOT NULL,
	"order_no" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "customer_payments" (
	"id" serial PRIMARY KEY NOT NULL,
	"invoice_id" integer,
	"amount" numeric NOT NULL,
	"method" "payment_method" NOT NULL,
	"notes" text,
	"cheque_date" date,
	"claiming_date" date,
	"cheque_status" "cheque_status" DEFAULT 'unclaimed',
	"created_at" timestamp DEFAULT now(),
	"created_by" integer,
	"updated_by" integer,
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "customer_product_prices" (
	"id" serial PRIMARY KEY NOT NULL,
	"customer_id" integer NOT NULL,
	"product_id" integer NOT NULL,
	"price" numeric(20, 2) NOT NULL,
	"updated_at" timestamp DEFAULT now(),
	CONSTRAINT "customer_product_prices_customer_id_product_id_key" UNIQUE("customer_id","product_id")
);
--> statement-breakpoint
CREATE TABLE "supplier_payments" (
	"id" serial PRIMARY KEY NOT NULL,
	"invoice_id" integer,
	"amount" numeric NOT NULL,
	"method" "payment_method" NOT NULL,
	"notes" text,
	"cheque_date" date,
	"claiming_date" date,
	"cheque_status" "cheque_status" DEFAULT 'unclaimed',
	"created_at" timestamp DEFAULT now(),
	"created_by" integer,
	"updated_by" integer,
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "payment_methods" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" varchar(100) NOT NULL,
	"is_active" boolean DEFAULT true,
	"created_at" timestamp DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT "payment_methods_name_key" UNIQUE("name")
);
--> statement-breakpoint
CREATE TABLE "workers" (
	"id" serial PRIMARY KEY NOT NULL,
	"first_name" varchar(100) NOT NULL,
	"last_name" varchar(100) NOT NULL,
	"email" varchar(255),
	"phone" varchar(20),
	"role" varchar(100),
	"salary" numeric(15, 2) DEFAULT '0',
	"status" varchar(50) DEFAULT 'active',
	"hire_date" date,
	"created_at" timestamp DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT "workers_email_key" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "tasks" (
	"id" serial PRIMARY KEY NOT NULL,
	"title" varchar(255) NOT NULL,
	"description" text,
	"status" varchar(50) DEFAULT 'todo',
	"priority" varchar(50) DEFAULT 'medium',
	"position_index" integer DEFAULT 0,
	"worker_id" integer,
	"created_by" integer,
	"due_date" date,
	"created_at" timestamp DEFAULT CURRENT_TIMESTAMP,
	"updated_at" timestamp DEFAULT CURRENT_TIMESTAMP
);
--> statement-breakpoint
CREATE TABLE "budgets" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" varchar(255) NOT NULL,
	"year" integer NOT NULL,
	"total_amount" numeric(15, 2) DEFAULT '0' NOT NULL,
	"spent_amount" numeric(15, 2) DEFAULT '0' NOT NULL,
	"created_by" integer,
	"updated_by" integer,
	"created_at" timestamp DEFAULT CURRENT_TIMESTAMP,
	"updated_at" timestamp DEFAULT CURRENT_TIMESTAMP
);
--> statement-breakpoint
CREATE TABLE "notification" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer,
	"title" varchar(255) NOT NULL,
	"message" text,
	"notification_type" varchar(50),
	"related_entity_type" varchar(50),
	"related_entity_id" integer,
	"priority" varchar(20) DEFAULT 'LOW',
	"is_read" boolean DEFAULT false,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "expenses" (
	"id" serial PRIMARY KEY NOT NULL,
	"budget_id" integer,
	"type" varchar(20) DEFAULT 'one-time',
	"amount" numeric(20, 2) DEFAULT '0' NOT NULL,
	"date" date DEFAULT CURRENT_DATE NOT NULL,
	"description" text,
	"payment_method" "payment_method" DEFAULT 'cash',
	"reference_number" varchar(100),
	"created_by" integer,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	CONSTRAINT "expenses_type_check" CHECK ((type)::text = ANY ((ARRAY['one-time'::character varying, 'monthly'::character varying])::text[]))
);
--> statement-breakpoint
CREATE TABLE "audit_logs" (
	"id" serial PRIMARY KEY NOT NULL,
	"table_name" text,
	"record_id" integer,
	"operation" text,
	"old_values" jsonb,
	"new_values" jsonb,
	"changed_by" integer,
	"ip_address" varchar(45),
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "document_relationships" (
	"id" serial PRIMARY KEY NOT NULL,
	"parent_document_type" varchar(50) NOT NULL,
	"parent_document_id" integer NOT NULL,
	"child_document_type" varchar(50) NOT NULL,
	"child_document_id" integer NOT NULL,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "document_templates" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" varchar(255) NOT NULL,
	"document_type" varchar(50) NOT NULL,
	"content_html" text,
	"is_default" boolean DEFAULT false,
	"created_by" integer,
	"created_at" timestamp DEFAULT CURRENT_TIMESTAMP
);
--> statement-breakpoint
CREATE TABLE "notification_preference" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer,
	"notification_type" varchar(50) NOT NULL,
	"in_app_enabled" boolean DEFAULT true,
	"desktop_enabled" boolean DEFAULT false,
	"sound_enabled" boolean DEFAULT false,
	"email_enabled" boolean DEFAULT false,
	"whatsapp_enabled" boolean DEFAULT false,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	CONSTRAINT "notification_preference_user_id_notification_type_key" UNIQUE("user_id","notification_type")
);
--> statement-breakpoint
CREATE TABLE "scheduled_notifications" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer,
	"title" varchar(255) NOT NULL,
	"message" text,
	"notification_type" varchar(50),
	"related_entity_type" varchar(50),
	"related_entity_id" integer,
	"priority" varchar(20) DEFAULT 'LOW',
	"scheduled_for" timestamp NOT NULL,
	"status" varchar(20) DEFAULT 'PENDING',
	"error_message" text,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "settings" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer,
	"category" varchar(50) NOT NULL,
	"settings" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	CONSTRAINT "settings_user_id_category_key" UNIQUE("user_id","category")
);
--> statement-breakpoint
CREATE TABLE "stock" (
	"warehouse_id" integer NOT NULL,
	"product_id" integer NOT NULL,
	"qty" numeric(20, 3) DEFAULT '0' NOT NULL,
	CONSTRAINT "stock_pkey" PRIMARY KEY("warehouse_id","product_id"),
	CONSTRAINT "stock_qty_check" CHECK (qty >= (0)::numeric)
);
--> statement-breakpoint
ALTER TABLE "customers" ADD CONSTRAINT "customers_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "public"."appuser"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "customers" ADD CONSTRAINT "customers_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "public"."appuser"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "suppliers" ADD CONSTRAINT "suppliers_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "public"."appuser"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "suppliers" ADD CONSTRAINT "suppliers_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "public"."appuser"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "categories" ADD CONSTRAINT "categories_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "public"."appuser"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "categories" ADD CONSTRAINT "categories_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "public"."appuser"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tax" ADD CONSTRAINT "tax_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "public"."appuser"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tax" ADD CONSTRAINT "tax_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "public"."appuser"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "products" ADD CONSTRAINT "products_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "products" ADD CONSTRAINT "products_tax_id_fkey" FOREIGN KEY ("tax_id") REFERENCES "public"."tax"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "products" ADD CONSTRAINT "products_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "public"."appuser"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "products" ADD CONSTRAINT "products_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "public"."appuser"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "product_components" ADD CONSTRAINT "product_components_kit_product_id_fkey" FOREIGN KEY ("kit_product_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "product_components" ADD CONSTRAINT "product_components_component_product_id_fkey" FOREIGN KEY ("component_product_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "warehouses" ADD CONSTRAINT "warehouses_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "public"."appuser"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "warehouses" ADD CONSTRAINT "warehouses_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "public"."appuser"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stock_movements" ADD CONSTRAINT "stock_movements_warehouse_id_fkey" FOREIGN KEY ("warehouse_id") REFERENCES "public"."warehouses"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stock_movements" ADD CONSTRAINT "stock_movements_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quotes" ADD CONSTRAINT "quotes_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quotes" ADD CONSTRAINT "quotes_tva_fkey" FOREIGN KEY ("tva") REFERENCES "public"."tax"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quotes" ADD CONSTRAINT "quotes_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "public"."appuser"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quotes" ADD CONSTRAINT "quotes_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "public"."appuser"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quote_items" ADD CONSTRAINT "quote_items_quote_id_fkey" FOREIGN KEY ("quote_id") REFERENCES "public"."quotes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quote_items" ADD CONSTRAINT "quote_items_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sales_delivery_notes" ADD CONSTRAINT "sales_delivery_notes_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sales_delivery_notes" ADD CONSTRAINT "sales_delivery_notes_warehouse_id_fkey" FOREIGN KEY ("warehouse_id") REFERENCES "public"."warehouses"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sales_delivery_notes" ADD CONSTRAINT "sales_delivery_notes_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "public"."appuser"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sales_delivery_notes" ADD CONSTRAINT "sales_delivery_notes_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "public"."appuser"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sales_delivery_note_items" ADD CONSTRAINT "sales_delivery_note_items_delivery_note_id_fkey" FOREIGN KEY ("delivery_note_id") REFERENCES "public"."sales_delivery_notes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sales_delivery_note_items" ADD CONSTRAINT "sales_delivery_note_items_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sales_invoices" ADD CONSTRAINT "sales_invoices_warehouse_id_fkey" FOREIGN KEY ("warehouse_id") REFERENCES "public"."warehouses"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sales_invoices" ADD CONSTRAINT "sales_invoices_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sales_invoices" ADD CONSTRAINT "sales_invoices_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "public"."appuser"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sales_invoices" ADD CONSTRAINT "sales_invoices_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "public"."appuser"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sales_invoice_items" ADD CONSTRAINT "sales_invoice_items_invoice_id_fkey" FOREIGN KEY ("invoice_id") REFERENCES "public"."sales_invoices"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sales_invoice_items" ADD CONSTRAINT "sales_invoice_items_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sales_returns" ADD CONSTRAINT "sales_returns_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sales_returns" ADD CONSTRAINT "sales_returns_warehouse_id_fkey" FOREIGN KEY ("warehouse_id") REFERENCES "public"."warehouses"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sales_returns" ADD CONSTRAINT "sales_returns_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "public"."appuser"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sales_returns" ADD CONSTRAINT "sales_returns_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "public"."appuser"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sales_return_items" ADD CONSTRAINT "sales_return_items_return_id_fkey" FOREIGN KEY ("return_id") REFERENCES "public"."sales_returns"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sales_return_items" ADD CONSTRAINT "sales_return_items_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "purchase_orders" ADD CONSTRAINT "purchase_orders_supplier_id_fkey" FOREIGN KEY ("supplier_id") REFERENCES "public"."suppliers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "purchase_orders" ADD CONSTRAINT "purchase_orders_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "public"."appuser"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "purchase_orders" ADD CONSTRAINT "purchase_orders_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "public"."appuser"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "purchase_order_items" ADD CONSTRAINT "purchase_order_items_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "public"."purchase_orders"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "purchase_order_items" ADD CONSTRAINT "purchase_order_items_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "purchase_delivery_notes" ADD CONSTRAINT "purchase_delivery_notes_supplier_id_fkey" FOREIGN KEY ("supplier_id") REFERENCES "public"."suppliers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "purchase_delivery_notes" ADD CONSTRAINT "purchase_delivery_notes_warehouse_id_fkey" FOREIGN KEY ("warehouse_id") REFERENCES "public"."warehouses"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "purchase_delivery_notes" ADD CONSTRAINT "purchase_delivery_notes_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "public"."appuser"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "purchase_delivery_notes" ADD CONSTRAINT "purchase_delivery_notes_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "public"."appuser"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "purchase_delivery_note_items" ADD CONSTRAINT "purchase_delivery_note_items_delivery_note_id_fkey" FOREIGN KEY ("delivery_note_id") REFERENCES "public"."purchase_delivery_notes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "purchase_delivery_note_items" ADD CONSTRAINT "purchase_delivery_note_items_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "purchase_invoices" ADD CONSTRAINT "purchase_invoices_warehouse_id_fkey" FOREIGN KEY ("warehouse_id") REFERENCES "public"."warehouses"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "purchase_invoices" ADD CONSTRAINT "purchase_invoices_supplier_id_fkey" FOREIGN KEY ("supplier_id") REFERENCES "public"."suppliers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "purchase_invoices" ADD CONSTRAINT "purchase_invoices_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "public"."appuser"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "purchase_invoices" ADD CONSTRAINT "purchase_invoices_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "public"."appuser"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "purchase_invoice_items" ADD CONSTRAINT "purchase_invoice_items_invoice_id_fkey" FOREIGN KEY ("invoice_id") REFERENCES "public"."purchase_invoices"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "purchase_invoice_items" ADD CONSTRAINT "purchase_invoice_items_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "purchase_returns" ADD CONSTRAINT "purchase_returns_supplier_id_fkey" FOREIGN KEY ("supplier_id") REFERENCES "public"."suppliers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "purchase_returns" ADD CONSTRAINT "purchase_returns_warehouse_id_fkey" FOREIGN KEY ("warehouse_id") REFERENCES "public"."warehouses"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "purchase_returns" ADD CONSTRAINT "purchase_returns_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "public"."appuser"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "purchase_returns" ADD CONSTRAINT "purchase_returns_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "public"."appuser"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "purchase_return_items" ADD CONSTRAINT "purchase_return_items_return_id_fkey" FOREIGN KEY ("return_id") REFERENCES "public"."purchase_returns"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "purchase_return_items" ADD CONSTRAINT "purchase_return_items_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "customer_payments" ADD CONSTRAINT "customer_payments_invoice_id_fkey" FOREIGN KEY ("invoice_id") REFERENCES "public"."sales_invoices"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "customer_payments" ADD CONSTRAINT "customer_payments_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "public"."appuser"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "customer_payments" ADD CONSTRAINT "customer_payments_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "public"."appuser"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "customer_product_prices" ADD CONSTRAINT "customer_product_prices_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "customer_product_prices" ADD CONSTRAINT "customer_product_prices_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "supplier_payments" ADD CONSTRAINT "supplier_payments_invoice_id_fkey" FOREIGN KEY ("invoice_id") REFERENCES "public"."purchase_invoices"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "supplier_payments" ADD CONSTRAINT "supplier_payments_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "public"."appuser"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "supplier_payments" ADD CONSTRAINT "supplier_payments_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "public"."appuser"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tasks" ADD CONSTRAINT "tasks_worker_id_fkey" FOREIGN KEY ("worker_id") REFERENCES "public"."workers"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tasks" ADD CONSTRAINT "tasks_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "public"."appuser"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "budgets" ADD CONSTRAINT "budgets_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "public"."appuser"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "budgets" ADD CONSTRAINT "budgets_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "public"."appuser"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notification" ADD CONSTRAINT "notification_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."appuser"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "expenses" ADD CONSTRAINT "expenses_budget_id_fkey" FOREIGN KEY ("budget_id") REFERENCES "public"."budgets"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "expenses" ADD CONSTRAINT "expenses_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "public"."appuser"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_changed_by_fkey" FOREIGN KEY ("changed_by") REFERENCES "public"."appuser"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "document_templates" ADD CONSTRAINT "document_templates_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "public"."appuser"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notification_preference" ADD CONSTRAINT "notification_preference_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."appuser"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "scheduled_notifications" ADD CONSTRAINT "scheduled_notifications_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."appuser"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "settings" ADD CONSTRAINT "settings_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."appuser"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stock" ADD CONSTRAINT "stock_warehouse_id_fkey" FOREIGN KEY ("warehouse_id") REFERENCES "public"."warehouses"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stock" ADD CONSTRAINT "stock_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_customers_name" ON "customers" USING btree ("name" text_ops);--> statement-breakpoint
CREATE INDEX "idx_suppliers_name" ON "suppliers" USING btree ("name" text_ops);--> statement-breakpoint
CREATE INDEX "idx_products_category" ON "products" USING btree ("category_id" int4_ops);--> statement-breakpoint
CREATE INDEX "idx_products_tax" ON "products" USING btree ("tax_id" int4_ops);--> statement-breakpoint
CREATE INDEX "idx_product_components_component" ON "product_components" USING btree ("component_product_id" int4_ops);--> statement-breakpoint
CREATE INDEX "idx_product_components_kit" ON "product_components" USING btree ("kit_product_id" int4_ops);--> statement-breakpoint
CREATE INDEX "idx_stock_movements_product" ON "stock_movements" USING btree ("product_id" int4_ops);--> statement-breakpoint
CREATE INDEX "idx_stock_movements_warehouse" ON "stock_movements" USING btree ("warehouse_id" int4_ops);--> statement-breakpoint
CREATE INDEX "idx_quotes_customer_status" ON "quotes" USING btree ("customer_id" int4_ops,"status" enum_ops);--> statement-breakpoint
CREATE INDEX "idx_quotes_number" ON "quotes" USING btree ("quote_number" int4_ops);--> statement-breakpoint
CREATE INDEX "idx_quotes_status" ON "quotes" USING btree ("status" enum_ops);--> statement-breakpoint
CREATE INDEX "idx_sales_delivery_notes_customer_status" ON "sales_delivery_notes" USING btree ("customer_id" int4_ops,"status" int4_ops);--> statement-breakpoint
CREATE INDEX "idx_sales_delivery_notes_number" ON "sales_delivery_notes" USING btree ("delivery_note_number" int4_ops);--> statement-breakpoint
CREATE INDEX "idx_sales_invoices_customer" ON "sales_invoices" USING btree ("customer_id" int4_ops);--> statement-breakpoint
CREATE INDEX "idx_sales_invoices_customer_status" ON "sales_invoices" USING btree ("customer_id" enum_ops,"status" int4_ops);--> statement-breakpoint
CREATE INDEX "idx_sales_invoices_due_date" ON "sales_invoices" USING btree ("due_date" date_ops);--> statement-breakpoint
CREATE INDEX "idx_sales_invoices_number" ON "sales_invoices" USING btree ("invoice_number" int4_ops);--> statement-breakpoint
CREATE INDEX "idx_sales_invoice_items_invoice" ON "sales_invoice_items" USING btree ("invoice_id" int4_ops);--> statement-breakpoint
CREATE INDEX "idx_sales_invoice_items_product" ON "sales_invoice_items" USING btree ("product_id" int4_ops);--> statement-breakpoint
CREATE INDEX "idx_purchase_orders_number" ON "purchase_orders" USING btree ("order_number" int4_ops);--> statement-breakpoint
CREATE INDEX "idx_purchase_orders_supplier_status" ON "purchase_orders" USING btree ("supplier_id" int4_ops,"status" int4_ops);--> statement-breakpoint
CREATE INDEX "idx_purchase_delivery_notes_number" ON "purchase_delivery_notes" USING btree ("delivery_note_number" int4_ops);--> statement-breakpoint
CREATE INDEX "idx_purchase_delivery_note_items_product" ON "purchase_delivery_note_items" USING btree ("product_id" int4_ops);--> statement-breakpoint
CREATE INDEX "idx_purchase_invoices_number" ON "purchase_invoices" USING btree ("invoice_number" int4_ops);--> statement-breakpoint
CREATE INDEX "idx_purchase_invoices_supplier" ON "purchase_invoices" USING btree ("supplier_id" int4_ops);--> statement-breakpoint
CREATE INDEX "idx_purchase_invoices_supplier_status" ON "purchase_invoices" USING btree ("supplier_id" int4_ops,"status" enum_ops);--> statement-breakpoint
CREATE INDEX "idx_customer_payments_invoice" ON "customer_payments" USING btree ("invoice_id" int4_ops);--> statement-breakpoint
CREATE INDEX "idx_supplier_payments_invoice" ON "supplier_payments" USING btree ("invoice_id" int4_ops);--> statement-breakpoint
CREATE INDEX "idx_budgets_year" ON "budgets" USING btree ("year" int4_ops);--> statement-breakpoint
CREATE INDEX "idx_expenses_budget" ON "expenses" USING btree ("budget_id" int4_ops);--> statement-breakpoint
CREATE INDEX "idx_expenses_date" ON "expenses" USING btree ("date" date_ops);--> statement-breakpoint
CREATE INDEX "idx_audit_logs_created_at" ON "audit_logs" USING btree ("created_at" timestamp_ops);--> statement-breakpoint
CREATE INDEX "idx_audit_logs_table_record" ON "audit_logs" USING btree ("table_name" int4_ops,"record_id" int4_ops);--> statement-breakpoint
CREATE INDEX "idx_doc_rel_child" ON "document_relationships" USING btree ("child_document_id" int4_ops);--> statement-breakpoint
CREATE INDEX "idx_doc_rel_child_composite" ON "document_relationships" USING btree ("child_document_type" int4_ops,"child_document_id" text_ops);--> statement-breakpoint
CREATE INDEX "idx_doc_rel_parent" ON "document_relationships" USING btree ("parent_document_id" int4_ops);--> statement-breakpoint
CREATE INDEX "idx_doc_rel_parent_composite" ON "document_relationships" USING btree ("parent_document_type" int4_ops,"parent_document_id" text_ops);--> statement-breakpoint
CREATE INDEX "idx_stock_product" ON "stock" USING btree ("product_id" int4_ops);--> statement-breakpoint
CREATE VIEW "public"."v_products" AS (SELECT p.id, p.category_id, p.name, p.image_url, p.image_data, p.product_type, p.buy_price_ht, p.tax_id, p.buy_price_ttc, p.pricing, p.percentage, p.sell_price, p.stock_alert, p.installation_cost, p.created_by, p.updated_by, p.created_at, p.updated_at, c.name AS category_name, t.rate AS tax_rate, ( SELECT COALESCE(sum(stock.qty), 0::numeric) AS "coalesce" FROM stock WHERE stock.product_id = p.id) AS total_stock FROM products p LEFT JOIN categories c ON p.category_id = c.id LEFT JOIN tax t ON p.tax_id = t.id);--> statement-breakpoint
CREATE VIEW "public"."v_sales_invoices_detailed" AS (SELECT i.id, i.warehouse_id, i.customer_id, i.partner_name, i.partner_address, i.invoice_number, i.date, i.due_date, i.notes, i.total_ht, i.total_tva, i.total_ttc, i.amount_paid, i.status, i.created_by, i.updated_by, i.created_at, i.updated_at, c.name AS customer_name, ( SELECT count(*) AS count FROM customer_payments WHERE customer_payments.invoice_id = i.id) AS payment_count, (EXISTS ( SELECT 1 FROM document_relationships WHERE document_relationships.child_document_id = i.id AND document_relationships.child_document_type::text = 'sales_invoices'::text AND document_relationships.parent_document_type::text = 'sales_delivery_notes'::text)) AS has_dn FROM sales_invoices i LEFT JOIN customers c ON i.customer_id = c.id);--> statement-breakpoint
CREATE VIEW "public"."v_stock_details" AS (SELECT row_number() OVER (ORDER BY w.name, p.name) AS id, s.product_id, p.name AS product_name, s.warehouse_id, w.name AS warehouse_name, s.qty, p.stock_alert, CASE WHEN s.qty = 0::numeric THEN 'OUT_OF_STOCK'::text WHEN s.qty <= p.stock_alert THEN 'LOW_STOCK'::text ELSE 'IN_STOCK'::text END AS status FROM stock s JOIN products p ON s.product_id = p.id JOIN warehouses w ON s.warehouse_id = w.id);
*/