# Hướng dẫn thiết lập Supabase & Biến môi trường cho Vanispace

Tài liệu này tổng hợp **tất cả** các bước cần thiết để bạn kết nối Vanispace với **Supabase** (PostgreSQL + Auth + RLS) và triển khai lên Vercel (hoặc chạy cục bộ).

---

## Bước 1: Tạo Project trên Supabase
1. Truy cập [https://supabase.com](https://supabase.com) và đăng nhập.
2. Nhấn **New Project**, chọn Organization, đặt tên `vanispace`, đặt mật khẩu Database (nhớ lưu lại), chọn Region gần Việt Nam nhất (ví dụ: **Singapore `ap-southeast-1`**).
3. Chờ khoảng 1–2 phút để project khởi tạo xong.

---

## Bước 2: Chạy SQL Schema & Bật Row Level Security (RLS)
1. Trong Supabase Dashboard, vào mục **SQL Editor** ở thanh bên trái -> nhấn **New query**.
2. Mở file `supabase/schema.sql` trong thư mục dự án, copy toàn bộ nội dung và dán vào SQL Editor.
3. Nhấn **Run** (hoặc `Ctrl + Enter`).
4. Kiểm tra trong mục **Table Editor**: bạn sẽ thấy đủ 7 bảng:
   - `tasks`
   - `contents`
   - `project_references`
   - `admissions`
   - `students`
   - `lessons`
   - `user_settings`
   Tất cả đều đã bật **RLS** (`auth.uid() = user_id`).

---

## Bước 3: Lấy API Keys và tạo file `.env`
1. Trong Supabase Dashboard, vào **Project Settings** (biểu tượng bánh răng) -> **API** (hoặc **Data API** / **API Keys**).
2. Copy 2 thông tin:
   - **Project URL** (dạng `https://xxxxxxxxxxxx.supabase.co`)
   - **anon / public key** (chuỗi JWT hoặc `sb_publishable_...`)
3. Tại thư mục gốc dự án (`vanispace/`), tạo file `.env` (copy từ `.env.example`):

```env
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-public-key
```

> **Lưu ý bảo mật:** Tuyệt đối **không** dùng `service_role` key ở Frontend. Chỉ dùng `anon` / `public` key vì toàn bộ dữ liệu đã được bảo vệ bởi RLS.

---

## Bước 4: Cấu hình Đăng nhập (Email/Password & Google OAuth)

### 4.1. Email / Password
- Mặc định Supabase đã bật **Email** provider tại **Authentication -> Providers -> Email**.
- Nếu muốn đăng ký tài khoản mới và vào thẳng app mà không cần xác nhận email (tiện cho cá nhân): tắt tùy chọn **Confirm email** trong **Authentication -> Providers -> Email**.

### 4.2. Google OAuth (Đăng nhập bằng Google)
1. Truy cập [Google Cloud Console](https://console.cloud.google.com/) -> chọn/tạo Project -> **APIs & Services -> OAuth consent screen** (chọn External, điền tên app `Vanispace`, email hỗ trợ).
2. Vào **Credentials -> Create Credentials -> OAuth client ID -> Web application**.
3. Tại mục **Authorized redirect URIs**, thêm Redirect URI lấy từ Supabase (**Authentication -> Providers -> Google -> Callback URL**):
   ```
   https://<YOUR-PROJECT-ID>.supabase.co/auth/v1/callback
   ```
4. Copy **Client ID** và **Client Secret** từ Google Cloud Console, dán vào **Supabase -> Authentication -> Providers -> Google**, bật **Enable Sign in with Google** và nhấn **Save**.
5. Trong **Supabase -> Authentication -> URL Configuration**:
   - **Site URL:** `http://localhost:5173` (khi chạy local) hoặc domain Vercel của bạn (ví dụ `https://vanispace.vercel.app`).
   - **Redirect URLs:** thêm cả `http://localhost:5173/**` và `https://vanispace.vercel.app/**`.

---

## Bước 5: Chạy ứng dụng & Di chuyển dữ liệu cũ (Migration)
1. Chạy lệnh cài đặt và khởi động:
   ```bash
   npm install
   npm run dev
   ```
2. Mở trình duyệt tại `http://localhost:5173`, đăng nhập bằng tài khoản của bạn.
3. Nếu bạn có file sao lưu `.json` từ phiên bản Vanispace cũ (`localStorage`), vào mục **Sao lưu & Cài đặt** (ở góc dưới thanh bên trái) -> nhấn **Nhập file JSON Backup** để đưa toàn bộ dữ liệu cũ lên Supabase an toàn.

---

## Bước 6: Triển khai lên Vercel (Tùy chọn)
1. Đẩy mã nguồn lên GitHub và import vào [Vercel](https://vercel.com).
2. Trong **Project Settings -> Environment Variables** trên Vercel, thêm 2 biến:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
3. Deploy và cập nhật **Site URL** trong Supabase Authentication sang domain Vercel.
