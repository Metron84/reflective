-- TRF Network (Nov 2026): points, answers, watch credit, shop, bookings.
-- Deming rule: points only change inside these security definer functions.
-- Tables are RLS-on with read-own policies; no client writes.

create table if not exists public.network_films (
  slug text primary key,
  max_minutes int not null check (max_minutes between 1 and 300)
);

create table if not exists public.network_questions (
  id text primary key,
  film_slug text not null references public.network_films (slug) on delete cascade,
  kind text not null check (kind in ('knowledge', 'reaction', 'prediction', 'sponsored')),
  option_count int not null check (option_count between 2 and 4),
  answer int check (answer is null or answer >= 0),
  points int not null check (points > 0),
  sponsor text
);

create table if not exists public.network_members (
  user_id uuid primary key references auth.users (id) on delete cascade,
  code text not null unique,
  membership text not null default 'free' check (membership in ('free', 'reserved', 'member')),
  guide_seen boolean not null default false,
  last_watch_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.network_answers (
  user_id uuid not null references auth.users (id) on delete cascade,
  question_id text not null references public.network_questions (id) on delete cascade,
  choice int not null,
  points int not null default 0,
  resolved boolean not null default true,
  created_at timestamptz not null default now(),
  primary key (user_id, question_id)
);

create table if not exists public.network_watch (
  user_id uuid not null references auth.users (id) on delete cascade,
  film_slug text not null references public.network_films (slug) on delete cascade,
  minute int not null,
  created_at timestamptz not null default now(),
  primary key (user_id, film_slug, minute)
);

create table if not exists public.network_ledger (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  delta int not null,
  reason text not null check (reason in ('answer', 'prediction', 'watch', 'redeem', 'gift_out', 'gift_in')),
  ref text,
  created_at timestamptz not null default now()
);
create index if not exists network_ledger_user_idx on public.network_ledger (user_id, created_at desc);

create table if not exists public.network_items (
  id text primary key,
  name text not null,
  cost int check (cost is null or cost > 0),
  active boolean not null default true,
  sort int not null default 0
);

create table if not exists public.network_redemptions (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  item_id text not null references public.network_items (id),
  cost int not null,
  status text not null default 'requested' check (status in ('requested', 'fulfilled', 'cancelled')),
  note text,
  created_at timestamptz not null default now()
);

create table if not exists public.network_bookings (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  event_id text not null,
  club text,
  party_size int not null check (party_size between 1 and 12),
  note text,
  created_at timestamptz not null default now(),
  unique (user_id, event_id)
);

alter table public.network_films enable row level security;
alter table public.network_questions enable row level security;
alter table public.network_members enable row level security;
alter table public.network_answers enable row level security;
alter table public.network_watch enable row level security;
alter table public.network_ledger enable row level security;
alter table public.network_items enable row level security;
alter table public.network_redemptions enable row level security;
alter table public.network_bookings enable row level security;

drop policy if exists "network items readable" on public.network_items;
create policy "network items readable" on public.network_items for select using (true);
drop policy if exists "own member row" on public.network_members;
create policy "own member row" on public.network_members for select using (auth.uid() = user_id);
drop policy if exists "own answers" on public.network_answers;
create policy "own answers" on public.network_answers for select using (auth.uid() = user_id);
drop policy if exists "own ledger" on public.network_ledger;
create policy "own ledger" on public.network_ledger for select using (auth.uid() = user_id);
drop policy if exists "own redemptions" on public.network_redemptions;
create policy "own redemptions" on public.network_redemptions for select using (auth.uid() = user_id);
drop policy if exists "own bookings" on public.network_bookings;
create policy "own bookings" on public.network_bookings for select using (auth.uid() = user_id);
-- network_questions, network_films, network_watch: no client policies (answers stay hidden).

-- ---------- helpers ----------
create or replace function public.network_tier(lifetime int)
returns text language sql immutable as $$
  select case
    when lifetime >= 5000 then 'Legend'
    when lifetime >= 2000 then 'Ultra'
    when lifetime >= 500 then 'Season Ticket'
    else 'Supporter' end;
$$;

create or replace function public.network_ensure_member(uid uuid)
returns public.network_members
language plpgsql security definer set search_path = public as $$
declare
  rec public.network_members;
  candidate text;
begin
  select * into rec from public.network_members where user_id = uid;
  if found then return rec; end if;
  loop
    candidate := upper(substr(md5(random()::text || clock_timestamp()::text), 1, 6));
    exit when not exists (select 1 from public.network_members where code = candidate);
  end loop;
  insert into public.network_members (user_id, code) values (uid, candidate)
  on conflict (user_id) do nothing;
  select * into rec from public.network_members where user_id = uid;
  return rec;
end $$;

create or replace function public.network_totals(uid uuid, out balance int, out lifetime int)
language sql stable security definer set search_path = public as $$
  select
    coalesce(sum(delta), 0)::int,
    coalesce(sum(delta) filter (where reason in ('answer', 'prediction', 'watch')), 0)::int
  from public.network_ledger where user_id = uid;
$$;

-- ---------- public API ----------
create or replace function public.network_me()
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  m public.network_members;
  t record;
begin
  if uid is null then return null; end if;
  m := public.network_ensure_member(uid);
  select * into t from public.network_totals(uid);
  return jsonb_build_object(
    'code', m.code,
    'membership', m.membership,
    'guide_seen', m.guide_seen,
    'balance', t.balance,
    'lifetime', t.lifetime,
    'tier', public.network_tier(t.lifetime),
    'history', coalesce((
      select jsonb_agg(jsonb_build_object('delta', delta, 'reason', reason, 'ref', ref, 'at', created_at) order by created_at desc)
      from (select * from public.network_ledger where user_id = uid order by created_at desc limit 20) h
    ), '[]'::jsonb)
  );
end $$;

create or replace function public.network_film_state(p_film text)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then return '[]'::jsonb; end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'question_id', a.question_id,
      'choice', a.choice,
      'points', a.points,
      'resolved', a.resolved,
      'answer', case when q.kind = 'prediction' and not a.resolved then null else q.answer end
    ))
    from public.network_answers a
    join public.network_questions q on q.id = a.question_id
    where a.user_id = uid and q.film_slug = p_film
  ), '[]'::jsonb);
end $$;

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
  t record;
begin
  if uid is null then raise exception 'not_signed_in'; end if;
  perform public.network_ensure_member(uid);
  select * into q from public.network_questions where id = p_question;
  if not found then raise exception 'unknown_question'; end if;
  if p_choice is null or p_choice < 0 or p_choice >= q.option_count then raise exception 'bad_choice'; end if;

  select * into existing from public.network_answers where user_id = uid and question_id = q.id;
  if found then
    select * into t from public.network_totals(uid);
    return jsonb_build_object('already', true, 'points', 0, 'choice', existing.choice,
      'answer', case when q.kind = 'prediction' and not existing.resolved then null else q.answer end,
      'balance', t.balance, 'lifetime', t.lifetime, 'tier', public.network_tier(t.lifetime));
  end if;

  if q.kind = 'reaction' then
    pts := q.points;
  elsif q.kind in ('knowledge', 'sponsored') then
    is_correct := (p_choice = q.answer);
    pts := case when is_correct then q.points else 0 end;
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
    pts := case when a.choice = q.answer then q.points else 0 end;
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
    'balance', t.balance, 'lifetime', t.lifetime, 'tier', public.network_tier(t.lifetime));
end $$;

-- One credited minute at a time, at most one per 50 seconds per account.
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

create or replace function public.network_redeem(p_item text, p_note text default null)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  i public.network_items;
  t record;
begin
  if uid is null then raise exception 'not_signed_in'; end if;
  perform public.network_ensure_member(uid);
  perform 1 from public.network_members where user_id = uid for update;
  select * into i from public.network_items where id = p_item and active and cost is not null;
  if not found then raise exception 'unknown_item'; end if;
  select * into t from public.network_totals(uid);
  if t.balance < i.cost then
    return jsonb_build_object('ok', false, 'reason', 'not_enough', 'balance', t.balance, 'cost', i.cost);
  end if;
  insert into public.network_redemptions (user_id, item_id, cost, note) values (uid, i.id, i.cost, left(p_note, 300));
  insert into public.network_ledger (user_id, delta, reason, ref) values (uid, -i.cost, 'redeem', i.id);
  select * into t from public.network_totals(uid);
  return jsonb_build_object('ok', true, 'item', i.name, 'balance', t.balance, 'lifetime', t.lifetime,
    'tier', public.network_tier(t.lifetime));
end $$;

create or replace function public.network_gift(p_code text, p_amount int)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  target public.network_members;
  t record;
begin
  if uid is null then raise exception 'not_signed_in'; end if;
  if p_amount is null or p_amount < 10 or p_amount > 10000 then
    return jsonb_build_object('ok', false, 'reason', 'bad_amount');
  end if;
  perform public.network_ensure_member(uid);
  perform 1 from public.network_members where user_id = uid for update;
  select * into target from public.network_members where code = upper(trim(p_code));
  if not found then return jsonb_build_object('ok', false, 'reason', 'unknown_code'); end if;
  if target.user_id = uid then return jsonb_build_object('ok', false, 'reason', 'self'); end if;
  select * into t from public.network_totals(uid);
  if t.balance < p_amount then return jsonb_build_object('ok', false, 'reason', 'not_enough', 'balance', t.balance); end if;
  insert into public.network_ledger (user_id, delta, reason, ref) values (uid, -p_amount, 'gift_out', target.code);
  insert into public.network_ledger (user_id, delta, reason, ref)
    values (target.user_id, p_amount, 'gift_in', (select code from public.network_members where user_id = uid));
  select * into t from public.network_totals(uid);
  return jsonb_build_object('ok', true, 'balance', t.balance, 'lifetime', t.lifetime, 'tier', public.network_tier(t.lifetime));
end $$;

create or replace function public.network_book(p_event text, p_club text, p_party int, p_note text default null)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'not_signed_in'; end if;
  if p_party is null or p_party < 1 or p_party > 12 then return jsonb_build_object('ok', false, 'reason', 'bad_party'); end if;
  insert into public.network_bookings (user_id, event_id, club, party_size, note)
  values (uid, left(p_event, 60), left(p_club, 60), p_party, left(p_note, 300))
  on conflict (user_id, event_id) do update set club = excluded.club, party_size = excluded.party_size, note = excluded.note;
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.network_my_bookings()
returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('event_id', event_id, 'club', club, 'party_size', party_size)), '[]'::jsonb)
  from public.network_bookings where user_id = auth.uid();
$$;

create or replace function public.network_reserve_membership()
returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'not_signed_in'; end if;
  perform public.network_ensure_member(uid);
  update public.network_members set membership = 'reserved' where user_id = uid and membership = 'free';
  return jsonb_build_object('ok', true, 'membership', (select membership from public.network_members where user_id = uid));
end $$;

create or replace function public.network_guide_done()
returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return; end if;
  perform public.network_ensure_member(auth.uid());
  update public.network_members set guide_seen = true where user_id = auth.uid();
end $$;

revoke all on function public.network_ensure_member(uuid) from public, anon, authenticated;
revoke all on function public.network_totals(uuid) from public, anon, authenticated;
revoke all on function public.network_me() from public, anon;
revoke all on function public.network_film_state(text) from public, anon;
revoke all on function public.network_answer(text, int) from public, anon;
revoke all on function public.network_reveal(text) from public, anon;
revoke all on function public.network_watch_minute(text, int) from public, anon;
revoke all on function public.network_redeem(text, text) from public, anon;
revoke all on function public.network_gift(text, int) from public, anon;
revoke all on function public.network_book(text, text, int, text) from public, anon;
revoke all on function public.network_my_bookings() from public, anon;
revoke all on function public.network_reserve_membership() from public, anon;
revoke all on function public.network_guide_done() from public, anon;
grant execute on function public.network_me() to authenticated;
grant execute on function public.network_film_state(text) to authenticated;
grant execute on function public.network_answer(text, int) to authenticated;
grant execute on function public.network_reveal(text) to authenticated;
grant execute on function public.network_watch_minute(text, int) to authenticated;
grant execute on function public.network_redeem(text, text) to authenticated;
grant execute on function public.network_gift(text, int) to authenticated;
grant execute on function public.network_book(text, text, int, text) to authenticated;
grant execute on function public.network_my_bookings() to authenticated;
grant execute on function public.network_reserve_membership() to authenticated;
grant execute on function public.network_guide_done() to authenticated;

insert into public.network_items (id, name, cost, sort) values
  ('gift-card-50', 'Gift card, AED 50', 1000, 1),
  ('fan-card-pack', 'Fan card pack', 600, 2),
  ('printed-fan-card', 'Your own printed fan card', 400, 3),
  ('signed-jersey', 'Signed jersey', 5000, 4)
on conflict (id) do update set name = excluded.name, cost = excluded.cost, sort = excluded.sort;
