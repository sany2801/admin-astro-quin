-- Apply only after the deployed admin login has been verified.
-- This removes the temporary anon write policies currently present in Asta Queen.
BEGIN;

ALTER TABLE public.catalogs ENABLE ROW LEVEL SECURITY;

-- Keep public reads limited to the public catalog row.
ALTER POLICY "Allow public read catalogs"
  ON public.catalogs
  TO anon
  USING (id = 'main');

DROP POLICY IF EXISTS "Admin read main catalog" ON public.catalogs;
CREATE POLICY "Admin read main catalog"
  ON public.catalogs
  FOR SELECT
  TO authenticated
  USING (
    id = 'main'
    AND auth.uid() = '1c0f4e29-099e-4fb0-b5a3-daeadea98c93'::uuid
  );

-- Keep the existing owner policy name and enforce the known Auth UID.
ALTER POLICY "Allow owner update main catalog"
  ON public.catalogs
  TO authenticated
  USING (
    id = 'main'
    AND auth.uid() = '1c0f4e29-099e-4fb0-b5a3-daeadea98c93'::uuid
  )
  WITH CHECK (
    id = 'main'
    AND auth.uid() = '1c0f4e29-099e-4fb0-b5a3-daeadea98c93'::uuid
  );

DROP POLICY IF EXISTS "Allow anon update main catalog" ON public.catalogs;

REVOKE ALL PRIVILEGES ON TABLE public.catalogs FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.catalogs TO anon, authenticated;
GRANT UPDATE ON TABLE public.catalogs TO authenticated;

ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow anon upload product photos" ON storage.objects;
DROP POLICY IF EXISTS "Admin read product photos" ON storage.objects;
DROP POLICY IF EXISTS "Admin upload product photos" ON storage.objects;
DROP POLICY IF EXISTS "Admin update product photos" ON storage.objects;
DROP POLICY IF EXISTS "Admin delete product photos" ON storage.objects;

-- SELECT is admin-only so Storage can authorize list, replace, and remove.
-- Public URL downloads bypass this policy while this bucket stays public.
CREATE POLICY "Admin read product photos"
  ON storage.objects
  FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'product-photos'
    AND auth.uid() = '1c0f4e29-099e-4fb0-b5a3-daeadea98c93'::uuid
  );

CREATE POLICY "Admin upload product photos"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'product-photos'
    AND auth.uid() = '1c0f4e29-099e-4fb0-b5a3-daeadea98c93'::uuid
  );

CREATE POLICY "Admin update product photos"
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'product-photos'
    AND auth.uid() = '1c0f4e29-099e-4fb0-b5a3-daeadea98c93'::uuid
  )
  WITH CHECK (
    bucket_id = 'product-photos'
    AND auth.uid() = '1c0f4e29-099e-4fb0-b5a3-daeadea98c93'::uuid
  );

CREATE POLICY "Admin delete product photos"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'product-photos'
    AND auth.uid() = '1c0f4e29-099e-4fb0-b5a3-daeadea98c93'::uuid
  );

REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON TABLE storage.objects FROM PUBLIC, anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE storage.objects TO authenticated;

-- Preserve the existing public image URLs used by the storefront.
UPDATE storage.buckets
SET public = true
WHERE id = 'product-photos';

COMMIT;
