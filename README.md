# StudyHub Pororo

Website chính thức [studyhub-pororo.vercel.app](https://studyhub-pororo.vercel.app/).

Website mẫu tiếng Việt cho thư viện học tập, hỏi đáp và luyện đề. Giao diện dùng HTML, CSS và JavaScript. Bộ minh họa 3D được tạo riêng cho dự án và lưu trong `assets/`.

## Chạy thử

Chạy `vercel dev` trong thư mục dự án và mở URL do CLI hiển thị. Vercel dùng quy tắc trong `vercel.json` để phục vụ trực tiếp các URL của từng trang.

| Trang | Đường dẫn |
| --- | --- |
| Trang chủ | `/` |
| Kho tài liệu | `/kho-tai-lieu` |
| Mua bán tài liệu | `/mua-ban-tai-lieu` |
| Hỏi đáp | `/hoi-dap` |
| Thi thử | `/thi-thu` |
| Khóa học | `/khoa-hoc` |
| Cộng đồng | `/cong-dong` |
| Hỏi AI | `/hoi-ai` |

## Triển khai Vercel

Nhập repo này vào Vercel, chọn preset **Other** và dùng thư mục gốc. Website tĩnh chạy trực tiếp, không cần lệnh build hay biến môi trường.

## Phạm vi demo

- Tìm kiếm tiếng Việt có dấu hoặc không dấu, lọc theo môn, xem và tải tài liệu mẫu.
- Tài liệu đã lưu, bài đăng, bình luận, tin nhắn thử, lịch sử thi và tiến độ khóa học lưu trên trình duyệt.
- Mua bán hiển thị giá minh họa. Khóa học dùng bài giảng dạng đọc, đề thi dùng câu hỏi mẫu và trợ lý dùng nội dung có sẵn. Tài khoản, thanh toán, dữ liệu dùng chung và mô hình AI là các phần cần tích hợp khi chuyển sang sản phẩm thực tế.
