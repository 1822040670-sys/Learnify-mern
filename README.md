# Learnify — Hệ thống lớp học trực tuyến (MERN Stack)

Nền tảng lớp học trực tuyến được xây dựng bằng **MongoDB, Express.js, React.js và Node.js**. Giao diện tiếng Việt, tương thích nhiều kích thước màn hình, có chế độ sáng/tối.

## 1. Yêu cầu môi trường
- Node.js 18+ (khuyến nghị Node.js 20 LTS)
- npm 9+
- MongoDB Community Server đang chạy cục bộ **hoặc** MongoDB Atlas connection string

## 2. Cài đặt và chạy
Mở terminal tại thư mục gốc dự án:

```bash
npm install
npm run install:all
```

Tạo file `server/.env` bằng cách sao chép `server/.env.example`, sau đó cấu hình:

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/learnify
JWT_SECRET=replace_with_a_long_random_secret
CLIENT_URL=http://localhost:5173
```

Khởi tạo dữ liệu mẫu (**an toàn**: không xóa gì, chỉ bổ sung 3 tài khoản demo còn thiếu và dữ liệu mẫu nếu database đang trống):

```bash
npm run seed --prefix server
```

Sao lưu dữ liệu (ra `server/backups/<thời gian>/`) và khôi phục khi cần:

```bash
npm run backup
npm run restore --prefix server -- backups/<tên thư mục>
```

Muốn xóa sạch rồi nạp lại dữ liệu mẫu từ đầu (có hỏi xác nhận, nên `npm run backup` trước):

```bash
npm run seed:reset
```

Chạy backend + frontend cùng lúc:

```bash
npm run dev
```

- Frontend: http://localhost:5173
- Backend: http://localhost:5000
- Health check: http://localhost:5000/api/health

Nếu terminal báo thiếu package, hãy chạy lại `npm run install:all` tại thư mục gốc.

## 3. Tài khoản demo
Tất cả tài khoản có mật khẩu `123456` (sau khi chạy seed):

| Vai trò | Email |
|---|---|
| Admin | admin@learnify.vn |
| Teacher | teacher@learnify.vn |
| Student | student@learnify.vn |

Đăng ký mới từ giao diện sẽ tạo tài khoản Student. Để thử vai trò Teacher/Admin, dùng tài khoản demo hoặc cập nhật role trong MongoDB.

## 4. Chức năng đã triển khai
- Đăng ký, đăng nhập, JWT, mật khẩu hash bằng bcrypt; phân quyền Admin/Teacher/Student.
- Student: xem khóa học, ghi danh, xem bài học, cập nhật tiến trình, xem/nộp bài tập bằng văn bản, xem điểm/nhận xét.
- Teacher: tạo/xem/xóa khóa học của mình, thêm bài học (bài đọc/video link/tài liệu URL), tạo bài tập, xem danh sách học viên.
- Admin: thống kê tổng quan, xem người dùng, khóa/mở khóa tài khoản, xóa người dùng.
- Dashboard, tìm kiếm khóa học, lịch, progress, responsive layout, chuyển Light/Dark mode.

### Mới trong v12
- **Tin nhắn thật** (thay màn hình "sắp ra mắt"): nhắn tin 1-1 giữa giảng viên và sinh viên cùng khóa học, huy hiệu chưa đọc, tin mới tự cập nhật (polling 4 giây, không cần thư viện realtime).
- **Lớp học trực tuyến thật**: giảng viên lên lịch buổi học, sinh viên đã ghi danh xem lịch, đếm ngược và bấm "Vào lớp" (phòng Jitsi Meet tự tạo, hoặc dán link Google Meet/Zoom). Buổi học hiện trong Lịch học và Thông báo.
- **Chứng chỉ có mã xác thực** `LFY-XXXX-XXXX-XXXX` (HMAC ký bằng `JWT_SECRET`), ai cũng kiểm tra được ở mục Chứng chỉ → Xác thực chứng chỉ.
- **Đánh giá khóa học** (1–5 sao + nhận xét) cho học viên đã ghi danh; điểm trung bình hiện trên thẻ khóa học.
- **Thống kê giảng viên**: số học viên, tiến độ trung bình, bài chờ chấm, tỉ lệ hoàn thành từng bài học.
- **Bảng lệnh Ctrl/⌘ + K** để nhảy nhanh tới trang, khóa học và hành động.
- **Hủy ghi danh** qua API `DELETE /api/courses/:id/enroll`.
- **Bảo mật**: chống ReDoS/regex injection ở ô tìm kiếm; chặn mass-assignment khi tạo/sửa khóa học và bài học (không còn ghi đè được `teacher`, `lessons`…); chỉ nhận link `http(s)`; giới hạn tần suất đăng nhập/đăng ký (20 lần/15 phút/IP); cảnh báo (production: từ chối chạy) khi `JWT_SECRET` yếu; xử lý lỗi `CastError`/validation trả 400 thay vì 500.

**Giới hạn hiện tại:** tải file nhị phân chỉ có ở bài học dạng tài liệu; bài nộp của sinh viên hỗ trợ văn bản và URL (chưa upload file). Tin nhắn dùng polling nên chưa "tức thời" như WebSocket. Phòng học trực tuyến mở ở tab mới (Jitsi công cộng không cho nhúng ổn định). Giới hạn tần suất lưu trong bộ nhớ tiến trình — khi chạy nhiều instance hãy thay bằng Redis.

## 5. Cấu trúc thư mục
```text
learnify-mern/
├── client/                 # React + Vite
│   └── src/                # App, components logic, CSS
├── server/                 # Express REST API
│   └── src/
│       ├── config/         # MongoDB connection
│       ├── controllers/    # Auth controller
│       ├── utils/          # asyncHandler, rateLimit, helpers
│       ├── middleware/     # JWT auth + role authorization
│       ├── models/         # Mongoose schemas
│       └── routes/         # REST endpoints
├── docs/                   # Tài liệu báo cáo và API
└── README.md
```

## 6. API endpoints chính
Xem `docs/API.md`.

## 7. GitHub
Không commit `node_modules`, `.env`, `dist` hoặc log. `.gitignore` đã được cấu hình. Ví dụ:

```bash
git init
git add .
git commit -m "Initial Learnify MERN project"
git branch -M main
git remote add origin <YOUR_GITHUB_REPOSITORY_URL>
git push -u origin main
```

## 8. Khắc phục lỗi thường gặp
- `MONGO_URI chưa được cấu hình`: kiểm tra đã tạo đúng `server/.env` chưa.
- `ECONNREFUSED 127.0.0.1:27017`: MongoDB chưa chạy hoặc URI sai; khởi động MongoDB service hoặc dùng Atlas URI.
- `EADDRINUSE`: cổng 5000/5173 đang được ứng dụng khác sử dụng; tắt tiến trình cũ hoặc đổi `PORT`.
- `Failed to fetch`: kiểm tra backend đã chạy, MongoDB đã kết nối và địa chỉ API trong `client/src/App.jsx`.


## Cập nhật bảo mật và đăng ký tài khoản

- Form đăng ký gồm: họ tên, ngày sinh, số điện thoại, Gmail, mật khẩu và chức vụ (Sinh viên/Giảng viên).
- Không có lựa chọn tự đăng ký Quản trị viên. Tài khoản Admin phải được cấp từ phía máy chủ.
- Mục **Trung tâm quản trị** chỉ hiển thị với tài khoản có role `admin`.
- Khi mở Trung tâm quản trị, máy chủ xác minh PIN đã băm BCrypt. Phiên quản trị riêng có hiệu lực 10 phút; nhập sai 5 lần sẽ tạm khóa xác minh 10 phút. PIN không được lưu trong React/localStorage.

### Cấu hình PIN quản trị

1. Mở terminal tại thư mục `server` và chạy lệnh sau để tạo BCrypt hash (đổi `654321` thành PIN 6 chữ số do bạn tự chọn):

   ```bash
   node -e "require('bcryptjs').hash('654321', 12).then(console.log)"
   ```

2. Sao chép chuỗi hash được in ra, dán vào `server/.env`:

   ```env
   ADMIN_GATEWAY_PIN_HASH=chuoi_bcrypt_hash_vua_tao
   ```

3. Đảm bảo `JWT_SECRET` trong `server/.env` là một chuỗi bí mật dài, không dùng giá trị mẫu khi triển khai thật. Khởi động lại máy chủ.

> Không gửi PIN hoặc file `.env` lên GitHub. Nếu đang dùng cơ sở dữ liệu cũ, tài khoản Admin hiện có vẫn đăng nhập được; hãy cấu hình PIN trong `.env` để mở khóa khu vực quản trị.

## Tạo JWT_SECRET an toàn (bắt buộc khi triển khai thật)
```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```
Dán kết quả vào `JWT_SECRET` trong `server/.env`. Khi `NODE_ENV=production`, máy chủ sẽ từ chối khởi động nếu secret còn là giá trị mẫu.
