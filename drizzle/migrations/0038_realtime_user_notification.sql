-- Custom SQL migration file, put your code below! --

-- ============================================================================
-- Enable Supabase Realtime for user_notification.
-- The RealtimeProvider subscribes to postgres_changes on this table, but it was
-- never in the supabase_realtime publication, so Realtime silently refused the
-- subscription ("Unable to subscribe ... check Realtime is enabled") and the
-- notification badge only updated on refresh. Two requirements:
--   1) table must be in the supabase_realtime publication;
--   2) REPLICA IDENTITY FULL so the WAL carries every column — needed for the
--      RLS policy (user_id = auth.jwt()->>'sub') to be evaluated against the
--      old row on UPDATE/DELETE, not just the primary key.
-- ============================================================================

ALTER TABLE public.user_notification REPLICA IDENTITY FULL;
--> statement-breakpoint

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'user_notification'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.user_notification;
  END IF;
END $$;
