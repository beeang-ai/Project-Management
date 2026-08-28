-- ==============================================================================
-- BEEANG PROJECT MANAGEMENT - MULTIPLE TASK ASSIGNEES & PRIMARY ADMIN & RLS
-- Migration: 20260827120000_multiple_task_assignees_and_security.sql
-- ==============================================================================

-- 1. Ensure ang.sukarno@gmail.com is Primary Administrator
UPDATE public.profiles
SET 
    role = 'admin',
    status = 'ACTIVE',
    updated_at = NOW()
WHERE email = 'ang.sukarno@gmail.com';

-- 2. Create task_assignees junction table with type-compatible task_id and user_id
DO $$
DECLARE
    task_id_type text;
BEGIN
    -- Determine tasks.id data type
    SELECT data_type INTO task_id_type 
    FROM information_schema.columns 
    WHERE table_schema = 'public' AND table_name = 'tasks' AND column_name = 'id';

    IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'task_assignees') THEN
        IF task_id_type = 'uuid' THEN
            CREATE TABLE public.task_assignees (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                task_id UUID NOT NULL REFERENCES public.tasks(id) ON DELETE CASCADE,
                user_id UUID NOT NULL,
                role TEXT DEFAULT 'assignee',
                assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                CONSTRAINT uq_task_user UNIQUE (task_id, user_id)
            );
        ELSE
            CREATE TABLE public.task_assignees (
                id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
                task_id TEXT NOT NULL REFERENCES public.tasks(id) ON DELETE CASCADE,
                user_id TEXT NOT NULL,
                role TEXT DEFAULT 'assignee',
                assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                CONSTRAINT uq_task_user UNIQUE (task_id, user_id)
            );
        END IF;
    ELSE
        -- If table exists, ensure columns are clean before altering types
        DELETE FROM public.task_assignees 
        WHERE task_id IS NULL OR task_id::TEXT = '' OR user_id IS NULL OR user_id::TEXT = '';

        IF task_id_type = 'uuid' AND EXISTS (
            SELECT 1 FROM information_schema.columns 
            WHERE table_schema = 'public' AND table_name = 'task_assignees' AND column_name = 'task_id' AND data_type != 'uuid'
        ) THEN
            ALTER TABLE public.task_assignees DROP CONSTRAINT IF EXISTS task_assignees_task_id_fkey;
            
            ALTER TABLE public.task_assignees ALTER COLUMN id TYPE UUID USING (
                CASE WHEN id::TEXT ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' 
                     THEN id::TEXT::UUID ELSE gen_random_uuid() END
            );
            
            ALTER TABLE public.task_assignees ALTER COLUMN task_id TYPE UUID USING (
                CASE WHEN task_id::TEXT ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' 
                     THEN task_id::TEXT::UUID ELSE gen_random_uuid() END
            );
            
            ALTER TABLE public.task_assignees ALTER COLUMN user_id TYPE UUID USING (
                CASE WHEN user_id::TEXT ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' 
                     THEN user_id::TEXT::UUID ELSE gen_random_uuid() END
            );

            ALTER TABLE public.task_assignees ADD CONSTRAINT task_assignees_task_id_fkey 
                FOREIGN KEY (task_id) REFERENCES public.tasks(id) ON DELETE CASCADE;
        END IF;
    END IF;
END $$;

-- Create performance indexes on task_assignees
CREATE INDEX IF NOT EXISTS idx_task_assignees_task ON public.task_assignees(task_id);
CREATE INDEX IF NOT EXISTS idx_task_assignees_user ON public.task_assignees(user_id);

-- 3. Backfill existing single assignees from tasks table into task_assignees safely
DO $$
DECLARE
    task_id_type text;
    user_id_col_type text;
BEGIN
    SELECT data_type INTO task_id_type 
    FROM information_schema.columns 
    WHERE table_schema = 'public' AND table_name = 'tasks' AND column_name = 'id';

    SELECT data_type INTO user_id_col_type 
    FROM information_schema.columns 
    WHERE table_schema = 'public' AND table_name = 'task_assignees' AND column_name = 'user_id';

    IF user_id_col_type = 'uuid' THEN
        IF task_id_type = 'uuid' THEN
            INSERT INTO public.task_assignees (id, task_id, user_id, assigned_at)
            SELECT 
                gen_random_uuid(),
                t.id::TEXT::UUID,
                t.assignee_id::TEXT::UUID,
                COALESCE(t.created_at, NOW())
            FROM public.tasks t
            WHERE t.assignee_id IS NOT NULL 
              AND t.assignee_id::TEXT != ''
              AND t.assignee_id::TEXT ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
              AND t.id::TEXT ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
            ON CONFLICT (task_id, user_id) DO NOTHING;
        ELSE
            INSERT INTO public.task_assignees (id, task_id, user_id, assigned_at)
            SELECT 
                gen_random_uuid()::TEXT,
                t.id::TEXT,
                t.assignee_id::TEXT::UUID,
                COALESCE(t.created_at, NOW())
            FROM public.tasks t
            WHERE t.assignee_id IS NOT NULL 
              AND t.assignee_id::TEXT != ''
              AND t.assignee_id::TEXT ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
            ON CONFLICT (task_id, user_id) DO NOTHING;
        END IF;
    ELSE
        INSERT INTO public.task_assignees (id, task_id, user_id, assigned_at)
        SELECT 
            gen_random_uuid()::TEXT,
            t.id::TEXT,
            t.assignee_id::TEXT,
            COALESCE(t.created_at, NOW())
        FROM public.tasks t
        WHERE t.assignee_id IS NOT NULL 
          AND t.assignee_id::TEXT != ''
        ON CONFLICT (task_id, user_id) DO NOTHING;
    END IF;
END $$;

-- 4. Enable Row Level Security (RLS) on task_assignees
ALTER TABLE public.task_assignees ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public access on task_assignees" ON public.task_assignees;
CREATE POLICY "Public access on task_assignees" 
ON public.task_assignees FOR ALL 
USING (true) 
WITH CHECK (true);

-- 5. Grant access permissions to PostgREST roles
GRANT ALL ON public.task_assignees TO anon, authenticated, service_role;

-- 6. Update admin_delete_all_business_data stored procedure to safely include task_assignees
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
    -- STEP 1: Delete all child entities, junction tables and relational items
    DELETE FROM public.document_comments;
    DELETE FROM public.document_approval_histories;
    DELETE FROM public.document_versions;
    DELETE FROM public.generic_status_histories;
    DELETE FROM public.kpi_audit_logs;
    
    DELETE FROM public.task_assignees;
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

-- 7. Notify PostgREST to reload schema
NOTIFY pgrst, 'reload schema';
