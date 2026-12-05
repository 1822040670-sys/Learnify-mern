# Learnify REST API
Base URL: `http://localhost:5000/api` · JSON request/response. Các endpoint có bảo vệ yêu cầu header `Authorization: Bearer <JWT>`.

## Authentication
| Method | Endpoint | Quyền | Mô tả |
|---|---|---|---|
| POST | `/auth/register` | Public | Đăng ký Student |
| POST | `/auth/login` | Public | Đăng nhập, trả JWT |
| GET | `/auth/me` | Any signed-in | Lấy tài khoản hiện tại |

## Courses
| Method | Endpoint | Quyền | Mô tả |
|---|---|---|---|
| GET | `/courses?q=` | Public | Tìm kiếm khóa học đang mở |
| GET | `/courses/mine` | Teacher/Admin | Khóa học quản lý |
| GET | `/courses/:id` | Public | Chi tiết khóa học |
| POST | `/courses` | Teacher/Admin | Tạo khóa học |
| PUT | `/courses/:id` | Owner/Admin | Cập nhật khóa học |
| DELETE | `/courses/:id` | Owner/Admin | Xóa khóa học và ghi danh/bài tập liên quan |
| POST | `/courses/:id/enroll` | Student | Ghi danh |
| GET | `/courses/:id/roster` | Owner/Admin | Danh sách học viên |
| POST | `/courses/:id/lessons` | Owner/Admin | Thêm bài học |

## Learning & assignments
| Method | Endpoint | Quyền | Mô tả |
|---|---|---|---|
| GET | `/learning/enrollments` | Student | Khóa học đã ghi danh |
| PATCH | `/learning/lessons/:courseId/:lessonId/complete` | Student | Đánh dấu hoàn thành bài học |
| GET | `/learning/assignments/student` | Student | Bài tập của các khóa đã ghi danh |
| GET | `/learning/assignments/course/:courseId` | Signed-in | Bài tập theo khóa |
| POST | `/learning/assignments` | Teacher/Admin | Tạo bài tập |
| POST | `/learning/assignments/:id/submit` | Student | Nộp/cập nhật bài bằng text hoặc URL |
| GET | `/learning/assignments/:id/submissions` | Owner/Admin | Danh sách bài nộp |
| PATCH | `/learning/submissions/:id/grade` | Owner/Admin | Chấm điểm và nhận xét |
| GET | `/learning/my-submissions` | Student | Bài nộp của sinh viên |

## Admin
| Method | Endpoint | Quyền | Mô tả |
|---|---|---|---|
| GET | `/admin/stats` | Admin | Thống kê hệ thống |
| GET | `/admin/users` | Admin | Danh sách tài khoản |
| PATCH | `/admin/users/:id` | Admin | Khóa/mở khóa, cập nhật role |
| DELETE | `/admin/users/:id` | Admin | Xóa tài khoản |

## Mô hình dữ liệu (Mongoose)
- **User**: `name`, `email`, `password` (bcrypt hash), `role`, `isActive`, `avatar`.
- **Course**: `title`, `description`, `category`, `level`, `teacher -> User`, `lessons[]`, `isPublished`.
- **Enrollment**: `student -> User`, `course -> Course`, `progress`, `completedLessons[]`; unique index `(student, course)`.
- **Assignment**: `course -> Course`, `title`, `description`, `dueDate`, `maxScore`.
- **Submission**: `assignment -> Assignment`, `student -> User`, `text`, `fileUrl`, `score`, `feedback`; unique index `(assignment, student)`.

Quan hệ: User(Teacher) 1—N Course; User(Student) N—N Course thông qua Enrollment; Course 1—N Lesson; Course 1—N Assignment; Assignment 1—N Submission; User(Student) 1—N Submission.


## API bổ sung — Trung tâm quản trị có PIN

- `POST /api/admin/gateway/unlock` — yêu cầu JWT của tài khoản `admin`; body `{ "pin": "123456" }`; trả `gatewayToken` hiệu lực 10 phút.
- `GET /api/admin/stats` — yêu cầu JWT + header `X-Admin-Gateway: <gatewayToken>`.
- `GET /api/admin/users` — yêu cầu JWT + header `X-Admin-Gateway: <gatewayToken>`.
- `PATCH /api/admin/users/:id` và `DELETE /api/admin/users/:id` — yêu cầu JWT + header `X-Admin-Gateway: <gatewayToken>`.

PIN chỉ được lưu phía máy chủ dưới dạng BCrypt hash trong `ADMIN_GATEWAY_PIN_HASH`. Sau 5 lần nhập sai liên tiếp, xác minh bị tạm khóa 10 phút.

## v12 — Tin nhắn (`/api/messages`, cần đăng nhập)
| Method | Endpoint | Mô tả |
|---|---|---|
| GET | `/messages/contacts` | Người được phép nhắn tin (cùng khóa học; admin: tất cả) |
| GET | `/messages/threads` | Danh sách cuộc trò chuyện, tin cuối, số tin chưa đọc |
| GET | `/messages/unread-count` | Tổng số tin chưa đọc |
| GET | `/messages/with/:userId?after=ISO` | Lịch sử chat (tối đa 200 tin); tự đánh dấu đã đọc |
| POST | `/messages/with/:userId` | Gửi tin `{text}` (≤ 2000 ký tự, 60 tin/phút) |

## v12 — Lớp học trực tuyến (`/api/live`, cần đăng nhập)
| Method | Endpoint | Quyền | Mô tả |
|---|---|---|---|
| GET | `/live` | Any | Buổi học của các khóa liên quan (từ 14 ngày trước), kèm `joinUrl` |
| POST | `/live` | Owner/Admin | Tạo buổi `{course,title,description,startsAt,durationMin,meetUrl?}` |
| DELETE | `/live/:id` | Owner/Admin | Hủy buổi học |

## v12 — Chứng chỉ, đánh giá, thống kê
| Method | Endpoint | Quyền | Mô tả |
|---|---|---|---|
| POST | `/certificates/issue/:courseId` | Student | Nhận chứng chỉ khi tiến độ 100% (idempotent) |
| GET | `/certificates/verify/:code` | Public (30 req/phút) | Xác thực mã `LFY-XXXX-XXXX-XXXX` |
| GET | `/courses/:id/reviews` | Public | Điểm trung bình + danh sách đánh giá |
| POST | `/courses/:id/reviews` | Student đã ghi danh | Tạo/cập nhật đánh giá `{rating 1-5, comment}` |
| DELETE | `/courses/:id/enroll` | Student | Hủy ghi danh |
| GET | `/courses/insights/overview` | Teacher/Admin | Tổng quan học viên, tiến độ, bài chờ chấm theo khóa |
| GET | `/courses/:id/analytics` | Owner/Admin | Số học viên hoàn thành từng bài học |

Mô hình mới: **Message** (`from`,`to`,`text`,`readAt`), **LiveSession** (`course`,`title`,`startsAt`,`durationMin`,`room`,`meetUrl`), **Certificate** (`code` unique,`student`,`course`), **Review** (`course`,`student`,`rating`,`comment`; unique `(course,student)`). `Course` có thêm `ratingAvg`, `ratingCount`.
