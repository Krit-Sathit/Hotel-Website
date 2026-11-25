-- =============================================================================
-- SUPABASE RLS HARDENING MIGRATION (Bologu Security Audit Remediation #10)
-- Target Project: wtoxhcakphoqknzfelgq
-- Safe to run multiple times (idempotent).
-- =============================================================================

BEGIN;

-- 1. Ensure Row Level Security is ENABLED on ALL 11 application tables
ALTER TABLE IF EXISTS public.hotels ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.hero_slides ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.homepage_sections ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.promotions ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.gallery_photos ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.blog_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.contact_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.media_library ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.analytics_events ENABLE ROW LEVEL SECURITY;

-- 2. Harden SECURITY DEFINER helper functions with explicit search_path = public
CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM public.profiles
        WHERE id = auth.uid() AND role = 'super_admin'
    );
END;
$$;

CREATE OR REPLACE FUNCTION public.has_hotel_access(hotel_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    RETURN public.is_super_admin() OR EXISTS (
        SELECT 1 FROM public.profiles
        WHERE id = auth.uid() AND public.profiles.hotel_id = $1
    );
END;
$$;

-- Overload for TEXT hotel_id columns (fixes public.media_library.hotel_id TEXT)
CREATE OR REPLACE FUNCTION public.has_hotel_access(target_hotel_id TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    RETURN public.is_super_admin() OR EXISTS (
        SELECT 1
        FROM public.profiles p
        LEFT JOIN public.hotels h ON h.id = p.hotel_id
        WHERE p.id = auth.uid()
          AND (
            p.hotel_id::text = target_hotel_id
            OR h.slug = target_hotel_id
          )
    );
END;
$$;

-- 3. Revoke excessive default table privileges from anon on private tables
REVOKE ALL ON TABLE public.profiles FROM anon;
REVOKE SELECT, UPDATE, DELETE, TRUNCATE ON TABLE public.contact_messages FROM anon;
REVOKE SELECT, UPDATE, DELETE, TRUNCATE ON TABLE public.analytics_events FROM anon;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON TABLE public.media_library FROM anon;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON TABLE public.hotels FROM anon;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON TABLE public.hero_slides FROM anon;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON TABLE public.homepage_sections FROM anon;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON TABLE public.rooms FROM anon;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON TABLE public.promotions FROM anon;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON TABLE public.gallery_photos FROM anon;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON TABLE public.blog_posts FROM anon;

-- 4. Recreate least-privilege RLS policies cleanly

-- HOTELS
DROP POLICY IF EXISTS "Allow public read access to active hotels" ON public.hotels;
DROP POLICY IF EXISTS "Allow super admins full control over hotels" ON public.hotels;
DROP POLICY IF EXISTS "Allow owners/staff to update their own hotel" ON public.hotels;

CREATE POLICY "Allow public read access to active hotels" ON public.hotels
    FOR SELECT USING (status = 'active');

CREATE POLICY "Allow super admins full control over hotels" ON public.hotels
    FOR ALL TO authenticated
    USING (public.is_super_admin())
    WITH CHECK (public.is_super_admin());

CREATE POLICY "Allow owners/staff to update their own hotel" ON public.hotels
    FOR UPDATE TO authenticated
    USING (public.has_hotel_access(id))
    WITH CHECK (public.has_hotel_access(id));

-- PROFILES (Strictly private to authenticated users)
DROP POLICY IF EXISTS "Allow users to read their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Allow members of same hotel to view each other" ON public.profiles;
DROP POLICY IF EXISTS "Allow super admins full control over profiles" ON public.profiles;
DROP POLICY IF EXISTS "Allow owners to manage staff of their hotel" ON public.profiles;

CREATE POLICY "Allow users to read their own profile" ON public.profiles
    FOR SELECT TO authenticated
    USING (auth.uid() = id);

CREATE POLICY "Allow members of same hotel to view each other" ON public.profiles
    FOR SELECT TO authenticated
    USING (
        hotel_id IS NOT NULL AND EXISTS (
            SELECT 1 FROM public.profiles AS self
            WHERE self.id = auth.uid() AND self.hotel_id = public.profiles.hotel_id
        )
    );

CREATE POLICY "Allow super admins full control over profiles" ON public.profiles
    FOR ALL TO authenticated
    USING (public.is_super_admin())
    WITH CHECK (public.is_super_admin());

CREATE POLICY "Allow owners to manage staff of their hotel" ON public.profiles
    FOR ALL TO authenticated
    USING (
        hotel_id IS NOT NULL AND EXISTS (
            SELECT 1 FROM public.profiles AS self
            WHERE self.id = auth.uid() AND self.hotel_id = public.profiles.hotel_id AND self.role = 'owner'
        )
    )
    WITH CHECK (
        hotel_id IS NOT NULL AND EXISTS (
            SELECT 1 FROM public.profiles AS self
            WHERE self.id = auth.uid() AND self.hotel_id = public.profiles.hotel_id AND self.role = 'owner'
        )
    );

-- HERO SLIDES
DROP POLICY IF EXISTS "Allow public read access to hero slides" ON public.hero_slides;
DROP POLICY IF EXISTS "Allow hotel staff to manage hero slides" ON public.hero_slides;

CREATE POLICY "Allow public read access to hero slides" ON public.hero_slides
    FOR SELECT USING (
        EXISTS (SELECT 1 FROM public.hotels h WHERE h.id = hero_slides.hotel_id AND h.status = 'active')
    );

CREATE POLICY "Allow hotel staff to manage hero slides" ON public.hero_slides
    FOR ALL TO authenticated
    USING (public.has_hotel_access(hotel_id))
    WITH CHECK (public.has_hotel_access(hotel_id));

-- HOMEPAGE SECTIONS
DROP POLICY IF EXISTS "Allow public read access to homepage sections" ON public.homepage_sections;
DROP POLICY IF EXISTS "Allow hotel staff to manage homepage sections" ON public.homepage_sections;

CREATE POLICY "Allow public read access to homepage sections" ON public.homepage_sections
    FOR SELECT USING (is_enabled = TRUE);

CREATE POLICY "Allow hotel staff to manage homepage sections" ON public.homepage_sections
    FOR ALL TO authenticated
    USING (public.has_hotel_access(hotel_id))
    WITH CHECK (public.has_hotel_access(hotel_id));

-- ROOMS
DROP POLICY IF EXISTS "Allow public read access to rooms" ON public.rooms;
DROP POLICY IF EXISTS "Allow hotel staff to manage rooms" ON public.rooms;

CREATE POLICY "Allow public read access to rooms" ON public.rooms
    FOR SELECT USING (
        EXISTS (SELECT 1 FROM public.hotels h WHERE h.id = rooms.hotel_id AND h.status = 'active')
    );

CREATE POLICY "Allow hotel staff to manage rooms" ON public.rooms
    FOR ALL TO authenticated
    USING (public.has_hotel_access(hotel_id))
    WITH CHECK (public.has_hotel_access(hotel_id));

-- PROMOTIONS
DROP POLICY IF EXISTS "Allow public read access to promotions" ON public.promotions;
DROP POLICY IF EXISTS "Allow hotel staff to manage promotions" ON public.promotions;

CREATE POLICY "Allow public read access to promotions" ON public.promotions
    FOR SELECT USING (is_active = TRUE);

CREATE POLICY "Allow hotel staff to manage promotions" ON public.promotions
    FOR ALL TO authenticated
    USING (public.has_hotel_access(hotel_id))
    WITH CHECK (public.has_hotel_access(hotel_id));

-- GALLERY PHOTOS
DROP POLICY IF EXISTS "Allow public read access to gallery" ON public.gallery_photos;
DROP POLICY IF EXISTS "Allow hotel staff to manage gallery" ON public.gallery_photos;

CREATE POLICY "Allow public read access to gallery" ON public.gallery_photos
    FOR SELECT USING (
        EXISTS (SELECT 1 FROM public.hotels h WHERE h.id = gallery_photos.hotel_id AND h.status = 'active')
    );

CREATE POLICY "Allow hotel staff to manage gallery" ON public.gallery_photos
    FOR ALL TO authenticated
    USING (public.has_hotel_access(hotel_id))
    WITH CHECK (public.has_hotel_access(hotel_id));

-- BLOG POSTS
DROP POLICY IF EXISTS "Allow public read access to published blog posts" ON public.blog_posts;
DROP POLICY IF EXISTS "Allow hotel staff to manage blog posts" ON public.blog_posts;

CREATE POLICY "Allow public read access to published blog posts" ON public.blog_posts
    FOR SELECT USING (is_published = TRUE);

CREATE POLICY "Allow hotel staff to manage blog posts" ON public.blog_posts
    FOR ALL TO authenticated
    USING (public.has_hotel_access(hotel_id))
    WITH CHECK (public.has_hotel_access(hotel_id));

-- CONTACT MESSAGES (Guest PII — NEVER readable by anon!)
DROP POLICY IF EXISTS "Allow public to submit contact messages" ON public.contact_messages;
DROP POLICY IF EXISTS "Allow hotel staff to view/manage contact messages" ON public.contact_messages;

CREATE POLICY "Allow public to submit contact messages" ON public.contact_messages
    FOR INSERT
    WITH CHECK (
        hotel_id IS NOT NULL
        AND char_length(trim(name)) BETWEEN 1 AND 120
        AND char_length(trim(email)) BETWEEN 3 AND 160
        AND char_length(trim(message)) BETWEEN 1 AND 4000
    );

CREATE POLICY "Allow hotel staff to view/manage contact messages" ON public.contact_messages
    FOR ALL TO authenticated
    USING (public.has_hotel_access(hotel_id))
    WITH CHECK (public.has_hotel_access(hotel_id));

-- MEDIA LIBRARY (Authorized staff only)
DROP POLICY IF EXISTS "Allow hotel staff to manage media library" ON public.media_library;

CREATE POLICY "Allow hotel staff to manage media library" ON public.media_library
    FOR ALL TO authenticated
    USING (public.has_hotel_access(hotel_id))
    WITH CHECK (public.has_hotel_access(hotel_id));

-- ANALYTICS EVENTS (Write-only bounded events for public; read-only for staff)
DROP POLICY IF EXISTS "Allow public to submit anonymous analytics events" ON public.analytics_events;
DROP POLICY IF EXISTS "Allow hotel staff to view analytics events" ON public.analytics_events;

CREATE POLICY "Allow public to submit anonymous analytics events" ON public.analytics_events
    FOR INSERT
    WITH CHECK (
        hotel_id IS NOT NULL
        AND event_type IN ('page_view', 'booking_click', 'widget_use')
        AND char_length(trim(page_path)) BETWEEN 1 AND 256
    );

CREATE POLICY "Allow hotel staff to view analytics events" ON public.analytics_events
    FOR SELECT TO authenticated
    USING (public.has_hotel_access(hotel_id));

-- STORAGE BUCKET HARDENING (hotel-media: public read only; writes restricted to authenticated/service_role)
DROP POLICY IF EXISTS "Public read access for hotel-media" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated staff manage hotel-media" ON storage.objects;

CREATE POLICY "Public read access for hotel-media" ON storage.objects
    FOR SELECT USING (bucket_id = 'hotel-media');

CREATE POLICY "Authenticated staff manage hotel-media" ON storage.objects
    FOR ALL TO authenticated
    USING (bucket_id = 'hotel-media')
    WITH CHECK (
        bucket_id = 'hotel-media'
        AND lower(storage.extension(name)) IN ('jpg', 'jpeg', 'png', 'webp', 'gif', 'avif')
    );

COMMIT;
