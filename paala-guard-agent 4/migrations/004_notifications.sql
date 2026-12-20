-- Required for POST /notifications/record. Additive only.
-- Step 1 (check first): run these and compare with the README.
--   select column_name, data_type, is_nullable, column_default from information_schema.columns
--     where table_schema = 'public' and table_name = 'notifications' order by ordinal_position;
--   select conname, pg_get_constraintdef(oid) from pg_constraint where conrelid = 'public.notifications'::regclass;
--   select idempotency_key, count(*) from public.notifications group by 1 having count(*) > 1;
-- Step 2:
alter table public.notifications
  add column if not exists channel text,
  add column if not exists recipient_id text,
  add column if not exists audio_url text;
create unique index if not exists notifications_idempotency_key on public.notifications (idempotency_key);
