# Supabase Dashboard setup

The public admin site is deployed at `https://sany2801.github.io/admin-astro-quin/`.
The catalog migration is in `migrations/202612270001_lock_catalog_to_admin.sql`.

## Before applying access changes

1. Open the deployed admin URL and sign in with the existing owner account.
2. Reload the page and confirm the session remains active.
3. Confirm the catalog loads. Do not remove the temporary anonymous write policies before this check passes.

## Catalog

After the deployed sign-in check passes, run the catalog migration above in Supabase SQL Editor. It keeps public reads of the `main` catalog row, gives the owner UID read and update access, and removes anonymous catalog updates.

## Storage bucket `product-photos`

The SQL Editor role for this project cannot alter `storage.objects`; configure its policies in **Storage → Policies** instead.

1. Choose bucket `product-photos` and create a policy named `Admin manage product photos`.
2. Select `SELECT`, `INSERT`, `UPDATE`, and `DELETE`; set Target roles to `authenticated`.
3. Set the policy definition to:

   ```sql
   bucket_id = 'product-photos'
   AND auth.uid() = '1c0f4e29-099e-4fb0-b5a3-daeadea98c93'::uuid
   ```

4. Review the generated SQL and save. Supabase creates one policy for each selected operation.
5. Test photo upload, replacement, and removal from the deployed admin while signed in.
6. Only after those checks pass, remove the existing `Allow anon upload product photos` policy. This closes anonymous writes while public image URLs remain available because the bucket stays public.

Do not add a `service_role` or secret key to the React app. The UID above is the existing Auth owner UID and is used only in RLS conditions.
