# BÁO CÁO TIỂU LUẬN CUỐI KỲ
## XÂY DỰNG HỆ THỐNG LỚP HỌC TRỰC TUYẾN — LEARNIFY

**Môn học:** Phát triển ứng dụng web — Lập trình web (MERN Stack)  
**Sinh viên:** ........................................................  
**MSSV:** ........................................................  
**Lớp:** ........................................................  
**Giảng viên hướng dẫn:** ........................................................  
**Năm học:** 2026

> Đây là bản nội dung báo cáo nền. Sinh viên cần điền thông tin cá nhân, chụp ảnh màn hình sau khi chạy dự án và cập nhật các phần đánh giá/kết luận theo kết quả thực tế trước khi nộp.

## 1. Giới thiệu tổng quan
Learnify là nền tảng lớp học trực tuyến hỗ trợ kết nối giảng viên và sinh viên trên cùng một hệ thống. Giảng viên có thể tổ chức khóa học, xây dựng nội dung bài học và giao bài tập. Sinh viên có thể khám phá khóa học, ghi danh, theo dõi tiến trình và nộp bài. Quản trị viên quản lý tài khoản và theo dõi số liệu tổng quan.

### Mục tiêu
- Xây dựng ứng dụng web theo kiến trúc MERN.
- Áp dụng RESTful API, JWT Authentication và phân quyền theo vai trò.
- Thiết kế dữ liệu MongoDB bằng Mongoose.
- Tạo giao diện responsive, có chế độ sáng/tối.

### Công nghệ
React 18, Vite, CSS; Node.js, Express.js; MongoDB, Mongoose; JWT, bcryptjs; Lucide React.

## 2. Các chức năng
- Xác thực: đăng ký, đăng nhập, mã hóa mật khẩu, JWT.
- Student: xem khóa học, ghi danh, xem bài học, cập nhật tiến trình, xem và nộp bài tập bằng văn bản, xem điểm/nhận xét.
- Teacher: CRUD khóa học theo quyền sở hữu, thêm bài học, tạo bài tập, xem danh sách sinh viên ghi danh.
- Admin: thống kê, quản lý người dùng, khóa/mở khóa tài khoản.
- Giao diện: dashboard, tìm kiếm, lịch, tiến độ, responsive và Light/Dark mode.

## 3. Thiết kế cơ sở dữ liệu
Hệ thống sử dụng 5 collection: Users, Courses, Enrollments, Assignments, Submissions. Chi tiết trường dữ liệu và quan hệ được mô tả trong `API.md`.

### Quan hệ dữ liệu
- Một Teacher có thể tạo nhiều Course.
- Student và Course có quan hệ nhiều-nhiều thông qua Enrollment.
- Một Course chứa nhiều Lesson và Assignment.
- Một Assignment có nhiều Submission; mỗi Student chỉ có một bản nộp hiện hành cho một Assignment.

## 4. Tài liệu API
Danh sách endpoint, phương thức HTTP, quyền truy cập và mô tả được trình bày trong `API.md`.

## 5. Cài đặt và khởi chạy
1. Cài Node.js 18+ và MongoDB hoặc chuẩn bị MongoDB Atlas.
2. Tại thư mục dự án chạy `npm install` và `npm run install:all`.
3. Sao chép `server/.env.example` thành `server/.env`, cấu hình `MONGO_URI` và `JWT_SECRET`.
4. Chạy `npm run seed --prefix server` để tạo dữ liệu mẫu.
5. Chạy `npm run dev`.
6. Truy cập `http://localhost:5173`.

Tài khoản demo: `admin@learnify.vn`, `teacher@learnify.vn`, `student@learnify.vn`; mật khẩu `123456`.

## 6. Hình ảnh minh họa
Sau khi chạy ứng dụng, chèn ảnh chụp thực tế vào các vị trí sau:
- Hình 1. Màn hình đăng nhập/đăng ký.
- Hình 2. Dashboard Student.
- Hình 3. Danh sách khóa học và chi tiết khóa học.
- Hình 4. Màn hình ghi danh và tiến trình học tập.
- Hình 5. Màn hình tạo khóa học/bài học của Teacher.
- Hình 6. Màn hình tạo bài tập và nộp bài.
- Hình 7. Màn hình quản lý người dùng của Admin.
- Hình 8. Giao diện Dark mode.

## 7. Đánh giá và hướng phát triển
Phiên bản hiện tại hiện thực hóa luồng chính của hệ thống lớp học trực tuyến. Một số phần có thể mở rộng gồm tải tệp thực tế (Multer/Cloudinary), lớp học video trực tiếp, chat realtime, giao diện chấm bài hoàn chỉnh, chứng chỉ PDF, phân trang và kiểm thử tự động.

## 8. Kết luận
Learnify là sản phẩm thực hành áp dụng kiến thức MERN Stack, thiết kế REST API, xác thực JWT, phân quyền và thao tác dữ liệu MongoDB. Qua dự án, sinh viên có cơ hội tiếp cận quy trình xây dựng một ứng dụng web full-stack từ giao diện đến backend và cơ sở dữ liệu.
