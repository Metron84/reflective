-- TRF Network: points only where TRF hosts the film (YouTube's API policies
-- don't allow prizes for watching embedded YouTube videos).
-- network_settings.youtube_points stays true for the private partner preview;
-- set it to false before public launch. Self-hosted films always score.

alter table public.network_films add column if not exists self_hosted boolean not null default false;

create table if not exists public.network_settings (
  key text primary key,
  value jsonb not null
);
alter table public.network_settings enable row level security;
insert into public.network_settings (key, value) values ('youtube_points', 'true'::jsonb)
on conflict (key) do nothing;

create or replace function public.network_points_allowed(p_film text)
returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select self_hosted from public.network_films where slug = p_film), false)
      or coalesce((select (value)::text = 'true' from public.network_settings where key = 'youtube_points'), false);
$$;
revoke all on function public.network_points_allowed(text) from public, anon;
grant execute on function public.network_points_allowed(text) to authenticated;

create or replace function public.network_answer(p_question text, p_choice int)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  q public.network_questions;
  existing public.network_answers;
  pts int := 0;
  is_correct boolean;
  dist jsonb;
  allowed boolean;
  t record;
begin
  if uid is null then raise exception 'not_signed_in'; end if;
  perform public.network_ensure_member(uid);
  select * into q from public.network_questions where id = p_question;
  if not found then raise exception 'unknown_question'; end if;
  if p_choice is null or p_choice < 0 or p_choice >= q.option_count then raise exception 'bad_choice'; end if;
  allowed := public.network_points_allowed(q.film_slug);

  select * into existing from public.network_answers where user_id = uid and question_id = q.id;
  if found then
    select * into t from public.network_totals(uid);
    return jsonb_build_object('already', true, 'points', 0, 'choice', existing.choice,
      'answer', case when q.kind = 'prediction' and not existing.resolved then null else q.answer end,
      'balance', t.balance, 'lifetime', t.lifetime, 'tier', public.network_tier(t.lifetime));
  end if;

  if q.kind in ('knowledge', 'sponsored') then
    is_correct := (p_choice = q.answer);
  end if;
  if allowed then
    if q.kind = 'reaction' then
      pts := q.points;
    elsif q.kind in ('knowledge', 'sponsored') and is_correct then
      pts := q.points;
    end if;
  end if;

  insert into public.network_answers (user_id, question_id, choice, points, resolved)
  values (uid, q.id, p_choice, pts, q.kind <> 'prediction');

  if pts > 0 then
    insert into public.network_ledger (user_id, delta, reason, ref) values (uid, pts, 'answer', q.id);
  end if;

  if q.kind = 'reaction' then
    select jsonb_object_agg(choice::text, n) into dist
    from (select choice, count(*) as n from public.network_answers where question_id = q.id group by choice) s;
  end if;

  select * into t from public.network_totals(uid);
  return jsonb_build_object(
    'already', false,
    'points', pts,
    'points_off', not allowed,
    'correct', is_correct,
    'answer', case when q.kind = 'prediction' then null else q.answer end,
    'distribution', coalesce(dist, '{}'::jsonb),
    'balance', t.balance, 'lifetime', t.lifetime, 'tier', public.network_tier(t.lifetime));
end $$;

create or replace function public.network_reveal(p_question text)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  q public.network_questions;
  a public.network_answers;
  pts int := 0;
  t record;
begin
  if uid is null then raise exception 'not_signed_in'; end if;
  select * into q from public.network_questions where id = p_question and kind = 'prediction';
  if not found then raise exception 'unknown_question'; end if;
  select * into a from public.network_answers where user_id = uid and question_id = q.id for update;
  if not found then
    return jsonb_build_object('answered', false, 'answer', q.answer);
  end if;
  if not a.resolved then
    pts := case when a.choice = q.answer and public.network_points_allowed(q.film_slug) then q.points else 0 end;
    update public.network_answers set resolved = true, points = pts where user_id = uid and question_id = q.id;
    if pts > 0 then
      insert into public.network_ledger (user_id, delta, reason, ref) values (uid, pts, 'prediction', q.id);
    end if;
  else
    pts := 0;
  end if;
  select * into t from public.network_totals(uid);
  return jsonb_build_object('answered', true, 'choice', a.choice, 'answer', q.answer,
    'correct', a.choice = q.answer, 'points', pts, 'already', a.resolved,
    'points_off', not public.network_points_allowed(q.film_slug),
    'balance', t.balance, 'lifetime', t.lifetime, 'tier', public.network_tier(t.lifetime));
end $$;

create or replace function public.network_watch_minute(p_film text, p_minute int)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  f public.network_films;
  m public.network_members;
  inserted int;
  t record;
begin
  if uid is null then return jsonb_build_object('credited', false); end if;
  select * into f from public.network_films where slug = p_film;
  if not found or p_minute is null or p_minute < 0 or p_minute >= f.max_minutes then
    return jsonb_build_object('credited', false);
  end if;
  if not public.network_points_allowed(p_film) then
    return jsonb_build_object('credited', false, 'reason', 'points_off');
  end if;
  m := public.network_ensure_member(uid);
  select * into m from public.network_members where user_id = uid for update;
  if m.last_watch_at is not null and m.last_watch_at > now() - interval '50 seconds' then
    return jsonb_build_object('credited', false, 'reason', 'too_soon');
  end if;
  insert into public.network_watch (user_id, film_slug, minute) values (uid, p_film, p_minute)
  on conflict do nothing;
  get diagnostics inserted = row_count;
  if inserted = 0 then return jsonb_build_object('credited', false, 'reason', 'already'); end if;
  update public.network_members set last_watch_at = now() where user_id = uid;
  insert into public.network_ledger (user_id, delta, reason, ref) values (uid, 5, 'watch', p_film || '#' || p_minute);
  select * into t from public.network_totals(uid);
  return jsonb_build_object('credited', true, 'points', 5, 'balance', t.balance, 'lifetime', t.lifetime,
    'tier', public.network_tier(t.lifetime));
end $$;
