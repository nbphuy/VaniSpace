# Vanispace 🎀 — Personal Work OS

**Mã nguồn có thể chỉnh sửa trên VSCode, triển khai GitHub / Vercel.** Phiên bản này được **dựng lại theo đặc tả trong cuộc trò chuyện**, không phải mã nguồn gốc đã giải nén từ `huy-workspace-2026.hollowdrape66.chatgpt.site`.

## 1. Bao gồm những gì?

- **Dashboard:** checklist và mức ưu tiên; tick xong ghi nhận `doneAt`; theo dõi công việc đến hạn ngày/tuần/tháng, đúng hạn/trễ hạn và theo dự án.
- **My Workspace:** 4 dự án YouTube Audio, Morri Homestay, Mini Hippo, TikTok tuyển sinh; Content Plan bảng và Kanban 5 trạng thái; kho tham khảo theo dự án; thêm/sửa/xóa nội dung.
- **Content editor:** hook, kịch bản audio dài, caption, hashtag, các đường link; đếm ký tự/từ/ước lượng thời lượng ở tốc độ giả định 130 từ/phút; lưu nháp tạm trong trình duyệt; các chỉ số (views/likes/comments/shares/saves/followers tăng/thời gian xem TB/tỷ lệ xem hết) khi ở trạng thái sản xuất, đã lên lịch hoặc đã đăng.
- **Analytics:** KPI theo 7/30/90/365 ngày, lọc dự án/nền tảng; top bài theo lượt xem; ER = tổng tương tác / tổng views; tổng followers tăng, watch time TB có trọng số theo lượt xem; tổng hợp định dạng.
- **Mini Hippo:** báo cáo tuyển sinh theo ngày, thống kê tháng, nguồn tiếp cận (Facebook/TikTok/Zalo/Instagram/giới thiệu/trực tiếp/khác), số học viên theo khóa MOS 1/2/3 môn và tiếng Anh, doanh thu **nhập thủ công**, hoa hồng **tự tính**, ghi nhớ học viên/hứa hẹn/ngày nhắc.
- **Điều tui học được:** ghi chép kiến thức công việc/cuộc sống; tạo, chỉnh nhanh, xóa.
- **Sao lưu JSON:** sao lưu toàn bộ dữ liệu bản này và nhập lại. **Content Plan CSV:** xuất/nhập với nội dung nhiều dòng, bao gồm kịch bản dài.

## 2. Mở trong VSCode

Yêu cầu **Node.js 18 trở lên**. Không dùng thư viện bên ngoài, không cần `npm install`.

```bash
# Giải nén ZIP; mở thư mục vanispace-source trong VSCode
cd vanispace-source
npm run dev
```

Mở `http://localhost:5173` trong trình duyệt. Ctrl+C để ngừng server.

Các lệnh khác:

```bash
npm test          # 9 bài kiểm thử logic
npm run build     # tạo website tĩnh trong dist/
npm run preview   # chạy bản dist ở localhost:5173
```

> Ghi chú: lần đầu mở, dữ liệu mẫu không được tự sinh. Tạo nội dung và checklist mới hoặc nhập backup của **bản dựng lại này**.

## 3. Chỉnh sửa giao diện, tính năng ở đâu?

| Tệp                                      | Chức năng                                                                  |
| ---------------------------------------- | -------------------------------------------------------------------------- |
| `index.html`                             | HTML root, metadata                                                        |
| `src/styles.css`                         | Toàn bộ giao diện pink pastel, responsive                                  |
| `src/app.js`                             | Dashboard, Content Plan, Kanban, mini tuyển sinh, Notes, UI và các sự kiện |
| `src/utils.js`                           | Dự án, trạng thái, định dạng, CSV, tiện ích                                |
| `src/state.js`                           | Kiểu dữ liệu, localStorage, backup/import                                  |
| `src/analytics.js`                       | Công thức hoa hồng, tỷ lệ chuyển đổi, năng suất, ER                        |
| `tests/analytics.test.js`                | Kiểm thử công thức                                                         |
| `server.mjs`, `build.mjs`, `vercel.json` | Chạy local, build và deploy                                                |

Đổi màu chính: tìm `#e18eb7`, `#fff4f8`, `#c99bdf` trong `src/styles.css`.

## 4. Đưa lên GitHub

**Cách web:** vào GitHub → **New repository** → tạo repository `vanispace` (nên để Private nếu đang thử nghiệm) → **upload toàn bộ mã nguồn** (các file ở trong `vanispace-source/`, không upload ZIP) → Commit.

**Cách terminal:**

```bash
git init
git add .
git commit -m "feat: initial Vanispace work OS"
git branch -M main
git remote add origin https://github.com/USERNAME/vanispace.git
git push -u origin main
```

Thay `USERNAME` bằng tên GitHub của bạn. Tạo repository trống trước khi push.

## 5. Deploy lên Vercel

1. Đăng nhập [vercel.com](https://vercel.com), kết nối tài khoản GitHub.
2. **Add New → Project** → Import repository `vanispace`.
3. **Framework Preset:** `Other` (static site).
4. **Build Command:** `npm run build`.
5. **Output Directory:** `dist`.
6. **Install Command:** để mặc định (hoặc không cần cài gì).
7. Bấm **Deploy**. Mỗi lần push commit mới vào nhánh đã chọn, Vercel có thể build và deploy lại.

**Quan trọng:** Deploy source mới sẽ tạo URL mới của dự án Vercel, không tự thay thế website `chatgpt.site` cũ. URL cũ chỉ thay đổi khi bạn có quyền cấu hình hosting/domain của nó.

## 6. Dữ liệu cũ trên Vanispace không tự xuất sang bản mới

Website gốc và domain Vercel mới có **vùng `localStorage` khác nhau**. Dữ liệu đang có ở website cũ sẽ không tự chuyển sang website mới. **ĐỪNG xóa dữ liệu trình duyệt ở website cũ**.

- Trên website cũ, tải **backup JSON** nếu có chức năng này. Không chia sẻ công khai file chứa thông tin học viên.
- Để nhập qua phiên bản này: backup phải khớp định dạng `{contents, tasks, admissions, ...}` của phiên bản hiện tại. Nếu khác định dạng, import sẽ **từ chối trước khi ghi đè**. Có thể cần tạo script chuyển đổi sau khi xem cấu trúc backup thực tế.
- Với bảng Content Plan, có thể xuất CSV từ Google Sheets, sau đó dùng **My Workspace → YouTube Audio → Nhập CSV**. Nên nhập thử một vài dòng, kiểm tra chữ tiếng Việt và trường ngày rồi mới nhập toàn bộ. Content CSV hỗ trợ dòng nhiều dòng trong script nếu xuất đúng CSV UTF-8.
- Khi xuất/nhập CSV, **không chứa bảng tuyển sinh/notes** (những mục đó nằm trong backup JSON của bản này).

### Trường dữ liệu bản này

Dữ liệu lưu vào khóa `vanispace_vscode_v1` trong `localStorage` của **từng origin**. File JSON gồm các mảng `contents`, `tasks`, `references`, `admissions`, `students`, `lessons` và `settings`.

Bản nháp kịch bản được giữ trong `localStorage` (key riêng) khi bạn đang sửa; **chỉ thao tác Lưu content mới ghi nội dung thành dữ liệu chính**.

## 7. Google Sheets và giới hạn của bản source

- Tab YouTube Audio có link Sheet đã cung cấp: `https://docs.google.com/spreadsheets/d/1TDEgpRGbeKghMRMwaFc-tsT_f8GxWSV3WePRxJr2qSU/edit`.
- **Chưa có đồng bộ Google Sheets hai chiều tự động.** Hiện chỉ có nút nhập/xuất CSV. Dán link Sheet không đồng nghĩa cấp quyền đọc/ghi.
- Để triển khai đồng bộ hai chiều an toàn thật sự cần Google OAuth/backend hoặc một dịch vụ trung gian có phân quyền; cần thiết kế mapping ID, xử lý xung đột và quyền xác thực. **Không đưa access token hoặc private API key vào source frontend.**
- **LocalStorage không phải database cloud:** không đồng bộ giữa thiết bị; có thể bị mất khi xóa dữ liệu trình duyệt; có quota (thường vài MB). Sao lưu JSON định kỳ; với nhiều kịch bản dài nên chuyển sang Supabase/Firebase/Postgres có authentication.
- **Không có tài khoản/đăng nhập:** nên giữ riêng tư cho dữ liệu học viên; đừng dùng công khai trên máy dùng chung. LocalStorage là dữ liệu của trình duyệt, không phải dữ liệu trên Vercel.
- Không có thông báo tự gửi cho lời hứa học viên. Vào tab “Ghi nhớ học viên” để xem lịch.

## 8. Quy tắc tính số liệu

- **Hoa hồng:** MOS 1 môn × 40.000đ; MOS 2 môn × 50.000đ; MOS 3 môn × 60.000đ; Tiếng Anh × 100.000đ.
- **Doanh thu:** nhập số tiền thực thu mỗi ngày; không tự nhân học phí để tạo doanh thu.
- **Đăng ký:** cộng số học viên nhập từng gói.
- **Tỷ lệ chuyển đổi:** tổng đăng ký / tổng lượt tiếp cận, hiển thị khi mẫu số > 0.
- **Năng suất kỳ:** các task có `dueDate` thuộc kỳ chọn; task hoàn thành khi `doneAt` có giá trị; tỷ lệ = đã hoàn thành / tổng task đến hạn. Năng suất theo hạn công việc khác với tổng số việc tick trong kỳ.
- **Hoàn thành đúng hạn:** `doneAt` không sau `dueDate` (theo ngày).
- **Engagement Rate:** tổng Likes+Comments+Shares+Saves của những bài có dữ liệu Views / tổng Views của các bài đó. Dữ liệu thiếu Views sẽ hiển thị `—` thay vì tạo số giả.
- Để một bài xuất hiện trong Analytics, chọn trạng thái **Đã đăng** và điền **Ngày đăng**; tiếp đó nhập số liệu nếu đã có.
- **Watch time trung bình:** trung bình gia quyền theo Views của các bài có đủ Views và watch time.

## 9. Kiểm thử

- Đã chạy `npm test` và `npm run build` trong môi trường tạo gói.
- Môi trường không cho mở trang bằng Chromium/Playwright nên **chưa xác nhận end-to-end UI trên trình duyệt thật**. Hãy kiểm thử nút Lưu, import/export và hiển thị trên máy trước khi nhập dữ liệu quan trọng.

**Đây là bản dùng và chỉnh sửa được, không bảo đảm giống 100% website gốc.**
