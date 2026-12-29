begin;

create table pororo_private.learning (
  id text primary key check (id ~ '^[a-z0-9-]{1,64}$'),
  kind text not null check (kind in ('course','question','exam','assistant')),
  draft jsonb not null,
  published jsonb,
  revision integer not null default 1,
  published_revision integer,
  position bigint generated always as identity
);
create table pororo_private.learning_history (
  id bigint generated always as identity primary key,
  content_id text not null references pororo_private.learning(id),
  revision integer not null,
  actor uuid,
  action text not null check (action in ('draft','publish','archive','restore')),
  snapshot jsonb not null,
  created_at timestamptz not null default now()
);
create index learning_history_content on pororo_private.learning_history(content_id, id desc);
create table pororo_private.course_completion (
  user_id uuid not null references auth.users(id) on delete cascade,
  course_id text not null references pororo_private.learning(id),
  lesson_id text not null,
  primary key (user_id,course_id,lesson_id)
);

alter table pororo_private.learning enable row level security;
alter table pororo_private.learning_history enable row level security;
alter table pororo_private.course_completion enable row level security;
revoke all on pororo_private.learning, pororo_private.learning_history, pororo_private.course_completion
  from public, anon, authenticated;

create function pororo_private.learning_text(value jsonb, max_length integer, mandatory boolean)
returns boolean language sql immutable set search_path = ''
as $$
  select coalesce(jsonb_typeof(value) = 'object'
    and jsonb_typeof(value->'vi') = 'string' and jsonb_typeof(value->'en') = 'string'
    and char_length(value->>'vi') <= max_length and char_length(value->>'en') <= max_length
    and (not mandatory or (btrim(value->>'vi') <> '' and btrim(value->>'en') <> '')),false)
$$;

create function pororo_private.learning_array(value jsonb, minimum integer, maximum integer)
returns boolean language sql immutable set search_path = ''
as $$
  select case when jsonb_typeof(value)='array' then jsonb_array_length(value) between minimum and maximum
    else false end
$$;

create function pororo_private.learning_rows(value jsonb, minimum integer, maximum integer)
returns boolean language plpgsql immutable set search_path = ''
as $$
begin
  if not pororo_private.learning_array(value,minimum,maximum) then return false; end if;
  return (select count(distinct item->>'id') = count(*) and
    count(*) filter (where item->>'id' ~ '^[a-z0-9-]{1,64}$') = count(*)
    from jsonb_array_elements(value) as item);
end
$$;

create function pororo_private.validate_learning(kind text, item jsonb, publishing boolean)
returns void language plpgsql stable set search_path = ''
as $$
declare
  chapter jsonb;
  lesson jsonb;
  entry jsonb;
  min_published integer := case when publishing then 1 else 0 end;
begin
  if jsonb_typeof(item) is distinct from 'object' or octet_length(item::text) > 524288 then
    raise exception using errcode='22023', message='PORORO_INVALID_LEARNING';
  end if;
  if kind='course' and pororo_private.learning_text(item->'title',120,publishing)
    and pororo_private.learning_text(item->'description',600,publishing)
    and item->>'access' in ('all','members')
    and item->>'level' in ('Cơ bản','Trung bình','Nâng cao')
    and pororo_private.learning_rows(item->'chapters',min_published,24) then
    for chapter in select * from jsonb_array_elements(item->'chapters') loop
      if not pororo_private.learning_text(chapter->'title',120,publishing)
        or not pororo_private.learning_rows(chapter->'lessons',min_published,40) then
        raise exception using errcode='22023', message='PORORO_INVALID_LEARNING';
      end if;
      for lesson in select * from jsonb_array_elements(chapter->'lessons') loop
        if not pororo_private.learning_text(lesson->'title',120,publishing)
          or not pororo_private.learning_text(lesson->'body',12000,publishing and coalesce(lesson->>'video','')='')
          or coalesce(lesson->>'minutes','') !~ '^[1-9][0-9]{0,2}$'
          or jsonb_typeof(lesson->'preview') is distinct from 'boolean'
          or coalesce(lesson->>'resource','') !~ '^([a-z0-9-]{1,64})?$'
          or char_length(coalesce(lesson->>'video','')) > 700
          or coalesce(lesson->>'video','') !~ '^(|https://www\.youtube-nocookie\.com/embed/[a-zA-Z0-9_-]{11}|https://[a-zA-Z0-9.-]+(/[A-Za-z0-9@%_~+./-]+)?\.mp4([?][^[:space:]<>"]+)?)$' then
          raise exception using errcode='22023', message='PORORO_INVALID_LEARNING';
        end if;
      end loop;
    end loop;
    if (select count(*) <> count(distinct part->>'id') from jsonb_array_elements(item->'chapters') ch
      cross join lateral jsonb_array_elements(ch->'lessons') part) then
      raise exception using errcode='22023', message='PORORO_INVALID_LEARNING';
    end if;
    return;
  elsif kind='question' and pororo_private.learning_text(item->'prompt',1200,publishing)
    and pororo_private.learning_text(item->'explanation',2000,publishing)
    and coalesce(item->>'subject','') in ('IELTS','Toán học','Tổng hợp')
    and pororo_private.learning_array(item->'options',2,6)
    and coalesce(item->>'answer','') ~ '^[0-5]$' then
    if (item->>'answer')::integer >= jsonb_array_length(item->'options')
      or exists (select 1 from jsonb_array_elements(item->'options') AS a
        where not pororo_private.learning_text(a,400,publishing)) then
      raise exception using errcode='22023', message='PORORO_INVALID_LEARNING';
    end if;
    return;
  elsif kind='exam' and pororo_private.learning_text(item->'title',120,publishing)
    and pororo_private.learning_text(item->'passage',16000,false)
    and item->>'subject' in ('IELTS','Toán học','Tổng hợp')
    and item->>'skill' in ('','Reading','Listening','Writing','Speaking')
    and item->>'level' in ('Cơ bản','Trung bình','Nâng cao')
    and coalesce(item->>'minutes','') ~ '^[1-9][0-9]{0,2}$'
    and not (item ? 'items') and pororo_private.learning_array(item->'questions',min_published,100) then
    if (select count(*) <> count(distinct question) from jsonb_array_elements_text(item->'questions') question)
      or exists (select 1 from jsonb_array_elements_text(item->'questions') q
        left join pororo_private.learning l on l.id=q and l.kind='question'
        where l.id is null or (publishing and l.published is null)) then
      raise exception using errcode='22023', message='PORORO_QUESTION_UNAVAILABLE';
    end if;
    return;
  elsif kind='assistant' and pororo_private.learning_text(item->'greeting',300,publishing)
    and pororo_private.learning_text(item->'intro',800,publishing)
    and pororo_private.learning_text(item->'fallback',1500,publishing)
    and pororo_private.learning_rows(item->'suggestions',min_published,20) then
    for entry in select * from jsonb_array_elements(item->'suggestions') loop
      if not pororo_private.learning_text(entry->'prompt',220,publishing)
        or not pororo_private.learning_text(entry->'answer',2800,publishing)
        or coalesce(entry->>'resource','') !~ '^([a-z0-9-]{1,64})?$'
        or coalesce(entry->>'destination','') not in ('','quiz','library') then
        raise exception using errcode='22023', message='PORORO_INVALID_LEARNING';
      end if;
    end loop;
    return;
  end if;
  raise exception using errcode='22023', message='PORORO_INVALID_LEARNING';
end
$$;

create function pororo_private.learning_course_public(item jsonb)
returns jsonb language sql stable set search_path = ''
as $$
  select jsonb_set(item,'{chapters}',coalesce(jsonb_agg(
    jsonb_set(chapter,'{lessons}',coalesce((
      select jsonb_agg(case when item->>'access'='members' and auth.uid() is null
        and not coalesce((lesson->>'preview')::boolean,false)
        then (lesson - array['body','video','resource']) || jsonb_build_object('locked',true)
        else lesson end order by step)
      from jsonb_array_elements(chapter->'lessons') with ordinality as le(lesson,step)
    ),'[]'::jsonb)) order by ordinal
  ),'[]'::jsonb))
  from jsonb_array_elements(item->'chapters') with ordinality as ch(chapter,ordinal)
$$;

create function public.pororo_public_learning()
returns jsonb language sql stable security definer set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object('id',l.id,'kind',l.kind,'revision',l.published_revision,'content',
    case l.kind when 'course' then pororo_private.learning_course_public(l.published)
    when 'exam' then (l.published - array['items','questions']) || jsonb_build_object('items',
      (select jsonb_agg(q - array['answer','explanation'] order by ordinal)
        from jsonb_array_elements(l.published->'items') with ordinality as e(q,ordinal)))
    else l.published end) order by l.position),'[]'::jsonb)
  from pororo_private.learning l where l.kind <> 'question' and l.published is not null
$$;

create function public.pororo_admin_learning()
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
begin
  perform pororo_private.require_role(array['admin','editor']);
  return coalesce((select jsonb_agg(
    jsonb_build_object('id',l.id,'kind',l.kind,'revision',l.revision,'draft',l.draft,
      'published',l.published - 'items','history',(select coalesce(jsonb_agg(to_jsonb(h) order by h.id desc),'[]'::jsonb)
        from (select id,action,created_at from pororo_private.learning_history where content_id=l.id order by id desc limit 10) h))
    order by l.position) from pororo_private.learning l),'[]'::jsonb);
end
$$;

create function public.pororo_save_learning(entry_id text, entry_kind text, expected_revision integer,
  change_kind text, content jsonb default null, history_id bigint default null)
returns text language plpgsql security definer set search_path = ''
as $$
declare
  saved pororo_private.learning%rowtype;
  next_draft jsonb;
  next_public jsonb;
  next_version integer;
begin
  perform pororo_private.require_role(case when change_kind in ('publish','archive') then array['admin'] else array['admin','editor'] end);
  if change_kind is null or change_kind not in ('draft','publish','archive','restore')
    or entry_kind is null or entry_kind not in ('course','question','exam','assistant') then
    raise exception using errcode='22023', message='PORORO_INVALID_LEARNING';
  end if;
  if entry_id is null then
    if change_kind <> 'draft' or entry_kind='assistant' then
      raise exception using errcode='22023', message='PORORO_INVALID_LEARNING';
    end if;
    perform pororo_private.validate_learning(entry_kind,content,false);
    entry_id := gen_random_uuid()::text;
    next_draft := content;
    next_version := 1;
    insert into pororo_private.learning(id,kind,draft) values(entry_id,entry_kind,content);
  else
    select * into saved from pororo_private.learning l where l.id=entry_id for update;
    if not found or saved.kind is distinct from entry_kind or expected_revision is distinct from saved.revision then
      raise exception using errcode='40001', message='PORORO_CATALOG_STALE';
    end if;
    next_draft := case when change_kind='draft' then content else saved.draft end;
    if change_kind='restore' then
      select h.snapshot - 'items' into next_draft from pororo_private.learning_history h where h.content_id=entry_id and h.id=history_id;
      if not found then raise exception using errcode='22023', message='PORORO_INVALID_LEARNING'; end if;
    end if;
    perform pororo_private.validate_learning(entry_kind,next_draft,change_kind='publish');
    next_public := next_draft;
    if entry_kind='exam' and change_kind='publish' then
      next_public := next_draft || jsonb_build_object('items',(
        select jsonb_agg(l.published order by ordinal) from jsonb_array_elements_text(next_draft->'questions') with ordinality as q(id,ordinal)
        join pororo_private.learning l on l.id=q.id and l.kind='question' and l.published is not null
      ));
      if not pororo_private.learning_array(next_public->'items',jsonb_array_length(next_draft->'questions'),jsonb_array_length(next_draft->'questions')) then
        raise exception using errcode='22023', message='PORORO_QUESTION_UNAVAILABLE';
      end if;
    end if;
    next_version := saved.revision+1;
    update pororo_private.learning set draft=next_draft,revision=next_version,
      published=case change_kind when 'publish' then next_public when 'archive' then null else saved.published end,
      published_revision=case change_kind when 'publish' then next_version when 'archive' then null else saved.published_revision end
      where id=entry_id;
  end if;
  insert into pororo_private.learning_history(content_id,revision,actor,action,snapshot)
    values(entry_id,next_version,auth.uid(),change_kind,case when change_kind='publish' then next_public else next_draft end);
  return entry_id;
end
$$;

create function public.pororo_grade_exam(exam_id text, exam_revision integer, answers jsonb)
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
declare
  questions jsonb;
  review jsonb;
  points integer;
begin
  select h.snapshot->'items' into questions from pororo_private.learning_history h
    join pororo_private.learning l on l.id=h.content_id and l.kind='exam'
    where h.content_id=exam_id and h.revision=exam_revision and h.action='publish';
  if questions is null or not pororo_private.learning_array(answers,0,100)
    or jsonb_array_length(answers) > jsonb_array_length(questions) then
    raise exception using errcode='22023', message='PORORO_INVALID_ATTEMPT';
  end if;
  select coalesce(sum(case when answers->((ordinal-1)::integer)=question->'answer' then 1 else 0 end),0),
    jsonb_agg(jsonb_build_object('correct',(question->>'answer')::integer,'why',question->'explanation') order by ordinal)
    into points,review from jsonb_array_elements(questions) with ordinality as q(question,ordinal);
  return jsonb_build_object('score',points,'total',jsonb_array_length(questions),'review',review);
end
$$;

create function public.pororo_course_progress(course_id text, lesson_id text default null)
returns jsonb language plpgsql security definer set search_path = ''
as $$
begin
  if auth.uid() is null then raise exception using errcode='42501', message='PORORO_FORBIDDEN'; end if;
  if lesson_id is not null then
    if not exists (select 1 from pororo_private.learning l
      cross join lateral jsonb_array_elements(l.published->'chapters') c
      cross join lateral jsonb_array_elements(c->'lessons') le
      where l.id=course_id and l.kind='course' and le->>'id'=lesson_id) then
      raise exception using errcode='22023', message='PORORO_INVALID_LEARNING';
    end if;
    insert into pororo_private.course_completion values(auth.uid(),course_id,lesson_id) on conflict do nothing;
  end if;
  return coalesce((select jsonb_agg(c.lesson_id) from pororo_private.course_completion c
    where c.user_id=auth.uid() and c.course_id=pororo_course_progress.course_id),'[]'::jsonb);
end
$$;

revoke execute on function pororo_private.learning_text(jsonb,integer,boolean), pororo_private.learning_array(jsonb,integer,integer),
  pororo_private.learning_rows(jsonb,integer,integer), pororo_private.validate_learning(text,jsonb,boolean),
  pororo_private.learning_course_public(jsonb) from public, anon, authenticated;
revoke execute on function public.pororo_public_learning(), public.pororo_admin_learning(),
  public.pororo_save_learning(text,text,integer,text,jsonb,bigint), public.pororo_grade_exam(text,integer,jsonb),
  public.pororo_course_progress(text,text) from public, anon, authenticated;
grant execute on function public.pororo_public_learning(), public.pororo_grade_exam(text,integer,jsonb) to anon, authenticated;
grant execute on function public.pororo_admin_learning(), public.pororo_save_learning(text,text,integer,text,jsonb,bigint),
  public.pororo_course_progress(text,text) to authenticated;

insert into pororo_private.learning(id,kind,draft,published,published_revision)
select e->>'id',e->>'kind',e->'content',e->'content',1
from jsonb_array_elements($seed$
[{"id":"ielts-foundation","kind":"course","content":{"title":{"vi":"IELTS Foundation","en":"IELTS Foundation"},"description":{"vi":"Bắt đầu hành trình IELTS với bài học nền tảng cho cả bốn kỹ năng.","en":"Build a foundation in all four IELTS skills."},"chapters":[{"id":"chapter-1","title":{"vi":"Nền tảng IELTS","en":"IELTS Basics"},"lessons":[{"id":"lesson-1","title":{"vi":"Giới thiệu về IELTS","en":"Introduction to IELTS"},"body":{"vi":"IELTS có bốn kỹ năng: Listening, Reading, Writing và Speaking. Hãy bắt đầu bằng việc chọn Academic hay General Training, làm một đề chẩn đoán và ghi lại kỹ năng cần cải thiện.","en":"IELTS assesses four skills: Listening, Reading, Writing, and Speaking. Start by choosing Academic or General Training. Take a diagnostic test and note which skills you need to improve."},"minutes":12,"preview":true,"video":"","resource":"writing-outline"},{"id":"lesson-2","title":{"vi":"Listening Part 1 – Cơ bản","en":"Listening Part 1 – The Basics"},"body":{"vi":"Đọc yêu cầu số từ trước, đoán loại từ cần điền và chú ý cách đánh vần tên riêng.","en":"Check the word limit first, predict what type of word is needed, and listen carefully for the spelling of names."},"minutes":20,"preview":false,"video":"","resource":"writing-outline"},{"id":"lesson-3","title":{"vi":"Reading Skills","en":"Reading Skills"},"body":{"vi":"Đọc lướt để hiểu ý chính. Khi tìm chi tiết, dò từ đồng nghĩa trong câu hỏi và đoạn văn.","en":"Skim to get the main idea. When looking for specific information, look for words with similar meanings in the question and the passage."},"minutes":18,"preview":false,"video":"","resource":"writing-outline"},{"id":"lesson-4","title":{"vi":"Writing Task 1","en":"Writing Task 1"},"body":{"vi":"Nêu xu hướng chính trước khi mô tả số liệu. Dùng các mốc rõ ràng để so sánh.","en":"Identify the main trends before describing the figures. Make comparisons using specific figures or points in time."},"minutes":20,"preview":false,"video":"","resource":"writing-outline"},{"id":"lesson-5","title":{"vi":"Speaking Part 1","en":"Speaking Part 1"},"body":{"vi":"Trả lời trực tiếp, sau đó thêm một lý do hoặc ví dụ ngắn.","en":"Answer directly, then add a brief reason or example."},"minutes":15,"preview":false,"video":"","resource":"writing-outline"}]},{"id":"chapter-2","title":{"vi":"Luyện kỹ năng","en":"Skill Practice"},"lessons":[{"id":"lesson-6","title":{"vi":"Listening Part 2","en":"Listening Part 2"},"body":{"vi":"Với đề dạng bản đồ, tìm điểm xuất phát và các hướng trước khi nghe.","en":"For map questions, locate the starting point and orient yourself before listening."},"minutes":18,"preview":true,"video":"","resource":"writing-outline"},{"id":"lesson-7","title":{"vi":"True, False, Not Given","en":"True, False, Not Given"},"body":{"vi":"So sánh thông tin được nêu với câu hỏi. Chọn Not Given khi đoạn văn thiếu bằng chứng để kết luận.","en":"Compare the information in the passage with the statement. Choose Not Given if the passage does not provide enough evidence to decide."},"minutes":18,"preview":false,"video":"","resource":"writing-outline"},{"id":"lesson-8","title":{"vi":"Writing Task 2","en":"Writing Task 2"},"body":{"vi":"Lập dàn ý với quan điểm và hai luận điểm. Mỗi thân bài cần có ví dụ hỗ trợ.","en":"Outline your position and two supporting points. Include an example to support each body paragraph."},"minutes":22,"preview":false,"video":"","resource":"writing-outline"},{"id":"lesson-9","title":{"vi":"Speaking Part 2","en":"Speaking Part 2"},"body":{"vi":"Dùng một phút chuẩn bị để ghi từ khóa theo trình tự kể chuyện.","en":"Use the one-minute preparation time to jot down keywords in the order you plan to tell your story."},"minutes":15,"preview":false,"video":"","resource":"writing-outline"}]},{"id":"chapter-3","title":{"vi":"Ôn tập","en":"Revision"},"lessons":[{"id":"lesson-10","title":{"vi":"Ôn tập từ vựng","en":"Vocabulary Review"},"body":{"vi":"Học từ trong câu hoàn chỉnh và luyện lại theo chủ đề.","en":"Learn words in complete sentences and review them by topic."},"minutes":15,"preview":true,"video":"","resource":"writing-outline"},{"id":"lesson-11","title":{"vi":"Thi thử theo thời gian","en":"Timed Practice Test"},"body":{"vi":"Đặt thời gian làm bài và đánh dấu những câu cần quay lại.","en":"Set a time limit and flag any questions you need to revisit."},"minutes":20,"preview":false,"video":"","resource":"writing-outline"},{"id":"lesson-12","title":{"vi":"Lập kế hoạch ôn tập","en":"Make a Revision Plan"},"body":{"vi":"Chọn một mục tiêu cho mỗi tuần và theo dõi các lỗi lặp lại.","en":"Set one goal each week and track any mistakes you make repeatedly."},"minutes":12,"preview":false,"video":"","resource":"writing-outline"}]}],"access":"all","level":"Cơ bản"}},
{"id":"question-1","kind":"question","content":{"subject":"IELTS","prompt":{"vi":"What is the main idea of the passage?","en":"What is the main idea of the passage?"},"options":[{"vi":"The benefits of renewable energy","en":"The benefits of renewable energy"},{"vi":"The history of solar power","en":"The history of solar power"},{"vi":"The cost of green energy","en":"The cost of green energy"},{"vi":"The causes of climate change","en":"The causes of climate change"}],"answer":0,"explanation":{"vi":"The passage describes advantages of renewable energy, including fewer emissions.","en":"The passage describes advantages of renewable energy, including fewer emissions."}}},
{"id":"question-2","kind":"question","content":{"subject":"IELTS","prompt":{"vi":"Which source is mentioned?","en":"Which source is mentioned?"},"options":[{"vi":"Coal","en":"Coal"},{"vi":"Natural gas","en":"Natural gas"},{"vi":"Sunlight","en":"Sunlight"},{"vi":"Petrol","en":"Petrol"}],"answer":2,"explanation":{"vi":"The first sentence lists sunlight and wind.","en":"The first sentence lists sunlight and wind."}}},
{"id":"ielts-reading-1","kind":"exam","content":{"title":{"vi":"IELTS Reading · Cơ bản","en":"IELTS Reading · Beginner"},"subject":"IELTS","skill":"Reading","level":"Cơ bản","minutes":15,"questions":["question-1","question-2"],"passage":{"vi":"Renewable energy comes from sources that are naturally replenished, such as sunlight and wind. By using these sources, electricity producers can reduce emissions from burning fossil fuels. Renewable sources also make it possible to generate electricity in remote regions.","en":"Renewable energy comes from sources that are naturally replenished, such as sunlight and wind. By using these sources, electricity producers can reduce emissions from burning fossil fuels. Renewable sources also make it possible to generate electricity in remote regions."}}},
{"id":"question-3","kind":"question","content":{"subject":"IELTS","prompt":{"vi":"Where can renewables make electricity possible?","en":"Where can renewables make electricity possible?"},"options":[{"vi":"Only in cities","en":"Only in cities"},{"vi":"In remote regions","en":"In remote regions"},{"vi":"Only at night","en":"Only at night"},{"vi":"Only at sea","en":"Only at sea"}],"answer":1,"explanation":{"vi":"The final sentence refers to remote regions.","en":"The final sentence refers to remote regions."}}},
{"id":"ielts-reading-2","kind":"exam","content":{"title":{"vi":"IELTS Reading · Trung bình","en":"IELTS Reading · Intermediate"},"subject":"IELTS","skill":"Reading","level":"Trung bình","minutes":15,"questions":["question-1","question-2","question-3"],"passage":{"vi":"Renewable energy comes from sources that are naturally replenished, such as sunlight and wind. By using these sources, electricity producers can reduce emissions from burning fossil fuels. Renewable sources also make it possible to generate electricity in remote regions.","en":"Renewable energy comes from sources that are naturally replenished, such as sunlight and wind. By using these sources, electricity producers can reduce emissions from burning fossil fuels. Renewable sources also make it possible to generate electricity in remote regions."}}},
{"id":"question-4","kind":"question","content":{"subject":"IELTS","prompt":{"vi":"In the passage, what does “replenished” mean?","en":"In the passage, what does “replenished” mean?"},"options":[{"vi":"Replaced naturally","en":"Replaced naturally"},{"vi":"Imported from abroad","en":"Imported from abroad"},{"vi":"Burned for fuel","en":"Burned for fuel"},{"vi":"Measured precisely","en":"Measured precisely"}],"answer":0,"explanation":{"vi":"Examples such as wind and sunlight show that the sources naturally renew.","en":"Examples such as wind and sunlight show that the sources naturally renew."}}},
{"id":"ielts-reading-3","kind":"exam","content":{"title":{"vi":"IELTS Reading · Nâng cao","en":"IELTS Reading · Advanced"},"subject":"IELTS","skill":"Reading","level":"Nâng cao","minutes":15,"questions":["question-1","question-2","question-3","question-4"],"passage":{"vi":"Renewable energy comes from sources that are naturally replenished, such as sunlight and wind. By using these sources, electricity producers can reduce emissions from burning fossil fuels. Renewable sources also make it possible to generate electricity in remote regions.","en":"Renewable energy comes from sources that are naturally replenished, such as sunlight and wind. By using these sources, electricity producers can reduce emissions from burning fossil fuels. Renewable sources also make it possible to generate electricity in remote regions."}}},
{"id":"question-5","kind":"question","content":{"subject":"Toán học","prompt":{"vi":"Đạo hàm của f(x) = x² − 4x + 3 là gì?","en":"What is the derivative of f(x) = x² − 4x + 3?"},"options":[{"vi":"2x − 4","en":"2x − 4"},{"vi":"x − 4","en":"x − 4"},{"vi":"2x + 3","en":"2x + 3"}],"answer":0,"explanation":{"vi":"Đạo hàm của x² là 2x, của −4x là −4 và của hằng số là 0.","en":"The derivative of x² is 2x, the derivative of −4x is −4, and the derivative of a constant is 0."}}},
{"id":"question-6","kind":"question","content":{"subject":"Toán học","prompt":{"vi":"Nếu đáy tam giác dài 8 cm và chiều cao 5 cm, diện tích là bao nhiêu?","en":"What is the area of a triangle with a base of 8 cm and a height of 5 cm?"},"options":[{"vi":"40 cm²","en":"40 cm²"},{"vi":"20 cm²","en":"20 cm²"},{"vi":"13 cm²","en":"13 cm²"}],"answer":1,"explanation":{"vi":"S = 8 × 5 ÷ 2 = 20 cm².","en":"S = 8 × 5 ÷ 2 = 20 cm²."}}},
{"id":"math-1","kind":"exam","content":{"title":{"vi":"Toán học · Cơ bản","en":"Mathematics · Beginner"},"subject":"Toán học","skill":"","level":"Cơ bản","minutes":15,"questions":["question-5","question-6"],"passage":{"vi":"","en":""}}},
{"id":"question-7","kind":"question","content":{"subject":"Toán học","prompt":{"vi":"Biết f′(x) = 3x² − 12. Hàm số nghịch biến trên khoảng nào?","en":"Given f′(x) = 3x² − 12, on which interval is f decreasing?"},"options":[{"vi":"(−2; 2)","en":"(−2; 2)"},{"vi":"(2; +∞)","en":"(2; +∞)"},{"vi":"(−∞; −2)","en":"(−∞; −2)"}],"answer":0,"explanation":{"vi":"Giải bất phương trình 3x² − 12 < 0, ta được −2 < x < 2.","en":"Solving 3x² − 12 < 0 gives −2 < x < 2."}}},
{"id":"math-2","kind":"exam","content":{"title":{"vi":"Toán học · Trung bình","en":"Mathematics · Intermediate"},"subject":"Toán học","skill":"","level":"Trung bình","minutes":15,"questions":["question-5","question-6","question-7"],"passage":{"vi":"","en":""}}},
{"id":"math-3","kind":"exam","content":{"title":{"vi":"Toán học · Nâng cao","en":"Mathematics · Advanced"},"subject":"Toán học","skill":"","level":"Nâng cao","minutes":15,"questions":["question-5","question-6","question-7"],"passage":{"vi":"","en":""}}},
{"id":"mixed-1","kind":"exam","content":{"title":{"vi":"Tổng hợp · Cơ bản","en":"Mixed subjects · Beginner"},"subject":"Tổng hợp","skill":"","level":"Cơ bản","minutes":15,"questions":["question-5","question-6"],"passage":{"vi":"","en":""}}},
{"id":"question-8","kind":"question","content":{"subject":"Tổng hợp","prompt":{"vi":"Khi bài IELTS Writing yêu cầu nêu quan điểm, đoạn mở bài cần làm gì?","en":"What should the introduction do in an IELTS Writing opinion essay?"},"options":[{"vi":"Liệt kê toàn bộ ví dụ","en":"List all the examples"},{"vi":"Chỉ chép lại đề","en":"Simply copy the prompt"},{"vi":"Giới thiệu chủ đề và nêu quan điểm","en":"Introduce the topic and state your position"}],"answer":2,"explanation":{"vi":"Mở bài có thể diễn đạt lại đề và trình bày quan điểm rõ ràng để định hướng bài viết.","en":"The introduction can paraphrase the prompt and state a clear position to guide the essay."}}},
{"id":"mixed-2","kind":"exam","content":{"title":{"vi":"Tổng hợp · Trung bình","en":"Mixed subjects · Intermediate"},"subject":"Tổng hợp","skill":"","level":"Trung bình","minutes":15,"questions":["question-5","question-6","question-8"],"passage":{"vi":"","en":""}}},
{"id":"mixed-3","kind":"exam","content":{"title":{"vi":"Tổng hợp · Nâng cao","en":"Mixed subjects · Advanced"},"subject":"Tổng hợp","skill":"","level":"Nâng cao","minutes":15,"questions":["question-5","question-6","question-8","question-7"],"passage":{"vi":"","en":""}}},
{"id":"pororo-assistant","kind":"assistant","content":{"greeting":{"vi":"Xin chào! Mình là Pororo.","en":"Hi! I’m Pororo."},"intro":{"vi":"Hãy chọn một gợi ý hoặc nhập câu hỏi để thử trợ lý học tập.","en":"Choose a suggestion or enter a question to try the study assistant."},"fallback":{"vi":"Mình có các gợi ý mẫu về IELTS, công thức Toán và phương pháp học. Bạn có thể chọn một câu hỏi nhanh hoặc tìm tài liệu theo chủ đề.","en":"I have sample responses on IELTS, maths formulas, and study techniques. Choose a suggested question or browse resources by subject."},"suggestions":[{"id":"prompt-1","prompt":{"vi":"Giải thích ngữ pháp IELTS","en":"Explain IELTS grammar"},"answer":{"vi":"Khi viết IELTS, dùng hiện tại đơn để diễn đạt nhận định chung. Ví dụ: “Public transport reduces traffic.” Nếu muốn nhấn mạnh quá trình đang diễn ra, dùng hiện tại tiếp diễn.","en":"In IELTS Writing, use the present simple for general statements. For example: “Public transport reduces traffic.” Use the present continuous to emphasise an activity in progress."},"destination":"","resource":""},{"id":"prompt-2","prompt":{"vi":"Tạo đề Reading IELTS","en":"Try an IELTS Reading test"},"answer":{"vi":"Bạn có thể bắt đầu với đề Reading mẫu chủ đề năng lượng tái tạo.","en":"Start with the sample Reading test on renewable energy."},"destination":"quiz","resource":""},{"id":"prompt-3","prompt":{"vi":"Gợi ý tài liệu ôn thi","en":"Suggest exam preparation resources"},"answer":{"vi":"Bạn có thể đọc một bài mẫu Writing Task 2, sau đó ghi lại cách lập luận và luyện viết theo đề khác.","en":"Read a sample IELTS Writing Task 2 essay, note how it develops its argument, and then practise writing on a different prompt."},"destination":"library","resource":""},{"id":"prompt-4","prompt":{"vi":"Cách học hiệu quả","en":"How can I study more effectively?"},"answer":{"vi":"Chia buổi học thành các phiên ngắn. Sau mỗi phiên, tự kể lại nội dung mà không nhìn tài liệu và đánh dấu phần còn vướng.","en":"Break your study time into short sessions. After each session, explain what you learnt without looking at your notes and flag anything you still find difficult."},"destination":"","resource":""},{"id":"prompt-5","prompt":{"vi":"Dịch đoạn văn này","en":"Translate this passage"},"answer":{"vi":"Hãy gửi đoạn cần dịch để chuẩn bị câu hỏi. Bản demo có ví dụ “Learning takes practice” nghĩa là “Việc học cần luyện tập”.","en":"Here is a sample translation. “Learning takes practice” translates into Vietnamese as “Việc học cần luyện tập.”"},"destination":"","resource":""},{"id":"prompt-6","prompt":{"vi":"Viết đoạn văn mẫu","en":"Write a sample paragraph"},"answer":{"vi":"Ví dụ: Public transport benefits cities in two ways. It reduces the number of private cars on the road and makes daily travel more affordable for commuters.","en":"Example: Public transport benefits cities in two ways. It reduces the number of private cars on the road and makes daily travel more affordable for commuters."},"destination":"","resource":""}]}}]
$seed$::jsonb) e;

update pororo_private.learning l set published=l.draft || jsonb_build_object('items',(
  select jsonb_agg(q.published order by ordinal)
  from jsonb_array_elements_text(l.draft->'questions') with ordinality as item(id,ordinal)
  join pororo_private.learning q on q.id=item.id
)) where l.kind='exam';
insert into pororo_private.learning_history(content_id,revision,action,snapshot)
select id,1,'publish',published from pororo_private.learning;

notify pgrst, 'reload schema';
commit;
