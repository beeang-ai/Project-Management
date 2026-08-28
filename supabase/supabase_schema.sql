-- ==============================================================================
-- BEEANG PROJECT MANAGEMENT - COMPLETE CONSOLIDATED SUPABASE SCHEMA & RESET RPC
-- File: supabase/supabase_schema.sql
-- ==============================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. PROFILES (MASTER USERS)
CREATE TABLE IF NOT EXISTS public.profiles (
    id TEXT PRIMARY KEY,
    full_name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    avatar_url TEXT,
    role TEXT NOT NULL DEFAULT 'member',
    department TEXT NOT NULL DEFAULT 'Digital Transformation',
    job_title TEXT NOT NULL DEFAULT 'Team Member',
    status TEXT NOT NULL DEFAULT 'ACTIVE',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. SYSTEM CONFIGURATIONS
CREATE TABLE IF NOT EXISTS public.system_configurations (
    id TEXT PRIMARY KEY DEFAULT 'global',
    config_key TEXT UNIQUE NOT NULL DEFAULT 'global',
    app_name TEXT NOT NULL DEFAULT 'BeeAng Project Management',
    tagline TEXT NOT NULL DEFAULT 'AI-Powered Execution Command Center',
    language TEXT NOT NULL DEFAULT 'en',
    timezone TEXT NOT NULL DEFAULT 'Asia/Jakarta',
    currency TEXT NOT NULL DEFAULT 'IDR',
    date_format TEXT NOT NULL DEFAULT 'DD/MM/YYYY',
    time_format TEXT NOT NULL DEFAULT '24h',
    morning_reminder_time TEXT NOT NULL DEFAULT '08:00',
    evening_checkout_time TEXT NOT NULL DEFAULT '17:00',
    escalation_enabled BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. PROJECT CATEGORIES
CREATE TABLE IF NOT EXISTS public.project_categories (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    code TEXT UNIQUE NOT NULL,
    description TEXT,
    status TEXT NOT NULL DEFAULT 'ACTIVE',
    display_order INTEGER NOT NULL DEFAULT 1,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. PROJECTS
CREATE TABLE IF NOT EXISTS public.projects (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    code TEXT UNIQUE NOT NULL,
    description TEXT,
    category TEXT NOT NULL DEFAULT 'General',
    status TEXT NOT NULL DEFAULT 'active',
    health_status TEXT NOT NULL DEFAULT 'on_track',
    priority TEXT NOT NULL DEFAULT 'MEDIUM',
    start_date DATE NOT NULL,
    target_date DATE NOT NULL,
    progress INTEGER NOT NULL DEFAULT 0,
    manager_id TEXT NOT NULL,
    budget NUMERIC DEFAULT 0,
    spent NUMERIC DEFAULT 0,
    is_archived BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. PROJECT MEMBERS
CREATE TABLE IF NOT EXISTS public.project_members (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
    project_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'developer',
    joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. MILESTONES
CREATE TABLE IF NOT EXISTS public.milestones (
    id TEXT PRIMARY KEY,
    project_id TEXT NOT NULL,
    title TEXT NOT NULL,
    target_date DATE NOT NULL,
    is_completed BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. TASKS
CREATE TABLE IF NOT EXISTS public.tasks (
    id TEXT PRIMARY KEY,
    task_code TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT,
    project_id TEXT NOT NULL,
    milestone_id TEXT,
    assignee_id TEXT NOT NULL,
    reviewer_id TEXT,
    created_by TEXT NOT NULL,
    priority TEXT NOT NULL DEFAULT 'MEDIUM',
    status TEXT NOT NULL DEFAULT 'TO_DO',
    start_date DATE NOT NULL,
    due_date DATE NOT NULL,
    due_time TEXT DEFAULT '17:00',
    completed_date TIMESTAMPTZ,
    estimated_hours NUMERIC DEFAULT 0,
    actual_hours NUMERIC DEFAULT 0,
    progress INTEGER NOT NULL DEFAULT 0,
    parent_task_id TEXT,
    blocked_reason TEXT,
    waiting_for TEXT,
    source_meeting_id TEXT,
    source_action_item_id TEXT,
    is_archived BOOLEAN NOT NULL DEFAULT false,
    archived_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. TASK DETAILS
CREATE TABLE IF NOT EXISTS public.task_dependencies (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
    task_id TEXT NOT NULL,
    depends_on_task_id TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS public.task_updates (
    id TEXT PRIMARY KEY,
    task_id TEXT NOT NULL,
    date DATE NOT NULL,
    progress INTEGER NOT NULL,
    note TEXT NOT NULL,
    author_id TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.task_comments (
    id TEXT PRIMARY KEY,
    task_id TEXT NOT NULL,
    author_id TEXT NOT NULL,
    content TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.task_attachments (
    id TEXT PRIMARY KEY,
    task_id TEXT NOT NULL,
    name TEXT NOT NULL,
    url TEXT NOT NULL,
    size_bytes BIGINT NOT NULL DEFAULT 0,
    uploaded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. MEETINGS
CREATE TABLE IF NOT EXISTS public.meetings (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    project_id TEXT NOT NULL,
    date DATE NOT NULL,
    start_time TEXT NOT NULL,
    end_time TEXT NOT NULL,
    location TEXT NOT NULL DEFAULT 'Online',
    meet_link TEXT,
    organizer_id TEXT NOT NULL,
    agenda TEXT,
    discussion_notes TEXT,
    status TEXT NOT NULL DEFAULT 'SCHEDULED',
    source TEXT NOT NULL DEFAULT 'INTERNAL',
    external_provider TEXT,
    external_event_id TEXT,
    external_join_url TEXT,
    sync_status TEXT DEFAULT 'INTERNAL_ONLY',
    last_synced_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.meeting_participants (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
    meeting_id TEXT NOT NULL,
    user_id TEXT,
    display_name TEXT NOT NULL,
    email TEXT,
    is_external BOOLEAN DEFAULT false,
    response_status TEXT DEFAULT 'ACCEPTED'
);

CREATE TABLE IF NOT EXISTS public.meeting_decisions (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
    meeting_id TEXT NOT NULL,
    decision_text TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.meeting_action_items (
    id TEXT PRIMARY KEY,
    meeting_id TEXT NOT NULL,
    title TEXT NOT NULL,
    assignee_id TEXT NOT NULL,
    due_date DATE NOT NULL,
    priority TEXT NOT NULL DEFAULT 'MEDIUM',
    converted_to_task_id TEXT,
    is_converted BOOLEAN NOT NULL DEFAULT false,
    notes TEXT
);

-- 10. MEETING INTEGRATIONS & SYNC LOGS
CREATE TABLE IF NOT EXISTS public.meeting_integrations (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
    user_id TEXT NOT NULL,
    provider TEXT NOT NULL DEFAULT 'MICROSOFT_TEAMS',
    status TEXT NOT NULL DEFAULT 'DISCONNECTED',
    account_email TEXT,
    account_display_name TEXT,
    tenant_id TEXT,
    sync_mode TEXT NOT NULL DEFAULT 'AUTOMATIC',
    import_teams_meetings BOOLEAN NOT NULL DEFAULT true,
    import_outlook_calendar BOOLEAN NOT NULL DEFAULT true,
    sync_meeting_updates BOOLEAN NOT NULL DEFAULT true,
    sync_cancellations BOOLEAN NOT NULL DEFAULT true,
    sync_participants BOOLEAN NOT NULL DEFAULT true,
    default_meeting_source TEXT NOT NULL DEFAULT 'MICROSOFT_TEAMS',
    last_sync_at TIMESTAMPTZ,
    last_sync_status TEXT DEFAULT 'IDLE',
    last_sync_error TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_meeting_integrations_user_prov UNIQUE(user_id, provider)
);

CREATE TABLE IF NOT EXISTS public.meeting_sync_logs (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    action TEXT NOT NULL,
    created_count INTEGER NOT NULL DEFAULT 0,
    updated_count INTEGER NOT NULL DEFAULT 0,
    cancelled_count INTEGER NOT NULL DEFAULT 0,
    failed_count INTEGER NOT NULL DEFAULT 0,
    duration_ms INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'SUCCESS',
    message TEXT,
    timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. NOTIFICATIONS & PREFERENCES
CREATE TABLE IF NOT EXISTS public.notifications (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    type TEXT NOT NULL DEFAULT 'SYSTEM',
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    read BOOLEAN NOT NULL DEFAULT false,
    action_url TEXT,
    task_id TEXT,
    project_id TEXT,
    meeting_id TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.notification_preferences (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
    user_id TEXT UNIQUE NOT NULL,
    daily_reminder BOOLEAN NOT NULL DEFAULT true,
    deadline_warning BOOLEAN NOT NULL DEFAULT true,
    overdue_warning BOOLEAN NOT NULL DEFAULT true,
    meeting_reminder BOOLEAN NOT NULL DEFAULT true,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 12. DAILY CHECKINS & CHECKOUTS
CREATE TABLE IF NOT EXISTS public.daily_checkins (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
    user_id TEXT NOT NULL,
    date DATE NOT NULL,
    check_in_time TEXT NOT NULL DEFAULT '08:00',
    planned_hours NUMERIC NOT NULL DEFAULT 7.5,
    focus_note TEXT,
    selected_task_ids JSONB DEFAULT '[]'::JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_daily_checkin_user_date UNIQUE(user_id, date)
);

CREATE TABLE IF NOT EXISTS public.daily_checkouts (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
    user_id TEXT NOT NULL,
    date DATE NOT NULL,
    check_out_time TEXT NOT NULL DEFAULT '17:00',
    actual_hours NUMERIC NOT NULL DEFAULT 8.0,
    completed_task_ids JSONB DEFAULT '[]'::JSONB,
    in_progress_task_ids JSONB DEFAULT '[]'::JSONB,
    incomplete_reasons JSONB DEFAULT '[]'::JSONB,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_daily_checkout_user_date UNIQUE(user_id, date)
);

-- 13. ACTIVITY LOGS
CREATE TABLE IF NOT EXISTS public.activity_logs (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    user_name TEXT NOT NULL,
    action TEXT NOT NULL,
    target_type TEXT NOT NULL,
    target_id TEXT NOT NULL,
    target_name TEXT NOT NULL,
    details JSONB,
    timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 14. SERVICE REQUESTS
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

-- 15. DELIVERABLES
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
    accepted_first_time BOOLEAN DEFAULT false,
    acceptance_criteria TEXT,
    file_url TEXT,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 16. CHANGE REQUESTS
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

-- 17. REQUIREMENT DOCUMENTS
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

CREATE TABLE IF NOT EXISTS public.document_comments (
    id TEXT PRIMARY KEY,
    document_id TEXT NOT NULL,
    author_id TEXT NOT NULL,
    author_name TEXT NOT NULL,
    content TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 18. GENERIC STATUS HISTORIES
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

-- 19. KPI CONFIGURATIONS (MASTER DATA)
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

-- 20. KPI RESULTS & AUDIT LOGS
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

-- ==============================================================================
-- RLS POLICIES FOR ALL TABLES
-- ==============================================================================
DO $$
DECLARE
    tbl text;
    tables text[] := ARRAY[
        'profiles', 'system_configurations', 'project_categories', 'projects',
        'project_members', 'milestones', 'tasks', 'task_dependencies',
        'task_updates', 'task_comments', 'task_attachments', 'meetings',
        'meeting_participants', 'meeting_decisions', 'meeting_action_items',
        'meeting_integrations', 'meeting_sync_logs', 'notifications',
        'notification_preferences', 'daily_checkins', 'daily_checkouts',
        'activity_logs', 'service_requests', 'deliverables', 'change_requests',
        'requirement_documents', 'document_versions', 'document_approval_histories',
        'document_comments', 'generic_status_histories', 'kpi_configurations',
        'kpi_results', 'kpi_audit_logs'
    ];
BEGIN
    FOREACH tbl IN ARRAY tables LOOP
        EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', tbl);
        EXECUTE format('DROP POLICY IF EXISTS "Public full access on %I" ON public.%I', tbl, tbl);
        EXECUTE format('CREATE POLICY "Public full access on %I" ON public.%I FOR ALL USING (true) WITH CHECK (true)', tbl, tbl);
    END LOOP;
END $$;

-- ==============================================================================
-- ATOMIC STORED PROCEDURE FOR COMPLETE DATA RESET
-- ==============================================================================
CREATE OR REPLACE FUNCTION public.admin_delete_all_business_data()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    deleted_counts jsonb;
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
    -- 1. Relational items & details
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

    -- 2. Transactions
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

    -- 3. Masters
    DELETE FROM public.projects;
    GET DIAGNOSTICS cnt_projects = ROW_COUNT;

    DELETE FROM public.project_categories;
    GET DIAGNOSTICS cnt_categories = ROW_COUNT;

    DELETE FROM public.kpi_configurations;
    GET DIAGNOSTICS cnt_kpi_cfg = ROW_COUNT;

    DELETE FROM public.profiles;
    GET DIAGNOSTICS cnt_members = ROW_COUNT;

    -- 4. Verify 0 business records remain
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

    -- 5. Summary Result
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
