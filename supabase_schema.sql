-- ==============================================================================
-- BEEANG PROJECT MANAGEMENT - DATABASE ARCHITECTURE SCHEMA (PostgreSQL / Supabase)
-- Project Command Center with Deadline Warning, Escalation & Meeting-to-Task Engine
-- ==============================================================================

-- 1. EXTENSIONS
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_cron";

-- 2. USERS & PROFILES
CREATE TABLE IF NOT EXISTS profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    full_name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    avatar_url TEXT,
    role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('admin', 'project_manager', 'member', 'stakeholder')),
    department TEXT NOT NULL DEFAULT 'General',
    job_title TEXT NOT NULL DEFAULT 'Team Member',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. MASTER PROJECT CATEGORIES
CREATE TABLE IF NOT EXISTS project_categories (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    code VARCHAR(50) UNIQUE NOT NULL,
    name VARCHAR(100) UNIQUE NOT NULL,
    description TEXT,
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'INACTIVE')),
    display_order INT NOT NULL DEFAULT 1,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. PROJECTS
CREATE TABLE IF NOT EXISTS projects (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    code VARCHAR(50) UNIQUE NOT NULL,
    name TEXT NOT NULL,
    description TEXT,
    category VARCHAR(100) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed', 'on_hold', 'archived')),
    start_date DATE NOT NULL,
    target_end_date DATE NOT NULL,
    manager_id UUID NOT NULL REFERENCES profiles(id) ON DELETE RESTRICT,
    budget NUMERIC(15, 2) DEFAULT 0,
    spent_budget NUMERIC(15, 2) DEFAULT 0,
    health VARCHAR(20) NOT NULL DEFAULT 'HEALTHY' CHECK (health IN ('HEALTHY', 'ATTENTION', 'CRITICAL')),
    health_reason TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. PROJECT MEMBERS
CREATE TABLE IF NOT EXISTS project_members (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    role VARCHAR(100) NOT NULL DEFAULT 'Member',
    joined_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(project_id, user_id)
);

-- 5. MILESTONES
CREATE TABLE IF NOT EXISTS milestones (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    target_date DATE NOT NULL,
    completed_date TIMESTAMPTZ,
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'IN_PROGRESS', 'COMPLETED', 'DELAYED')),
    weight_percentage NUMERIC(5, 2) DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. TASKS (Core Entity)
CREATE TABLE IF NOT EXISTS tasks (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    task_code VARCHAR(50) UNIQUE NOT NULL,
    title TEXT NOT NULL,
    description TEXT,
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    milestone_id UUID REFERENCES milestones(id) ON DELETE SET NULL,
    assignee_id UUID NOT NULL REFERENCES profiles(id) ON DELETE RESTRICT,
    reviewer_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
    created_by UUID NOT NULL REFERENCES profiles(id) ON DELETE RESTRICT,
    priority VARCHAR(20) NOT NULL DEFAULT 'MEDIUM' CHECK (priority IN ('CRITICAL', 'HIGH', 'MEDIUM', 'LOW')),
    status VARCHAR(20) NOT NULL DEFAULT 'TO_DO' CHECK (status IN ('BACKLOG', 'TO_DO', 'IN_PROGRESS', 'BLOCKED', 'WAITING', 'DONE', 'CANCELLED')),
    start_date DATE NOT NULL,
    due_date DATE NOT NULL,
    due_time TIME DEFAULT '17:00',
    completed_date TIMESTAMPTZ,
    estimated_hours NUMERIC(6, 2) DEFAULT 0,
    actual_hours NUMERIC(6, 2) DEFAULT 0,
    progress INT NOT NULL DEFAULT 0 CHECK (progress >= 0 AND progress <= 100),
    parent_task_id UUID REFERENCES tasks(id) ON DELETE SET NULL,
    blocked_reason TEXT,   -- Required when status = 'BLOCKED' (Rule 4)
    waiting_for TEXT,      -- Required when status = 'WAITING' (Rule 5)
    source_meeting_id UUID,
    source_action_item_id UUID,
    is_archived BOOLEAN DEFAULT FALSE,
    archived_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT check_done_completion CHECK (
        (status = 'DONE' AND progress = 100 AND completed_date IS NOT NULL) OR
        (status != 'DONE')
    ),
    CONSTRAINT check_blocked_reason CHECK (
        (status = 'BLOCKED' AND blocked_reason IS NOT NULL AND length(trim(blocked_reason)) > 0) OR
        (status != 'BLOCKED')
    ),
    CONSTRAINT check_waiting_for CHECK (
        (status = 'WAITING' AND waiting_for IS NOT NULL AND length(trim(waiting_for)) > 0) OR
        (status != 'WAITING')
    )
);

-- 7. TASK DEPENDENCIES
CREATE TABLE IF NOT EXISTS task_dependencies (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    task_id UUID NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
    depends_on_task_id UUID NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(task_id, depends_on_task_id)
);

-- 8. TASK DAILY UPDATES
CREATE TABLE IF NOT EXISTS task_updates (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    task_id UUID NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
    author_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    date DATE NOT NULL DEFAULT CURRENT_DATE,
    progress INT NOT NULL,
    note TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 9. TASK COMMENTS & ATTACHMENTS
CREATE TABLE IF NOT EXISTS task_comments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    task_id UUID NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
    author_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    text TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS task_attachments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    task_id UUID NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    size VARCHAR(50),
    file_type VARCHAR(100),
    storage_url TEXT NOT NULL,
    uploaded_by UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    uploaded_at TIMESTAMPTZ DEFAULT NOW()
);

-- 10. MEETINGS & MICROSOFT TEAMS INTEGRATION
CREATE TABLE IF NOT EXISTS meetings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title TEXT NOT NULL,
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    location TEXT NOT NULL,
    meet_link TEXT,
    organizer_id UUID NOT NULL REFERENCES profiles(id) ON DELETE RESTRICT,
    agenda TEXT,
    discussion_notes TEXT,
    status VARCHAR(20) NOT NULL DEFAULT 'SCHEDULED' CHECK (status IN ('SCHEDULED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED')),
    source VARCHAR(30) NOT NULL DEFAULT 'INTERNAL' CHECK (source IN ('INTERNAL', 'MICROSOFT_TEAMS', 'TEAMS_LINKED')),
    external_provider VARCHAR(50),
    external_meeting_id TEXT,
    external_event_id TEXT,
    external_join_url TEXT,
    external_created_at TIMESTAMPTZ,
    external_updated_at TIMESTAMPTZ,
    sync_status VARCHAR(30) DEFAULT 'INTERNAL_ONLY' CHECK (sync_status IN ('SYNCED', 'SYNCING', 'PENDING', 'ERROR', 'INTERNAL_ONLY', 'CONFLICT')),
    last_synced_at TIMESTAMPTZ,
    sync_error TEXT,
    timezone VARCHAR(50) DEFAULT 'Asia/Jakarta',
    is_recurring BOOLEAN DEFAULT FALSE,
    recurrence_pattern TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT unique_external_event UNIQUE (external_provider, external_event_id)
);

CREATE TABLE IF NOT EXISTS meeting_participants (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    meeting_id UUID NOT NULL REFERENCES meetings(id) ON DELETE CASCADE,
    user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    external_participant_id TEXT,
    email TEXT,
    display_name TEXT,
    response_status VARCHAR(20) DEFAULT 'NONE',
    is_external BOOLEAN DEFAULT FALSE,
    UNIQUE(meeting_id, user_id)
);

CREATE TABLE IF NOT EXISTS meeting_decisions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    meeting_id UUID NOT NULL REFERENCES meetings(id) ON DELETE CASCADE,
    decision_text TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS meeting_action_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    meeting_id UUID NOT NULL REFERENCES meetings(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    assignee_id UUID NOT NULL REFERENCES profiles(id) ON DELETE RESTRICT,
    due_date DATE NOT NULL,
    priority VARCHAR(20) NOT NULL DEFAULT 'HIGH',
    is_converted BOOLEAN DEFAULT FALSE,
    converted_to_task_id UUID REFERENCES tasks(id) ON DELETE SET NULL,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 11. MEETING INTEGRATIONS & MICROSOFT GRAPH SUBSCRIPTIONS
CREATE TABLE IF NOT EXISTS meeting_integrations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    provider VARCHAR(50) NOT NULL DEFAULT 'MICROSOFT_TEAMS',
    provider_user_id TEXT,
    tenant_id TEXT,
    account_email TEXT NOT NULL,
    account_display_name TEXT,
    status VARCHAR(20) NOT NULL DEFAULT 'DISCONNECTED' CHECK (status IN ('CONNECTED', 'DISCONNECTED')),
    sync_mode VARCHAR(20) NOT NULL DEFAULT 'AUTOMATIC' CHECK (sync_mode IN ('AUTOMATIC', 'MANUAL')),
    import_teams_meetings BOOLEAN DEFAULT true,
    import_outlook_calendar BOOLEAN DEFAULT true,
    sync_meeting_updates BOOLEAN DEFAULT true,
    sync_cancellations BOOLEAN DEFAULT true,
    sync_participants BOOLEAN DEFAULT true,
    default_meeting_source VARCHAR(30) DEFAULT 'MICROSOFT_TEAMS',
    access_token_reference TEXT,
    refresh_token_reference TEXT,
    last_sync_at TIMESTAMPTZ,
    last_sync_status VARCHAR(20) DEFAULT 'IDLE',
    last_sync_error TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id, provider)
);

CREATE TABLE IF NOT EXISTS graph_subscriptions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    provider VARCHAR(50) NOT NULL DEFAULT 'MICROSOFT_TEAMS',
    resource TEXT NOT NULL,
    subscription_id TEXT UNIQUE NOT NULL,
    client_state TEXT,
    expiration_at TIMESTAMPTZ NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'EXPIRED', 'RENEWAL_FAILED')),
    last_renewed_at TIMESTAMPTZ DEFAULT NOW(),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS meeting_sync_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
    action VARCHAR(50) NOT NULL,
    created_count INT DEFAULT 0,
    updated_count INT DEFAULT 0,
    cancelled_count INT DEFAULT 0,
    failed_count INT DEFAULT 0,
    duration_ms INT DEFAULT 0,
    status VARCHAR(20) NOT NULL CHECK (status IN ('SUCCESS', 'WARNING', 'FAILED')),
    message TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 11. DAILY CHECK-INS & CHECK-OUTS
CREATE TABLE IF NOT EXISTS daily_checkins (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    date DATE NOT NULL DEFAULT CURRENT_DATE,
    check_in_time TIME NOT NULL,
    planned_hours NUMERIC(4, 2) NOT NULL,
    focus_note TEXT,
    selected_task_ids JSONB DEFAULT '[]'::JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id, date)
);

CREATE TABLE IF NOT EXISTS daily_checkouts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    date DATE NOT NULL DEFAULT CURRENT_DATE,
    check_out_time TIME NOT NULL,
    completed_task_count INT NOT NULL DEFAULT 0,
    in_progress_count INT NOT NULL DEFAULT 0,
    overdue_count INT NOT NULL DEFAULT 0,
    incomplete_reasons JSONB DEFAULT '[]'::JSONB,
    reflection_notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id, date)
);

-- 12. NOTIFICATIONS & PREFERENCES
CREATE TABLE IF NOT EXISTS notifications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    category VARCHAR(30) NOT NULL CHECK (category IN ('TASK', 'DEADLINE', 'OVERDUE', 'MEETING', 'PROJECT', 'MENTION', 'SYSTEM', 'ESCALATION')),
    level VARCHAR(20) NOT NULL DEFAULT 'INFO' CHECK (level IN ('INFO', 'WARNING', 'CRITICAL', 'SUCCESS')),
    is_read BOOLEAN DEFAULT FALSE,
    escalation_day INT DEFAULT 0,
    related_task_id UUID REFERENCES tasks(id) ON DELETE SET NULL,
    related_project_id UUID REFERENCES projects(id) ON DELETE SET NULL,
    related_meeting_id UUID REFERENCES meetings(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS notification_preferences (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE UNIQUE,
    daily_reminder BOOLEAN DEFAULT TRUE,
    deadline_warning BOOLEAN DEFAULT TRUE,
    overdue_warning BOOLEAN DEFAULT TRUE,
    meeting_reminder BOOLEAN DEFAULT TRUE,
    task_assignment BOOLEAN DEFAULT TRUE,
    task_completion BOOLEAN DEFAULT TRUE,
    project_risk BOOLEAN DEFAULT TRUE,
    reminder_time TIME DEFAULT '08:00',
    checkout_time TIME DEFAULT '17:00',
    timezone VARCHAR(50) DEFAULT 'Asia/Jakarta',
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 13. SYSTEM CONFIGURATIONS (Global System Settings)
CREATE TABLE IF NOT EXISTS system_configurations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    config_key VARCHAR(100) UNIQUE NOT NULL,
    config_value JSONB NOT NULL,
    description TEXT,
    updated_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 14. AUDIT LOGS
CREATE TABLE IF NOT EXISTS activity_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    timestamp TIMESTAMPTZ DEFAULT NOW(),
    user_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
    action_type VARCHAR(50) NOT NULL,
    target_type VARCHAR(50) NOT NULL,
    target_id UUID NOT NULL,
    target_name TEXT NOT NULL,
    details TEXT NOT NULL,
    previous_value TEXT,
    new_value TEXT
);

-- 14B. RESILIENT SCHEMA MIGRATIONS (Ensures new columns exist on already created tables)
ALTER TABLE projects ADD COLUMN IF NOT EXISTS category VARCHAR(100) DEFAULT 'ERP';

ALTER TABLE tasks ADD COLUMN IF NOT EXISTS due_time TIME DEFAULT '17:00';
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS blocked_reason TEXT;
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS waiting_for TEXT;
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS source_meeting_id UUID;
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS source_action_item_id UUID;
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS is_archived BOOLEAN DEFAULT FALSE;
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS archived_at TIMESTAMPTZ;

ALTER TABLE meetings ADD COLUMN IF NOT EXISTS source VARCHAR(30) NOT NULL DEFAULT 'INTERNAL';
ALTER TABLE meetings ADD COLUMN IF NOT EXISTS external_provider VARCHAR(50);
ALTER TABLE meetings ADD COLUMN IF NOT EXISTS external_meeting_id TEXT;
ALTER TABLE meetings ADD COLUMN IF NOT EXISTS external_event_id TEXT;
ALTER TABLE meetings ADD COLUMN IF NOT EXISTS external_join_url TEXT;
ALTER TABLE meetings ADD COLUMN IF NOT EXISTS external_created_at TIMESTAMPTZ;
ALTER TABLE meetings ADD COLUMN IF NOT EXISTS external_updated_at TIMESTAMPTZ;
ALTER TABLE meetings ADD COLUMN IF NOT EXISTS sync_status VARCHAR(30) DEFAULT 'INTERNAL_ONLY';
ALTER TABLE meetings ADD COLUMN IF NOT EXISTS last_synced_at TIMESTAMPTZ;
ALTER TABLE meetings ADD COLUMN IF NOT EXISTS sync_error TEXT;
ALTER TABLE meetings ADD COLUMN IF NOT EXISTS timezone VARCHAR(50) DEFAULT 'Asia/Jakarta';
ALTER TABLE meetings ADD COLUMN IF NOT EXISTS is_recurring BOOLEAN DEFAULT FALSE;
ALTER TABLE meetings ADD COLUMN IF NOT EXISTS recurrence_pattern TEXT;

ALTER TABLE meeting_participants ADD COLUMN IF NOT EXISTS external_participant_id TEXT;
ALTER TABLE meeting_participants ADD COLUMN IF NOT EXISTS email TEXT;
ALTER TABLE meeting_participants ADD COLUMN IF NOT EXISTS display_name TEXT;
ALTER TABLE meeting_participants ADD COLUMN IF NOT EXISTS response_status VARCHAR(20) DEFAULT 'NONE';
ALTER TABLE meeting_participants ADD COLUMN IF NOT EXISTS is_external BOOLEAN DEFAULT FALSE;

-- 15. PERFORMANCE INDEXES (Master Prompt Section 31)
CREATE INDEX IF NOT EXISTS idx_tasks_project_id ON tasks(project_id);
CREATE INDEX IF NOT EXISTS idx_tasks_assignee_id ON tasks(assignee_id);
CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks(status);
CREATE INDEX IF NOT EXISTS idx_tasks_due_date ON tasks(due_date);
CREATE INDEX IF NOT EXISTS idx_tasks_created_at ON tasks(created_at);
CREATE INDEX IF NOT EXISTS idx_tasks_is_archived ON tasks(is_archived);

CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_is_read ON notifications(is_read);
CREATE INDEX IF NOT EXISTS idx_notifications_created_at ON notifications(created_at);

CREATE INDEX IF NOT EXISTS idx_project_members_project ON project_members(project_id);
CREATE INDEX IF NOT EXISTS idx_project_members_user ON project_members(user_id);

CREATE INDEX IF NOT EXISTS idx_meetings_project ON meetings(project_id);
CREATE INDEX IF NOT EXISTS idx_meetings_date ON meetings(date);
CREATE INDEX IF NOT EXISTS idx_meetings_organizer ON meetings(organizer_id);

CREATE INDEX IF NOT EXISTS idx_checkins_user_date ON daily_checkins(user_id, date);
CREATE INDEX IF NOT EXISTS idx_checkouts_user_date ON daily_checkouts(user_id, date);

CREATE INDEX IF NOT EXISTS idx_project_categories_status ON project_categories(status);
CREATE INDEX IF NOT EXISTS idx_project_categories_order ON project_categories(display_order);

-- 16. ROW LEVEL SECURITY (RLS) POLICIES
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE milestones ENABLE ROW LEVEL SECURITY;
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE task_dependencies ENABLE ROW LEVEL SECURITY;
ALTER TABLE task_updates ENABLE ROW LEVEL SECURITY;
ALTER TABLE task_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE task_attachments ENABLE ROW LEVEL SECURITY;
ALTER TABLE meetings ENABLE ROW LEVEL SECURITY;
ALTER TABLE meeting_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE meeting_decisions ENABLE ROW LEVEL SECURITY;
ALTER TABLE meeting_action_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE daily_checkins ENABLE ROW LEVEL SECURITY;
ALTER TABLE daily_checkouts ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE notification_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE system_configurations ENABLE ROW LEVEL SECURITY;
ALTER TABLE activity_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE meeting_integrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE graph_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE meeting_sync_logs ENABLE ROW LEVEL SECURITY;

-- Helper function to check if current user is admin
CREATE OR REPLACE FUNCTION is_admin() RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM profiles 
        WHERE id = auth.uid() AND role IN ('admin', 'stakeholder')
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Profiles: Authenticated users can view all member profiles, edit their own
DROP POLICY IF EXISTS "Profiles view policy" ON profiles;
CREATE POLICY "Profiles view policy" ON profiles FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Profiles update own policy" ON profiles;
CREATE POLICY "Profiles update own policy" ON profiles FOR UPDATE TO authenticated USING (id = auth.uid());

DROP POLICY IF EXISTS "Profiles insert policy" ON profiles;
CREATE POLICY "Profiles insert policy" ON profiles FOR INSERT TO authenticated WITH CHECK (id = auth.uid());

-- Projects: Admins/PMs have full access; Members can read projects they belong to
DROP POLICY IF EXISTS "Projects select policy" ON projects;
CREATE POLICY "Projects select policy" ON projects FOR SELECT TO authenticated USING (
    is_admin() 
    OR manager_id = auth.uid() 
    OR EXISTS (SELECT 1 FROM project_members WHERE project_id = projects.id AND user_id = auth.uid())
);

DROP POLICY IF EXISTS "Projects insert policy" ON projects;
CREATE POLICY "Projects insert policy" ON projects FOR INSERT TO authenticated WITH CHECK (
    is_admin() OR manager_id = auth.uid()
);

DROP POLICY IF EXISTS "Projects update policy" ON projects;
CREATE POLICY "Projects update policy" ON projects FOR UPDATE TO authenticated USING (
    is_admin() OR manager_id = auth.uid()
);

DROP POLICY IF EXISTS "Projects delete policy" ON projects;
CREATE POLICY "Projects delete policy" ON projects FOR DELETE TO authenticated USING (
    is_admin() OR manager_id = auth.uid()
);

-- Tasks: Viewable if in accessible project
DROP POLICY IF EXISTS "Tasks select policy" ON tasks;
CREATE POLICY "Tasks select policy" ON tasks FOR SELECT TO authenticated USING (
    is_admin() 
    OR assignee_id = auth.uid() 
    OR created_by = auth.uid()
    OR EXISTS (SELECT 1 FROM project_members WHERE project_id = tasks.project_id AND user_id = auth.uid())
);

DROP POLICY IF EXISTS "Tasks insert policy" ON tasks;
CREATE POLICY "Tasks insert policy" ON tasks FOR INSERT TO authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "Tasks update policy" ON tasks;
CREATE POLICY "Tasks update policy" ON tasks FOR UPDATE TO authenticated USING (
    is_admin() 
    OR assignee_id = auth.uid() 
    OR created_by = auth.uid()
    OR EXISTS (SELECT 1 FROM projects WHERE id = tasks.project_id AND manager_id = auth.uid())
);

DROP POLICY IF EXISTS "Tasks delete policy" ON tasks;
CREATE POLICY "Tasks delete policy" ON tasks FOR DELETE TO authenticated USING (
    is_admin() 
    OR created_by = auth.uid() 
    OR EXISTS (SELECT 1 FROM projects WHERE id = tasks.project_id AND manager_id = auth.uid())
);

-- Notifications: Only accessible by the owner
DROP POLICY IF EXISTS "Notifications select policy" ON notifications;
CREATE POLICY "Notifications select policy" ON notifications FOR SELECT TO authenticated USING (user_id = auth.uid());

DROP POLICY IF EXISTS "Notifications update policy" ON notifications;
CREATE POLICY "Notifications update policy" ON notifications FOR UPDATE TO authenticated USING (user_id = auth.uid());

DROP POLICY IF EXISTS "Notifications insert policy" ON notifications;
CREATE POLICY "Notifications insert policy" ON notifications FOR INSERT TO authenticated WITH CHECK (true);

-- System Configurations: Read by all authenticated, modified only by Admin
DROP POLICY IF EXISTS "System config read policy" ON system_configurations;
CREATE POLICY "System config read policy" ON system_configurations FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "System config write policy" ON system_configurations;
CREATE POLICY "System config write policy" ON system_configurations FOR ALL TO authenticated USING (is_admin());

-- Project Categories: Read by all authenticated, modified only by Admin
DROP POLICY IF EXISTS "Project categories select policy" ON project_categories;
CREATE POLICY "Project categories select policy" ON project_categories FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Project categories insert policy" ON project_categories;
CREATE POLICY "Project categories insert policy" ON project_categories FOR INSERT TO authenticated WITH CHECK (is_admin());

DROP POLICY IF EXISTS "Project categories update policy" ON project_categories;
CREATE POLICY "Project categories update policy" ON project_categories FOR UPDATE TO authenticated USING (is_admin());

DROP POLICY IF EXISTS "Project categories delete policy" ON project_categories;
CREATE POLICY "Project categories delete policy" ON project_categories FOR DELETE TO authenticated USING (is_admin());

-- Meeting Integrations: User can manage their own integration, Admin can view all
DROP POLICY IF EXISTS "Meeting integrations select policy" ON meeting_integrations;
CREATE POLICY "Meeting integrations select policy" ON meeting_integrations FOR SELECT TO authenticated USING (user_id = auth.uid() OR is_admin());

DROP POLICY IF EXISTS "Meeting integrations insert policy" ON meeting_integrations;
CREATE POLICY "Meeting integrations insert policy" ON meeting_integrations FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid() OR is_admin());

DROP POLICY IF EXISTS "Meeting integrations update policy" ON meeting_integrations;
CREATE POLICY "Meeting integrations update policy" ON meeting_integrations FOR UPDATE TO authenticated USING (user_id = auth.uid() OR is_admin());

DROP POLICY IF EXISTS "Meeting integrations delete policy" ON meeting_integrations;
CREATE POLICY "Meeting integrations delete policy" ON meeting_integrations FOR DELETE TO authenticated USING (user_id = auth.uid() OR is_admin());

-- Graph Subscriptions: System and User level access
DROP POLICY IF EXISTS "Graph subscriptions policy" ON graph_subscriptions;
CREATE POLICY "Graph subscriptions policy" ON graph_subscriptions FOR ALL TO authenticated USING (user_id = auth.uid() OR is_admin());

-- Meeting Sync Logs: Authenticated users can read logs
DROP POLICY IF EXISTS "Meeting sync logs select policy" ON meeting_sync_logs;
CREATE POLICY "Meeting sync logs select policy" ON meeting_sync_logs FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Meeting sync logs insert policy" ON meeting_sync_logs;
CREATE POLICY "Meeting sync logs insert policy" ON meeting_sync_logs FOR INSERT TO authenticated WITH CHECK (true);

-- Default Master Project Categories Initial Seed
INSERT INTO project_categories (code, name, description, status, display_order)
VALUES 
    ('ERP', 'ERP', 'Enterprise Resource Planning SAP S/4HANA & Middleware', 'ACTIVE', 1),
    ('FIN', 'Finance', 'Financial Planning, Budgeting, and Tax Automation', 'ACTIVE', 2),
    ('PROC', 'Procurement', 'E-Bidding, Vendor KYC, and RFQ Automation', 'ACTIVE', 3),
    ('DIGITAL', 'Digital Transformation', 'Digital Innovation, APIs, and Web Portals', 'ACTIVE', 4),
    ('OPS', 'Operations', 'Supply Chain, Logistics, and Plant Operations', 'ACTIVE', 5),
    ('HR', 'HR', 'Human Capital, ESS, and Talent OKR Management', 'ACTIVE', 6)
ON CONFLICT (code) DO NOTHING;

-- Default System Configurations Initial Seed
INSERT INTO system_configurations (config_key, config_value, description)
VALUES 
    ('app_info', '{"name": "BeeAng Project Management", "version": "1.0.0", "tagline": "Project Command Center"}'::JSONB, 'Application General Info'),
    ('locale_settings', '{"language": "Bahasa Indonesia", "timezone": "Asia/Jakarta", "currency": "IDR", "dateFormat": "DD/MM/YYYY", "timeFormat": "24 Hour"}'::JSONB, 'Default Localization'),
    ('scheduler_settings', '{"morningReminderTime": "08:00", "eveningCheckoutTime": "17:00", "escalationEnabled": true}'::JSONB, 'Daily Automation Timers')
ON CONFLICT (config_key) DO NOTHING;

-- 17. AUTOMATED OVERDUE DETECTION & ESCALATION FUNCTION
CREATE OR REPLACE FUNCTION check_overdue_and_escalate() RETURNS void AS $$
DECLARE
    rec RECORD;
    overdue_days INT;
BEGIN
    FOR rec IN 
        SELECT id, title, project_id, assignee_id, due_date, status, priority
        FROM tasks
        WHERE status NOT IN ('DONE', 'CANCELLED') AND due_date < CURRENT_DATE
    LOOP
        overdue_days := CURRENT_DATE - rec.due_date;
        
        INSERT INTO notifications (user_id, title, message, category, level, escalation_day, related_task_id, related_project_id)
        VALUES (
            rec.assignee_id,
            CASE WHEN overdue_days >= 3 THEN '🚨 Critical Escalation Alert' ELSE '🔴 Overdue Warning' END,
            'Task "' || rec.title || '" overdue ' || overdue_days || ' hari. Sesuai rule eskalasi sistem.',
            CASE WHEN overdue_days >= 3 THEN 'ESCALATION' ELSE 'OVERDUE' END,
            'CRITICAL',
            overdue_days,
            rec.id,
            rec.project_id
        );
    END LOOP;
END;
$$ LANGUAGE plpgsql;

-- ==============================================================================
-- 18. SERVICE REQUESTS TABLE & LIFECYCLE LEDGER
-- ==============================================================================
CREATE TABLE IF NOT EXISTS service_requests (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    request_number VARCHAR(50) UNIQUE NOT NULL,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    requester TEXT NOT NULL,
    department TEXT NOT NULL,
    category VARCHAR(100) NOT NULL,
    subcategory VARCHAR(100),
    priority VARCHAR(20) NOT NULL DEFAULT 'MEDIUM' CHECK (priority IN ('CRITICAL', 'HIGH', 'MEDIUM', 'LOW')),
    severity VARCHAR(20) NOT NULL DEFAULT 'MODERATE' CHECK (severity IN ('CRITICAL', 'MAJOR', 'MODERATE', 'MINOR')),
    assigned_to UUID REFERENCES profiles(id) ON DELETE SET NULL,
    team VARCHAR(100) NOT NULL DEFAULT 'IT Enterprise Solutions',
    project_id UUID REFERENCES projects(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    acknowledged_at TIMESTAMPTZ,
    assigned_at TIMESTAMPTZ,
    in_progress_at TIMESTAMPTZ,
    resolved_at TIMESTAMPTZ,
    closed_at TIMESTAMPTZ,
    due_at TIMESTAMPTZ NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'NEW' CHECK (status IN ('NEW', 'ASSIGNED', 'IN_PROGRESS', 'WAITING_USER', 'WAITING_VENDOR', 'RESOLVED', 'CLOSED', 'CANCELLED')),
    resolution TEXT,
    root_cause TEXT,
    sla_target_hours INT NOT NULL DEFAULT 24,
    sla_status VARCHAR(20) NOT NULL DEFAULT 'IN_PROGRESS' CHECK (sla_status IN ('ACHIEVED', 'BREACHED', 'IN_PROGRESS', 'WARNING')),
    CONSTRAINT chk_sr_resolved_time CHECK (resolved_at IS NULL OR resolved_at >= created_at),
    CONSTRAINT chk_sr_closed_time CHECK (closed_at IS NULL OR (resolved_at IS NOT NULL AND closed_at >= resolved_at))
);

-- ==============================================================================
-- 19. PROJECT DELIVERABLES TABLE
-- ==============================================================================
CREATE TABLE IF NOT EXISTS deliverables (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    deliverable_code VARCHAR(50) UNIQUE NOT NULL,
    deliverable_name TEXT NOT NULL,
    description TEXT,
    owner TEXT NOT NULL,
    planned_date DATE NOT NULL,
    baseline_date DATE NOT NULL,
    actual_date DATE,
    status VARCHAR(30) NOT NULL DEFAULT 'PLANNED' CHECK (status IN ('PLANNED', 'IN_PROGRESS', 'SUBMITTED', 'UNDER_REVIEW', 'ACCEPTED', 'REJECTED', 'CANCELLED', 'OVERDUE')),
    quality_status VARCHAR(20) NOT NULL DEFAULT 'PENDING' CHECK (quality_status IN ('PASSED', 'FAILED', 'PENDING', 'WAIVED')),
    acceptance_status VARCHAR(20) NOT NULL DEFAULT 'PENDING' CHECK (acceptance_status IN ('ACCEPTED', 'REJECTED', 'PENDING')),
    accepted_by TEXT,
    accepted_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_deliverable_actual_date CHECK (actual_date IS NULL OR actual_date >= planned_date OR status = 'ACCEPTED')
);

-- ==============================================================================
-- 20. CHANGE REQUESTS TABLE
-- ==============================================================================
CREATE TABLE IF NOT EXISTS change_requests (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    cr_number VARCHAR(50) UNIQUE NOT NULL,
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    requester TEXT NOT NULL,
    request_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    impact VARCHAR(20) NOT NULL DEFAULT 'MEDIUM' CHECK (impact IN ('HIGH', 'MEDIUM', 'LOW')),
    priority VARCHAR(20) NOT NULL DEFAULT 'MEDIUM' CHECK (priority IN ('CRITICAL', 'HIGH', 'MEDIUM', 'LOW')),
    reason TEXT NOT NULL,
    business_impact TEXT NOT NULL,
    technical_impact TEXT NOT NULL,
    cost_impact NUMERIC(15, 2) NOT NULL DEFAULT 0,
    timeline_impact_days INT NOT NULL DEFAULT 0,
    requested_by TEXT NOT NULL,
    reviewed_by TEXT,
    approved_by TEXT,
    approved_at TIMESTAMPTZ,
    implemented_at TIMESTAMPTZ,
    closed_at TIMESTAMPTZ,
    status VARCHAR(30) NOT NULL DEFAULT 'SUBMITTED' CHECK (status IN ('DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'APPROVED', 'REJECTED', 'SCHEDULED', 'IMPLEMENTED', 'CLOSED', 'CANCELLED')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_cr_approved_time CHECK (approved_at IS NULL OR approved_at >= request_date),
    CONSTRAINT chk_cr_implemented_time CHECK (implemented_at IS NULL OR (approved_at IS NOT NULL AND implemented_at >= approved_at))
);

-- ==============================================================================
-- 21. REQUIREMENT DOCUMENTS & APPROVAL HISTORY (Versioning)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS requirement_documents (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    document_number VARCHAR(50) NOT NULL,
    document_type VARCHAR(20) NOT NULL CHECK (document_type IN ('BRD', 'FSD', 'TSD', 'SRS', 'SOW', 'USER_STORY')),
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    version VARCHAR(20) NOT NULL DEFAULT 'v1.0',
    version_number INT NOT NULL DEFAULT 1,
    owner TEXT NOT NULL,
    author TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    submitted_at TIMESTAMPTZ,
    review_started_at TIMESTAMPTZ,
    review_completed_at TIMESTAMPTZ,
    approved_at TIMESTAMPTZ,
    rejected_at TIMESTAMPTZ,
    effective_date DATE,
    status VARCHAR(30) NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'REVISION_REQUIRED', 'APPROVED', 'REJECTED', 'CANCELLED')),
    summary TEXT,
    file_url TEXT,
    CONSTRAINT unique_doc_version UNIQUE (document_number, version_number),
    CONSTRAINT chk_doc_approval_time CHECK (approved_at IS NULL OR (submitted_at IS NOT NULL AND approved_at >= submitted_at))
);

CREATE TABLE IF NOT EXISTS document_approval_histories (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    document_id UUID NOT NULL REFERENCES requirement_documents(id) ON DELETE CASCADE,
    approver_id UUID NOT NULL REFERENCES profiles(id) ON DELETE RESTRICT,
    approver_name TEXT NOT NULL,
    approver_role TEXT NOT NULL,
    approval_level INT NOT NULL DEFAULT 1,
    assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    started_at TIMESTAMPTZ,
    approved_at TIMESTAMPTZ,
    rejected_at TIMESTAMPTZ,
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'IN_REVIEW', 'APPROVED', 'REJECTED', 'SKIPPED')),
    comment TEXT,
    CONSTRAINT chk_approval_decision_time CHECK (
        (approved_at IS NULL OR approved_at >= assigned_at) AND
        (rejected_at IS NULL OR rejected_at >= assigned_at)
    )
);

-- ==============================================================================
-- 22. CENTRALIZED GENERIC STATUS HISTORIES & EVENT LOG
-- ==============================================================================
CREATE TABLE IF NOT EXISTS generic_status_histories (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    entity_type VARCHAR(50) NOT NULL,
    entity_id TEXT NOT NULL,
    entity_code VARCHAR(100) NOT NULL,
    action VARCHAR(100) NOT NULL,
    old_status VARCHAR(50),
    new_status VARCHAR(50) NOT NULL,
    performed_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
    performed_by_name TEXT NOT NULL,
    performed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    comment TEXT,
    metadata JSONB DEFAULT '{}'::JSONB
);

-- ==============================================================================
-- 23. KPI CONFIGURATION & MASTER DATA ENGINE (DYNAMIC REGISTRY)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS kpi_configurations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    kpi_code VARCHAR(50) UNIQUE NOT NULL,
    kpi_name VARCHAR(200) NOT NULL,
    category VARCHAR(100) NOT NULL,
    sub_category VARCHAR(100),
    description TEXT,
    owner VARCHAR(150),
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'INACTIVE', 'ARCHIVED')),
    version INT NOT NULL DEFAULT 1,
    
    -- Measurement & Direction
    measurement_type VARCHAR(50) NOT NULL DEFAULT 'Percentage',
    unit VARCHAR(50) NOT NULL DEFAULT '%',
    direction VARCHAR(50) NOT NULL DEFAULT 'HIGHER_IS_BETTER' CHECK (direction IN ('HIGHER_IS_BETTER', 'LOWER_IS_BETTER', 'EQUAL_IS_BETTER')),
    calculation_method VARCHAR(50) NOT NULL DEFAULT 'SYSTEM_AGGREGATION',
    
    -- Thresholds & Operators
    target_operator VARCHAR(10) NOT NULL DEFAULT '>=',
    target_value NUMERIC(15, 2) NOT NULL DEFAULT 90,
    warning_operator VARCHAR(10) NOT NULL DEFAULT '<',
    warning_value NUMERIC(15, 2) NOT NULL DEFAULT 90,
    critical_operator VARCHAR(10) NOT NULL DEFAULT '<',
    critical_value NUMERIC(15, 2) NOT NULL DEFAULT 75,
    
    -- Time & Calendar
    measurement_period VARCHAR(50) NOT NULL DEFAULT 'Monthly',
    working_calendar_type VARCHAR(50) NOT NULL DEFAULT 'BUSINESS_HOURS',
    working_hours_per_day NUMERIC(4, 2) NOT NULL DEFAULT 9.0,
    working_hours_start TIME NOT NULL DEFAULT '08:00',
    working_hours_end TIME NOT NULL DEFAULT '17:00',
    
    -- Data Source Engine
    source_module VARCHAR(100) NOT NULL DEFAULT 'PROJECT',
    source_entity VARCHAR(100),
    calculation_field TEXT,
    
    -- Scope Filters & Display
    filter_scope JSONB DEFAULT '{"projectIds": [], "categories": [], "departments": [], "priorities": []}'::JSONB,
    decimal_places INT NOT NULL DEFAULT 1,
    display_format VARCHAR(50) NOT NULL DEFAULT 'STANDARD',
    show_on_dashboard BOOLEAN NOT NULL DEFAULT true,
    show_on_reports BOOLEAN NOT NULL DEFAULT true,
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS kpi_audit_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    kpi_id UUID NOT NULL REFERENCES kpi_configurations(id) ON DELETE CASCADE,
    kpi_code VARCHAR(50) NOT NULL,
    action VARCHAR(50) NOT NULL,
    changed_summary TEXT NOT NULL,
    version INT NOT NULL DEFAULT 1,
    old_values JSONB,
    new_values JSONB,
    performed_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
    performed_by_name TEXT NOT NULL,
    performed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS kpi_results (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    kpi_configuration_id UUID NOT NULL REFERENCES kpi_configurations(id) ON DELETE RESTRICT,
    kpi_code VARCHAR(50) NOT NULL,
    period VARCHAR(50) NOT NULL,
    period_start_date DATE NOT NULL,
    period_end_date DATE NOT NULL,
    actual_value NUMERIC(15, 2) NOT NULL,
    target_value NUMERIC(15, 2) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'GOOD' CHECK (status IN ('GOOD', 'WARNING', 'CRITICAL')),
    calculated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    metadata JSONB DEFAULT '{}'::JSONB
);

-- Seed Initial Master KPI Configurations
INSERT INTO kpi_configurations (
    kpi_code, kpi_name, category, description, measurement_type, unit, direction, 
    target_operator, target_value, warning_operator, warning_value, critical_operator, critical_value, 
    measurement_period, source_module, status
) VALUES 
('SR-001', 'Service Request Resolution Time', 'Service Request', 'Durasi penyelesaian service request operasional', 'Duration', 'Business Hours', 'LOWER_IS_BETTER', '<=', 8, '>', 6, '>', 8, 'Monthly', 'SERVICE_REQUEST', 'ACTIVE'),
('PRJ-001', 'Project Accomplishment', 'Project Management', 'Tingkat penyelesaian dan pencapaian milestone portfolio proyek', 'Percentage', '%', 'HIGHER_IS_BETTER', '>=', 90, '<', 90, '<', 75, 'Monthly', 'PROJECT', 'ACTIVE'),
('DEL-001', 'Project Deliverable On Time', 'Project Management', 'Persentase deliverable proyek yang diserahkan tepat waktu sesuai baseline', 'Percentage', '%', 'HIGHER_IS_BETTER', '>=', 95, '<', 95, '<', 85, 'Monthly', 'DELIVERABLE', 'ACTIVE'),
('CR-001', 'Change Request Approval Time', 'Change Management', 'Durasi waktu approval Change Request oleh CAB', 'Duration', 'Business Days', 'LOWER_IS_BETTER', '<=', 3, '>', 2, '>', 3, 'Monthly', 'CHANGE_REQUEST', 'ACTIVE'),
('REQ-001', 'Requirement Completion', 'Requirement Engineering', 'Kelengkapan dan persetujuan dokumen Requirement Specification', 'Percentage', '%', 'HIGHER_IS_BETTER', '>=', 95, '<', 95, '<', 80, 'Monthly', 'REQUIREMENT_DOCUMENT', 'ACTIVE'),
('DOC-001', 'Time to Approve Document', 'Document Governance', 'Durasi waktu dari submission dokumen hingga disetujui reviewer', 'Duration', 'Business Days', 'LOWER_IS_BETTER', '<=', 2, '>', 1.5, '>', 2, 'Monthly', 'DOCUMENT_APPROVAL', 'ACTIVE')
ON CONFLICT (kpi_code) DO NOTHING;

-- ==============================================================================
-- 24. PERFORMANCE INDEXES FOR RAW ACTIVITY & KPI LEDGERS
-- ==============================================================================
CREATE INDEX IF NOT EXISTS idx_sr_status ON service_requests(status);
CREATE INDEX IF NOT EXISTS idx_sr_priority ON service_requests(priority);
CREATE INDEX IF NOT EXISTS idx_sr_project_id ON service_requests(project_id);
CREATE INDEX IF NOT EXISTS idx_sr_created_at ON service_requests(created_at);

CREATE INDEX IF NOT EXISTS idx_deliverables_project_id ON deliverables(project_id);
CREATE INDEX IF NOT EXISTS idx_deliverables_status ON deliverables(status);
CREATE INDEX IF NOT EXISTS idx_deliverables_planned_date ON deliverables(planned_date);

CREATE INDEX IF NOT EXISTS idx_crs_project_id ON change_requests(project_id);
CREATE INDEX IF NOT EXISTS idx_crs_status ON change_requests(status);
CREATE INDEX IF NOT EXISTS idx_crs_request_date ON change_requests(request_date);

CREATE INDEX IF NOT EXISTS idx_req_docs_project_id ON requirement_documents(project_id);
CREATE INDEX IF NOT EXISTS idx_req_docs_status ON requirement_documents(status);
CREATE INDEX IF NOT EXISTS idx_req_docs_submitted_at ON requirement_documents(submitted_at);

CREATE INDEX IF NOT EXISTS idx_approval_histories_doc ON document_approval_histories(document_id);
CREATE INDEX IF NOT EXISTS idx_approval_histories_approver ON document_approval_histories(approver_id);

CREATE INDEX IF NOT EXISTS idx_gsh_entity ON generic_status_histories(entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_gsh_performed_at ON generic_status_histories(performed_at);

-- ==============================================================================
-- 25. KPI DATA MART / CALCULATION VIEWS (Views calculate deterministically)
-- ==============================================================================
CREATE OR REPLACE VIEW vw_service_request_kpi AS
SELECT 
    COUNT(*) as total_requests,
    COUNT(*) FILTER (WHERE status NOT IN ('CLOSED', 'RESOLVED', 'CANCELLED')) as open_requests,
    COUNT(*) FILTER (WHERE status = 'CLOSED') as closed_requests,
    COUNT(*) FILTER (WHERE status = 'RESOLVED') as resolved_requests,
    COUNT(*) FILTER (WHERE sla_status = 'ACHIEVED') as sla_achieved_count,
    COUNT(*) FILTER (WHERE sla_status = 'BREACHED') as sla_breached_count,
    ROUND((COUNT(*) FILTER (WHERE sla_status = 'ACHIEVED')::NUMERIC / NULLIF(COUNT(*) FILTER (WHERE status IN ('RESOLVED', 'CLOSED')), 0)) * 100, 2) as sla_achievement_percentage,
    ROUND(AVG(EXTRACT(EPOCH FROM (COALESCE(acknowledged_at, in_progress_at, assigned_at) - created_at)) / 3600)::NUMERIC, 2) as avg_response_time_hours,
    ROUND(AVG(EXTRACT(EPOCH FROM (resolved_at - created_at)) / 3600)::NUMERIC, 2) as avg_resolution_time_hours
FROM service_requests;

CREATE OR REPLACE VIEW vw_project_deliverable_kpi AS
SELECT 
    project_id,
    COUNT(*) as total_deliverables,
    COUNT(*) FILTER (WHERE status = 'ACCEPTED') as accepted_deliverables,
    COUNT(*) FILTER (WHERE status = 'REJECTED') as rejected_deliverables,
    COUNT(*) FILTER (WHERE actual_date <= baseline_date) as on_time_deliverables,
    COUNT(*) FILTER (WHERE actual_date > baseline_date OR (status = 'OVERDUE')) as late_deliverables,
    ROUND((COUNT(*) FILTER (WHERE actual_date <= baseline_date)::NUMERIC / NULLIF(COUNT(*), 0)) * 100, 2) as on_time_percentage,
    ROUND((COUNT(*) FILTER (WHERE status = 'ACCEPTED')::NUMERIC / NULLIF(COUNT(*), 0)) * 100, 2) as deliverable_completion_percentage
FROM deliverables
GROUP BY project_id;

CREATE OR REPLACE VIEW vw_change_request_kpi AS
SELECT 
    project_id,
    COUNT(*) as total_cr,
    COUNT(*) FILTER (WHERE status IN ('APPROVED', 'SCHEDULED', 'IMPLEMENTED', 'CLOSED')) as approved_cr,
    COUNT(*) FILTER (WHERE status = 'REJECTED') as rejected_cr,
    COUNT(*) FILTER (WHERE status IN ('SUBMITTED', 'UNDER_REVIEW', 'DRAFT')) as pending_cr,
    ROUND(AVG(EXTRACT(EPOCH FROM (approved_at - request_date)) / 3600)::NUMERIC, 2) as avg_approval_time_hours,
    ROUND(AVG(EXTRACT(EPOCH FROM (implemented_at - approved_at)) / 86400)::NUMERIC, 2) as avg_implementation_time_days
FROM change_requests
GROUP BY project_id;

CREATE OR REPLACE VIEW vw_document_approval_kpi AS
SELECT 
    project_id,
    COUNT(*) as total_documents,
    COUNT(*) FILTER (WHERE status = 'APPROVED') as approved_documents,
    COUNT(*) FILTER (WHERE status = 'REJECTED') as rejected_documents,
    COUNT(*) FILTER (WHERE status = 'REVISION_REQUIRED') as revision_required_documents,
    -- Strictly: approved_at - submitted_at
    ROUND(AVG(EXTRACT(EPOCH FROM (approved_at - submitted_at)) / 3600)::NUMERIC, 2) as avg_approval_time_hours,
    ROUND(AVG(EXTRACT(EPOCH FROM (approved_at - submitted_at)) / 86400)::NUMERIC, 2) as avg_approval_time_days
FROM requirement_documents
GROUP BY project_id;

-- ==============================================================================
-- 26. ROW LEVEL SECURITY (RLS) FOR NEW ENTITIES
-- ==============================================================================
ALTER TABLE service_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE deliverables ENABLE ROW LEVEL SECURITY;
ALTER TABLE change_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE requirement_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE document_approval_histories ENABLE ROW LEVEL SECURITY;
ALTER TABLE generic_status_histories ENABLE ROW LEVEL SECURITY;
ALTER TABLE kpi_configurations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Service requests select policy" ON service_requests;
CREATE POLICY "Service requests select policy" ON service_requests FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "Service requests write policy" ON service_requests;
CREATE POLICY "Service requests write policy" ON service_requests FOR ALL TO authenticated USING (true);

DROP POLICY IF EXISTS "Deliverables select policy" ON deliverables;
CREATE POLICY "Deliverables select policy" ON deliverables FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "Deliverables write policy" ON deliverables;
CREATE POLICY "Deliverables write policy" ON deliverables FOR ALL TO authenticated USING (true);

DROP POLICY IF EXISTS "Change requests select policy" ON change_requests;
CREATE POLICY "Change requests select policy" ON change_requests FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "Change requests write policy" ON change_requests;
CREATE POLICY "Change requests write policy" ON change_requests FOR ALL TO authenticated USING (true);

DROP POLICY IF EXISTS "Requirement documents select policy" ON requirement_documents;
CREATE POLICY "Requirement documents select policy" ON requirement_documents FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "Requirement documents write policy" ON requirement_documents;
CREATE POLICY "Requirement documents write policy" ON requirement_documents FOR ALL TO authenticated USING (true);

DROP POLICY IF EXISTS "Document approval histories select policy" ON document_approval_histories;
CREATE POLICY "Document approval histories select policy" ON document_approval_histories FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "Document approval histories write policy" ON document_approval_histories;
CREATE POLICY "Document approval histories write policy" ON document_approval_histories FOR ALL TO authenticated USING (true);

DROP POLICY IF EXISTS "Generic status histories select policy" ON generic_status_histories;
CREATE POLICY "Generic status histories select policy" ON generic_status_histories FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "Generic status histories insert policy" ON generic_status_histories;
CREATE POLICY "Generic status histories insert policy" ON generic_status_histories FOR INSERT TO authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "KPI configurations select policy" ON kpi_configurations;
CREATE POLICY "KPI configurations select policy" ON kpi_configurations FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "KPI configurations write policy" ON kpi_configurations;
CREATE POLICY "KPI configurations write policy" ON kpi_configurations FOR ALL TO authenticated USING (is_admin());

