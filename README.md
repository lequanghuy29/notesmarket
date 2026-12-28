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
| Tài khoản | `/dang-nhap` |
| Cài đặt menu và phân quyền | `/admin` |

## Triển khai Vercel

Nhập repo này vào Vercel, chọn preset **Other** và dùng thư mục gốc. Website tĩnh chạy trực tiếp. `pororo-auth.js` chứa URL dự án Supabase và khóa publishable dùng cho trình duyệt.

## Quản trị giai đoạn 1

Áp dụng `supabase/migrations/001_admin_menu.sql` trong dự án Supabase riêng của StudyHub Pororo và tắt tự đăng ký trong Auth. Tạo và kích hoạt tài khoản đầu tiên trên Supabase Auth với định danh nội bộ `admin@accounts.studyhub-pororo.vercel.app`. Người dùng nhập `admin` trên website. Định danh này không dùng để gửi thư. Gán vai trò `admin` cho UUID của tài khoản đó trong `pororo_private.roles` bằng SQL Editor của dự án.

Quản trị viên có thể lưu nháp, xuất bản, khôi phục một bản nháp từ lịch sử và phân quyền. Biên tập viên có thể chỉnh nháp và xem trước. Kiểm duyệt viên và thành viên đăng nhập được ở trang tài khoản. Các RPC phân quyền kiểm tra vai trò trong cơ sở dữ liệu. Website công khai chỉ gọi RPC đọc menu đã xuất bản, có lọc theo đối tượng. Việc ẩn một mục kiểm soát điều hướng. Các trang bài học mẫu vẫn được phục vụ theo URL công khai.

## Phạm vi demo

- Tìm kiếm tiếng Việt có dấu hoặc không dấu, lọc theo môn, xem và tải tài liệu mẫu.
- Tài liệu đã lưu, bài đăng, bình luận, tin nhắn thử, lịch sử thi và tiến độ khóa học lưu trên trình duyệt.
- Mua bán hiển thị giá minh họa. Khóa học dùng bài giảng dạng đọc, đề thi dùng câu hỏi mẫu và trợ lý dùng nội dung có sẵn. Tài khoản, thanh toán, dữ liệu dùng chung và mô hình AI là các phần cần tích hợp khi chuyển sang sản phẩm thực tế.
