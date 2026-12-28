-- The menu needs counts, never the questions, documents or image data.
create function public.mypilot_study_summary()
returns table(category text, card_count bigint, key_count bigint)
language sql stable security invoker set search_path = ''
as $$
  with practice as materialized (
    select d.category, d.files
    from public.mypilot_documents d
    where d.user_id = (select auth.uid()) and d.kind = 'study'
      and coalesce(d.category,'') !~* '^\s*Učebnice (ULL|PPL)(\(A\))?(\s*/|\s*$)'
  )
  select d.category, totals.cards, totals.keyed
  from practice d
  cross join lateral (
    select count(c) as cards,
           count(*) filter (where c->>'source_key_status' in ('pdf_visual_check','word_green_highlight_matched')
             or case when jsonb_typeof(c->'options') = 'array'
                     and jsonb_typeof(c->'correct_index') = 'number'
                     and c->>'correct_index' ~ '^[0-9]{1,8}$'
                then c->'options'->((c->>'correct_index')::integer) = c->'answer'
                else false end) as keyed
    from jsonb_array_elements(case when jsonb_typeof(d.files)='array' then d.files else '[]'::jsonb end) f
    left join lateral jsonb_array_elements(
      case when f->>'type' = 'study_cards' and jsonb_typeof(f->'cards') = 'array'
        then f->'cards' else '[]'::jsonb end) c on true
    having not coalesce(bool_or(f->>'type' = 'textbook_content'),false)
  ) totals;
$$;

-- Read only the chosen subject. A second call can request a small batch of
-- pictures from that same revision. Never mix new diagrams with old text.
create function public.mypilot_study_book(p_ids uuid[], p_keys text[] default null, p_revision timestamptz default null)
returns jsonb language plpgsql stable security invoker set search_path = ''
as $$
declare
  doc_id uuid;
  revision timestamptz;
  book jsonb;
  pictures jsonb;
begin
  if p_keys is not null and (cardinality(p_keys) > 16 or cardinality(p_ids) <> 1) then
    raise exception 'Invalid picture batch';
  end if;
  select d.id, d.updated_at, f.value into doc_id, revision, book
  from public.mypilot_documents d
  cross join lateral jsonb_array_elements(d.files) f
  where d.user_id = (select auth.uid()) and d.kind = 'study' and d.id = any(p_ids)
    and (p_keys is null or d.updated_at is not distinct from p_revision)
    and f.value->>'type' = 'textbook_content'
  order by d.updated_at desc nulls last, d.id
  limit 1;
  if not found then return null; end if;
  pictures := book->'figures';
  if jsonb_typeof(pictures) is distinct from 'object' then pictures := '{}'::jsonb; end if;
  if p_keys is null then
    return jsonb_build_object('id',doc_id,'updated_at',revision,'book',book-'figures',
      'keys',array(select jsonb_object_keys(pictures)));
  end if;
  return (select coalesce(jsonb_object_agg(k,pictures->k),'{}'::jsonb)
          from unnest(p_keys) k where pictures ? k);
end;
$$;

revoke all on function public.mypilot_study_summary() from public, anon, authenticated;
revoke all on function public.mypilot_study_book(uuid[],text[],timestamptz) from public, anon, authenticated;
grant execute on function public.mypilot_study_summary() to authenticated;
grant execute on function public.mypilot_study_book(uuid[],text[],timestamptz) to authenticated;
