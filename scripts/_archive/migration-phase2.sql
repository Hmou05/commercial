CREATE TABLE IF NOT EXISTS workers (
    id SERIAL PRIMARY KEY,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    email VARCHAR(255) UNIQUE,
    phone VARCHAR(20),
    role VARCHAR(100),
    salary NUMERIC(15, 2) DEFAULT 0,
    status VARCHAR(50) DEFAULT 'active',
    hire_date DATE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS tasks (
    id SERIAL PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    status VARCHAR(50) DEFAULT 'todo', -- 'todo', 'in_progress', 'review', 'done'
    priority VARCHAR(50) DEFAULT 'medium',
    position_index INTEGER DEFAULT 0,
    worker_id INTEGER REFERENCES workers(id) ON DELETE SET NULL,
    created_by INTEGER REFERENCES appuser(id),
    due_date DATE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS budgets (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    department VARCHAR(100),
    year INTEGER NOT NULL,
    total_amount NUMERIC(15, 2) NOT NULL DEFAULT 0,
    spent_amount NUMERIC(15, 2) NOT NULL DEFAULT 0,
    created_by INTEGER REFERENCES appuser(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS document_templates (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    document_type VARCHAR(50) NOT NULL,
    content_html TEXT,
    is_default BOOLEAN DEFAULT false,
    created_by INTEGER REFERENCES appuser(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS payment_methods (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO payment_methods (name) VALUES 
('Cash'), ('Bank Transfer'), ('Cheque'), ('Credit Card'), ('LCR')
ON CONFLICT (name) DO NOTHING;
