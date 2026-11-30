-- ====================================================
-- SCRIPT DE CREACIÓN Y ACTUALIZACIÓN DE TABLAS PARA SUBVISION (SUPABASE)
-- Copie y pegue este script en el editor SQL de Supabase
-- ====================================================

-- 1. Tabla de Perfiles de Operadores/Pilotos
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID REFERENCES auth.users ON DELETE CASCADE PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    nombre TEXT,
    cargo TEXT,
    center_id TEXT,
    center_name TEXT,
    center_location TEXT,
    center_region TEXT,
    role TEXT DEFAULT 'user',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Permitir todo a usuarios" ON public.profiles;
CREATE POLICY "Permitir todo a usuarios" ON public.profiles FOR ALL USING (true) WITH CHECK (true);

-- 2. Tabla de Informes ROV (Con soporte de Hallazgos 3D, Fotos Reales y Horarios de Faena)
CREATE TABLE IF NOT EXISTS public.rov_reports (
    id TEXT PRIMARY KEY,
    fecha DATE DEFAULT CURRENT_DATE NOT NULL,
    nombre TEXT NOT NULL,
    jefe_centro TEXT,
    piloto TEXT,
    empresa TEXT DEFAULT 'SERVIROV',
    puerto TEXT DEFAULT 'Abierto',
    redes TEXT,
    centro_id TEXT,
    user_email TEXT,
    findings JSONB DEFAULT '[]'::jsonb,
    hora_ingreso TEXT DEFAULT '08:00',
    hora_salida TEXT DEFAULT '18:00',
    jornada TEXT DEFAULT 'Completa',
    faena_realizada TEXT,
    nota_turno_equipo TEXT,
    observaciones_faena TEXT,
    estado_hallazgo TEXT DEFAULT 'pendiente',
    fecha_solucion TEXT,
    solucionado_por TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Migraciones seguras si la tabla ya existía previamente
ALTER TABLE public.rov_reports ADD COLUMN IF NOT EXISTS findings JSONB DEFAULT '[]'::jsonb;
ALTER TABLE public.rov_reports ADD COLUMN IF NOT EXISTS hora_ingreso TEXT DEFAULT '08:00';
ALTER TABLE public.rov_reports ADD COLUMN IF NOT EXISTS hora_salida TEXT DEFAULT '18:00';
ALTER TABLE public.rov_reports ADD COLUMN IF NOT EXISTS jornada TEXT DEFAULT 'Completa';
ALTER TABLE public.rov_reports ADD COLUMN IF NOT EXISTS faena_realizada TEXT;
ALTER TABLE public.rov_reports ADD COLUMN IF NOT EXISTS nota_turno_equipo TEXT;
ALTER TABLE public.rov_reports ADD COLUMN IF NOT EXISTS observaciones_faena TEXT;
ALTER TABLE public.rov_reports ADD COLUMN IF NOT EXISTS estado_hallazgo TEXT DEFAULT 'pendiente';
ALTER TABLE public.rov_reports ADD COLUMN IF NOT EXISTS fecha_solucion TEXT;
ALTER TABLE public.rov_reports ADD COLUMN IF NOT EXISTS solucionado_por TEXT;

ALTER TABLE public.rov_reports ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Permitir todo en informes" ON public.rov_reports;
CREATE POLICY "Permitir todo en informes" ON public.rov_reports FOR ALL USING (true) WITH CHECK (true);

-- 3. Tabla de Registro de Actividades
CREATE TABLE IF NOT EXISTS public.operator_activities (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_email TEXT NOT NULL,
    action TEXT NOT NULL,
    target TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.operator_activities ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Permitir todo en actividades" ON public.operator_activities;
CREATE POLICY "Permitir todo en actividades" ON public.operator_activities FOR ALL USING (true) WITH CHECK (true);

-- 4. Tabla de Centros de Cultivo (Con Plantillas 2xN/1xN, Agua Dulce/Mar y 5 Estructuras)
CREATE TABLE IF NOT EXISTS public.aquaculture_centers (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    location TEXT,
    region TEXT,
    coordinates TEXT,
    is_freshwater BOOLEAN DEFAULT false,
    grid_format TEXT DEFAULT '2x7 Chocolate',
    modules_list JSONB DEFAULT '["Módulo 100", "Módulo 200"]'::jsonb,
    cage_dimensions TEXT DEFAULT '30x30m',
    whatsapp_recipient TEXT,
    jefe_centro TEXT,
    structures JSONB DEFAULT '[]'::jsonb,
    water_params JSONB,
    cages JSONB,
    mooring_lines JSONB,
    historical_oxygen JSONB,
    historical_current JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.aquaculture_centers ADD COLUMN IF NOT EXISTS is_freshwater BOOLEAN DEFAULT false;
ALTER TABLE public.aquaculture_centers ADD COLUMN IF NOT EXISTS grid_format TEXT DEFAULT '2x7 Chocolate';
ALTER TABLE public.aquaculture_centers ADD COLUMN IF NOT EXISTS modules_list JSONB DEFAULT '["Módulo 100", "Módulo 200"]'::jsonb;
ALTER TABLE public.aquaculture_centers ADD COLUMN IF NOT EXISTS cage_dimensions TEXT DEFAULT '30x30m';
ALTER TABLE public.aquaculture_centers ADD COLUMN IF NOT EXISTS whatsapp_recipient TEXT;
ALTER TABLE public.aquaculture_centers ADD COLUMN IF NOT EXISTS jefe_centro TEXT;
ALTER TABLE public.aquaculture_centers ADD COLUMN IF NOT EXISTS structures JSONB DEFAULT '[]'::jsonb;

ALTER TABLE public.aquaculture_centers ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Permitir todo en centros" ON public.aquaculture_centers;
CREATE POLICY "Permitir todo en centros" ON public.aquaculture_centers FOR ALL USING (true) WITH CHECK (true);
