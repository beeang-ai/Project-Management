-- ==============================================================================
-- BEEANG PROJECT MANAGEMENT - SET PRIMARY ADMINISTRATOR
-- Target User: ang.sukarno@gmail.com -> role = 'admin'
-- ==============================================================================

-- 1. Ensure existing profile for ang.sukarno@gmail.com is set to 'admin'
UPDATE public.profiles
SET 
    role = 'admin',
    status = 'ACTIVE',
    updated_at = NOW()
WHERE email = 'ang.sukarno@gmail.com';

-- 2. Also ensure that if user is ever recreated or bootstrapped, trigger recognizes admin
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
        CASE 
            WHEN NEW.email = 'ang.sukarno@gmail.com' THEN 'admin'
            WHEN NEW.raw_user_meta_data->>'role' IS NOT NULL THEN NEW.raw_user_meta_data->>'role'
            ELSE 'member'
        END,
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
        role = CASE 
            WHEN EXCLUDED.email = 'ang.sukarno@gmail.com' THEN 'admin'
            ELSE public.profiles.role 
        END,
        updated_at = NOW();
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

NOTIFY pgrst, 'reload schema';
