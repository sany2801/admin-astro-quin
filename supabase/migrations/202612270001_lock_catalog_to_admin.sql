-- Apply only after the deployed admin login has been verified.
-- Storage policies are configured separately in Supabase Dashboard because
-- the SQL Editor role does not own storage.objects in this project.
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

COMMIT;
