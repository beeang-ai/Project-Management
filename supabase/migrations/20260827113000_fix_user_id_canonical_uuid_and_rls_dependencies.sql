-- ==============================================================================
-- BEEANG PROJECT MANAGEMENT - CANONICAL USER ID & RLS DEPENDENCY SAFEGUARD
-- Migration: 20260827113000_fix_user_id_canonical_uuid_and_rls_dependencies.sql
-- Fixes: ERROR 0A000 (cannot alter type of a column used in a policy definition)
-- Architecture: Canonical Identity auth.users(id) -> public.profiles(id) [UUID]
-- ==============================================================================

-- 1. Ensure UUID extension and Helper Functions Exist
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Ensure is_admin() helper function exists
CREATE OR REPLACE FUNCTION public.is_admin() 
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM public.profiles 
        WHERE id = auth.uid() AND role IN ('admin', 'project_manager')
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- 2. SAFE CANONICAL USER_ID HARMONIZATION PROCEDURE
-- Preserves existing policies, drops only dependent policies before any type alignment,
-- ensures UUID type consistency, and restores exact authorization policies.
DO $$
DECLARE
    pol RECORD;
BEGIN
    -- -------------------------------------------------------------------------
    -- A. TABLE: meeting_integrations
    -- -------------------------------------------------------------------------
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'meeting_integrations') THEN
        -- Temporarily drop dependent RLS policies on meeting_integrations
        FOR pol IN 
            SELECT policyname 
            FROM pg_policies 
            WHERE schemaname = 'public' AND tablename = 'meeting_integrations'
        LOOP
            EXECUTE format('DROP POLICY IF EXISTS %I ON public.meeting_integrations', pol.policyname);
        END LOOP;

        -- Ensure user_id is UUID (convert if it was ever altered to text)
        IF EXISTS (
            SELECT 1 FROM information_schema.columns 
            WHERE table_schema = 'public' AND table_name = 'meeting_integrations' AND column_name = 'user_id' AND data_type != 'uuid'
        ) THEN
            ALTER TABLE public.meeting_integrations ALTER COLUMN user_id TYPE UUID USING user_id::UUID;
        END IF;

        -- Enable RLS
        ALTER TABLE public.meeting_integrations ENABLE ROW LEVEL SECURITY;

        -- Recreate exact secure policies
        CREATE POLICY "Meeting integrations select policy" 
        ON public.meeting_integrations FOR SELECT TO authenticated 
        USING (user_id = auth.uid() OR public.is_admin());

        CREATE POLICY "Meeting integrations insert policy" 
        ON public.meeting_integrations FOR INSERT TO authenticated 
        WITH CHECK (user_id = auth.uid() OR public.is_admin());

        CREATE POLICY "Meeting integrations update policy" 
        ON public.meeting_integrations FOR UPDATE TO authenticated 
        USING (user_id = auth.uid() OR public.is_admin());

        CREATE POLICY "Meeting integrations delete policy" 
        ON public.meeting_integrations FOR DELETE TO authenticated 
        USING (user_id = auth.uid() OR public.is_admin());
    END IF;

    -- -------------------------------------------------------------------------
    -- B. TABLE: notifications
    -- -------------------------------------------------------------------------
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'notifications') THEN
        FOR pol IN 
            SELECT policyname 
            FROM pg_policies 
            WHERE schemaname = 'public' AND tablename = 'notifications'
        LOOP
            EXECUTE format('DROP POLICY IF EXISTS %I ON public.notifications', pol.policyname);
        END LOOP;

        IF EXISTS (
            SELECT 1 FROM information_schema.columns 
            WHERE table_schema = 'public' AND table_name = 'notifications' AND column_name = 'user_id' AND data_type != 'uuid'
        ) THEN
            ALTER TABLE public.notifications ALTER COLUMN user_id TYPE UUID USING user_id::UUID;
        END IF;

        ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

        CREATE POLICY "Notifications select policy" 
        ON public.notifications FOR SELECT TO authenticated 
        USING (user_id = auth.uid() OR public.is_admin());

        CREATE POLICY "Notifications update policy" 
        ON public.notifications FOR UPDATE TO authenticated 
        USING (user_id = auth.uid() OR public.is_admin());

        CREATE POLICY "Notifications insert policy" 
        ON public.notifications FOR INSERT TO authenticated 
        WITH CHECK (true);

        CREATE POLICY "Notifications delete policy" 
        ON public.notifications FOR DELETE TO authenticated 
        USING (user_id = auth.uid() OR public.is_admin());
    END IF;

    -- -------------------------------------------------------------------------
    -- C. TABLE: daily_checkins
    -- -------------------------------------------------------------------------
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'daily_checkins') THEN
        FOR pol IN 
            SELECT policyname 
            FROM pg_policies 
            WHERE schemaname = 'public' AND tablename = 'daily_checkins'
        LOOP
            EXECUTE format('DROP POLICY IF EXISTS %I ON public.daily_checkins', pol.policyname);
        END LOOP;

        IF EXISTS (
            SELECT 1 FROM information_schema.columns 
            WHERE table_schema = 'public' AND table_name = 'daily_checkins' AND column_name = 'user_id' AND data_type != 'uuid'
        ) THEN
            ALTER TABLE public.daily_checkins ALTER COLUMN user_id TYPE UUID USING user_id::UUID;
        END IF;

        ALTER TABLE public.daily_checkins ENABLE ROW LEVEL SECURITY;

        CREATE POLICY "Daily checkins select policy" 
        ON public.daily_checkins FOR SELECT TO authenticated 
        USING (user_id = auth.uid() OR public.is_admin());

        CREATE POLICY "Daily checkins insert policy" 
        ON public.daily_checkins FOR INSERT TO authenticated 
        WITH CHECK (user_id = auth.uid() OR public.is_admin());

        CREATE POLICY "Daily checkins update policy" 
        ON public.daily_checkins FOR UPDATE TO authenticated 
        USING (user_id = auth.uid() OR public.is_admin());

        CREATE POLICY "Daily checkins delete policy" 
        ON public.daily_checkins FOR DELETE TO authenticated 
        USING (user_id = auth.uid() OR public.is_admin());
    END IF;

    -- -------------------------------------------------------------------------
    -- D. TABLE: daily_checkouts
    -- -------------------------------------------------------------------------
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'daily_checkouts') THEN
        FOR pol IN 
            SELECT policyname 
            FROM pg_policies 
            WHERE schemaname = 'public' AND tablename = 'daily_checkouts'
        LOOP
            EXECUTE format('DROP POLICY IF EXISTS %I ON public.daily_checkouts', pol.policyname);
        END LOOP;

        IF EXISTS (
            SELECT 1 FROM information_schema.columns 
            WHERE table_schema = 'public' AND table_name = 'daily_checkouts' AND column_name = 'user_id' AND data_type != 'uuid'
        ) THEN
            ALTER TABLE public.daily_checkouts ALTER COLUMN user_id TYPE UUID USING user_id::UUID;
        END IF;

        ALTER TABLE public.daily_checkouts ENABLE ROW LEVEL SECURITY;

        CREATE POLICY "Daily checkouts select policy" 
        ON public.daily_checkouts FOR SELECT TO authenticated 
        USING (user_id = auth.uid() OR public.is_admin());

        CREATE POLICY "Daily checkouts insert policy" 
        ON public.daily_checkouts FOR INSERT TO authenticated 
        WITH CHECK (user_id = auth.uid() OR public.is_admin());

        CREATE POLICY "Daily checkouts update policy" 
        ON public.daily_checkouts FOR UPDATE TO authenticated 
        USING (user_id = auth.uid() OR public.is_admin());

        CREATE POLICY "Daily checkouts delete policy" 
        ON public.daily_checkouts FOR DELETE TO authenticated 
        USING (user_id = auth.uid() OR public.is_admin());
    END IF;

    -- -------------------------------------------------------------------------
    -- E. TABLE: activity_logs
    -- -------------------------------------------------------------------------
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'activity_logs') THEN
        FOR pol IN 
            SELECT policyname 
            FROM pg_policies 
            WHERE schemaname = 'public' AND tablename = 'activity_logs'
        LOOP
            EXECUTE format('DROP POLICY IF EXISTS %I ON public.activity_logs', pol.policyname);
        END LOOP;

        IF EXISTS (
            SELECT 1 FROM information_schema.columns 
            WHERE table_schema = 'public' AND table_name = 'activity_logs' AND column_name = 'user_id' AND data_type != 'uuid'
        ) THEN
            ALTER TABLE public.activity_logs ALTER COLUMN user_id TYPE UUID USING user_id::UUID;
        END IF;

        ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;

        CREATE POLICY "Activity logs select policy" 
        ON public.activity_logs FOR SELECT TO authenticated 
        USING (true);

        CREATE POLICY "Activity logs insert policy" 
        ON public.activity_logs FOR INSERT TO authenticated 
        WITH CHECK (true);
    END IF;

    -- -------------------------------------------------------------------------
    -- F. TABLE: graph_subscriptions
    -- -------------------------------------------------------------------------
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'graph_subscriptions') THEN
        FOR pol IN 
            SELECT policyname 
            FROM pg_policies 
            WHERE schemaname = 'public' AND tablename = 'graph_subscriptions'
        LOOP
            EXECUTE format('DROP POLICY IF EXISTS %I ON public.graph_subscriptions', pol.policyname);
        END LOOP;

        IF EXISTS (
            SELECT 1 FROM information_schema.columns 
            WHERE table_schema = 'public' AND table_name = 'graph_subscriptions' AND column_name = 'user_id' AND data_type != 'uuid'
        ) THEN
            ALTER TABLE public.graph_subscriptions ALTER COLUMN user_id TYPE UUID USING user_id::UUID;
        END IF;

        ALTER TABLE public.graph_subscriptions ENABLE ROW LEVEL SECURITY;

        CREATE POLICY "Graph subscriptions policy" 
        ON public.graph_subscriptions FOR ALL TO authenticated 
        USING (user_id = auth.uid() OR public.is_admin());
    END IF;

    -- -------------------------------------------------------------------------
    -- G. TABLE: meeting_sync_logs
    -- -------------------------------------------------------------------------
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'meeting_sync_logs') THEN
        FOR pol IN 
            SELECT policyname 
            FROM pg_policies 
            WHERE schemaname = 'public' AND tablename = 'meeting_sync_logs'
        LOOP
            EXECUTE format('DROP POLICY IF EXISTS %I ON public.meeting_sync_logs', pol.policyname);
        END LOOP;

        IF EXISTS (
            SELECT 1 FROM information_schema.columns 
            WHERE table_schema = 'public' AND table_name = 'meeting_sync_logs' AND column_name = 'user_id' AND data_type != 'uuid'
        ) THEN
            ALTER TABLE public.meeting_sync_logs ALTER COLUMN user_id TYPE UUID USING user_id::UUID;
        END IF;

        ALTER TABLE public.meeting_sync_logs ENABLE ROW LEVEL SECURITY;

        CREATE POLICY "Meeting sync logs select policy" 
        ON public.meeting_sync_logs FOR SELECT TO authenticated 
        USING (true);

        CREATE POLICY "Meeting sync logs insert policy" 
        ON public.meeting_sync_logs FOR INSERT TO authenticated 
        WITH CHECK (true);
    END IF;
END $$;

-- 3. ENSURE FOREIGN KEY CONSTRAINTS TO PROFILES(id)
DO $$
BEGIN
    -- meeting_integrations FK
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'meeting_integrations') THEN
        IF NOT EXISTS (
            SELECT 1 FROM information_schema.table_constraints 
            WHERE constraint_type = 'FOREIGN KEY' AND table_name = 'meeting_integrations' AND constraint_name = 'fk_meeting_integrations_user'
        ) THEN
            ALTER TABLE public.meeting_integrations 
            ADD CONSTRAINT fk_meeting_integrations_user 
            FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;
        END IF;
    END IF;

    -- notifications FK
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'notifications') THEN
        IF NOT EXISTS (
            SELECT 1 FROM information_schema.table_constraints 
            WHERE constraint_type = 'FOREIGN KEY' AND table_name = 'notifications' AND constraint_name = 'fk_notifications_user'
        ) THEN
            ALTER TABLE public.notifications 
            ADD CONSTRAINT fk_notifications_user 
            FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;
        END IF;
    END IF;

    -- daily_checkins FK
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'daily_checkins') THEN
        IF NOT EXISTS (
            SELECT 1 FROM information_schema.table_constraints 
            WHERE constraint_type = 'FOREIGN KEY' AND table_name = 'daily_checkins' AND constraint_name = 'fk_daily_checkins_user'
        ) THEN
            ALTER TABLE public.daily_checkins 
            ADD CONSTRAINT fk_daily_checkins_user 
            FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;
        END IF;
    END IF;

    -- daily_checkouts FK
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'daily_checkouts') THEN
        IF NOT EXISTS (
            SELECT 1 FROM information_schema.table_constraints 
            WHERE constraint_type = 'FOREIGN KEY' AND table_name = 'daily_checkouts' AND constraint_name = 'fk_daily_checkouts_user'
        ) THEN
            ALTER TABLE public.daily_checkouts 
            ADD CONSTRAINT fk_daily_checkouts_user 
            FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;
        END IF;
    END IF;
END $$;

-- 4. ENSURE PERFORMANCE INDEXES ON USER_ID
CREATE INDEX IF NOT EXISTS idx_meeting_integrations_user_id ON public.meeting_integrations(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON public.notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_daily_checkins_user_id ON public.daily_checkins(user_id);
CREATE INDEX IF NOT EXISTS idx_daily_checkouts_user_id ON public.daily_checkouts(user_id);

-- 5. GRANTS TO ROLES
GRANT ALL ON ALL TABLES IN SCHEMA public TO authenticated, service_role;
GRANT SELECT ON public.profiles, public.user_profiles TO anon;

-- 6. RELOAD POSTGREST SCHEMA CACHE
NOTIFY pgrst, 'reload schema';
