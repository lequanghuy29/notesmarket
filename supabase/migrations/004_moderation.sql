begin;

create table pororo_private.board (
  id text primary key check (id ~ '^[a-z0-9-]{1,64}$'),
  kind text not null check (kind in ('qa','community','market','reply')),
  author uuid references auth.users(id) on delete set null,
  display_name text not null,
  content jsonb not null,
  parent_id text references pororo_private.board(id),
  status text not null check (status in ('pending','published','hidden','rejected')),
  pinned boolean not null default false,
  answered boolean not null default false,
  decision text,
  created_at timestamptz not null default now(),
  revision integer not null default 1
);
create index board_public on pororo_private.board(status,kind,pinned desc,created_at desc);
create index board_parent on pororo_private.board(parent_id);
create table pororo_private.board_reports (
  id bigint generated always as identity primary key,
  item_id text not null references pororo_private.board(id),
  reporter uuid not null references auth.users(id) on delete cascade,
  reason text not null,
  resolved_at timestamptz,
  created_at timestamptz not null default now(),
  unique (item_id,reporter)
);
create table pororo_private.board_audit (
  id bigint generated always as identity primary key,
  item_id text not null references pororo_private.board(id),
  actor uuid not null,
  action text not null,
  note text,
  created_at timestamptz not null default now()
);
create index board_audit_item on pororo_private.board_audit(item_id,id desc);
create table pororo_private.seller_messages (
  id bigint generated always as identity primary key,
  item_id text not null references pororo_private.board(id),
  buyer uuid not null references auth.users(id) on delete cascade,
  sender uuid not null references auth.users(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 800),
  created_at timestamptz not null default now()
);
create index seller_messages_thread on pororo_private.seller_messages(item_id,buyer,id);

alter table pororo_private.board enable row level security;
alter table pororo_private.board_reports enable row level security;
alter table pororo_private.board_audit enable row level security;
alter table pororo_private.seller_messages enable row level security;
revoke all on pororo_private.board, pororo_private.board_reports, pororo_private.board_audit,
  pororo_private.seller_messages from public, anon, authenticated;

create function pororo_private.board_label(user_id uuid)
returns text language sql stable security definer set search_path=''
as $$
  select coalesce((select nullif(left(split_part(u.email,'@',1),32),'') from auth.users u where u.id=user_id),'Thành viên')
$$;

create function pororo_private.board_category(item_kind text, category text)
returns boolean language sql immutable set search_path=''
as $$
  select coalesce(case item_kind when 'market'
    then category in ('IELTS','Toán học','Ngoại ngữ','Kinh tế','Marketing','Khoa học','Khác','Tiếng Anh','Kỹ năng học tập')
    when 'reply' then category=''
    else category in ('Hỏi đáp','Chia sẻ tài liệu','Tài liệu cần tìm','Kinh nghiệm học','Review khóa học') end,false)
$$;

create function public.pororo_public_board()
returns jsonb language sql stable security definer set search_path=''
as $$
  select coalesce(jsonb_agg(jsonb_build_object('id',b.id,'kind',b.kind,'name',b.display_name,
    'content',b.content,'parent',b.parent_id,'pinned',b.pinned,'answered',b.answered,
    'mine',auth.uid()=b.author,'live',b.author is not null)
    order by b.pinned desc,b.created_at desc,b.id),'[]'::jsonb)
  from pororo_private.board b where b.status='published'
    and (b.parent_id is null or exists(select 1 from pororo_private.board p where p.id=b.parent_id and p.status='published'))
$$;

create function public.pororo_submit_board(item_kind text, input jsonb, parent text default null)
returns text language plpgsql security definer set search_path=''
as $$
declare
  entry_id text := gen_random_uuid()::text;
  normalized jsonb;
  heading text := btrim(coalesce(input->>'title',''));
  body text := btrim(coalesce(input->>'body',''));
  category text := input->>'category';
begin
  if auth.uid() is null then raise exception using errcode='42501',message='PORORO_FORBIDDEN'; end if;
  if item_kind is null or item_kind not in ('qa','community','market','reply')
    or not pororo_private.board_category(item_kind,category)
    or char_length(body) not between 1 and 2000
    or (item_kind <> 'reply' and (char_length(heading) not between 3 and 140 or parent is not null))
    or (item_kind='reply' and not exists(select 1 from pororo_private.board b
      where b.id=parent and b.kind in ('qa','community') and b.status='published'))
    or (item_kind='market' and coalesce(input->>'price','') !~ '^[1-9][0-9]{3,8}$') then
    raise exception using errcode='22023',message='PORORO_INVALID_BOARD';
  end if;
  normalized := jsonb_build_object('title',heading,'body',body,'category',category);
  if item_kind='market' then
    if (input->>'price')::integer > 100000000 then raise exception using errcode='22023',message='PORORO_INVALID_BOARD'; end if;
    normalized := normalized || jsonb_build_object('price',(input->>'price')::integer,'art','cover-writing');
  end if;
  insert into pororo_private.board(id,kind,author,display_name,content,parent_id,status)
  values(entry_id,item_kind,auth.uid(),pororo_private.board_label(auth.uid()),normalized,parent,
    case when item_kind='reply' then 'published' else 'pending' end);
  return entry_id;
end
$$;

create function public.pororo_report_board(item_id text, report_reason text)
returns void language plpgsql security definer set search_path=''
as $$
begin
  if auth.uid() is null then raise exception using errcode='42501',message='PORORO_FORBIDDEN'; end if;
  if char_length(btrim(coalesce(report_reason,''))) not between 5 and 500
    or not exists(select 1 from pororo_private.board b where b.id=item_id and b.status='published'
       and b.author is distinct from auth.uid() and (b.parent_id is null or exists (
         select 1 from pororo_private.board p where p.id=b.parent_id and p.status='published'))) then
    raise exception using errcode='22023',message='PORORO_INVALID_BOARD';
  end if;
  insert into pororo_private.board_reports(item_id,reporter,reason)
    values(item_id,auth.uid(),btrim(report_reason)) on conflict on constraint board_reports_item_id_reporter_key do nothing;
end
$$;

create function public.pororo_my_board()
returns jsonb language sql stable security definer set search_path=''
as $$
  select coalesce(jsonb_agg(jsonb_build_object('id',b.id,'kind',b.kind,'title',b.content->>'title',
    'status',b.status,'note',b.decision) order by b.created_at desc),'[]'::jsonb)
  from pororo_private.board b where b.author=auth.uid() and b.kind <> 'reply'
$$;

create function public.pororo_admin_board()
returns jsonb language plpgsql stable security definer set search_path=''
as $$
begin
  perform pororo_private.require_role(array['admin','moderator']);
  return coalesce((select jsonb_agg(jsonb_build_object('id',b.id,'kind',b.kind,'name',b.display_name,
    'content',b.content,'parent',b.parent_id,'status',b.status,'pinned',b.pinned,'answered',b.answered,
    'revision',b.revision,'note',b.decision,'editable',b.author is null,
    'reports',(select coalesce(jsonb_agg(jsonb_build_object('reason',r.reason,'created_at',r.created_at) order by r.id desc),'[]'::jsonb)
      from pororo_private.board_reports r where r.item_id=b.id and r.resolved_at is null),
    'history',(select coalesce(jsonb_agg(to_jsonb(h) order by h.id desc),'[]'::jsonb)
      from(select id,action,note,created_at from pororo_private.board_audit a where a.item_id=b.id order by a.id desc limit 10) h))
    order by (b.status='pending') desc,b.created_at desc) from pororo_private.board b),'[]'::jsonb);
end
$$;

create function public.pororo_moderate_board(item_id text, expected_revision integer, change_kind text,
  options jsonb default '{}'::jsonb)
returns void language plpgsql security definer set search_path=''
as $$
declare
  saved pororo_private.board%rowtype;
  note text := nullif(left(btrim(options->>'note'),500),'');
  category text := options->>'category';
  next_status text;
  next_content jsonb;
begin
  perform pororo_private.require_role(array['admin','moderator']);
  select * into saved from pororo_private.board b where b.id=item_id for update;
  if not found or saved.revision is distinct from expected_revision then
    raise exception using errcode='40001',message='PORORO_CATALOG_STALE';
  end if;
  if change_kind is null or change_kind not in ('publish','reject','hide','organize','resolve')
    or (change_kind in ('reject','hide') and note is null)
    or (change_kind='organize' and not pororo_private.board_category(saved.kind,category)) then
    raise exception using errcode='22023',message='PORORO_INVALID_BOARD';
  end if;
  next_status := case change_kind when 'publish' then 'published' when 'reject' then 'rejected' when 'hide' then 'hidden' else saved.status end;
  next_content := saved.content;
  if change_kind='organize' then
    next_content := next_content || jsonb_build_object('category',category);
    if saved.author is null and pororo_private.actor_role()='admin' and options ? 'title' then
      if char_length(btrim(coalesce(options->>'title',''))) not between 3 and 140
        or char_length(btrim(coalesce(options->>'body',''))) not between 1 and 2000
        or char_length(coalesce(options->>'title_en','')) > 140
        or char_length(coalesce(options->>'body_en','')) > 2000 then
        raise exception using errcode='22023',message='PORORO_INVALID_BOARD';
      end if;
      next_content := next_content || jsonb_build_object('title',btrim(options->>'title'),'body',btrim(options->>'body'),
        'title_en',nullif(btrim(options->>'title_en'),''),'body_en',nullif(btrim(options->>'body_en'),''));
      if saved.kind='market' then
        if coalesce(options->>'price','') !~ '^[1-9][0-9]{3,8}$' then
          raise exception using errcode='22023',message='PORORO_INVALID_BOARD';
        end if;
        next_content := next_content || jsonb_build_object('price',(options->>'price')::integer);
      end if;
    end if;
  end if;
  update pororo_private.board b set status=next_status,content=next_content,revision=b.revision+1,
    pinned=case when saved.kind <> 'reply' and change_kind='organize' then coalesce(options->'pinned'='true'::jsonb,false) else b.pinned end,
    answered=case when saved.kind='qa' and change_kind='organize' then coalesce(options->'answered'='true'::jsonb,false) else b.answered end,
    decision=case when change_kind in ('reject','hide') then note when change_kind='publish' then null else b.decision end
    where b.id=item_id;
  if change_kind in ('reject','hide','resolve') then
    update pororo_private.board_reports r set resolved_at=now() where r.item_id=pororo_moderate_board.item_id and r.resolved_at is null;
  end if;
  insert into pororo_private.board_audit(item_id,actor,action,note) values(item_id,auth.uid(),change_kind,note);
end
$$;

create function public.pororo_seller_thread(listing text, buyer_id uuid default null, message text default null)
returns jsonb language plpgsql security definer set search_path=''
as $$
declare
  viewer uuid := auth.uid();
  seller uuid;
begin
  if viewer is null then raise exception using errcode='42501',message='PORORO_FORBIDDEN'; end if;
  select b.author into seller from pororo_private.board b where b.id=listing and b.kind='market' and b.status='published';
  if seller is null then raise exception using errcode='22023',message='PORORO_INVALID_BOARD'; end if;
  if viewer<>seller then buyer_id := viewer; end if;
  if buyer_id is null or buyer_id=seller or (viewer=seller and not exists(
    select 1 from pororo_private.seller_messages m where m.item_id=listing and m.buyer=buyer_id
  )) then raise exception using errcode='42501',message='PORORO_FORBIDDEN'; end if;
  if message is not null then
    if char_length(btrim(message)) not between 1 and 800 then raise exception using errcode='22023',message='PORORO_INVALID_BOARD'; end if;
    insert into pororo_private.seller_messages(item_id,buyer,sender,body) values(listing,buyer_id,viewer,btrim(message));
  end if;
  return jsonb_build_object('name',pororo_private.board_label(case when viewer=seller then buyer_id else seller end),
    'messages',(select coalesce(jsonb_agg(jsonb_build_object('body',recent.body,'mine',recent.sender=viewer)
      order by recent.id),'[]'::jsonb)
      from(select m.id,m.body,m.sender from pororo_private.seller_messages m
        where m.item_id=listing and m.buyer=buyer_id order by m.id desc limit 100) recent));
end
$$;

create function public.pororo_seller_inbox()
returns jsonb language sql stable security definer set search_path=''
as $$
  select coalesce(jsonb_agg(to_jsonb(recent) order by recent.id desc),'[]'::jsonb)
  from (select distinct on (m.item_id,m.buyer) m.id,m.item_id,m.buyer,
    pororo_private.board_label(case when b.author=auth.uid() then m.buyer else b.author end) as name,
    m.body,b.content->>'title' as title
    from pororo_private.seller_messages m join pororo_private.board b on b.id=m.item_id
    where b.status='published' and (b.author=auth.uid() or m.buyer=auth.uid())
    order by m.item_id,m.buyer,m.id desc) recent
$$;

revoke execute on function pororo_private.board_label(uuid), pororo_private.board_category(text,text) from public, anon, authenticated;
revoke execute on function public.pororo_public_board(), public.pororo_submit_board(text,jsonb,text), public.pororo_report_board(text,text),
  public.pororo_my_board(), public.pororo_admin_board(), public.pororo_moderate_board(text,integer,text,jsonb),
  public.pororo_seller_thread(text,uuid,text), public.pororo_seller_inbox() from public, anon, authenticated;
grant execute on function public.pororo_public_board() to anon,authenticated;
grant execute on function public.pororo_submit_board(text,jsonb,text), public.pororo_report_board(text,text), public.pororo_my_board(),
  public.pororo_admin_board(), public.pororo_moderate_board(text,integer,text,jsonb), public.pororo_seller_thread(text,uuid,text),
  public.pororo_seller_inbox() to authenticated;

insert into pororo_private.board(id,kind,display_name,content,status,created_at)
select e->>'id',e->>'kind',e->>'name',e->'content','published',now()-ordinal*interval '1 second'
from jsonb_array_elements($seed$
[{"id":"reading-post","kind":"qa","name":"HọcBetter","content":{"title":"Cách làm bài IELTS Reading dạng True / False / Not Given?","title_en":"How do you answer True / False / Not Given questions in IELTS Reading?","body":"Mình hay phân vân giữa False và Not Given. Các bạn phân biệt hai trường hợp này như thế nào?","body_en":"I often hesitate between False and Not Given. How do you tell them apart?","category":"Hỏi đáp","tags":["IELTS","Reading"]}},
{"id":"listening-post","kind":"qa","name":"Tú thích học","content":{"title":"Mình chia sẻ bài mẫu IELTS Listening","title_en":"A Sample IELTS Listening Exercise","body":"Mình tổng hợp một cách đọc đề và ghi lại các lỗi thường gặp khi luyện nghe.","body_en":"I’ve put together a way to read the questions and a list of common mistakes to watch for during listening practice.","category":"Chia sẻ tài liệu","tags":["IELTS","Listening"],"art":"cover-english","document":"listening"}},
{"id":"grammar-post","kind":"qa","name":"Minh Anh","content":{"title":"Dùng reported speech cho câu hỏi thế nào?","title_en":"How do you report a question in English?","body":"Mình muốn hỏi cách chuyển câu hỏi trực tiếp thành câu gián tiếp.","body_en":"I’d like to know how to change a direct question into a reported question.","category":"Hỏi đáp","tags":["Grammar","Tiếng Anh"]}},
{"id":"speaking-post","kind":"community","name":"Tuấn","content":{"title":"Gợi ý luyện IELTS Speaking tại nhà","title_en":"Tips for Practising IELTS Speaking at Home","body":"Mình dùng đề Part 1 để thu âm và nghe lại. Cách này giúp phát hiện câu trả lời thiếu ví dụ.","body_en":"I record my answers to Part 1 questions and listen back. This helps me spot answers that would benefit from an example.","category":"Chia sẻ tài liệu","tags":["IELTS","Speaking"],"art":"microphone"}},
{"id":"math-post","kind":"qa","name":"Minh Anh","content":{"title":"Cần tìm bảng tổng hợp công thức Toán 12","title_en":"Looking for a Grade 12 Mathematics Formula Sheet","body":"Mình đang tìm tài liệu có ví dụ về đạo hàm và cực trị để luyện trước kỳ thi.","body_en":"I’m looking for worked examples on derivatives and extrema to practise before the exam.","category":"Tài liệu cần tìm","tags":["Toán học","Ôn thi THPT"],"art":"notebook"}},
{"id":"routine-post","kind":"community","name":"Hana","content":{"title":"Kinh nghiệm tự học IELTS theo tuần","title_en":"My Weekly IELTS Self-Study Routine","body":"Mỗi tuần mình chọn một kỹ năng, đặt mục tiêu cụ thể và ghi lỗi sau từng bài luyện.","body_en":"Each week, I choose one skill, set a specific goal, and record my mistakes after each practice exercise.","category":"Kinh nghiệm học","tags":["Kinh nghiệm học","IELTS"],"art":"cover-desk"}},
{"id":"course-review","kind":"community","name":"Quỳnh","content":{"title":"Mình bắt đầu học IELTS Foundation thế nào?","title_en":"How I Started the IELTS Foundation Course","body":"Mình đọc phần cấu trúc bài thi, làm thử một bài rồi chọn kỹ năng cần ôn trước.","body_en":"I read about the test format, took a practice test, and picked the skill I needed to work on first.","category":"Review khóa học","tags":["IELTS","Khóa học"],"art":"london"}},
{"id":"prep","kind":"market","name":"Minh Anh","content":{"title":"Sổ tay luyện đề IELTS","title_en":"IELTS Practice Handbook","body":"Liên hệ người đăng trong phần trò chuyện để thử luồng nhắn tin.","body_en":"Open a conversation with the seller to try the messaging feature.","category":"IELTS","price":120000,"art":"cover-english"}},
{"id":"math-thpt","kind":"market","name":"Gia Hân","content":{"title":"Tổng hợp công thức Toán THPT","title_en":"High School Mathematics Formula Collection","body":"Liên hệ người đăng trong phần trò chuyện để thử luồng nhắn tin.","body_en":"Open a conversation with the seller to try the messaging feature.","category":"Toán học","price":50000,"art":"cover-math"}},
{"id":"english-grammar","kind":"market","name":"Tuấn Kiệt","content":{"title":"Ngữ pháp tiếng Anh từ cơ bản","title_en":"English Grammar for Beginners","body":"Liên hệ người đăng trong phần trò chuyện để thử luồng nhắn tin.","body_en":"Open a conversation with the seller to try the messaging feature.","category":"Ngoại ngữ","price":80000,"art":"cover-grammar"}},
{"id":"marketing-kit","kind":"market","name":"Phương Vy","content":{"title":"Tài liệu Digital Marketing tổng hợp","title_en":"Digital Marketing Resource Pack","body":"Liên hệ người đăng trong phần trò chuyện để thử luồng nhắn tin.","body_en":"Open a conversation with the seller to try the messaging feature.","category":"Marketing","price":150000,"art":"cover-marketing"}},
{"id":"micro","kind":"market","name":"Huy Hoàng","content":{"title":"Bài giảng Kinh tế vi mô","title_en":"Microeconomics Lecture Notes","body":"Liên hệ người đăng trong phần trò chuyện để thử luồng nhắn tin.","body_en":"Open a conversation with the seller to try the messaging feature.","category":"Kinh tế","price":70000,"art":"cover-economics"}},
{"id":"chem","kind":"market","name":"Bảo Ngọc","content":{"title":"Tài liệu Hóa học lớp 12","title_en":"Grade 12 Chemistry Resources","body":"Liên hệ người đăng trong phần trò chuyện để thử luồng nhắn tin.","body_en":"Open a conversation with the seller to try the messaging feature.","category":"Khoa học","price":60000,"art":"cover-chemistry"}},
{"id":"slide","kind":"market","name":"Quỳnh Trâm","content":{"title":"Slide Marketing căn bản","title_en":"Marketing Basics Slides","body":"Liên hệ người đăng trong phần trò chuyện để thử luồng nhắn tin.","body_en":"Open a conversation with the seller to try the messaging feature.","category":"Marketing","price":40000,"art":"cover-desk"}},
{"id":"writing-kit","kind":"market","name":"Đức Anh","content":{"title":"Bộ bài luyện IELTS Writing","title_en":"IELTS Writing Practice Pack","body":"Liên hệ người đăng trong phần trò chuyện để thử luồng nhắn tin.","body_en":"Open a conversation with the seller to try the messaging feature.","category":"IELTS","price":90000,"art":"cover-writing"}},
{"id":"listen","kind":"market","name":"StudyHub Pororo","content":{"title":"IELTS Listening Practice","title_en":"IELTS Listening Practice","body":"Khi đọc câu hỏi, xác định loại từ cần điền và giới hạn số từ. Sau mỗi bài, chia lỗi theo nhóm: nghe sai âm, bỏ qua từ khóa hoặc viết sai chính tả.","body_en":"As you read each question, identify the part of speech you need and check the word limit. After each exercise, group your mistakes by cause: mishearing a sound, missing a keyword, or misspelling a word.","category":"Tiếng Anh","price":120000,"art":"english"}},
{"id":"exam","kind":"market","name":"StudyHub Pororo","content":{"title":"Bộ ôn thi Đại học","title_en":"University Entrance Exam Study Pack","body":"Lập bảng gồm ba cột: chuyên đề, mức độ tự tin và lịch ôn lại. Mỗi tuần chọn hai chuyên đề còn yếu và làm một đề có bấm thời gian.","body_en":"Make a table with three columns: topic, confidence level, and next review date. Each week, choose two topics you find difficult and take one timed practice test.","category":"Kỹ năng học tập","price":80000,"art":"study"}},
{"id":"combo","kind":"market","name":"StudyHub Pororo","content":{"title":"Combo Toán 12","title_en":"Grade 12 Mathematics Bundle","body":"Đề cương gồm đạo hàm, tích phân, tọa độ không gian và xác suất. Bài tập mẫu: tìm các khoảng đơn điệu của f(x) = x³ − 3x.","body_en":"The outline covers derivatives, integrals, three-dimensional coordinates, and probability. Sample exercise: find where f(x) = x³ − 3x is increasing and decreasing.","category":"Toán học","price":150000,"art":"math"}}]
$seed$::jsonb) with ordinality as initial(e,ordinal);

notify pgrst,'reload schema';
commit;
