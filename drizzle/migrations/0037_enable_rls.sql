-- Custom SQL migration file, put your code below! --

-- ============================================================================
-- Row Level Security: defense-in-depth tenant firewall
-- ----------------------------------------------------------------------------
-- These policies govern ONLY the JWT path (role=authenticated: Realtime today,
-- any future direct client reads). Server actions run through the Drizzle
-- connection whose role has BYPASSRLS, so they are unaffected — application-layer
-- requirePermission/requireOwner remains the real authorization gate. RLS here is
-- a hard floor that guarantees tenant isolation even if app code has a bug.
--
-- Claims (signed in app/api/auth/supabase-token/route.ts):
--   sub              -> user id
--   organization_id  -> active org id (tenant pivot)
--   user_role        -> active membership role, possibly comma-separated
-- Only SELECT policies for now (writes go through the bypassing connection).
-- ============================================================================

-- Predicate helpers -----------------------------------------------------------

CREATE OR REPLACE FUNCTION public.jwt_org_id() RETURNS text
LANGUAGE sql STABLE AS $$
  SELECT nullif(auth.jwt() ->> 'organization_id', '')
$$;
--> statement-breakpoint

CREATE OR REPLACE FUNCTION public.jwt_is_owner() RETURNS boolean
LANGUAGE sql STABLE AS $$
  SELECT 'owner' = any(string_to_array(coalesce(auth.jwt() ->> 'user_role', ''), ','))
$$;
--> statement-breakpoint

-- Tier A: tenant-scoped tables (organization_id = active org) ------------------

DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'staff','booking','room','sale','expense','supplier','inventory_item',
    'product_type','invoice','invoice_settings','payment','payment_account',
    'shift','roster_assignment','maintenance_log','notification','lodge_item',
    'sms_delivery'
  ] LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', t);
    EXECUTE format('DROP POLICY IF EXISTS tenant_isolation ON public.%I;', t);
    EXECUTE format($f$
      CREATE POLICY tenant_isolation ON public.%I
        FOR SELECT TO authenticated
        USING (organization_id = public.jwt_org_id());
    $f$, t);
  END LOOP;
END $$;
--> statement-breakpoint

-- Tier B: per-user personal tables --------------------------------------------

-- user_notification has NO org column — purely per-user (the live Realtime table)
ALTER TABLE public.user_notification ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
DROP POLICY IF EXISTS own_notifications ON public.user_notification;
--> statement-breakpoint
CREATE POLICY own_notifications ON public.user_notification
  FOR SELECT TO authenticated
  USING (user_id = auth.jwt() ->> 'sub');
--> statement-breakpoint

ALTER TABLE public.notification_setting ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
DROP POLICY IF EXISTS own_settings ON public.notification_setting;
--> statement-breakpoint
CREATE POLICY own_settings ON public.notification_setting
  FOR SELECT TO authenticated
  USING (
    user_id = auth.jwt() ->> 'sub'
    AND organization_id = public.jwt_org_id()
  );
--> statement-breakpoint

-- Tier C: role-aware tables ---------------------------------------------------

-- recent_activity: owner sees the whole org; everyone else sees only their own
-- (mirrors the audit page vs. the dashboard feed).
ALTER TABLE public.recent_activity ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
DROP POLICY IF EXISTS activity_owner_or_self ON public.recent_activity;
--> statement-breakpoint
CREATE POLICY activity_owner_or_self ON public.recent_activity
  FOR SELECT TO authenticated
  USING (
    organization_id = public.jwt_org_id()
    AND (user_id = auth.jwt() ->> 'sub' OR public.jwt_is_owner())
  );
--> statement-breakpoint

-- role: owner-only (no per-user read path)
ALTER TABLE public.role ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
DROP POLICY IF EXISTS role_owner_only ON public.role;
--> statement-breakpoint
CREATE POLICY role_owner_only ON public.role
  FOR SELECT TO authenticated
  USING (
    organization_id = public.jwt_org_id()
    AND public.jwt_is_owner()
  );
--> statement-breakpoint

-- Tier D: child table without an org column (scoped through its parent) --------

ALTER TABLE public.invoice_item ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
DROP POLICY IF EXISTS invoice_item_via_invoice ON public.invoice_item;
--> statement-breakpoint
CREATE POLICY invoice_item_via_invoice ON public.invoice_item
  FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.invoice i
    WHERE i.id = invoice_item.invoice_id
      AND i.organization_id = public.jwt_org_id()
  ));
--> statement-breakpoint

-- Tier E: internal tables — RLS on, NO policy = deny-all to authenticated.
-- The client never reads these via Supabase; server actions reach them through
-- the BYPASSRLS connection. Includes Better Auth tables holding secrets (jwks
-- private key, two_factor secrets/backup codes, passkey keys, account tokens),
-- plus cron_run (a system audit table that spans all orgs, never client-read).

DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'user','session','account','verification','organization','member',
    'invitation','passkey','two_factor','jwks','cron_run'
  ] LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', t);
  END LOOP;
END $$;
