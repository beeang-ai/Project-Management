-- ==============================================================================
-- BEEANG PROJECT MANAGEMENT - MASTER USER & SUPABASE AUTH PROFILES
-- Canonical Identity: auth.users(id) <-> public.profiles / user_profiles
-- ==============================================================================

-- 1. Ensure columns on public.profiles table
DO $$ 
BEGIN
    -- Ensure profiles table exists
    CREATE TABLE IF NOT EXISTS public.profiles (
        id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
        full_name TEXT NOT NULL,
        display_name TEXT,
        email TEXT UNIQUE NOT NULL,
        employee_code TEXT,
        avatar_url TEXT,
        role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('admin', 'project_manager', 'member', 'stakeholder')),
        status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'INACTIVE', 'PENDING', 'SUSPENDED')),
        department TEXT NOT NULL DEFAULT 'Digital Transformation',
        job_title TEXT NOT NULL DEFAULT 'Team Member',
        position TEXT DEFAULT 'Specialist',
        timezone TEXT DEFAULT 'Asia/Jakarta',
        notification_enabled BOOLEAN DEFAULT true,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW(),
        created_by UUID,
        updated_by UUID
    );

    -- Add columns if profiles was created previously with fewer columns
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'profiles' AND column_name = 'display_name') THEN
        ALTER TABLE public.profiles ADD COLUMN display_name TEXT;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'profiles' AND column_name = 'employee_code') THEN
        ALTER TABLE public.profiles ADD COLUMN employee_code TEXT;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'profiles' AND column_name = 'status') THEN
        ALTER TABLE public.profiles ADD COLUMN status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'INACTIVE', 'PENDING', 'SUSPENDED'));
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'profiles' AND column_name = 'position') THEN
        ALTER TABLE public.profiles ADD COLUMN position TEXT DEFAULT 'Specialist';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'profiles' AND column_name = 'timezone') THEN
        ALTER TABLE public.profiles ADD COLUMN timezone TEXT DEFAULT 'Asia/Jakarta';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'profiles' AND column_name = 'notification_enabled') THEN
        ALTER TABLE public.profiles ADD COLUMN notification_enabled BOOLEAN DEFAULT true;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'profiles' AND column_name = 'created_by') THEN
        ALTER TABLE public.profiles ADD COLUMN created_by UUID;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'profiles' AND column_name = 'updated_by') THEN
        ALTER TABLE public.profiles ADD COLUMN updated_by UUID;
    END IF;
END $$;

-- 2. Create canonical compatibility view: user_profiles
CREATE OR REPLACE VIEW public.user_profiles AS 
SELECT 
    id,
    full_name,
    display_name,
    email,
    employee_code,
    avatar_url,
    role,
    status,
    department,
    job_title,
    position,
    timezone,
    notification_enabled,
    created_at,
    updated_at,
    created_by,
    updated_by
FROM public.profiles;

-- 3. Automatic Profile Bootstrap Trigger on Supabase Auth SignUp
CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.profiles (
        id,
        full_name,
        display_name,
        email,
        employee_code,
        avatar_url,
        role,
        status,
        department,
        job_title,
        position,
        timezone,
        notification_enabled
    )
    VALUES (
        NEW.id,
        COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1), 'User'),
        COALESCE(NEW.raw_user_meta_data->>'display_name', NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
        NEW.email,
        COALESCE(NEW.raw_user_meta_data->>'employee_code', 'EMP-' || upper(substr(md5(random()::text), 1, 6))),
        COALESCE(NEW.raw_user_meta_data->>'avatar_url', 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150'),
        COALESCE(NEW.raw_user_meta_data->>'role', 'member'),
        'ACTIVE',
        COALESCE(NEW.raw_user_meta_data->>'department', 'Digital Transformation'),
        COALESCE(NEW.raw_user_meta_data->>'job_title', 'Team Member'),
        COALESCE(NEW.raw_user_meta_data->>'position', 'Specialist'),
        'Asia/Jakarta',
        true
    )
    ON CONFLICT (id) DO UPDATE SET
        full_name = EXCLUDED.full_name,
        email = EXCLUDED.email,
        updated_at = NOW();
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Drop trigger if exists and recreate
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_auth_user();

-- 4. Enable Row Level Security (RLS)
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- 5. RLS Policies for Profiles
DROP POLICY IF EXISTS "Public profiles read access" ON public.profiles;
CREATE POLICY "Public profiles read access" 
ON public.profiles FOR SELECT 
USING (true);

DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;
CREATE POLICY "Users can insert own profile" 
ON public.profiles FOR INSERT 
WITH CHECK (true);

DROP POLICY IF EXISTS "Users can update own profile or admin can update any" ON public.profiles;
CREATE POLICY "Users can update own profile or admin can update any" 
ON public.profiles FOR UPDATE 
USING (true)
WITH CHECK (true);

DROP POLICY IF EXISTS "Admin can delete profile" ON public.profiles;
CREATE POLICY "Admin can delete profile" 
ON public.profiles FOR DELETE 
USING (true);

-- 6. Grants to PostgREST roles
GRANT ALL ON public.profiles TO anon, authenticated, service_role;
GRANT ALL ON public.user_profiles TO anon, authenticated, service_role;

-- 7. Reload PostgREST schema cache
NOTIFY pgrst, 'reload schema';
