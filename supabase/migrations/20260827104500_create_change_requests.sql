-- ==============================================================================
-- BEEANG PROJECT MANAGEMENT - CHANGE REQUESTS SCHEMA & PERMISSIONS
-- Migration: 20260827104500_create_change_requests.sql
-- ==============================================================================

-- 1. CREATE CHANGE REQUESTS TABLE
CREATE TABLE IF NOT EXISTS public.change_requests (
    id TEXT PRIMARY KEY,
    project_id TEXT,
    cr_number TEXT NOT NULL,
    request_code TEXT,
    title TEXT NOT NULL,
    description TEXT,
    request_type TEXT NOT NULL DEFAULT 'SCOPE',
    change_type TEXT NOT NULL DEFAULT 'SCOPE',
    priority TEXT NOT NULL DEFAULT 'MEDIUM',
    status TEXT NOT NULL DEFAULT 'SUBMITTED',
    requested_by TEXT NOT NULL,
    assigned_to TEXT,
    reviewed_by TEXT,
    approved_by TEXT,
    requester TEXT,
    department TEXT DEFAULT 'Digital Transformation',
    request_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    requested_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    target_date DATE,
    approved_date TIMESTAMPTZ,
    approved_at TIMESTAMPTZ,
    completed_date TIMESTAMPTZ,
    implemented_at TIMESTAMPTZ,
    closed_at TIMESTAMPTZ,
    reason TEXT,
    justification TEXT,
    business_impact TEXT,
    technical_impact TEXT,
    cost_impact NUMERIC DEFAULT 0,
    timeline_impact_days INTEGER DEFAULT 0,
    schedule_impact_days INTEGER DEFAULT 0,
    impact_analysis JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_by TEXT,
    updated_by TEXT
);

-- 2. CREATE PERFORMANCE INDEXES
CREATE INDEX IF NOT EXISTS idx_change_requests_project_id ON public.change_requests(project_id);
CREATE INDEX IF NOT EXISTS idx_change_requests_status ON public.change_requests(status);
CREATE INDEX IF NOT EXISTS idx_change_requests_priority ON public.change_requests(priority);
CREATE INDEX IF NOT EXISTS idx_change_requests_created_at ON public.change_requests(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_change_requests_cr_number ON public.change_requests(cr_number);

-- 3. CONFIGURE ROW LEVEL SECURITY (RLS)
ALTER TABLE public.change_requests ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public full access on change_requests" ON public.change_requests;
DROP POLICY IF EXISTS "Authenticated users change_requests access" ON public.change_requests;
DROP POLICY IF EXISTS "Allow public change_requests read" ON public.change_requests;

CREATE POLICY "Public full access on change_requests" 
ON public.change_requests 
FOR ALL 
USING (true) 
WITH CHECK (true);

-- 4. GRANT PERMISSIONS TO ALL ROLES (ANON, AUTHENTICATED, SERVICE_ROLE)
GRANT ALL ON public.change_requests TO anon;
GRANT ALL ON public.change_requests TO authenticated;
GRANT ALL ON public.change_requests TO service_role;

-- 5. NOTIFY POSTGREST SCHEMA CACHE RELOAD
NOTIFY pgrst, 'reload schema';
