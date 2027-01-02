-- Private exam supplements and their larger, separately loaded illustrations.
-- Progress sync and progress resets must never change the learning material.
create table public.mypilot_ppl_materials (
  user_id uuid not null references auth.users(id) on delete cascade,
  material_key text not null,
  payload jsonb not null,
  question_count integer generated always as
    (coalesce(jsonb_array_length(payload -> 'questions'), 0)) stored,
  primary key (user_id, material_key)
);
alter table public.mypilot_ppl_materials enable row level security;
revoke all on public.mypilot_ppl_materials from public, anon, authenticated;
grant select on public.mypilot_ppl_materials to authenticated;
create policy read_own_ppl_materials on public.mypilot_ppl_materials
  for select to authenticated using ((select auth.uid()) = user_id);
