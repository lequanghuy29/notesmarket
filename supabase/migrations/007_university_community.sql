begin;

insert into pororo_private.board (id, kind, display_name, content, status)
select entry->>'id', entry->>'kind', 'StudyHub Pororo', entry->'content', 'published'
from jsonb_array_elements($seed$
[
  {
    "id": "university-report-question",
    "kind": "qa",
    "content": {
      "title": "Trích dẫn nguồn trong báo cáo học phần thế nào?",
      "title_en": "How should you cite sources in a university report?",
      "body": "Khi dùng số liệu hoặc diễn đạt lại ý của một tác giả, bạn sẽ ghi nguồn ở đâu? Cùng thảo luận và đối chiếu với mẫu dàn ý báo cáo học phần đính kèm.",
      "body_en": "Where should you cite a source when you use its data or paraphrase an author’s ideas? Discuss your approach and refer to the attached report outline.",
      "category": "Hỏi đáp",
      "tags": ["Kỹ năng học tập"],
      "document": "student-report-outline"
    }
  },
  {
    "id": "university-group-project",
    "kind": "community",
    "content": {
      "title": "Phân công đồ án nhóm ở đại học",
      "title_en": "Dividing work on a university group project",
      "body": "Khi bắt đầu đồ án, hãy chia việc theo từng sản phẩm cần nộp, ghi rõ người phụ trách và chốt một buổi rà soát chung trước hạn. Bạn có thể dùng bảng kiểm đính kèm để họp nhóm lần đầu.",
      "body_en": "At the start of the project, split the work by deliverable, assign an owner to each task, and schedule a group review before the deadline. Use the attached checklist to guide your first meeting.",
      "category": "Kinh nghiệm học",
      "tags": ["Kỹ năng học tập"],
      "art": "cover-desk",
      "document": "student-group-checklist"
    }
  },
  {
    "id": "university-calculus-listing",
    "kind": "market",
    "content": {
      "title": "Ghi chú Giải tích 1 cho sinh viên",
      "title_en": "Calculus I Notes for University Students",
      "body": "Tin minh họa cho học liệu đại học, với các chủ đề giới hạn, đạo hàm và tích phân cơ bản.",
      "body_en": "A sample listing for university study materials covering limits, derivatives, and introductory integration.",
      "category": "Toán học",
      "price": 25000,
      "art": "math"
    }
  }
]
$seed$::jsonb) as seed(entry)
on conflict (id) do nothing;

commit;
