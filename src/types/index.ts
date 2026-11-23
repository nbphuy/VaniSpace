export type ProjectId = 'youtube' | 'morri' | 'mini_hippo' | 'tiktok';
export type TaskProjectId = ProjectId | 'personal';
export type ContentStatus = 'idea' | 'writing' | 'production' | 'scheduled' | 'published';
export type TaskPriority = 'low' | 'normal' | 'high';
export type CourseKey = 'mos_1' | 'mos_2' | 'mos_3' | 'english';
export type AdmissionSourceKey =
  | 'facebook'
  | 'tiktok'
  | 'zalo'
  | 'instagram'
  | 'referral'
  | 'direct'
  | 'other';

export interface ProjectMeta {
  id: ProjectId;
  name: string;
  subtitle: string;
  icon: string;
  color: string;
  bgSoft: string;
}

export interface Task {
  id: string;
  user_id?: string;
  title: string;
  project: TaskProjectId;
  priority: TaskPriority;
  due_date: string;
  done_at: string | null;
  created_at: string;
  updated_at?: string;
}

export interface ContentItem {
  id: string;
  user_id?: string;
  project: ProjectId;
  title: string;
  status: ContentStatus;
  platform: string;
  format: string;
  due_date: string;
  publish_date: string;
  hook: string;
  script: string;
  caption: string;
  hashtags: string;
  references: string;
  media_link: string;
  views: number | null;
  likes: number | null;
  comments: number | null;
  shares: number | null;
  saves: number | null;
  followers: number | null;
  watch_time: number | null;
  completion_rate: number | null;
  created_at: string;
  updated_at: string;
}

export interface ProjectReference {
  id: string;
  user_id?: string;
  project: ProjectId;
  title: string;
  url: string;
  note: string;
  created_at: string;
  updated_at?: string;
}

export type AdmissionSources = Record<AdmissionSourceKey, number>;

export interface AdmissionRecord {
  id: string;
  user_id?: string;
  report_date: string;
  reach: number;
  interested: number;
  consulted: number;
  mos_1: number;
  mos_2: number;
  mos_3: number;
  english: number;
  manual_revenue: number;
  sources: AdmissionSources;
  note: string;
  created_at?: string;
  updated_at: string;
}

export interface StudentNote {
  id: string;
  user_id?: string;
  name: string;
  course: CourseKey;
  needs: string;
  promise: string;
  remind_date: string;
  done: boolean;
  created_at: string;
  updated_at?: string;
}

export interface LessonNote {
  id: string;
  user_id?: string;
  title: string;
  category: string;
  tags: string[];
  body: string;
  takeaway: string;
  url: string;
  pinned: boolean;
  created_at: string;
  updated_at?: string;
}

export interface UserSettings {
  user_id?: string;
  sheet_url: string;
  display_name: string;
  updated_at?: string;
}

export interface VanispaceData {
  tasks: Task[];
  contents: ContentItem[];
  references: ProjectReference[];
  admissions: AdmissionRecord[];
  students: StudentNote[];
  lessons: LessonNote[];
  settings: UserSettings;
}

export type NavView = 'dashboard' | 'workspace' | 'analytics' | 'lessons' | 'settings';
