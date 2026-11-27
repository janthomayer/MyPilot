# MyPilot Cloud

Project: ftcyirljbvioylrtmcrc (EU Central, Frankfurt). Supabase Free. Project API URL and publishable key are safe in public frontend code. NEVER commit a secret/service-role key, personal records or user documents.

Cloud flights and tracks: public.mypilot_state (owner-scoped RLS, optimistic version checking). Authentication: Supabase email magic link. The frontend keeps the original local data until the user explicitly chooses upload or download; then it synchronizes changes. Concurrent edits cause a version conflict rather than silent overwrite. Needs live browser verification.

Documents: authenticated cloud vault supports saving, editing, reading and deleting new study/licence documents through owner-scoped RLS and private storage. Legacy IndexedDB documents remain local and are NOT automatically migrated; a separate local archive button retains access to them. Cloud document functions require live browser verification. Avoid claiming all existing attachments are already synchronized.

IMPORTANT MANUAL CONFIGURATION: Supabase Dashboard > Authentication > URL Configuration. Site URL: https://janthomayer.github.io/MyPilot/ and add this exact URL under Redirect URLs. Then test email login; magic link must return to the application. Also consider restricting signup to the intended owner once account is created. Do not disable RLS.

-- Supabase project ftcyirljbvioylrtmcrc (EU Central)
-- Applied 2026-11-27 via Supabase; reference schema for future migrations.
-- All personal records are kept in Supabase, never committed to this repository.
create table public.mypilot_state (
  user_id uuid primary key references auth.users(id) on delete cascade,
  payload jsonb not null default '{"flights":[],"tracks":{},"links":{}}',
  version bigint not null default 1,
  updated_at timestamptz not null default now(),
  constraint mypilot_payload_shape check (jsonb_typeof(payload)='object')
);
alter table public.mypilot_state enable row level security;
revoke all on public.mypilot_state from anon;
grant select,insert,update on public.mypilot_state to authenticated;
create policy "owner_select" on public.mypilot_state for select to authenticated using ((select auth.uid())=user_id);
create policy "owner_insert" on public.mypilot_state for insert to authenticated with check ((select auth.uid())=user_id);
create policy "owner_update" on public.mypilot_state for update to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
-- Optimistic locking prevents silent overwrites between devices.
-- mypilot_save(expected_version bigint, new_payload jsonb) is SECURITY INVOKER.
create table public.mypilot_documents (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 kind text not null check (kind in ('study','licences')),
 title text not null, category text not null default '',
 expiry date, due date, unlimited boolean not null default false,
 files jsonb not null default '[]',updated_at timestamptz not null default now()
);
alter table public.mypilot_documents enable row level security;
revoke all on public.mypilot_documents from anon;
grant select,insert,update,delete on public.mypilot_documents to authenticated;
create policy "documents_owner_all" on public.mypilot_documents for all to authenticated
using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
-- Private storage bucket 'mypilot-private', upload/read/delete allowed for owner UID folder only.
