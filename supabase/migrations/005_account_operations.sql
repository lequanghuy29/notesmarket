begin;

create table pororo_private.account_events (
  id bigint generated always as identity primary key,
  actor uuid not null,
  target_user uuid not null,
  action text not null check (action in ('create','reset','lock','unlock','change_password')),
  created_at timestamptz not null default now()
);
create index account_events_target on pororo_private.account_events(target_user,id desc);
alter table pororo_private.account_events enable row level security;
revoke all on pororo_private.account_events from public,anon,authenticated;

create function pororo_private.account_mode()
returns text language sql stable security definer set search_path=''
as $$
  select case
    when auth.uid() is null then 'guest'
    else coalesce((
      select case
        when coalesce(u.banned_until>now(),false) then 'locked'
        when u.raw_app_meta_data->>'pororo_session_version'
          is distinct from auth.jwt()->'app_metadata'->>'pororo_session_version' then 'expired'
        when u.raw_app_meta_data->'pororo_password_temporary'='true'::jsonb then 'temporary'
        else 'active' end
      from auth.users u where u.id=auth.uid()
    ),'expired') end
$$;

create or replace function pororo_private.require_role(roles_allowed text[])
returns void language plpgsql stable security definer set search_path=''
as $$
begin
  if pororo_private.account_mode()<>'active' or not (pororo_private.actor_role()=any(roles_allowed)) then
    raise exception using errcode='42501',message='PORORO_FORBIDDEN';
  end if;
end
$$;

create function public.pororo_account_status()
returns jsonb language sql stable security definer set search_path=''
as $$
  select jsonb_build_object('mode',mode,'role',case when mode='active' then pororo_private.actor_role() end)
  from (select pororo_private.account_mode() as mode) as account
$$;

create function public.pororo_manage_accounts(lookup text default '')
returns jsonb language plpgsql stable security definer set search_path=''
as $$
begin
  perform pororo_private.require_role(array['admin']);
  return coalesce((select jsonb_agg(to_jsonb(records) order by records.created_at desc) from (
    select u.id, split_part(u.email,'@',1) as username,coalesce(r.role,'member') as role,
      coalesce(u.banned_until>now(),false) as locked,
      coalesce(u.raw_app_meta_data->'pororo_password_temporary'='true'::jsonb,false) as temporary,u.created_at,
      u.id=auth.uid() as mine,u.email_confirmed_at is not null as confirmed,
      (select coalesce(jsonb_agg(to_jsonb(e) order by e.id desc),'[]'::jsonb)
       from (select a.id,a.action,a.created_at,split_part(actor.email,'@',1) as username
             from pororo_private.account_events a left join auth.users actor on actor.id=a.actor
             where a.target_user=u.id order by a.id desc limit 5) e) as history
    from auth.users u left join pororo_private.roles r on r.user_id=u.id
    where u.email like '%@accounts.studyhub-pororo.vercel.app'
      and (coalesce(lookup,'')='' or strpos(lower(split_part(u.email,'@',1)),lower(left(lookup,32)))>0)
    order by u.created_at desc limit 100
  ) records),'[]'::jsonb);
end
$$;

create function public.pororo_account_target(target uuid)
returns jsonb language plpgsql stable security definer set search_path=''
as $$
declare
  account jsonb;
begin
  perform pororo_private.require_role(array['admin']);
  select jsonb_build_object('username',split_part(u.email,'@',1),'locked',coalesce(u.banned_until>now(),false),
    'temporary',coalesce(u.raw_app_meta_data->'pororo_password_temporary'='true'::jsonb,false))
    into account from auth.users u left join pororo_private.roles r on r.user_id=u.id
    where u.id=target and u.id<>auth.uid() and coalesce(r.role,'member')<>'admin'
      and u.email like '%@accounts.studyhub-pororo.vercel.app';
  if account is null then raise exception using errcode='42501',message='PORORO_PROTECTED_ACCOUNT'; end if;
  return account;
end
$$;

create function public.pororo_log_account_action(actor_id uuid,target_id uuid,action_name text)
returns void language sql security definer set search_path=''
as $$
  insert into pororo_private.account_events(actor,target_user,action) values(actor_id,target_id,action_name)
$$;

-- Check current account state even when a previously issued access token has not expired.
create function pororo_private.require_active()
returns void language plpgsql stable security definer set search_path=''
as $$
begin
  if pororo_private.account_mode()<>'active' then
    raise exception using errcode='42501',message='PORORO_FORBIDDEN';
  end if;
end
$$;

alter function public.pororo_course_progress(text,text) set schema pororo_private;
alter function public.pororo_submit_board(text,jsonb,text) set schema pororo_private;
alter function public.pororo_report_board(text,text) set schema pororo_private;
alter function public.pororo_my_board() set schema pororo_private;
alter function public.pororo_seller_thread(text,uuid,text) set schema pororo_private;
alter function public.pororo_seller_inbox() set schema pororo_private;

create function public.pororo_course_progress(course_id text,lesson_id text default null)
returns jsonb language plpgsql security definer set search_path='' as $$
begin
  perform pororo_private.require_active();
  return pororo_private.pororo_course_progress(course_id,lesson_id);
end
$$;
create function public.pororo_submit_board(item_kind text,input jsonb,parent text default null)
returns text language plpgsql security definer set search_path='' as $$
begin
  perform pororo_private.require_active();
  return pororo_private.pororo_submit_board(item_kind,input,parent);
end
$$;
create function public.pororo_report_board(item_id text,report_reason text)
returns void language plpgsql security definer set search_path='' as $$
begin
  perform pororo_private.require_active();
  perform pororo_private.pororo_report_board(item_id,report_reason);
end
$$;
create function public.pororo_my_board()
returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
  perform pororo_private.require_active();
  return pororo_private.pororo_my_board();
end
$$;
create function public.pororo_seller_thread(listing text,buyer_id uuid default null,message text default null)
returns jsonb language plpgsql security definer set search_path='' as $$
begin
  perform pororo_private.require_active();
  return pororo_private.pororo_seller_thread(listing,buyer_id,message);
end
$$;
create function public.pororo_seller_inbox()
returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
  perform pororo_private.require_active();
  return pororo_private.pororo_seller_inbox();
end
$$;

create or replace function public.pororo_public_menu()
returns jsonb language sql stable security definer set search_path=''
as $$
  select coalesce(jsonb_agg(entry order by position),'[]'::jsonb)
  from pororo_private.menu
  cross join lateral jsonb_array_elements(published) with ordinality as item(entry,position)
  where entry->>'visible'='true' and (entry->>'audience'='all' or pororo_private.account_mode()='active')
$$;

create or replace function pororo_private.learning_course_public(item jsonb)
returns jsonb language sql stable set search_path=''
as $$
  select jsonb_set(item,'{chapters}',coalesce(jsonb_agg(
    jsonb_set(chapter,'{lessons}',coalesce((
      select jsonb_agg(case when item->>'access'='members' and pororo_private.account_mode()<>'active'
        and not coalesce((lesson->>'preview')::boolean,false)
        then (lesson - array['body','video','resource']) || jsonb_build_object('locked',true)
        else lesson end order by step)
      from jsonb_array_elements(chapter->'lessons') with ordinality as le(lesson,step)
    ),'[]'::jsonb)) order by ordinal
  ),'[]'::jsonb))
  from jsonb_array_elements(item->'chapters') with ordinality as ch(chapter,ordinal)
$$;

create or replace function public.pororo_catalog_can_upload(object_name text)
returns boolean language sql stable security definer set search_path=''
as $$
  select pororo_private.account_mode()='active' and pororo_private.actor_role() in ('admin','editor')
    and pororo_private.valid_attachment(object_name)
$$;

create or replace function public.pororo_catalog_can_download(object_name text)
returns boolean language sql stable security definer set search_path=''
as $$
  select exists (
    select 1 from pororo_private.catalog c
    where (c.published->>'attachment'=object_name
      and (c.published->>'downloads'='all' or pororo_private.account_mode()='active'))
      or (c.draft->>'attachment'=object_name and pororo_private.account_mode()='active'
        and pororo_private.actor_role() in ('admin','editor'))
  )
$$;

create function public.pororo_work_queue()
returns jsonb language plpgsql stable security definer set search_path=''
as $$
declare
  access text;
  review jsonb;
  drafts jsonb;
begin
  perform pororo_private.require_role(array['admin','editor','moderator']);
  access := pororo_private.actor_role();
  if access in ('admin','moderator') then
    select jsonb_build_object('pending',(select count(*) from pororo_private.board b where b.status='pending'),
      'reports',(select count(*) from pororo_private.board_reports r where r.resolved_at is null),
      'pending_items',coalesce((
        select jsonb_agg(to_jsonb(x)) from (
          select b.id,b.kind,b.content->>'title' as title,b.created_at
          from pororo_private.board b where b.status='pending' order by b.created_at limit 6
        ) x
      ),'[]'::jsonb)) into review;
  end if;
  if access in ('admin','editor') then
    select jsonb_build_object('catalog',(select count(*) from pororo_private.catalog c where c.draft is distinct from c.published),
      'course',(select count(*) from pororo_private.learning l where l.kind='course' and l.draft is distinct from l.published),
      'question',(select count(*) from pororo_private.learning l where l.kind='question' and l.draft is distinct from l.published),
      'exam',(select count(*) from pororo_private.learning l where l.kind='exam' and l.draft is distinct from (l.published - 'items')),
      'assistant',(select count(*) from pororo_private.learning l where l.kind='assistant' and l.draft is distinct from l.published),
      'menu',(select case when m.draft is distinct from m.published then 1 else 0 end from pororo_private.menu m where m.singleton))
      into drafts;
  end if;
  return jsonb_build_object('review',review,'drafts',drafts);
end
$$;

revoke execute on function pororo_private.account_mode(),pororo_private.require_active(),
  pororo_private.pororo_course_progress(text,text),pororo_private.pororo_submit_board(text,jsonb,text),
  pororo_private.pororo_report_board(text,text),pororo_private.pororo_my_board(),
  pororo_private.pororo_seller_thread(text,uuid,text),pororo_private.pororo_seller_inbox() from public,anon,authenticated;
revoke execute on function public.pororo_account_status(),public.pororo_manage_accounts(text),public.pororo_account_target(uuid),
  public.pororo_log_account_action(uuid,uuid,text),public.pororo_work_queue(),public.pororo_course_progress(text,text),
  public.pororo_submit_board(text,jsonb,text),public.pororo_report_board(text,text),public.pororo_my_board(),
  public.pororo_seller_thread(text,uuid,text),public.pororo_seller_inbox() from public,anon,authenticated;
grant execute on function public.pororo_account_status(),public.pororo_manage_accounts(text),public.pororo_account_target(uuid),
  public.pororo_work_queue(),public.pororo_course_progress(text,text),public.pororo_submit_board(text,jsonb,text),
  public.pororo_report_board(text,text),public.pororo_my_board(),public.pororo_seller_thread(text,uuid,text),
  public.pororo_seller_inbox() to authenticated;
grant execute on function public.pororo_log_account_action(uuid,uuid,text) to service_role;

notify pgrst,'reload schema';
commit;
