import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import type {
  AdmissionSourceKey,
  ContentItem,
  ContentStatus,
  CourseKey,
  ProjectId,
  ProjectMeta,
  TaskProjectId,
} from '@/types';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const PROJECTS: ProjectMeta[] = [
  {
    id: 'youtube',
    name: 'YouTube Audio',
    subtitle: 'Viết kịch bản dài, lên lịch đăng và theo dõi số liệu YouTube.',
    icon: '🎧',
    color: '#c99bdf',
    bgSoft: '#f5ecfc',
  },
  {
    id: 'morri',
    name: 'Morri Homestay',
    subtitle: 'Content TikTok, Instagram và chiến dịch truyền thông.',
    icon: '🏡',
    color: '#e18eb7',
    bgSoft: '#fdebf3',
  },
  {
    id: 'mini_hippo',
    name: 'Mini Hippo',
    subtitle: 'Content, báo cáo tuyển sinh, hoa hồng và ghi nhớ học viên.',
    icon: '🎓',
    color: '#7cc1a6',
    bgSoft: '#eaf7f1',
  },
  {
    id: 'tiktok',
    name: 'TikTok tuyển sinh',
    subtitle: 'Video ngắn giải đáp thắc mắc và thu hút học viên.',
    icon: '📱',
    color: '#f0b875',
    bgSoft: '#fef4e6',
  },
];

export const STAGES: { id: ContentStatus; label: string; shortLabel: string; dotColor: string; badgeClass: string }[] = [
  {
    id: 'idea',
    label: 'Ý tưởng',
    shortLabel: 'Ý tưởng',
    dotColor: '#b794e8',
    badgeClass: 'bg-[#f4ecfe] text-[#7c4cc4] border-[#e4d4fb]',
  },
  {
    id: 'writing',
    label: 'Đang viết',
    shortLabel: 'Đang viết',
    dotColor: '#4db88a',
    badgeClass: 'bg-[#e8f8f0] text-[#28845d] border-[#c8eedc]',
  },
  {
    id: 'production',
    label: 'Đang sản xuất',
    shortLabel: 'Đang sản xuất',
    dotColor: '#e18eb7',
    badgeClass: 'bg-[#fdeaf3] text-[#bd4b85] border-[#f8cee1]',
  },
  {
    id: 'scheduled',
    label: 'Đã lên lịch',
    shortLabel: 'Đã lên lịch',
    dotColor: '#e8a24e',
    badgeClass: 'bg-[#fef3e4] text-[#b46d1e] border-[#fae0bc]',
  },
  {
    id: 'published',
    label: 'Đã đăng',
    shortLabel: 'Đã đăng',
    dotColor: '#5fa8d3',
    badgeClass: 'bg-[#eaf5fc] text-[#24729e] border-[#cbe5f6]',
  },
];

export const PLATFORMS = ['TikTok', 'Instagram', 'YouTube', 'Facebook', 'Khác'] as const;
export const FORMATS = ['Video ngắn', 'Video', 'Audio', 'Ảnh cuộn', 'Bài viết', 'Khác'] as const;
export const LESSON_CATEGORIES = ['Công việc', 'Cuộc sống', 'Kỹ năng', 'Ý tưởng', 'Khác'] as const;

export const SOURCE_NAMES: Record<AdmissionSourceKey, string> = {
  facebook: 'Facebook',
  tiktok: 'TikTok',
  zalo: 'Zalo',
  instagram: 'Instagram',
  referral: 'Giới thiệu',
  direct: 'Trực tiếp',
  other: 'Khác',
};

export const COMMISSIONS: Record<CourseKey, number> = {
  mos_1: 40_000,
  mos_2: 50_000,
  mos_3: 60_000,
  english: 100_000,
};

export const COURSE_NAMES: Record<CourseKey, string> = {
  mos_1: 'MOS 1 môn',
  mos_2: 'MOS 2 môn',
  mos_3: 'MOS 3 môn',
  english: 'Tiếng Anh',
};

export const DEFAULT_SHEET_URL =
  'https://docs.google.com/spreadsheets/d/1TDEgpRGbeKghMRMwaFc-tsT_f8GxWSV3WePRxJr2qSU/edit';

export const pad = (n: number): string => String(n).padStart(2, '0');

export const dateLocal = (d: Date = new Date()): string =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export const monday = (d: string): string => {
  const x = new Date(`${d}T12:00:00`);
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
  return dateLocal(x);
};

export const sunday = (d: string): string => {
  const x = new Date(`${monday(d)}T12:00:00`);
  x.setDate(x.getDate() + 6);
  return dateLocal(x);
};

export const isoMonth = (d: string): string => String(d || '').slice(0, 7);

export const safeNumber = (v: unknown): number => {
  if (v === '' || v === null || v === undefined) return 0;
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : 0;
};

export const nullableNumber = (v: unknown): number | null => {
  if (v === '' || v === null || v === undefined) return null;
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? n : null;
};

export const fmt = (n: number | null | undefined, maxDecimals = 1): string =>
  new Intl.NumberFormat('vi-VN', { maximumFractionDigits: maxDecimals }).format(safeNumber(n));

export const money = (n: number | null | undefined): string =>
  `${new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 0 }).format(safeNumber(n))}đ`;

export const dateView = (d: string | null | undefined): string => {
  if (!d) return '—';
  const x = new Date(`${d.slice(0, 10)}T12:00:00`);
  if (Number.isNaN(x.getTime())) return String(d);
  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(x);
};

export const dateShort = (d: string | null | undefined): string => {
  if (!d) return '—';
  const parts = d.slice(0, 10).split('-');
  if (parts.length !== 3) return d;
  return `${parts[2]}-${parts[1]}`;
};

export const fullVietnameseDate = (d: Date = new Date()): string => {
  const days = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
  return `${days[d.getDay()]}, ${d.getDate()} tháng ${d.getMonth() + 1}, ${d.getFullYear()}`;
};

export const uid = (): string =>
  globalThis.crypto?.randomUUID?.() || `id-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;

export const normalizeProjectId = (raw: unknown): ProjectId => {
  const v = String(raw || '').trim().toLowerCase();
  if (v === 'mini' || v === 'mini_hippo' || v === 'mini hippo') return 'mini_hippo';
  if (v === 'youtube' || v === 'youtube audio') return 'youtube';
  if (v === 'morri' || v === 'morri homestay') return 'morri';
  if (v === 'tiktok' || v === 'tiktok tuyển sinh') return 'tiktok';
  return 'youtube';
};

export const normalizeTaskProjectId = (raw: unknown): TaskProjectId => {
  const v = String(raw || '').trim().toLowerCase();
  if (!v || v === 'personal' || v === 'cá nhân') return 'personal';
  return normalizeProjectId(v);
};

export const normalizeCourseKey = (raw: unknown): CourseKey => {
  const v = String(raw || '').trim().toLowerCase();
  if (v === 'mos1' || v === 'mos_1') return 'mos_1';
  if (v === 'mos2' || v === 'mos_2') return 'mos_2';
  if (v === 'mos3' || v === 'mos_3') return 'mos_3';
  if (v === 'english' || v === 'tiếng anh') return 'english';
  return 'mos_1';
};

export const projectMeta = (id: string): ProjectMeta | undefined =>
  PROJECTS.find((p) => p.id === id);

export const projectName = (id: string): string =>
  PROJECTS.find((p) => p.id === id)?.name || 'Cá nhân';

export const stageMeta = (id: ContentStatus) =>
  STAGES.find((s) => s.id === id) || STAGES[0];

export const percent = (a: number, b: number): number => (b > 0 ? Math.round((a / b) * 100) : 0);

export const sum = <T>(arr: T[], fn: (item: T) => unknown): number =>
  arr.reduce((acc, item) => acc + safeNumber(fn(item)), 0);

export const safeUrl = (x: string | null | undefined): string => {
  if (!x) return '';
  try {
    const u = new URL(x.trim());
    return ['http:', 'https:'].includes(u.protocol) ? u.href : '';
  } catch {
    return '';
  }
};

export const truncate = (s: string | null | undefined, n = 75): string => {
  const str = String(s || '');
  return str.length > n ? `${str.slice(0, n)}…` : str;
};

export const blankContent = (project: ProjectId = 'youtube'): ContentItem => {
  const now = new Date().toISOString();
  return {
    id: uid(),
    project,
    title: '',
    status: 'idea',
    platform: project === 'youtube' ? 'YouTube' : 'TikTok',
    format: project === 'youtube' ? 'Audio' : 'Video ngắn',
    due_date: '',
    publish_date: '',
    hook: '',
    script: '',
    caption: '',
    hashtags: '',
    references: '',
    media_link: '',
    views: null,
    likes: null,
    comments: null,
    shares: null,
    saves: null,
    followers: null,
    watch_time: null,
    completion_rate: null,
    created_at: now,
    updated_at: now,
  };
};

export function downloadFile(name: string, text: string, type = 'application/json') {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

/** Real-time script metrics at 130 words/minute reading speed */
export function scriptStats(script: string) {
  const text = script || '';
  const chars = text.length;
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  const minutes = words / 130;
  return { chars, words, minutes };
}
