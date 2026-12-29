begin;

create table pororo_private.catalog (
  id text primary key check (id ~ '^[a-z0-9-]{1,64}$'),
  draft jsonb not null,
  published jsonb,
  revision integer not null default 1,
  position bigint generated always as identity
);

create table pororo_private.catalog_history (
  id bigint generated always as identity primary key,
  resource_id text not null references pororo_private.catalog(id),
  actor uuid not null,
  kind text not null check (kind in ('draft','publish','archive','restore')),
  snapshot jsonb not null,
  created_at timestamptz not null default now()
);
create index catalog_history_resource on pororo_private.catalog_history(resource_id, id desc);

create table pororo_private.home_resources (
  singleton boolean primary key default true check (singleton),
  resources text[] not null default array['ielts','marketing','math'],
  revision integer not null default 1
);
insert into pororo_private.home_resources default values;

alter table pororo_private.catalog enable row level security;
alter table pororo_private.catalog_history enable row level security;
alter table pororo_private.home_resources enable row level security;
revoke all on pororo_private.catalog, pororo_private.catalog_history, pororo_private.home_resources from public, anon, authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('pororo-resources','pororo-resources',false,10485760,array['application/pdf','text/plain']);

create function pororo_private.valid_attachment(path text)
returns boolean language sql immutable set search_path = ''
as $$ select path ~ '^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}\.(pdf|txt)$'; $$;

create function public.pororo_catalog_can_upload(object_name text)
returns boolean language sql stable security definer set search_path = ''
as $$
  select auth.uid() is not null and pororo_private.actor_role() in ('admin','editor')
    and pororo_private.valid_attachment(object_name);
$$;

create function public.pororo_catalog_can_download(object_name text)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from pororo_private.catalog c
    where (c.published->>'attachment' = object_name
      and (c.published->>'downloads' = 'all' or auth.uid() is not null))
      or (c.draft->>'attachment' = object_name and auth.uid() is not null
        and pororo_private.actor_role() in ('admin','editor'))
  );
$$;

create policy pororo_catalog_upload on storage.objects for insert to authenticated
with check (bucket_id = 'pororo-resources' and public.pororo_catalog_can_upload(name));

create policy pororo_catalog_download on storage.objects for select to anon, authenticated
using (bucket_id = 'pororo-resources' and public.pororo_catalog_can_download(name));

create function pororo_private.validate_resource(content jsonb, publishing boolean)
returns void language plpgsql stable set search_path = ''
as $$
declare
  locale text;
  attachment text := content->>'attachment';
begin
  if jsonb_typeof(content) is distinct from 'object'
    or content - array['vi','en','subject','art','format','attachment','downloads'] <> '{}'::jsonb
    or coalesce(content->>'subject','') not in ('IELTS','Toán học','Ngoại ngữ','Kinh tế','Marketing','Khoa học','Khác','Tiếng Anh','Kỹ năng học tập')
    or coalesce(content->>'art','') not in ('cover-writing','cover-marketing','cover-math','cover-economics','cover-grammar','cover-english','cover-desk','cover-chemistry','english','marketing','math','study')
    or coalesce(content->>'format','') not in ('PDF','DOCX','PPTX','XLSX','TXT')
    or coalesce(content->>'downloads','') not in ('all','members')
    or (attachment is not null and (not pororo_private.valid_attachment(attachment)
      or upper(right(attachment,3)) is distinct from content->>'format'
      or not exists (select 1 from storage.objects where bucket_id = 'pororo-resources' and name = attachment))) then
    raise exception using errcode = '22023', message = 'PORORO_INVALID_RESOURCE';
  end if;
  foreach locale in array array['vi','en'] loop
    if jsonb_typeof(content->locale) is distinct from 'object'
      or (content->locale) - array['title','description','body'] <> '{}'::jsonb
      or jsonb_typeof(content->locale->'title') is distinct from 'string'
      or jsonb_typeof(content->locale->'description') is distinct from 'string'
      or jsonb_typeof(content->locale->'body') is distinct from 'string'
      or char_length(content->locale->>'title') > 120
      or char_length(content->locale->>'description') > 360
      or char_length(content->locale->>'body') > 12000 then
      raise exception using errcode = '22023', message = 'PORORO_INVALID_RESOURCE';
    end if;
    if publishing and (btrim(content->locale->>'title') = ''
      or btrim(content->locale->>'description') = ''
      or (attachment is null and btrim(content->locale->>'body') = '')) then
      raise exception using errcode = '22023', message = 'PORORO_RESOURCE_INCOMPLETE';
    end if;
  end loop;
end;
$$;

create function public.pororo_public_catalog()
returns jsonb language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'resources', coalesce((select jsonb_agg(
      jsonb_build_object('id', c.id, 'content', c.published) order by c.position
    ) from pororo_private.catalog c where c.published is not null), '[]'::jsonb),
    'featured', h.resources
  ) from pororo_private.home_resources h where h.singleton;
$$;

create function public.pororo_admin_catalog()
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
begin
  perform pororo_private.require_role(array['admin','editor']);
  return jsonb_build_object('resources', coalesce((select jsonb_agg(
    jsonb_build_object('id', c.id, 'revision', c.revision, 'draft', c.draft, 'published', c.published,
      'history', (select coalesce(jsonb_agg(to_jsonb(recent) order by recent.id desc), '[]'::jsonb)
        from (select h.id,h.kind,h.created_at from pororo_private.catalog_history h
          where h.resource_id = c.id order by h.id desc limit 10) recent)) order by c.position
  ) from pororo_private.catalog c), '[]'::jsonb),
  'featured', (select to_jsonb(h) - 'singleton' from pororo_private.home_resources h where h.singleton));
end;
$$;

create function public.pororo_save_resource(resource_id text, expected_revision integer, change_kind text,
  content jsonb default null, history_id bigint default null)
returns text language plpgsql security definer set search_path = ''
as $$
declare
  current_row pororo_private.catalog%rowtype;
  next_content jsonb;
begin
  perform pororo_private.require_role(case when change_kind in ('publish','archive')
    then array['admin'] else array['admin','editor'] end);
  if change_kind is null or change_kind not in ('draft','publish','archive','restore') then
    raise exception using errcode = '22023', message = 'PORORO_INVALID_ACTION';
  end if;
  if resource_id is null then
    if change_kind <> 'draft' then raise exception using errcode = '22023', message = 'PORORO_INVALID_ACTION'; end if;
    perform pororo_private.validate_resource(content,false);
    resource_id := gen_random_uuid()::text;
    insert into pororo_private.catalog (id,draft) values (resource_id,content);
    next_content := content;
  else
    select * into current_row from pororo_private.catalog c where c.id = resource_id for update;
    if not found or expected_revision is distinct from current_row.revision then
      raise exception using errcode = '40001', message = 'PORORO_CATALOG_STALE';
    end if;
    next_content := current_row.draft;
    if change_kind = 'draft' then next_content := content; end if;
    if change_kind = 'restore' then
      select h.snapshot into next_content from pororo_private.catalog_history h
      where h.id = history_id and h.resource_id = current_row.id;
      if not found then raise exception using errcode = '22023', message = 'PORORO_INVALID_RESOURCE'; end if;
    end if;
    perform pororo_private.validate_resource(next_content,change_kind = 'publish');
    update pororo_private.catalog c set draft = next_content, revision = c.revision + 1,
      published = case change_kind when 'publish' then next_content when 'archive' then null else c.published end
    where c.id = resource_id;
  end if;
  insert into pororo_private.catalog_history (resource_id,actor,kind,snapshot)
    values (resource_id,auth.uid(),change_kind,next_content);
  return resource_id;
end;
$$;

create function public.pororo_set_home_resources(expected_revision integer, resource_ids text[])
returns void language plpgsql security definer set search_path = ''
as $$
begin
  perform pororo_private.require_role(array['admin']);
  if resource_ids is null or cardinality(resource_ids) > 3
    or (select count(distinct id) from unnest(resource_ids) as ids(id)) <> cardinality(resource_ids) then
    raise exception using errcode = '22023', message = 'PORORO_INVALID_FEATURED';
  end if;
  perform 1 from pororo_private.catalog c where c.id = any(resource_ids) and c.published is not null
    order by c.id for share;
  if (select count(*) from pororo_private.catalog c where c.id = any(resource_ids) and c.published is not null) <> cardinality(resource_ids) then
    raise exception using errcode = '22023', message = 'PORORO_INVALID_FEATURED';
  end if;
  update pororo_private.home_resources h set resources = resource_ids, revision = h.revision + 1
    where h.singleton and h.revision = expected_revision;
  if not found then raise exception using errcode = '40001', message = 'PORORO_CATALOG_STALE'; end if;
end;
$$;

revoke execute on function pororo_private.valid_attachment(text), pororo_private.validate_resource(jsonb,boolean)
  from public, anon, authenticated;
revoke execute on function public.pororo_catalog_can_upload(text), public.pororo_catalog_can_download(text),
  public.pororo_public_catalog(), public.pororo_admin_catalog(),
  public.pororo_save_resource(text,integer,text,jsonb,bigint), public.pororo_set_home_resources(integer,text[])
  from public, anon, authenticated;
grant execute on function public.pororo_catalog_can_download(text), public.pororo_public_catalog() to anon, authenticated;
grant execute on function public.pororo_catalog_can_upload(text), public.pororo_admin_catalog(),
  public.pororo_save_resource(text,integer,text,jsonb,bigint), public.pororo_set_home_resources(integer,text[]) to authenticated;

-- Move the site's current samples into the editable catalogue, retaining their bookmark IDs.
insert into pororo_private.catalog (id,draft,published)
select item->>'id', item->'content', item->'content'
from jsonb_array_elements($seed$
[{"id":"writing-outline","content":{"vi":{"title":"IELTS Writing Task 2 – Bài mẫu","description":"Bản đọc mẫu · IELTS","body":"Viết một câu nêu quan điểm rồi thêm hai luận điểm để phát triển thành hai đoạn thân bài."},"en":{"title":"IELTS Writing Task 2 – Sample Essay","description":"Sample reading · IELTS","body":"Write one sentence stating your position, then develop two supporting points into separate body paragraphs."},"subject":"IELTS","art":"cover-writing","format":"PDF","attachment":null,"downloads":"all"}},
{"id":"strategy","content":{"vi":{"title":"Digital Marketing Strategy","description":"Bản đọc mẫu · Marketing","body":"Xác định khách hàng, chọn mục tiêu đo được và so sánh hiệu quả theo từng kênh."},"en":{"title":"Digital Marketing Strategy","description":"Sample reading · Marketing","body":"Identify your customers, set a measurable goal, and compare performance across channels."},"subject":"Marketing","art":"cover-marketing","format":"DOCX","attachment":null,"downloads":"all"}},
{"id":"algebra","content":{"vi":{"title":"Bài giảng Toán nâng cao","description":"Bản đọc mẫu · Toán học","body":"Dùng phép biến đổi tương đương để giải phương trình. Sau khi tìm nghiệm, thế lại vào đề."},"en":{"title":"Advanced Mathematics Lesson","description":"Sample reading · Mathematics","body":"Solve the equation using equivalent transformations. Check each solution by substituting it into the original equation."},"subject":"Toán học","art":"cover-math","format":"PPTX","attachment":null,"downloads":"all"}},
{"id":"formula","content":{"vi":{"title":"Bảng công thức Toán 12","description":"Bản đọc mẫu · Toán học","body":"Đạo hàm của xⁿ là n·xⁿ⁻¹. Với hàm hợp, đạo hàm lớp ngoài rồi nhân đạo hàm lớp trong."},"en":{"title":"Grade 12 Mathematics Formula Sheet","description":"Sample reading · Mathematics","body":"The derivative of xⁿ is n·xⁿ⁻¹. For a composite function, differentiate the outer function at the inner function, then multiply by the derivative of the inner function."},"subject":"Toán học","art":"cover-economics","format":"XLSX","attachment":null,"downloads":"all"}},
{"id":"grammar","content":{"vi":{"title":"Grammar Essentials – English","description":"Bản đọc mẫu · Ngoại ngữ","body":"Dùng hiện tại đơn cho thói quen và sự thật. Dùng hiện tại tiếp diễn cho việc đang diễn ra."},"en":{"title":"Grammar Essentials – English","description":"Sample reading · Languages","body":"Use the present simple for habits and facts. Use the present continuous for actions in progress."},"subject":"Ngoại ngữ","art":"cover-grammar","format":"PDF","attachment":null,"downloads":"all"}},
{"id":"vocabulary","content":{"vi":{"title":"Từ vựng IELTS theo chủ đề","description":"Bản đọc mẫu · IELTS","body":"Chủ đề giáo dục: curriculum (chương trình học), assessment (đánh giá), literacy (năng lực đọc viết)."},"en":{"title":"IELTS Vocabulary by Topic","description":"Sample reading · IELTS","body":"Education vocabulary: curriculum (a programme of study), assessment (evaluation of learning), and literacy (the ability to read and write)."},"subject":"IELTS","art":"cover-english","format":"DOCX","attachment":null,"downloads":"all"}},
{"id":"listening","content":{"vi":{"title":"Bài tập Listening IELTS","description":"Bản đọc mẫu · IELTS","body":"Trước khi nghe, đoán loại từ cần điền và kiểm tra giới hạn số từ trong đề."},"en":{"title":"IELTS Listening Exercises","description":"Sample reading · IELTS","body":"Before listening, predict the type of word you need and check the word limit."},"subject":"IELTS","art":"cover-desk","format":"PPTX","attachment":null,"downloads":"all"}},
{"id":"structures","content":{"vi":{"title":"Danh sách cấu trúc ngữ pháp","description":"Bản đọc mẫu · Ngoại ngữ","body":"Dùng although để nối hai mệnh đề tương phản. Ví dụ: Although it rained, we finished the lesson."},"en":{"title":"Grammar Structures Checklist","description":"Sample reading · Languages","body":"Use “although” to link contrasting clauses. For example: “Although it rained, we finished the lesson.”"},"subject":"Ngoại ngữ","art":"cover-chemistry","format":"XLSX","attachment":null,"downloads":"all"}},
{"id":"ielts","content":{"vi":{"title":"IELTS Writing Task 2","description":"Lập dàn ý, chọn ví dụ và tự kiểm tra một bài luận dạng Opinion.","body":"Mở bài: diễn đạt lại đề và nêu quan điểm. Thân bài: mỗi đoạn trình bày một luận điểm, giải thích và đưa ví dụ. Kết bài: nhắc lại quan điểm và tóm tắt hai luận điểm. Bài tập: Lập dàn ý cho đề “Schools should teach financial literacy. To what extent do you agree?”"},"en":{"title":"IELTS Writing Task 2","description":"Outline an opinion essay, choose examples, and review your work.","body":"Introduction: paraphrase the prompt and state your position. Body: develop one point in each paragraph, explain it, and give an example. Conclusion: restate your position and summarise your two main points. Practice: outline an essay for the prompt “Schools should teach financial literacy. To what extent do you agree?”"},"subject":"Tiếng Anh","art":"english","format":"TXT","attachment":null,"downloads":"all"}},
{"id":"marketing","content":{"vi":{"title":"Digital Marketing căn bản","description":"Từ nghiên cứu khách hàng đến đo lường hiệu quả chiến dịch.","body":"Xác định khách hàng mục tiêu, mục tiêu chiến dịch và kênh tiếp cận. Giả sử bạn có 1.000 lượt hiển thị và 40 lượt nhấp. CTR là 40 / 1.000 × 100% = 4%. Bài tập: đề xuất hai nội dung để thử nghiệm cho cùng một đối tượng."},"en":{"title":"Digital Marketing Basics","description":"Learn how to research customers and measure campaign performance.","body":"Define your target audience, campaign goal, and marketing channels. Suppose you have 1,000 impressions and 40 clicks. The click-through rate (CTR) is 40 ÷ 1,000 × 100% = 4%. Practice: propose two pieces of content to test with the same audience."},"subject":"Marketing","art":"marketing","format":"TXT","attachment":null,"downloads":"all"}},
{"id":"math","content":{"vi":{"title":"Chuyên đề Hàm số lớp 12","description":"Ôn tập đạo hàm, cực trị và tính đơn điệu qua ví dụ ngắn.","body":"Cho f(x) = x² − 4x + 3. Ta có f′(x) = 2x − 4. Đạo hàm âm khi x < 2 và dương khi x > 2, nên hàm giảm trên (−∞; 2), tăng trên (2; +∞). Giá trị cực tiểu là f(2) = −1."},"en":{"title":"Grade 12 Functions","description":"Review derivatives, extrema, and intervals of increase and decrease through a short example.","body":"Let f(x) = x² − 4x + 3. Its derivative is f′(x) = 2x − 4. The derivative is negative for x < 2 and positive for x > 2, so the function decreases on (−∞, 2) and increases on (2, ∞). Its local minimum is f(2) = −1."},"subject":"Toán học","art":"math","format":"TXT","attachment":null,"downloads":"all"}}]
$seed$::jsonb) as item;

notify pgrst, 'reload schema';
commit;
