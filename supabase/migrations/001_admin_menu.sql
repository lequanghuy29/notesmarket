begin;

create schema if not exists pororo_private;
revoke all on schema pororo_private from public, anon, authenticated;

create table if not exists pororo_private.roles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('admin', 'editor', 'moderator', 'member'))
);

create table if not exists pororo_private.menu (
  singleton boolean primary key default true check (singleton),
  draft jsonb not null,
  published jsonb not null,
  revision integer not null default 1,
  published_at timestamptz not null default now()
);

create table if not exists pororo_private.events (
  id bigint generated always as identity primary key,
  actor uuid not null,
  kind text not null check (kind in ('draft', 'publish', 'restore', 'role')),
  payload jsonb not null,
  created_at timestamptz not null default now()
);

alter table pororo_private.roles enable row level security;
alter table pororo_private.menu enable row level security;
alter table pororo_private.events enable row level security;
revoke all on all tables in schema pororo_private from public, anon, authenticated;

with initial(items) as (values ('[
  {"id":"home","label":"Trang chủ","icon":"home","visible":true,"audience":"all"},
  {"id":"library","label":"Kho tài liệu","icon":"book","visible":true,"audience":"all"},
  {"id":"market","label":"Mua bán tài liệu","icon":"cart","visible":true,"audience":"all"},
  {"id":"qa","label":"Hỏi đáp","icon":"chat","visible":true,"audience":"all"},
  {"id":"quiz","label":"Thi thử với AI","icon":"quiz","visible":true,"audience":"all"},
  {"id":"courses","label":"Khóa học","icon":"play","visible":true,"audience":"all"},
  {"id":"community","label":"Cộng đồng","icon":"people","visible":true,"audience":"all"},
  {"id":"ai","label":"Hỏi AI","icon":"spark","visible":true,"audience":"all"}
]'::jsonb))
insert into pororo_private.menu (draft, published)
select items, items from initial on conflict (singleton) do nothing;

create or replace function pororo_private.actor_role()
returns text language sql stable security definer set search_path = ''
as $$
  select coalesce(
    (select role from pororo_private.roles where user_id = auth.uid()),
    'member'
  );
$$;

create or replace function pororo_private.require_role(roles_allowed text[])
returns void language plpgsql stable security definer set search_path = ''
as $$
begin
  if auth.uid() is null or not (pororo_private.actor_role() = any(roles_allowed)) then
    raise exception using errcode = '42501', message = 'PORORO_FORBIDDEN';
  end if;
end;
$$;

create or replace function pororo_private.validate_menu(items jsonb)
returns void language plpgsql immutable set search_path = ''
as $$
begin
  if jsonb_typeof(items) is distinct from 'array' then
    raise exception using errcode = '22023', message = 'PORORO_INVALID_MENU';
  end if;
  if jsonb_array_length(items) <> 8
    or (select count(distinct entry->>'id') from jsonb_array_elements(items) as entry) <> 8
    or exists (
      select 1 from jsonb_array_elements(items) as entry
      where entry->>'id' is null
         or entry->>'id' not in ('home','library','market','qa','quiz','courses','community','ai')
         or jsonb_typeof(entry->'label') is distinct from 'string'
         or char_length(trim(entry->>'label')) not between 1 and 40
         or entry->>'icon' is null
         or entry->>'icon' not in ('home','book','cart','chat','quiz','play','people','spark')
         or jsonb_typeof(entry->'visible') is distinct from 'boolean'
         or entry->>'audience' is null
         or entry->>'audience' not in ('all','members')
         or entry - 'id' - 'label' - 'icon' - 'visible' - 'audience' <> '{}'::jsonb
    ) then
    raise exception using errcode = '22023', message = 'PORORO_INVALID_MENU';
  end if;
end;
$$;

create or replace function public.pororo_public_menu()
returns jsonb language sql stable security definer set search_path = ''
as $$
  select coalesce(jsonb_agg(entry order by position), '[]'::jsonb)
  from pororo_private.menu
  cross join lateral jsonb_array_elements(published) with ordinality as item(entry, position)
  where entry->>'visible' = 'true'
    and (entry->>'audience' = 'all' or auth.uid() is not null);
$$;

create or replace function public.pororo_account()
returns text language plpgsql stable security definer set search_path = ''
as $$
begin
  perform pororo_private.require_role(array['admin','editor','moderator','member']);
  return pororo_private.actor_role();
end;
$$;

create or replace function public.pororo_admin_menu()
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
declare
  settings pororo_private.menu%rowtype;
  history jsonb;
begin
  perform pororo_private.require_role(array['admin','editor']);
  select * into strict settings from pororo_private.menu where singleton;
  select coalesce(jsonb_agg(to_jsonb(recent) order by recent.id desc), '[]'::jsonb)
    into history
    from (
      select event.id, event.kind, event.created_at, event.payload->>'revision' as revision, u.email as actor
      from pororo_private.events event left join auth.users u on u.id = event.actor
      where event.kind <> 'role'
      order by event.id desc limit 20
    ) recent;
  return jsonb_build_object(
    'draft', settings.draft, 'published', settings.published, 'revision', settings.revision,
    'published_at', settings.published_at, 'history', history
  );
end;
$$;

create or replace function public.pororo_save_menu(
  expected_revision integer, change_kind text, items jsonb default null, restore_event bigint default null
)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare
  current_config pororo_private.menu%rowtype;
  next_items jsonb;
  next_revision integer;
begin
  perform pororo_private.require_role(
    case when change_kind = 'publish' then array['admin'] else array['admin','editor'] end
  );
  if change_kind is null or change_kind not in ('draft','publish','restore') then
    raise exception using errcode = '22023', message = 'PORORO_INVALID_ACTION';
  end if;
  select * into strict current_config from pororo_private.menu where singleton for update;
  if expected_revision is distinct from current_config.revision then
    raise exception using errcode = '40001', message = 'PORORO_STALE_REVISION';
  end if;

  if change_kind = 'restore' then
    select payload->'items' into next_items from pororo_private.events
      where id = restore_event and kind in ('draft','publish','restore');
    if not found then
      raise exception using errcode = '22023', message = 'PORORO_MISSING_REVISION';
    end if;
  elsif change_kind = 'publish' then
    next_items := current_config.draft;
  else
    next_items := items;
  end if;
  perform pororo_private.validate_menu(next_items);
  next_revision := current_config.revision + 1;
  update pororo_private.menu set
    draft = next_items,
    published = case when change_kind = 'publish' then next_items else published end,
    published_at = case when change_kind = 'publish' then now() else published_at end,
    revision = next_revision
    where singleton;
  insert into pororo_private.events (actor, kind, payload)
    values (auth.uid(), change_kind, jsonb_build_object('revision', next_revision, 'items', next_items));
  return public.pororo_admin_menu();
end;
$$;

create or replace function public.pororo_members(lookup text default '')
returns table(user_id uuid, email text, role text) language plpgsql stable security definer set search_path = ''
as $$
begin
  perform pororo_private.require_role(array['admin']);
  return query
    select u.id, u.email::text, coalesce(r.role, 'member')
    from auth.users u left join pororo_private.roles r on r.user_id = u.id
    where coalesce(lookup, '') = '' or strpos(lower(u.email), lower(left(lookup, 254))) > 0
    order by u.created_at desc limit 50;
end;
$$;

create or replace function public.pororo_set_role(target_user uuid, next_role text)
returns void language plpgsql security definer set search_path = ''
as $$
declare
  previous_role text;
begin
  perform pg_advisory_xact_lock(812044);
  perform pororo_private.require_role(array['admin']);
  if target_user is null or target_user = auth.uid() or next_role is null
    or next_role not in ('admin','editor','moderator','member') then
    raise exception using errcode = '22023', message = 'PORORO_INVALID_ROLE';
  end if;
  if not exists (select 1 from auth.users where id = target_user and email_confirmed_at is not null) then
    raise exception using errcode = '22023', message = 'PORORO_UNCONFIRMED_USER';
  end if;
  select r.role into previous_role from pororo_private.roles r where r.user_id = target_user;
  previous_role := coalesce(previous_role, 'member');
  if previous_role = next_role then return; end if;
  insert into pororo_private.roles (user_id, role) values (target_user, next_role)
    on conflict (user_id) do update set role = excluded.role;
  insert into pororo_private.events(actor, kind, payload)
    values(auth.uid(), 'role', jsonb_build_object('user', target_user, 'before', previous_role, 'after', next_role));
end;
$$;

revoke execute on all functions in schema pororo_private from public, anon, authenticated;
revoke execute on function public.pororo_public_menu() from public;
revoke execute on function public.pororo_account(), public.pororo_admin_menu(),
  public.pororo_save_menu(integer,text,jsonb,bigint), public.pororo_members(text),
  public.pororo_set_role(uuid,text) from public, anon, authenticated;
grant execute on function public.pororo_public_menu() to anon, authenticated;
grant execute on function public.pororo_account(), public.pororo_admin_menu(),
  public.pororo_save_menu(integer,text,jsonb,bigint), public.pororo_members(text),
  public.pororo_set_role(uuid,text) to authenticated;
notify pgrst, 'reload schema';

commit;
