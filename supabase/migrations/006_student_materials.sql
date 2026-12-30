begin;

insert into pororo_private.catalog (id,draft,published)
select id, content, content
from (
  select resource->>'id' as id, (resource - 'id') ||
    '{"subject":"Kỹ năng học tập","format":"TXT","attachment":null,"downloads":"all"}'::jsonb as content
  from jsonb_array_elements($resources$
  [
    {
      "id": "student-semester-planner",
      "art": "cover-desk",
      "vi": {
        "title": "Mẫu lập kế hoạch học kỳ",
        "description": "Theo dõi lịch học, hạn nộp bài và các việc cần chuẩn bị theo tuần.",
        "body": "1. Ghi lịch cố định: giờ lên lớp, giờ làm thêm và thời gian di chuyển.\n2. Lập bảng gồm Môn học | Việc cần làm | Hạn nộp | Buổi bắt đầu | Trạng thái.\n3. Với bài lớn, đặt mốc riêng cho tìm nguồn, viết nháp và kiểm tra trước khi nộp.\n4. Cuối tuần, xem lại việc còn dang dở. Chuyển sang tuần sau những việc vẫn cần làm và đặt thời điểm bắt đầu cụ thể.\nVí dụ: Kinh tế vi mô | Bài tập nhóm | Thứ Sáu | Thứ Ba, 19:00 | Đang làm."
      },
      "en": {
        "title": "Semester Planning Template",
        "description": "Track classes, assignment deadlines, and weekly preparation.",
        "body": "1. Block out classes, work shifts, and travel time.\n2. Create a table with Course | Task | Deadline | Start time | Status.\n3. Break large assignments into separate milestones for research, drafting, and proofreading.\n4. At the end of each week, review unfinished tasks. Carry over what still matters and set a specific time to start.\nExample: Microeconomics | Group assignment | Friday | Tuesday at 7 p.m. | In progress."
      }
    },
    {
      "id": "student-report-outline",
      "art": "cover-writing",
      "vi": {
        "title": "Dàn ý báo cáo học phần",
        "description": "Từ câu hỏi trọng tâm đến lập luận, dẫn chứng và danh mục tài liệu tham khảo.",
        "body": "Mở đầu: Nêu đề tài, câu hỏi cần trả lời và phạm vi báo cáo.\nPhương pháp: Giải thích cách tìm tài liệu, chọn dữ liệu hoặc thực hiện khảo sát.\nKết quả: Trình bày phát hiện chính, dùng bảng hoặc biểu đồ khi phù hợp.\nThảo luận: Giải thích ý nghĩa kết quả, nêu giới hạn và đối chiếu với các nguồn đã đọc.\nKết luận: Trả lời trực tiếp câu hỏi trọng tâm và đề xuất bước tiếp theo nếu đề bài yêu cầu.\nTrước khi nộp: Soát xem mỗi trích dẫn trong bài có mục tương ứng trong danh mục tài liệu tham khảo và áp dụng đúng quy định của giảng viên."
      },
      "en": {
        "title": "Course Report Outline",
        "description": "Turn a research question into a report with evidence, analysis, and references.",
        "body": "Introduction: State the topic, research question, and scope.\nMethod: Explain how you found sources, selected data, or conducted a survey.\nResults: Present your main findings. Use tables or charts where they help.\nDiscussion: Explain what the results mean, acknowledge limitations, and compare the findings with your sources.\nConclusion: Answer the research question directly and suggest next steps if the assignment calls for them.\nBefore submitting: Check that each in-text citation has a matching reference and follow your instructor's formatting requirements."
      }
    },
    {
      "id": "student-group-checklist",
      "art": "study",
      "vi": {
        "title": "Checklist làm bài nhóm",
        "description": "Phân công rõ người phụ trách, mốc kiểm tra và bản nộp cuối.",
        "body": "□ Đọc đề và thống nhất dàn ý hoặc tiêu chí chấm.\n□ Giao từng đầu việc cho một người phụ trách và ghi hạn riêng.\n□ Thống nhất nơi lưu tài liệu chung và quy tắc đặt tên phiên bản.\n□ Đặt một buổi đọc chéo trước hạn nộp để góp ý về lập luận và số liệu.\n□ Cử một người tổng hợp bản cuối, kiểm tra danh mục nguồn và xác nhận đã nộp đúng tệp."
      },
      "en": {
        "title": "Group Assignment Checklist",
        "description": "Agree on owners, review milestones, and the final submission.",
        "body": "□ Read the brief and agree on the outline or marking criteria.\n□ Give each task a named owner and a due date.\n□ Choose one shared folder and a consistent naming convention.\n□ Schedule a peer review before the deadline to check arguments and figures.\n□ Assign one person to assemble the final version, check references, and confirm that the correct file was submitted."
      }
    }
  ]
  $resources$::jsonb) as resource
) as resources
on conflict (id) do nothing;

with samples as (
  select entry->>'id' as id, (entry - 'id') - 'kind' as content, entry->>'kind' as kind
  from jsonb_array_elements($learning$
  [
    {
      "id": "university-study-skills",
      "kind": "course",
      "title": {"vi":"Kỹ năng học đại học","en":"University Study Skills"},
      "description": {"vi":"Lập kế hoạch học kỳ, viết báo cáo có dẫn nguồn và phối hợp làm bài nhóm qua ba bài thực hành ngắn.","en":"Plan your semester, write a report with sources, and collaborate on a group assignment in three short practical lessons."},
      "access": "all",
      "level": "Cơ bản",
      "chapters": [{
        "id": "study-basics",
        "title": {"vi":"Tổ chức việc học","en":"Organising your studies"},
        "lessons": [
          {
            "id": "semester-calendar","minutes": 10,"preview": true,"video": "","resource":"student-semester-planner",
            "title":{"vi":"Lập kế hoạch từ đề cương học phần","en":"Plan from your course outline"},
            "body":{"vi":"Chọn một học phần bạn đang học. Ghi lịch cố định và toàn bộ hạn nộp vào bảng kế hoạch. Chọn một bài lớn và chia thành ba mốc: bắt đầu, hoàn thành bản nháp và rà soát. Sau đó dành một khung giờ cụ thể trong tuần này để thực hiện mốc đầu tiên.","en":"Choose one of your current courses. Add fixed commitments and all deadlines to your planner. Break one large assignment into three milestones: start, finish a draft, and review. Then set aside a specific time this week to complete the first milestone."}
          },
          {
            "id": "report-evidence","minutes": 15,"preview": true,"video": "","resource":"student-report-outline",
            "title":{"vi":"Viết báo cáo có dẫn chứng","en":"Write a report with evidence"},
            "body":{"vi":"Viết câu hỏi báo cáo bằng một câu. Chọn hai nguồn phù hợp, ghi tác giả, năm và phần thông tin bạn định dùng. Trong mỗi đoạn, nêu luận điểm, đưa dẫn chứng rồi giải thích dẫn chứng đó liên quan thế nào đến câu hỏi. Trích nguồn cả khi diễn đạt lại ý của người khác.","en":"State your report question in one sentence. Select two relevant sources and record the author, year, and information you plan to use. In each paragraph, make a claim, provide evidence, and explain how it addresses the question. Cite the source even when paraphrasing someone else's ideas."}
          },
          {
            "id": "group-handover","minutes": 10,"preview": true,"video": "","resource":"student-group-checklist",
            "title":{"vi":"Phân công và bàn giao bài nhóm","en":"Divide and hand over group work"},
            "body":{"vi":"Mỗi đầu việc cần có người phụ trách, kết quả bàn giao và hạn hoàn thành. Sau khi các phần được ghép lại, đọc chéo để phát hiện số liệu mâu thuẫn, nội dung trùng và nguồn còn thiếu. Thống nhất người nộp bài và ghi lại phiên bản đã nộp trong thư mục chung.","en":"Give each task an owner, a deliverable, and a deadline. After combining the sections, review the draft for inconsistent figures, duplicated points, and missing references. Agree on who will submit the assignment and record the submitted version in your shared folder."}
          }
        ]
      }]
    },
    {
      "id":"student-question-milestones","kind":"question","subject":"Tổng hợp","answer":1,
      "prompt":{"vi":"Cách nào giúp quản lý một bài báo cáo có hạn nộp sau ba tuần?","en":"What is a useful way to manage a report due in three weeks?"},
      "options":[{"vi":"Chỉ ghi hạn nộp cuối cùng.","en":"Write down only the final deadline."},{"vi":"Đặt mốc tìm nguồn, viết nháp và rà soát.","en":"Set milestones for research, drafting, and review."},{"vi":"Chờ đến tuần cuối rồi mới lên lịch.","en":"Wait until the final week to make a plan."}],
      "explanation":{"vi":"Các mốc trung gian giúp bạn phát hiện chậm tiến độ và còn thời gian sửa bài trước khi nộp.","en":"Intermediate milestones help you spot delays and leave time to revise before submitting."}
    },
    {
      "id":"student-question-sources","kind":"question","subject":"Tổng hợp","answer":0,
      "prompt":{"vi":"Khi diễn đạt lại ý từ một nguồn tài liệu, bạn nên làm gì?","en":"What should you do when paraphrasing an idea from a source?"},
      "options":[{"vi":"Viết bằng lời của mình và ghi trích dẫn phù hợp.","en":"Use your own words and cite the source."},{"vi":"Thay vài từ trong câu rồi bỏ thông tin nguồn.","en":"Replace a few words and leave out the source."},{"vi":"Ghi tên nguồn chỉ khi dùng nguyên văn.","en":"Name the source only when quoting verbatim."}],
      "explanation":{"vi":"Diễn đạt lại thay đổi cách viết, nhưng ý tưởng vẫn đến từ nguồn ban đầu và cần được ghi nhận.","en":"Paraphrasing changes the wording, but the idea still comes from the original source and needs attribution."}
    },
    {
      "id":"student-question-review","kind":"question","subject":"Tổng hợp","answer":2,
      "prompt":{"vi":"Nhóm nên làm gì trước khi nộp bản báo cáo đã ghép?","en":"What should a group do before submitting its combined report?"},
      "options":[{"vi":"Nộp ngay khi ghép xong từng phần.","en":"Submit as soon as the sections are combined."},{"vi":"Chỉ kiểm tra tên tệp.","en":"Check only the file name."},{"vi":"Đọc chéo, soát nguồn và xác nhận tệp cuối.","en":"Peer-review the report, verify sources, and confirm the final file."}],
      "explanation":{"vi":"Đọc chéo bản ghép giúp phát hiện chỗ trùng, mâu thuẫn và thiếu nguồn giữa các phần.","en":"Reviewing the combined draft helps catch repetition, contradictions, and missing references across sections."}
    }
  ]
  $learning$::jsonb) as entry
), inserted as (
  insert into pororo_private.learning (id,kind,draft,published,published_revision)
  select id,kind,content,content,1 from samples on conflict (id) do nothing
  returning id, published
)
insert into pororo_private.learning_history (content_id,revision,action,snapshot)
select id,1,'publish',published from inserted;

with exam as (
  select $exam$
  {
    "title":{"vi":"Ôn tập kỹ năng học đại học","en":"University Study Skills Practice"},
    "passage":{"vi":"","en":""},
    "subject":"Tổng hợp","skill":"","level":"Cơ bản","minutes":5,
    "questions":["student-question-milestones","student-question-sources","student-question-review"]
  }
  $exam$::jsonb as draft
), saved as (
  insert into pororo_private.learning (id,kind,draft,published,published_revision)
  select 'student-study-practice','exam',exam.draft,
    exam.draft || jsonb_build_object('items',jsonb_agg(q.published order by item.ordinal)),1
  from exam cross join lateral jsonb_array_elements_text(exam.draft->'questions') with ordinality as item(id,ordinal)
  join pororo_private.learning q on q.id=item.id and q.kind='question' and q.published is not null
  group by exam.draft having count(*)=3
  on conflict (id) do nothing
  returning id,published
)
insert into pororo_private.learning_history (content_id,revision,action,snapshot)
select id,1,'publish',published from saved;

update pororo_private.home_resources
set resources=array['student-semester-planner','student-report-outline','student-group-checklist'],
    revision=revision+1
where singleton and revision=1 and resources=array['ielts','marketing','math'];

commit;
