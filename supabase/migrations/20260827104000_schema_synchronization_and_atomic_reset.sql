-- ==============================================================================
-- BEEANG PROJECT MANAGEMENT - DATABASE SCHEMA SYNCHRONIZATION & ATOMIC RESET RPC
-- Migration: 20260827104000_schema_synchronization_and_atomic_reset.sql
-- ==============================================================================

-- 1. Enable UUID extension if not present
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ==============================================================================
-- 2. CANONICAL USER ID & FOREIGN KEY ALIGNMENT
-- Canonical user_id type is UUID referencing auth.users(id) / public.profiles(id).
-- ==============================================================================
-- Preserving native UUID type across meeting_integrations, notifications, 
-- daily_checkins, daily_checkouts, and activity_logs to prevent policy 0A000 errors.

-- ==============================================================================
-- 3. CREATE MISSING TABLES (FIX HTTP 404 NOT FOUND)
-- ==============================================================================

-- A. SERVICE REQUESTS
CREATE TABLE IF NOT EXISTS public.service_requests (
    id TEXT PRIMARY KEY,
    request_number TEXT UNIQUE NOT NULL,
    title TEXT NOT NULL,
    description TEXT,
    requester TEXT NOT NULL,
    department TEXT NOT NULL,
    category TEXT NOT NULL,
    subcategory TEXT,
    priority TEXT NOT NULL DEFAULT 'MEDIUM',
    severity TEXT NOT NULL DEFAULT 'MODERATE',
    status TEXT NOT NULL DEFAULT 'SUBMITTED',
    assigned_to TEXT,
    team TEXT NOT NULL DEFAULT 'IT Support',
    project_id TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    assigned_at TIMESTAMPTZ,
    in_progress_at TIMESTAMPTZ,
    resolved_at TIMESTAMPTZ,
    closed_at TIMESTAMPTZ,
    due_at TIMESTAMPTZ,
    sla_target_hours NUMERIC DEFAULT 24,
    actual_resolution_hours NUMERIC,
    resolution_notes TEXT,
    root_cause TEXT,
    user_satisfaction_score INTEGER,
    reopen_count INTEGER DEFAULT 0
);

-- B. DELIVERABLES
CREATE TABLE IF NOT EXISTS public.deliverables (
    id TEXT PRIMARY KEY,
    deliverable_code TEXT UNIQUE NOT NULL,
    title TEXT NOT NULL,
    description TEXT,
    project_id TEXT NOT NULL,
    milestone_id TEXT,
    assigned_to TEXT NOT NULL,
    approver_id TEXT,
    status TEXT NOT NULL DEFAULT 'DRAFT',
    planned_due_date DATE NOT NULL,
    actual_submission_date DATE,
    approval_date DATE,
    review_cycle_count INTEGER DEFAULT 0,
    accepted_first_time BOOLEAN DEFAULT FALSE,
    acceptance_criteria TEXT,
    file_url TEXT,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- C. CHANGE REQUESTS
CREATE TABLE IF NOT EXISTS public.change_requests (
    id TEXT PRIMARY KEY,
    cr_number TEXT UNIQUE NOT NULL,
    title TEXT NOT NULL,
    description TEXT,
    project_id TEXT NOT NULL,
    requester TEXT NOT NULL,
    department TEXT NOT NULL,
    change_type TEXT NOT NULL DEFAULT 'SCOPE',
    priority TEXT NOT NULL DEFAULT 'MEDIUM',
    status TEXT NOT NULL DEFAULT 'DRAFT',
    justification TEXT,
    impact_analysis JSONB,
    cost_impact NUMERIC DEFAULT 0,
    schedule_impact_days INTEGER DEFAULT 0,
    scope_impact_summary TEXT,
    ccb_decision TEXT,
    ccb_decision_date TIMESTAMPTZ,
    ccb_approver TEXT,
    implementation_start_date DATE,
    implementation_target_date DATE,
    actual_completion_date DATE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- D. REQUIREMENT DOCUMENTS
CREATE TABLE IF NOT EXISTS public.requirement_documents (
    id TEXT PRIMARY KEY,
    document_number TEXT UNIQUE NOT NULL,
    document_type TEXT NOT NULL DEFAULT 'BRD',
    project_id TEXT NOT NULL,
    title TEXT NOT NULL,
    version TEXT NOT NULL DEFAULT 'v1.0',
    version_number INTEGER NOT NULL DEFAULT 1,
    owner TEXT NOT NULL,
    author TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'DRAFT',
    summary TEXT,
    file_url TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    submitted_at TIMESTAMPTZ,
    review_started_at TIMESTAMPTZ,
    review_completed_at TIMESTAMPTZ,
    approved_at TIMESTAMPTZ,
    rejected_at TIMESTAMPTZ,
    effective_date DATE
);

-- E. DOCUMENT VERSIONS
CREATE TABLE IF NOT EXISTS public.document_versions (
    id TEXT PRIMARY KEY,
    document_id TEXT NOT NULL,
    version TEXT NOT NULL,
    version_number INTEGER NOT NULL,
    change_summary TEXT,
    author TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    file_url TEXT
);

-- F. DOCUMENT APPROVAL HISTORIES
CREATE TABLE IF NOT EXISTS public.document_approval_histories (
    id TEXT PRIMARY KEY,
    document_id TEXT NOT NULL,
    approver_id TEXT NOT NULL,
    approver_name TEXT NOT NULL,
    approver_role TEXT NOT NULL,
    approval_level INTEGER NOT NULL DEFAULT 1,
    status TEXT NOT NULL DEFAULT 'PENDING',
    assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    started_at TIMESTAMPTZ,
    approved_at TIMESTAMPTZ,
    rejected_at TIMESTAMPTZ,
    comment TEXT
);

-- G. GENERIC STATUS HISTORIES
CREATE TABLE IF NOT EXISTS public.generic_status_histories (
    id TEXT PRIMARY KEY,
    entity_type TEXT NOT NULL,
    entity_id TEXT NOT NULL,
    entity_code TEXT NOT NULL,
    action TEXT NOT NULL,
    old_status TEXT,
    new_status TEXT NOT NULL,
    performed_by TEXT NOT NULL,
    performed_by_name TEXT NOT NULL,
    performed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    comment TEXT,
    metadata JSONB
);

-- H. KPI CONFIGURATIONS (MASTER DATA)
CREATE TABLE IF NOT EXISTS public.kpi_configurations (
    id TEXT PRIMARY KEY,
    kpi_code TEXT UNIQUE NOT NULL,
    kpi_key TEXT,
    kpi_name TEXT NOT NULL,
    description TEXT,
    category TEXT NOT NULL,
    sub_category TEXT,
    owner TEXT,
    direction TEXT NOT NULL DEFAULT 'HIGHER_IS_BETTER',
    measurement_type TEXT NOT NULL DEFAULT 'Percentage',
    unit TEXT NOT NULL DEFAULT '%',
    target_value NUMERIC NOT NULL DEFAULT 100,
    target_operator TEXT NOT NULL DEFAULT '>=',
    warning_value NUMERIC NOT NULL DEFAULT 85,
    warning_operator TEXT NOT NULL DEFAULT '<',
    critical_value NUMERIC NOT NULL DEFAULT 70,
    critical_operator TEXT NOT NULL DEFAULT '<',
    calculation_method TEXT NOT NULL DEFAULT 'Average',
    source_module TEXT NOT NULL DEFAULT 'Project',
    formula_expression TEXT,
    measurement_period TEXT NOT NULL DEFAULT 'Monthly',
    status TEXT NOT NULL DEFAULT 'ACTIVE',
    effective_from DATE,
    effective_to DATE,
    version INTEGER NOT NULL DEFAULT 1,
    version_notes TEXT,
    weight NUMERIC DEFAULT 1.0,
    aggregation_level TEXT DEFAULT 'Portfolio',
    working_calendar JSONB,
    filter_scope JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- I. KPI RESULTS
CREATE TABLE IF NOT EXISTS public.kpi_results (
    id TEXT PRIMARY KEY,
    kpi_configuration_id TEXT,
    kpi_code TEXT NOT NULL,
    kpi_name TEXT NOT NULL,
    period TEXT NOT NULL,
    period_start_date DATE NOT NULL,
    period_end_date DATE NOT NULL,
    actual_value NUMERIC NOT NULL,
    target_value NUMERIC NOT NULL,
    warning_value NUMERIC NOT NULL,
    critical_value NUMERIC NOT NULL,
    status TEXT NOT NULL,
    achievement_rate NUMERIC NOT NULL,
    project_id TEXT,
    department TEXT,
    calculated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    calculation_details JSONB
);

-- J. KPI AUDIT LOGS
CREATE TABLE IF NOT EXISTS public.kpi_audit_logs (
    id TEXT PRIMARY KEY,
    kpi_id TEXT NOT NULL,
    kpi_code TEXT NOT NULL,
    action TEXT NOT NULL,
    old_version INTEGER,
    new_version INTEGER,
    changes JSONB,
    performed_by TEXT NOT NULL,
    performed_by_name TEXT NOT NULL,
    reason TEXT,
    timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- K. DOCUMENT COMMENTS
CREATE TABLE IF NOT EXISTS public.document_comments (
    id TEXT PRIMARY KEY,
    document_id TEXT NOT NULL,
    author_id TEXT NOT NULL,
    author_name TEXT NOT NULL,
    content TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ==============================================================================
-- 4. PERFORMANCE INDEXES
-- ==============================================================================
CREATE INDEX IF NOT EXISTS idx_sr_project ON public.service_requests(project_id);
CREATE INDEX IF NOT EXISTS idx_sr_status ON public.service_requests(status);
CREATE INDEX IF NOT EXISTS idx_deliv_project ON public.deliverables(project_id);
CREATE INDEX IF NOT EXISTS idx_deliv_status ON public.deliverables(status);
CREATE INDEX IF NOT EXISTS idx_cr_project ON public.change_requests(project_id);
CREATE INDEX IF NOT EXISTS idx_cr_status ON public.change_requests(status);
CREATE INDEX IF NOT EXISTS idx_req_project ON public.requirement_documents(project_id);
CREATE INDEX IF NOT EXISTS idx_req_status ON public.requirement_documents(status);
CREATE INDEX IF NOT EXISTS idx_gsh_entity ON public.generic_status_histories(entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_kpi_cfg_code ON public.kpi_configurations(kpi_code);
CREATE INDEX IF NOT EXISTS idx_kpi_res_code ON public.kpi_results(kpi_code);
CREATE INDEX IF NOT EXISTS idx_kpi_audit_id ON public.kpi_audit_logs(kpi_id);

-- ==============================================================================
-- 5. ROW LEVEL SECURITY (RLS) POLICIES
-- ==============================================================================
ALTER TABLE public.service_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.deliverables ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.change_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.requirement_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.document_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.document_approval_histories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.generic_status_histories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kpi_configurations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kpi_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kpi_audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.document_comments ENABLE ROW LEVEL SECURITY;

-- Allow authenticated and anon (using service role / anon key) full operational access
DO $$
DECLARE
    tbl text;
    tables text[] := ARRAY[
        'service_requests', 'deliverables', 'change_requests', 'requirement_documents',
        'document_versions', 'document_approval_histories', 'generic_status_histories',
        'kpi_configurations', 'kpi_results', 'kpi_audit_logs', 'document_comments'
    ];
BEGIN
    FOREACH tbl IN ARRAY tables LOOP
        EXECUTE format('DROP POLICY IF EXISTS "Public access on %I" ON public.%I', tbl, tbl);
        EXECUTE format('CREATE POLICY "Public access on %I" ON public.%I FOR ALL USING (true) WITH CHECK (true)', tbl, tbl);
    END LOOP;
END $$;

-- ==============================================================================
-- 6. ATOMIC SERVER-SIDE STORED PROCEDURE FOR DELETE ALL DATA
-- ==============================================================================

CREATE OR REPLACE FUNCTION public.admin_delete_all_business_data()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    deleted_counts jsonb;
    cnt_child_task integer := 0;
    cnt_child_meeting integer := 0;
    cnt_child_doc integer := 0;
    cnt_sr integer := 0;
    cnt_deliv integer := 0;
    cnt_cr integer := 0;
    cnt_req integer := 0;
    cnt_tasks integer := 0;
    cnt_meetings integer := 0;
    cnt_projects integer := 0;
    cnt_categories integer := 0;
    cnt_members integer := 0;
    cnt_kpi_cfg integer := 0;
    cnt_kpi_res integer := 0;
    cnt_notifs integer := 0;
    cnt_checkins integer := 0;
    cnt_checkouts integer := 0;
    cnt_logs integer := 0;
    remaining_business_records integer := 0;
BEGIN
    -- STEP 1: Delete all child entities and relational items
    DELETE FROM public.document_comments;
    DELETE FROM public.document_approval_histories;
    DELETE FROM public.document_versions;
    DELETE FROM public.generic_status_histories;
    DELETE FROM public.kpi_audit_logs;
    
    DELETE FROM public.task_comments;
    DELETE FROM public.task_updates;
    DELETE FROM public.task_attachments;
    DELETE FROM public.task_dependencies;

    DELETE FROM public.meeting_action_items;
    DELETE FROM public.meeting_decisions;
    DELETE FROM public.meeting_participants;
    
    DELETE FROM public.milestones;
    DELETE FROM public.project_members;

    -- STEP 2: Delete transaction data
    DELETE FROM public.service_requests;
    GET DIAGNOSTICS cnt_sr = ROW_COUNT;

    DELETE FROM public.deliverables;
    GET DIAGNOSTICS cnt_deliv = ROW_COUNT;

    DELETE FROM public.change_requests;
    GET DIAGNOSTICS cnt_cr = ROW_COUNT;

    DELETE FROM public.requirement_documents;
    GET DIAGNOSTICS cnt_req = ROW_COUNT;

    DELETE FROM public.tasks;
    GET DIAGNOSTICS cnt_tasks = ROW_COUNT;

    DELETE FROM public.meetings;
    GET DIAGNOSTICS cnt_meetings = ROW_COUNT;

    DELETE FROM public.daily_checkins;
    GET DIAGNOSTICS cnt_checkins = ROW_COUNT;

    DELETE FROM public.daily_checkouts;
    GET DIAGNOSTICS cnt_checkouts = ROW_COUNT;

    DELETE FROM public.notifications;
    GET DIAGNOSTICS cnt_notifs = ROW_COUNT;

    DELETE FROM public.meeting_sync_logs;
    DELETE FROM public.activity_logs;
    GET DIAGNOSTICS cnt_logs = ROW_COUNT;

    DELETE FROM public.kpi_results;
    GET DIAGNOSTICS cnt_kpi_res = ROW_COUNT;

    -- STEP 3: Delete master business data
    DELETE FROM public.projects;
    GET DIAGNOSTICS cnt_projects = ROW_COUNT;

    DELETE FROM public.project_categories;
    GET DIAGNOSTICS cnt_categories = ROW_COUNT;

    DELETE FROM public.kpi_configurations;
    GET DIAGNOSTICS cnt_kpi_cfg = ROW_COUNT;

    DELETE FROM public.profiles;
    GET DIAGNOSTICS cnt_members = ROW_COUNT;

    -- STEP 4: Validation - ensure 0 business records remain
    SELECT (
        (SELECT COUNT(*) FROM public.projects) +
        (SELECT COUNT(*) FROM public.tasks) +
        (SELECT COUNT(*) FROM public.meetings) +
        (SELECT COUNT(*) FROM public.service_requests) +
        (SELECT COUNT(*) FROM public.deliverables) +
        (SELECT COUNT(*) FROM public.change_requests) +
        (SELECT COUNT(*) FROM public.requirement_documents) +
        (SELECT COUNT(*) FROM public.kpi_configurations) +
        (SELECT COUNT(*) FROM public.profiles)
    ) INTO remaining_business_records;

    -- STEP 5: Prepare execution report
    deleted_counts := jsonb_build_object(
        'success', true,
        'message', 'All business data has been permanently deleted atomically.',
        'executedAt', NOW(),
        'remainingBusinessData', remaining_business_records,
        'recordsDeleted', jsonb_build_object(
            'projects', cnt_projects,
            'tasks', cnt_tasks,
            'meetings', cnt_meetings,
            'members', cnt_members,
            'categories', cnt_categories,
            'serviceRequests', cnt_sr,
            'deliverables', cnt_deliv,
            'changeRequests', cnt_cr,
            'requirementDocuments', cnt_req,
            'kpiConfigurations', cnt_kpi_cfg,
            'kpiResults', cnt_kpi_res,
            'notifications', cnt_notifs,
            'checkIns', cnt_checkins,
            'checkOuts', cnt_checkouts,
            'activityLogs', cnt_logs
        )
    );

    RETURN deleted_counts;
END;
$$;
