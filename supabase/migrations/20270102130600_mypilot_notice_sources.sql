create function public.mp_sources(uid uuid) returns jsonb language sql stable security invoker set search_path='' as $$
select jsonb_build_object(
'docs',coalesce((select jsonb_agg(jsonb_build_object('id',id,'category',category,'expiry',expiry,'title',title)) from public.mypilot_documents where user_id=uid and kind='licences' and unlimited is not true and expiry is not null),'[]'),
'quals',coalesce((select jsonb_agg(jsonb_build_object('id',id,'title',title,'expires_on',expires_on)) from public.mypilot_qualifications where user_id=uid and expires_on is not null),'[]'),
'events',coalesce((select jsonb_agg(value::jsonb-'notes') from public.mypilot_flight_tools where user_id=uid and tool_key like 'profile.event.%' and value->>'status'='planned'),'[]'),
'flights',coalesce((select jsonb_agg(f - array['notes','pilot','instructor','track']) from public.mypilot_state s cross join lateral jsonb_array_elements(s.payload::jsonb->'flights') f where user_id=uid),'[]'),
'tests',coalesce((select jsonb_agg(jsonb_build_object('category',p->>'category','finished',true,'ended',p->'ended','answers',p->'answers')) from (select payload::jsonb p from public.mypilot_ppl_exam_records where user_id=uid) t where p->>'kind'='session' and p->>'finished'='true' and (p->>'ended')::numeric>extract(epoch from now()-interval '65 days')*1000 and not exists(select 1 from public.mypilot_ppl_exam_records r where r.user_id=uid and r.payload->>'kind' in ('reset','cleared') and coalesce(r.payload->>'category','all') in ('all',p->>'category') and (r.payload->>'stamp')::numeric>=(p->>'ended')::numeric)),'[]')
)
$$;
revoke all on function public.mp_sources(uuid) from public,anon,authenticated;
grant execute on function public.mp_sources(uuid) to service_role;
