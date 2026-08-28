-- ==============================================================================
-- BEEANG PROJECT MANAGEMENT - SERVICE REQUEST & CHANGE REQUEST MULTIPLE ASSIGNEES
-- Migration: 20260827130000_service_request_and_change_request_assignees.sql
-- Fixes & Features: Type-safe relational multiple assignees for SR & CR (Sections 44-59)
-- ==============================================================================

-- 1. Create service_request_assignees junction table
DO $$
DECLARE
    sr_id_type text;
BEGIN
    SELECT data_type INTO sr_id_type 
    FROM information_schema.columns 
    WHERE table_schema = 'public' AND table_name = 'service_requests' AND column_name = 'id';

    IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'service_request_assignees') THEN
        IF sr_id_type = 'uuid' THEN
            CREATE TABLE public.service_request_assignees (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                service_request_id UUID NOT NULL REFERENCES public.service_requests(id) ON DELETE CASCADE,
                user_id UUID NOT NULL,
                role TEXT DEFAULT 'assignee',
                assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                assigned_by UUID,
                CONSTRAINT uq_sr_user UNIQUE (service_request_id, user_id)
            );
        ELSE
            CREATE TABLE public.service_request_assignees (
                id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
                service_request_id TEXT NOT NULL REFERENCES public.service_requests(id) ON DELETE CASCADE,
                user_id TEXT NOT NULL,
                role TEXT DEFAULT 'assignee',
                assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                assigned_by TEXT,
                CONSTRAINT uq_sr_user UNIQUE (service_request_id, user_id)
            );
        END IF;
    ELSE
        -- If table exists, ensure clean rows before altering
        DELETE FROM public.service_request_assignees 
        WHERE service_request_id IS NULL OR service_request_id::TEXT = '' OR user_id IS NULL OR user_id::TEXT = '';

        IF sr_id_type = 'uuid' AND EXISTS (
            SELECT 1 FROM information_schema.columns 
            WHERE table_schema = 'public' AND table_name = 'service_request_assignees' AND column_name = 'service_request_id' AND data_type != 'uuid'
        ) THEN
            ALTER TABLE public.service_request_assignees DROP CONSTRAINT IF EXISTS service_request_assignees_service_request_id_fkey;
            
            ALTER TABLE public.service_request_assignees ALTER COLUMN id TYPE UUID USING (
                CASE WHEN id::TEXT ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' 
                     THEN id::TEXT::UUID ELSE gen_random_uuid() END
            );

            ALTER TABLE public.service_request_assignees ALTER COLUMN service_request_id TYPE UUID USING (
                CASE WHEN service_request_id::TEXT ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' 
                     THEN service_request_id::TEXT::UUID ELSE gen_random_uuid() END
            );

            ALTER TABLE public.service_request_assignees ALTER COLUMN user_id TYPE UUID USING (
                CASE WHEN user_id::TEXT ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' 
                     THEN user_id::TEXT::UUID ELSE gen_random_uuid() END
            );

            ALTER TABLE public.service_request_assignees ADD CONSTRAINT service_request_assignees_service_request_id_fkey 
                FOREIGN KEY (service_request_id) REFERENCES public.service_requests(id) ON DELETE CASCADE;
        END IF;
    END IF;
END $$;

-- Create performance indexes for service_request_assignees
CREATE INDEX IF NOT EXISTS idx_sr_assignees_sr ON public.service_request_assignees(service_request_id);
CREATE INDEX IF NOT EXISTS idx_sr_assignees_user ON public.service_request_assignees(user_id);

-- Enable RLS on service_request_assignees
ALTER TABLE public.service_request_assignees ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public full access on service_request_assignees" ON public.service_request_assignees;
CREATE POLICY "Public full access on service_request_assignees" 
ON public.service_request_assignees FOR ALL 
USING (true) 
WITH CHECK (true);

GRANT ALL ON public.service_request_assignees TO anon, authenticated, service_role;


-- 2. Create change_request_assignees junction table
DO $$
DECLARE
    cr_id_type text;
BEGIN
    SELECT data_type INTO cr_id_type 
    FROM information_schema.columns 
    WHERE table_schema = 'public' AND table_name = 'change_requests' AND column_name = 'id';

    IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'change_request_assignees') THEN
        IF cr_id_type = 'uuid' THEN
            CREATE TABLE public.change_request_assignees (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                change_request_id UUID NOT NULL REFERENCES public.change_requests(id) ON DELETE CASCADE,
                user_id UUID NOT NULL,
                role TEXT DEFAULT 'assignee',
                assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                assigned_by UUID,
                CONSTRAINT uq_cr_user UNIQUE (change_request_id, user_id)
            );
        ELSE
            CREATE TABLE public.change_request_assignees (
                id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
                change_request_id TEXT NOT NULL REFERENCES public.change_requests(id) ON DELETE CASCADE,
                user_id TEXT NOT NULL,
                role TEXT DEFAULT 'assignee',
                assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                assigned_by TEXT,
                CONSTRAINT uq_cr_user UNIQUE (change_request_id, user_id)
            );
        END IF;
    ELSE
        -- If table exists, ensure clean rows before altering
        DELETE FROM public.change_request_assignees 
        WHERE change_request_id IS NULL OR change_request_id::TEXT = '' OR user_id IS NULL OR user_id::TEXT = '';

        IF cr_id_type = 'uuid' AND EXISTS (
            SELECT 1 FROM information_schema.columns 
            WHERE table_schema = 'public' AND table_name = 'change_request_assignees' AND column_name = 'change_request_id' AND data_type != 'uuid'
        ) THEN
            ALTER TABLE public.change_request_assignees DROP CONSTRAINT IF EXISTS change_request_assignees_change_request_id_fkey;
            
            ALTER TABLE public.change_request_assignees ALTER COLUMN id TYPE UUID USING (
                CASE WHEN id::TEXT ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' 
                     THEN id::TEXT::UUID ELSE gen_random_uuid() END
            );

            ALTER TABLE public.change_request_assignees ALTER COLUMN change_request_id TYPE UUID USING (
                CASE WHEN change_request_id::TEXT ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' 
                     THEN change_request_id::TEXT::UUID ELSE gen_random_uuid() END
            );

            ALTER TABLE public.change_request_assignees ALTER COLUMN user_id TYPE UUID USING (
                CASE WHEN user_id::TEXT ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' 
                     THEN user_id::TEXT::UUID ELSE gen_random_uuid() END
            );

            ALTER TABLE public.change_request_assignees ADD CONSTRAINT change_request_assignees_change_request_id_fkey 
                FOREIGN KEY (change_request_id) REFERENCES public.change_requests(id) ON DELETE CASCADE;
        END IF;
    END IF;
END $$;

-- Create performance indexes for change_request_assignees
CREATE INDEX IF NOT EXISTS idx_cr_assignees_cr ON public.change_request_assignees(change_request_id);
CREATE INDEX IF NOT EXISTS idx_cr_assignees_user ON public.change_request_assignees(user_id);

-- Enable RLS on change_request_assignees
ALTER TABLE public.change_request_assignees ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public full access on change_request_assignees" ON public.change_request_assignees;
CREATE POLICY "Public full access on change_request_assignees" 
ON public.change_request_assignees FOR ALL 
USING (true) 
WITH CHECK (true);

GRANT ALL ON public.change_request_assignees TO anon, authenticated, service_role;


-- 3. Ensure assigned_to columns exist on parent tables
ALTER TABLE public.service_requests ADD COLUMN IF NOT EXISTS assigned_to TEXT;
ALTER TABLE public.change_requests ADD COLUMN IF NOT EXISTS assigned_to TEXT;

-- 4. Backfill existing single assigned_to from service_requests & change_requests safely
DO $$
DECLARE
    sr_id_type text;
    cr_id_type text;
    has_sr_assigned_to boolean;
    has_cr_assigned_to boolean;
BEGIN
    SELECT data_type INTO sr_id_type 
    FROM information_schema.columns 
    WHERE table_schema = 'public' AND table_name = 'service_requests' AND column_name = 'id';

    SELECT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' AND table_name = 'service_requests' AND column_name = 'assigned_to'
    ) INTO has_sr_assigned_to;

    IF has_sr_assigned_to THEN
        IF sr_id_type = 'uuid' THEN
            EXECUTE '
                INSERT INTO public.service_request_assignees (id, service_request_id, user_id, assigned_at)
                SELECT 
                    gen_random_uuid(),
                    sr.id::TEXT::UUID,
                    sr.assigned_to::TEXT::UUID,
                    COALESCE(sr.created_at, NOW())
                FROM public.service_requests sr
                WHERE sr.assigned_to IS NOT NULL 
                  AND sr.assigned_to::TEXT != ''''
                  AND sr.assigned_to::TEXT ~* ''^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$''
                  AND sr.id::TEXT ~* ''^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$''
                ON CONFLICT (service_request_id, user_id) DO NOTHING;
            ';
        ELSE
            EXECUTE '
                INSERT INTO public.service_request_assignees (id, service_request_id, user_id, assigned_at)
                SELECT 
                    gen_random_uuid()::TEXT,
                    sr.id::TEXT,
                    sr.assigned_to::TEXT,
                    COALESCE(sr.created_at, NOW())
                FROM public.service_requests sr
                WHERE sr.assigned_to IS NOT NULL 
                  AND sr.assigned_to::TEXT != ''''
                ON CONFLICT (service_request_id, user_id) DO NOTHING;
            ';
        END IF;
    END IF;

    SELECT data_type INTO cr_id_type 
    FROM information_schema.columns 
    WHERE table_schema = 'public' AND table_name = 'change_requests' AND column_name = 'id';

    SELECT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' AND table_name = 'change_requests' AND column_name = 'assigned_to'
    ) INTO has_cr_assigned_to;

    IF has_cr_assigned_to THEN
        IF cr_id_type = 'uuid' THEN
            EXECUTE '
                INSERT INTO public.change_request_assignees (id, change_request_id, user_id, assigned_at)
                SELECT 
                    gen_random_uuid(),
                    cr.id::TEXT::UUID,
                    cr.assigned_to::TEXT::UUID,
                    COALESCE(cr.created_at, NOW())
                FROM public.change_requests cr
                WHERE cr.assigned_to IS NOT NULL 
                  AND cr.assigned_to::TEXT != ''''
                  AND cr.assigned_to::TEXT ~* ''^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$''
                  AND cr.id::TEXT ~* ''^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$''
                ON CONFLICT (change_request_id, user_id) DO NOTHING;
            ';
        ELSE
            EXECUTE '
                INSERT INTO public.change_request_assignees (id, change_request_id, user_id, assigned_at)
                SELECT 
                    gen_random_uuid()::TEXT,
                    cr.id::TEXT,
                    cr.assigned_to::TEXT,
                    COALESCE(cr.created_at, NOW())
                FROM public.change_requests cr
                WHERE cr.assigned_to IS NOT NULL 
                  AND cr.assigned_to::TEXT != ''''
                ON CONFLICT (change_request_id, user_id) DO NOTHING;
            ';
        END IF;
    END IF;
END $$;


-- 4. Update admin_delete_all_business_data stored procedure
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
    
    DELETE FROM public.service_request_assignees;
    DELETE FROM public.change_request_assignees;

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

-- 5. Notify PostgREST schema cache reload
NOTIFY pgrst, 'reload schema';
