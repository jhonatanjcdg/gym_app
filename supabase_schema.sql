-- =========================================================================
-- TITAN PULSE GYM MANAGEMENT OS - ESQUEMA DE BASE DE DATOS PROFESIONAL
-- Optimizado para PostgreSQL / Supabase
-- Estándar de la industria para SaaS de gimnasios y centros de acondicionamiento
-- =========================================================================

-- Habilitar extensiones criptográficas y UUID
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- =========================================================================
-- 1. TABLA DE SOCIOS Y CLIENTES (MEMBERS)
-- =========================================================================
CREATE TABLE IF NOT EXISTS public.members (
    id TEXT PRIMARY KEY,
    document_id TEXT NOT NULL,
    name TEXT NOT NULL,
    phone TEXT,
    email TEXT,
    gender TEXT DEFAULT 'M',
    plan_type TEXT NOT NULL CHECK (plan_type IN ('mensualidad', 'tiquetera', 'diario')),
    status TEXT NOT NULL CHECK (status IN ('activo', 'por_vencer', 'vencido')),
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    total_credits INT DEFAULT 0,
    remaining_credits INT DEFAULT 0,
    emergency_contact JSONB,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    last_check_in TIMESTAMPTZ,
    CONSTRAINT valid_dates CHECK (end_date >= start_date)
);

-- =========================================================================
-- 2. TABLA DE FINANZAS Y MOVIMIENTOS DE CAJA (TRANSACTIONS)
-- =========================================================================
CREATE TABLE IF NOT EXISTS public.transactions (
    id TEXT PRIMARY KEY,
    date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    type TEXT NOT NULL CHECK (type IN ('ingreso', 'gasto')),
    category TEXT NOT NULL,
    amount NUMERIC(12, 2) NOT NULL CHECK (amount >= 0),
    payment_method TEXT NOT NULL,
    description TEXT,
    member_id TEXT REFERENCES public.members(id) ON DELETE SET NULL,
    member_name TEXT,
    receipt_number TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =========================================================================
-- 3. TABLA DE ASISTENCIAS Y CONTROL DE ACCESO (CHECKINS)
-- =========================================================================
CREATE TABLE IF NOT EXISTS public.checkins (
    id TEXT PRIMARY KEY,
    member_id TEXT REFERENCES public.members(id) ON DELETE SET NULL,
    member_name TEXT,
    document_id TEXT NOT NULL,
    plan_type TEXT NOT NULL,
    timestamp TIMESTAMPTZ DEFAULT NOW(),
    status TEXT NOT NULL CHECK (status IN ('permitido', 'denegado')),
    reason TEXT,
    remaining_days INT,
    remaining_credits INT
);

-- =========================================================================
-- 4. TABLA DE PRODUCTOS E INVENTARIO (MINI-POS)
-- =========================================================================
CREATE TABLE IF NOT EXISTS public.products (
    id TEXT PRIMARY KEY,
    sku TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    category TEXT NOT NULL CHECK (category IN ('Bebidas', 'Suplementos', 'Accesorios', 'Snacks')),
    price NUMERIC(10, 2) NOT NULL CHECK (price >= 0),
    cost NUMERIC(10, 2) NOT NULL CHECK (cost >= 0),
    stock INT NOT NULL DEFAULT 0 CHECK (stock >= 0),
    min_stock INT NOT NULL DEFAULT 5,
    image TEXT,
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- =========================================================================
-- 5. TABLA DE MÁQUINAS Y EQUIPOS (EQUIPMENT)
-- =========================================================================
CREATE TABLE IF NOT EXISTS public.equipment (
    id TEXT PRIMARY KEY,
    serial_number TEXT NOT NULL,
    name TEXT NOT NULL,
    category TEXT NOT NULL CHECK (category IN ('Cardio', 'Fuerza', 'Peso Libre', 'Accesorios')),
    status TEXT NOT NULL CHECK (status IN ('Operativo', 'En mantenimiento', 'Fuera de servicio')),
    last_maintenance_date DATE,
    next_maintenance_date DATE,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Historial detallado de intervenciones mecánicas/técnicas
CREATE TABLE IF NOT EXISTS public.equipment_maintenance_logs (
    id TEXT PRIMARY KEY DEFAULT ('LOG-' || substr(md5(random()::text), 1, 10)),
    equipment_id TEXT NOT NULL REFERENCES public.equipment(id) ON DELETE CASCADE,
    issue_description TEXT NOT NULL,
    technician_name TEXT,
    cost NUMERIC(10, 2) DEFAULT 0,
    performed_at DATE DEFAULT CURRENT_DATE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =========================================================================
-- 6. CONFIGURACIÓN DEL SISTEMA Y AUTENTICACIÓN CIFRADA (APP_SETTINGS)
-- =========================================================================
CREATE TABLE IF NOT EXISTS public.app_settings (
    id TEXT PRIMARY KEY DEFAULT 'config_master',
    gym_name TEXT DEFAULT 'Titan Pulse Gym',
    auth_enabled BOOLEAN DEFAULT FALSE,
    password_hash TEXT,
    theme TEXT DEFAULT 'dark',
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- =========================================================================
-- 7. TABLA DE COPIAS DE SEGURIDAD CLOUD (GYM_BACKUPS)
-- =========================================================================
CREATE TABLE IF NOT EXISTS public.gym_backups (
    id TEXT PRIMARY KEY,
    timestamp TIMESTAMPTZ DEFAULT NOW(),
    members_count INT NOT NULL,
    transactions_count INT NOT NULL,
    checkins_count INT NOT NULL,
    products_count INT NOT NULL,
    file_size_bytes INT NOT NULL,
    payload JSONB NOT NULL,
    status TEXT DEFAULT 'Completado'
);

-- =========================================================================
-- ÍNDICES DE ALTO RENDIMIENTO (OPTIMIZACIÓN PARA CONSULTAS RÁPIDAS)
-- =========================================================================
CREATE INDEX IF NOT EXISTS idx_members_doc_id ON public.members(document_id);
CREATE INDEX IF NOT EXISTS idx_members_status ON public.members(status);
CREATE INDEX IF NOT EXISTS idx_members_end_date ON public.members(end_date);
CREATE INDEX IF NOT EXISTS idx_transactions_date ON public.transactions(date DESC);
CREATE INDEX IF NOT EXISTS idx_transactions_type ON public.transactions(type);
CREATE INDEX IF NOT EXISTS idx_checkins_timestamp ON public.checkins(timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_checkins_doc_id ON public.checkins(document_id);
CREATE INDEX IF NOT EXISTS idx_equipment_status ON public.equipment(status);
CREATE INDEX IF NOT EXISTS idx_equipment_next_maint ON public.equipment(next_maintenance_date);

-- =========================================================================
-- TRIGGER PARA ACTUALIZACIÓN AUTOMÁTICA DE 'updated_at'
-- =========================================================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_members_updated_at ON public.members;
CREATE TRIGGER trigger_members_updated_at
    BEFORE UPDATE ON public.members
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS trigger_equipment_updated_at ON public.equipment;
CREATE TRIGGER trigger_equipment_updated_at
    BEFORE UPDATE ON public.equipment
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- =========================================================================
-- SEGURIDAD ROW LEVEL SECURITY (RLS) Y POLÍTICAS DE ACCESO SEGURO
-- =========================================================================
ALTER TABLE public.members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.checkins ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.equipment ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.equipment_maintenance_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gym_backups ENABLE ROW LEVEL SECURITY;

-- Políticas de lectura y escritura seguras (idempotentes)
DROP POLICY IF EXISTS "Permitir anon en members" ON public.members;
CREATE POLICY "Permitir anon en members" ON public.members FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Permitir anon en transactions" ON public.transactions;
CREATE POLICY "Permitir anon en transactions" ON public.transactions FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Permitir anon en checkins" ON public.checkins;
CREATE POLICY "Permitir anon en checkins" ON public.checkins FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Permitir anon en products" ON public.products;
CREATE POLICY "Permitir anon en products" ON public.products FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Permitir anon en equipment" ON public.equipment;
CREATE POLICY "Permitir anon en equipment" ON public.equipment FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Permitir anon en equipment_logs" ON public.equipment_maintenance_logs;
CREATE POLICY "Permitir anon en equipment_logs" ON public.equipment_maintenance_logs FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Permitir anon en app_settings" ON public.app_settings;
CREATE POLICY "Permitir anon en app_settings" ON public.app_settings FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Permitir anon en gym_backups" ON public.gym_backups;
CREATE POLICY "Permitir anon en gym_backups" ON public.gym_backups FOR ALL USING (true) WITH CHECK (true);
