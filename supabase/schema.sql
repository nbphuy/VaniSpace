-- ============================================================================
-- Vanispace — Personal Work OS
-- Supabase PostgreSQL Schema + Row Level Security (RLS)
-- ============================================================================
-- Chạy toàn bộ file này trong Supabase Dashboard -> SQL Editor -> New Query.
-- Lưu ý: Cột `id` dùng kiểu `text` (mặc định gen_random_uuid()::text) để hỗ trợ
-- cả UUID mới và ID cũ khi Import JSON Backup từ phiên bản localStorage cũ.

-- 1. TASKS (Checklist công việc)
create table if not exists public.tasks (
  id text primary key default gen_random_uuid()::text,
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  project text not null default 'personal',
  priority text not null default 'normal' check (priority in ('low', 'normal', 'high')),
  due_date text not null default '',
  done_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_tasks_user_due on public.tasks (user_id, due_date);

alter table public.tasks enable row level security;

drop policy if exists "tasks_select_own" on public.tasks;
create policy "tasks_select_own" on public.tasks
  for select using (auth.uid() = user_id);

drop policy if exists "tasks_insert_own" on public.tasks;
create policy "tasks_insert_own" on public.tasks
  for insert with check (auth.uid() = user_id);

drop policy if exists "tasks_update_own" on public.tasks;
create policy "tasks_update_own" on public.tasks
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "tasks_delete_own" on public.tasks;
create policy "tasks_delete_own" on public.tasks
  for delete using (auth.uid() = user_id);


-- 2. CONTENTS (Content Plan cho 4 dự án)
create table if not exists public.contents (
  id text primary key default gen_random_uuid()::text,
  user_id uuid not null references auth.users(id) on delete cascade,
  project text not null check (project in ('youtube', 'morri', 'mini_hippo', 'tiktok')),
  title text not null,
  status text not null default 'idea' check (status in ('idea', 'writing', 'production', 'scheduled', 'published')),
  platform text not null default 'TikTok',
  format text not null default 'Video',
  due_date text not null default '',
  publish_date text not null default '',
  hook text not null default '',
  script text not null default '',
  caption text not null default '',
  hashtags text not null default '',
  "references" text not null default '',
  media_link text not null default '',
  views numeric,
  likes numeric,
  comments numeric,
  shares numeric,
  saves numeric,
  followers numeric,
  watch_time numeric,
  completion_rate numeric,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_contents_user_project on public.contents (user_id, project);
create index if not exists idx_contents_user_status_pub on public.contents (user_id, status, publish_date);

alter table public.contents enable row level security;

drop policy if exists "contents_select_own" on public.contents;
create policy "contents_select_own" on public.contents
  for select using (auth.uid() = user_id);

drop policy if exists "contents_insert_own" on public.contents;
create policy "contents_insert_own" on public.contents
  for insert with check (auth.uid() = user_id);

drop policy if exists "contents_update_own" on public.contents;
create policy "contents_update_own" on public.contents
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "contents_delete_own" on public.contents;
create policy "contents_delete_own" on public.contents
  for delete using (auth.uid() = user_id);


-- 3. PROJECT_REFERENCES (Kho tài liệu tham khảo theo dự án)
create table if not exists public.project_references (
  id text primary key default gen_random_uuid()::text,
  user_id uuid not null references auth.users(id) on delete cascade,
  project text not null check (project in ('youtube', 'morri', 'mini_hippo', 'tiktok')),
  title text not null,
  url text not null default '',
  note text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_refs_user_project on public.project_references (user_id, project);

alter table public.project_references enable row level security;

drop policy if exists "refs_select_own" on public.project_references;
create policy "refs_select_own" on public.project_references
  for select using (auth.uid() = user_id);

drop policy if exists "refs_insert_own" on public.project_references;
create policy "refs_insert_own" on public.project_references
  for insert with check (auth.uid() = user_id);

drop policy if exists "refs_update_own" on public.project_references;
create policy "refs_update_own" on public.project_references
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "refs_delete_own" on public.project_references;
create policy "refs_delete_own" on public.project_references
  for delete using (auth.uid() = user_id);


-- 4. ADMISSIONS (Báo cáo tuyển sinh Mini Hippo theo ngày)
create table if not exists public.admissions (
  id text primary key default gen_random_uuid()::text,
  user_id uuid not null references auth.users(id) on delete cascade,
  report_date text not null,
  reach integer not null default 0,
  interested integer not null default 0,
  consulted integer not null default 0,
  mos_1 integer not null default 0,
  mos_2 integer not null default 0,
  mos_3 integer not null default 0,
  english integer not null default 0,
  manual_revenue numeric not null default 0,
  sources jsonb not null default '{"facebook":0,"tiktok":0,"zalo":0,"instagram":0,"referral":0,"direct":0,"other":0}'::jsonb,
  note text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, report_date)
);

create index if not exists idx_admissions_user_date on public.admissions (user_id, report_date);

alter table public.admissions enable row level security;

drop policy if exists "admissions_select_own" on public.admissions;
create policy "admissions_select_own" on public.admissions
  for select using (auth.uid() = user_id);

drop policy if exists "admissions_insert_own" on public.admissions;
create policy "admissions_insert_own" on public.admissions
  for insert with check (auth.uid() = user_id);

drop policy if exists "admissions_update_own" on public.admissions;
create policy "admissions_update_own" on public.admissions
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "admissions_delete_own" on public.admissions;
create policy "admissions_delete_own" on public.admissions
  for delete using (auth.uid() = user_id);


-- 5. STUDENTS (Ghi nhớ học viên & lời hứa hẹn)
create table if not exists public.students (
  id text primary key default gen_random_uuid()::text,
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  course text not null default 'mos_1',
  needs text not null default '',
  promise text not null default '',
  remind_date text not null default '',
  done boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_students_user_remind on public.students (user_id, remind_date);

alter table public.students enable row level security;

drop policy if exists "students_select_own" on public.students;
create policy "students_select_own" on public.students
  for select using (auth.uid() = user_id);

drop policy if exists "students_insert_own" on public.students;
create policy "students_insert_own" on public.students
  for insert with check (auth.uid() = user_id);

drop policy if exists "students_update_own" on public.students;
create policy "students_update_own" on public.students
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "students_delete_own" on public.students;
create policy "students_delete_own" on public.students
  for delete using (auth.uid() = user_id);


-- 6. LESSONS (Điều tui học được)
create table if not exists public.lessons (
  id text primary key default gen_random_uuid()::text,
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  category text not null default 'Công việc',
  tags text[] not null default '{}',
  body text not null default '',
  takeaway text not null default '',
  url text not null default '',
  pinned boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_lessons_user_created on public.lessons (user_id, created_at desc);

alter table public.lessons enable row level security;

drop policy if exists "lessons_select_own" on public.lessons;
create policy "lessons_select_own" on public.lessons
  for select using (auth.uid() = user_id);

drop policy if exists "lessons_insert_own" on public.lessons;
create policy "lessons_insert_own" on public.lessons
  for insert with check (auth.uid() = user_id);

drop policy if exists "lessons_update_own" on public.lessons;
create policy "lessons_update_own" on public.lessons
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "lessons_delete_own" on public.lessons;
create policy "lessons_delete_own" on public.lessons
  for delete using (auth.uid() = user_id);


-- 7. USER_SETTINGS (Cấu hình cá nhân)
create table if not exists public.user_settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  sheet_url text not null default 'https://docs.google.com/spreadsheets/d/1TDEgpRGbeKghMRMwaFc-tsT_f8GxWSV3WePRxJr2qSU/edit',
  display_name text not null default 'Vani',
  updated_at timestamptz not null default now()
);

alter table public.user_settings enable row level security;

drop policy if exists "settings_select_own" on public.user_settings;
create policy "settings_select_own" on public.user_settings
  for select using (auth.uid() = user_id);

drop policy if exists "settings_insert_own" on public.user_settings;
create policy "settings_insert_own" on public.user_settings
  for insert with check (auth.uid() = user_id);

drop policy if exists "settings_update_own" on public.user_settings;
create policy "settings_update_own" on public.user_settings
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "settings_delete_own" on public.user_settings;
create policy "settings_delete_own" on public.user_settings
  for delete using (auth.uid() = user_id);
