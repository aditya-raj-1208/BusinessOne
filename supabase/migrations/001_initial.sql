-- BusinessOne Initial Schema (Idempotent & No-Auth Ready)
-- Currency: Integer paise everywhere (₹1 = 100 paise)

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Enums (safe if re-run)
DO $$ BEGIN CREATE TYPE member_role AS ENUM ('owner', 'staff'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE sale_status AS ENUM ('draft', 'confirmed', 'reversed'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE ledger_entity_type AS ENUM ('customer', 'supplier'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE ledger_entry_type AS ENUM ('sale', 'payment', 'reversal', 'purchase'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE reservation_status AS ENUM ('held', 'completed', 'expired', 'cancelled'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- 1. Shops
CREATE TABLE IF NOT EXISTS shops (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    phone TEXT NOT NULL DEFAULT '',
    language_pref TEXT NOT NULL DEFAULT 'hinglish',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. Shop Members
CREATE TABLE IF NOT EXISTS shop_members (
    user_id UUID NOT NULL,
    shop_id UUID NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
    role member_role NOT NULL DEFAULT 'owner',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, shop_id)
);

-- 3. Products
CREATE TABLE IF NOT EXISTS products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    shop_id UUID NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    aliases TEXT[] NOT NULL DEFAULT '{}',
    selling_price_paise INTEGER NOT NULL CHECK (selling_price_paise >= 0),
    cost_price_paise INTEGER NOT NULL CHECK (cost_price_paise >= 0),
    stock_qty INTEGER NOT NULL DEFAULT 0 CHECK (stock_qty >= 0),
    reorder_level INTEGER NOT NULL DEFAULT 5 CHECK (reorder_level >= 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Staff view excluding cost_price_paise
CREATE OR REPLACE VIEW products_staff_view AS
SELECT
    id,
    shop_id,
    name,
    aliases,
    selling_price_paise,
    stock_qty,
    reorder_level,
    created_at
FROM products;

-- 4. Customers
CREATE TABLE IF NOT EXISTS customers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    shop_id UUID NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    phone TEXT NOT NULL DEFAULT '',
    credit_limit_paise INTEGER NOT NULL DEFAULT 500000,
    balance_due_paise INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 5. Suppliers
CREATE TABLE IF NOT EXISTS suppliers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    shop_id UUID NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    phone TEXT NOT NULL DEFAULT '',
    balance_due_paise INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 6. Sales
CREATE TABLE IF NOT EXISTS sales (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    shop_id UUID NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
    customer_id UUID REFERENCES customers(id) ON DELETE SET NULL,
    total_paise INTEGER NOT NULL CHECK (total_paise >= 0),
    cash_paise INTEGER NOT NULL DEFAULT 0 CHECK (cash_paise >= 0),
    upi_paise INTEGER NOT NULL DEFAULT 0 CHECK (upi_paise >= 0),
    credit_paise INTEGER NOT NULL DEFAULT 0 CHECK (credit_paise >= 0),
    discount_paise INTEGER NOT NULL DEFAULT 0 CHECK (discount_paise >= 0),
    status sale_status NOT NULL DEFAULT 'draft',
    idempotency_key UUID NOT NULL UNIQUE,
    reversal_of UUID REFERENCES sales(id) ON DELETE SET NULL,
    created_by UUID,
    confirmed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 7. Sale Items
CREATE TABLE IF NOT EXISTS sale_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    sale_id UUID NOT NULL REFERENCES sales(id) ON DELETE CASCADE,
    product_id UUID NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
    qty INTEGER NOT NULL CHECK (qty > 0),
    unit_price_paise INTEGER NOT NULL CHECK (unit_price_paise >= 0),
    cost_price_paise INTEGER NOT NULL CHECK (cost_price_paise >= 0)
);

-- 8. Ledger Entries (Append-Only)
CREATE TABLE IF NOT EXISTS ledger_entries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    shop_id UUID NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
    entity_type ledger_entity_type NOT NULL,
    entity_id UUID NOT NULL,
    entry_type ledger_entry_type NOT NULL,
    amount_paise INTEGER NOT NULL,
    running_balance_paise INTEGER NOT NULL,
    reference_id UUID,
    note TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 9. Reservations
CREATE TABLE IF NOT EXISTS reservations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    shop_id UUID NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
    customer_id UUID REFERENCES customers(id) ON DELETE SET NULL,
    product_id UUID NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
    qty INTEGER NOT NULL CHECK (qty > 0),
    pickup_time TIMESTAMPTZ NOT NULL,
    status reservation_status NOT NULL DEFAULT 'held',
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 10. Missed Demand
CREATE TABLE IF NOT EXISTS missed_demand (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    shop_id UUID NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
    product_name_raw TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_products_shop ON products(shop_id);
CREATE INDEX IF NOT EXISTS idx_customers_shop ON customers(shop_id);
CREATE INDEX IF NOT EXISTS idx_suppliers_shop ON suppliers(shop_id);
CREATE INDEX IF NOT EXISTS idx_sales_shop_created ON sales(shop_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_sale_items_sale ON sale_items(sale_id);
CREATE INDEX IF NOT EXISTS idx_ledger_shop_entity ON ledger_entries(shop_id, entity_type, entity_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_reservations_shop_status ON reservations(shop_id, status);

-- Explicit API Schema & Table Grants (fixes missing automatic grants)
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA public TO anon, authenticated;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated;
GRANT ALL ON ALL ROUTINES IN SCHEMA public TO anon, authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO anon, authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO anon, authenticated;

-- Enable RLS on all tables
ALTER TABLE shops ENABLE ROW LEVEL SECURITY;
ALTER TABLE shop_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE suppliers ENABLE ROW LEVEL SECURITY;
ALTER TABLE sales ENABLE ROW LEVEL SECURITY;
ALTER TABLE sale_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE ledger_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE reservations ENABLE ROW LEVEL SECURITY;
ALTER TABLE missed_demand ENABLE ROW LEVEL SECURITY;

-- RLS Policies (No-Auth / Hackathon Mode + Safe Shop Creation)
DROP POLICY IF EXISTS "Public access shops" ON shops;
CREATE POLICY "Public access shops" ON shops FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Public access shop_members" ON shop_members;
CREATE POLICY "Public access shop_members" ON shop_members FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Public access products" ON products;
CREATE POLICY "Public access products" ON products FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Public access customers" ON customers;
CREATE POLICY "Public access customers" ON customers FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Public access suppliers" ON suppliers;
CREATE POLICY "Public access suppliers" ON suppliers FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Public access sales" ON sales;
CREATE POLICY "Public access sales" ON sales FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Public access sale_items" ON sale_items;
CREATE POLICY "Public access sale_items" ON sale_items FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

-- Append-only enforcement on ledger_entries (SELECT and INSERT only — no UPDATE or DELETE)
DROP POLICY IF EXISTS "Read ledger_entries" ON ledger_entries;
CREATE POLICY "Read ledger_entries" ON ledger_entries FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Insert ledger_entries" ON ledger_entries;
CREATE POLICY "Insert ledger_entries" ON ledger_entries FOR INSERT TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "Public access reservations" ON reservations;
CREATE POLICY "Public access reservations" ON reservations FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Public access missed_demand" ON missed_demand;
CREATE POLICY "Public access missed_demand" ON missed_demand FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

-- Seed Default Shop & Initial Hardware Inventory
INSERT INTO shops (id, name, phone, language_pref)
VALUES ('00000000-0000-0000-0000-000000000001', 'Gupta Hardware & Electricals', '9876543210', 'hinglish')
ON CONFLICT (id) DO NOTHING;

INSERT INTO products (id, shop_id, name, aliases, selling_price_paise, cost_price_paise, stock_qty, reorder_level) VALUES
('10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000001', '10mm Bolts (Box)', ARRAY['10mm bolts','10mm bolt','bolts','bolt','box bolts'], 20000, 15000, 25, 10),
('10000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000001', 'Switches', ARRAY['switch','switches','electric switch','modular switch'], 10000, 7000, 28, 10),
('10000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000001', 'Paint Tins (1L)', ARRAY['paint tins','paint tin','paint','paint dabba','rang'], 80000, 60000, 12, 5),
('10000000-0000-0000-0000-000000000004', '00000000-0000-0000-0000-000000000001', 'Wire Rolls (90m)', ARRAY['wire','wire roll','wire rolls','taar','cable'], 120000, 95000, 8, 5),
('10000000-0000-0000-0000-000000000005', '00000000-0000-0000-0000-000000000001', 'Screwdrivers', ARRAY['screwdriver','pechkas','screw driver'], 15000, 10000, 18, 6),
('10000000-0000-0000-0000-000000000006', '00000000-0000-0000-0000-000000000001', 'PVC Insulation Tape', ARRAY['tape','pvc tape','bijli tape','insulation tape'], 2500, 1500, 4, 15),
('10000000-0000-0000-0000-000000000007', '00000000-0000-0000-0000-000000000001', 'Sandpaper Sheets', ARRAY['sandpaper','regmaal','sand paper'], 2000, 1200, 50, 20),
('10000000-0000-0000-0000-000000000008', '00000000-0000-0000-0000-000000000001', 'Claw Hammer', ARRAY['hammer','hathoda','hathodi'], 35000, 26000, 9, 4),
('10000000-0000-0000-0000-000000000009', '00000000-0000-0000-0000-000000000001', 'Combination Pliers', ARRAY['pliers','plass','plas'], 22000, 16000, 14, 5),
('10000000-0000-0000-0000-000000000010', '00000000-0000-0000-0000-000000000001', 'Door Locks (Heavy)', ARRAY['lock','locks','taala','door lock'], 45000, 32000, 3, 5)
ON CONFLICT (id) DO NOTHING;

INSERT INTO customers (id, shop_id, name, phone, credit_limit_paise, balance_due_paise) VALUES
('20000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000001', 'Varma', '9811001101', 500000, 0),
('20000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000001', 'Meena', '9811001102', 500000, 0),
('20000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000001', 'Suresh', '9811001103', 500000, 0),
('20000000-0000-0000-0000-000000000004', '00000000-0000-0000-0000-000000000001', 'Aman', '9811001104', 500000, 0),
('20000000-0000-0000-0000-000000000005', '00000000-0000-0000-0000-000000000001', 'Pooja', '9811001105', 500000, 0)
ON CONFLICT (id) DO NOTHING;

INSERT INTO suppliers (id, shop_id, name, phone, balance_due_paise) VALUES
('30000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000001', 'Gupta Hardware Wholesale', '9822002201', 120000),
('30000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000001', 'Sharma Electricals', '9822002202', 50000),
('30000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000001', 'Asian Paints Depot', '9822002203', 0)
ON CONFLICT (id) DO NOTHING;

-- Seed 3+ days & 2 months of sample transactions for all 5 customers & 3 suppliers
INSERT INTO sales (id, shop_id, customer_id, total_paise, cash_paise, upi_paise, credit_paise, status, idempotency_key, confirmed_at, created_at) VALUES
('40000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001', 120000, 80000, 0, 40000, 'confirmed', '40000000-0000-4000-8000-000000000001', now() - interval '45 days', now() - interval '45 days'),
('40000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001', 80000, 50000, 30000, 0, 'confirmed', '40000000-0000-4000-8000-000000000002', now() - interval '34 days', now() - interval '34 days'),
('40000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001', 60000, 20000, 20000, 20000, 'confirmed', '40000000-0000-4000-8000-000000000003', now() - interval '12 days', now() - interval '12 days'),
('40000000-0000-0000-0000-000000000004', '00000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000002', 50000, 0, 50000, 0, 'confirmed', '40000000-0000-4000-8000-000000000004', now() - interval '6 days', now() - interval '6 days'),
('40000000-0000-0000-0000-000000000005', '00000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000003', 70000, 50000, 20000, 0, 'confirmed', '40000000-0000-4000-8000-000000000005', now() - interval '2 hours', now() - interval '2 hours'),
('40000000-0000-0000-0000-000000000006', '00000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000004', 45000, 25000, 0, 20000, 'confirmed', '40000000-0000-4000-8000-000000000006', now() - interval '1 hour', now() - interval '1 hour'),
('40000000-0000-0000-0000-000000000007', '00000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000005', 54000, 0, 54000, 0, 'confirmed', '40000000-0000-4000-8000-000000000007', now() - interval '1 day', now() - interval '1 day'),
('40000000-0000-0000-0000-000000000008', '00000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001', 96000, 60000, 20000, 16000, 'confirmed', '40000000-0000-4000-8000-000000000008', now() - interval '1 day 2 hours', now() - interval '1 day 2 hours'),
('40000000-0000-0000-0000-000000000009', '00000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000003', 112000, 70000, 22000, 20000, 'confirmed', '40000000-0000-4000-8000-000000000009', now() - interval '2 days', now() - interval '2 days'),
('40000000-0000-0000-0000-000000000010', '00000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000004', 44000, 44000, 0, 0, 'confirmed', '40000000-0000-4000-8000-000000000010', now() - interval '2 days 3 hours', now() - interval '2 days 3 hours'),
('40000000-0000-0000-0000-000000000011', '00000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000005', 80000, 30000, 30000, 20000, 'confirmed', '40000000-0000-4000-8000-000000000011', now() - interval '3 days', now() - interval '3 days')
ON CONFLICT (id) DO NOTHING;

INSERT INTO ledger_entries (id, shop_id, entity_type, entity_id, entry_type, amount_paise, running_balance_paise, reference_id, note, created_at) VALUES
('50000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000001', 'customer', '20000000-0000-0000-0000-000000000001', 'sale', 40000, 40000, '40000000-0000-0000-0000-000000000001', 'Sale (Wire Rolls x1)', now() - interval '45 days'),
('50000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000001', 'customer', '20000000-0000-0000-0000-000000000001', 'payment', -40000, 0, NULL, 'Cash payment received', now() - interval '30 days'),
('50000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000001', 'customer', '20000000-0000-0000-0000-000000000001', 'sale', 20000, 20000, '40000000-0000-0000-0000-000000000003', 'Sale (10mm Bolts x3)', now() - interval '12 days'),
('50000000-0000-0000-0000-000000000004', '00000000-0000-0000-0000-000000000001', 'customer', '20000000-0000-0000-0000-000000000001', 'sale', 16000, 36000, '40000000-0000-0000-0000-000000000008', 'Sale (Wall Putty x4)', now() - interval '1 day 2 hours'),
('50000000-0000-0000-0000-000000000005', '00000000-0000-0000-0000-000000000001', 'customer', '20000000-0000-0000-0000-000000000003', 'sale', 20000, 20000, '40000000-0000-0000-0000-000000000009', 'Sale (PVC Pipe x4)', now() - interval '2 days'),
('50000000-0000-0000-0000-000000000006', '00000000-0000-0000-0000-000000000001', 'customer', '20000000-0000-0000-0000-000000000004', 'sale', 20000, 20000, '40000000-0000-0000-0000-000000000006', 'Sale (Door Locks x1)', now() - interval '1 hour'),
('50000000-0000-0000-0000-000000000007', '00000000-0000-0000-0000-000000000001', 'customer', '20000000-0000-0000-0000-000000000005', 'sale', 20000, 20000, '40000000-0000-0000-0000-000000000011', 'Sale (Paint Tins x1)', now() - interval '3 days'),
('50000000-0000-0000-0000-000000000011', '00000000-0000-0000-0000-000000000001', 'supplier', '30000000-0000-0000-0000-000000000001', 'purchase', 250000, 250000, NULL, '20 boxes 10mm Bolts & Hammers', now() - interval '10 days'),
('50000000-0000-0000-0000-000000000012', '00000000-0000-0000-0000-000000000001', 'supplier', '30000000-0000-0000-0000-000000000001', 'payment', -130000, 120000, NULL, 'UPI transfer to Gupta Wholesale', now() - interval '2 days'),
('50000000-0000-0000-0000-000000000013', '00000000-0000-0000-0000-000000000001', 'supplier', '30000000-0000-0000-0000-000000000002', 'purchase', 150000, 150000, NULL, 'Switches & Wire Rolls batch', now() - interval '8 days'),
('50000000-0000-0000-0000-000000000014', '00000000-0000-0000-0000-000000000001', 'supplier', '30000000-0000-0000-0000-000000000002', 'payment', -100000, 50000, NULL, 'Cash payout', now() - interval '1 day'),
('50000000-0000-0000-0000-000000000015', '00000000-0000-0000-0000-000000000001', 'supplier', '30000000-0000-0000-0000-000000000003', 'purchase', 180000, 180000, NULL, 'Paint Tins & Wall Putty stock', now() - interval '5 days'),
('50000000-0000-0000-0000-000000000016', '00000000-0000-0000-0000-000000000001', 'supplier', '30000000-0000-0000-0000-000000000003', 'payment', -180000, 0, NULL, 'Full invoice settled', now() - interval '3 days')
ON CONFLICT (id) DO NOTHING;

UPDATE customers SET balance_due_paise = 20000 WHERE id = '20000000-0000-0000-0000-000000000001' AND balance_due_paise = 0;
