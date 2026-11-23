import { z } from 'zod';
import type {
  AdmissionRecord,
  AdmissionSources,
  ContentItem,
  ContentStatus,
  LessonNote,
  ProjectId,
  ProjectReference,
  StudentNote,
  Task,
  TaskPriority,
  UserSettings,
  VanispaceData,
} from '@/types';
import {
  blankContent,
  DEFAULT_SHEET_URL,
  normalizeCourseKey,
  normalizeProjectId,
  normalizeTaskProjectId,
  nullableNumber,
  safeNumber,
  safeUrl,
  uid,
} from './utils';

const VALID_STATUSES: ContentStatus[] = [
  'idea',
  'writing',
  'production',
  'scheduled',
  'published',
];

const STAGE_ALIASES: Record<string, ContentStatus> = {
  'ý tưởng': 'idea',
  'đang viết': 'writing',
  'đang sản xuất': 'production',
  'chờ duyệt': 'production',
  'đã lên lịch': 'scheduled',
  'đã đăng': 'published',
};

export function normalizeStatus(raw: unknown): ContentStatus {
  const s = String(raw || '').trim().toLowerCase();
  if (s in STAGE_ALIASES) return STAGE_ALIASES[s];
  if ((VALID_STATUSES as string[]).includes(s)) return s as ContentStatus;
  return 'idea';
}

function normalizePriority(raw: unknown): TaskPriority {
  const p = String(raw || '').trim().toLowerCase();
  if (p === 'high' || p === 'cao') return 'high';
  if (p === 'low' || p === 'thấp') return 'low';
  return 'normal';
}

const rawBackupSchema = z.object({
  version: z.number().optional(),
  contents: z.array(z.record(z.unknown())),
  tasks: z.array(z.record(z.unknown())),
  references: z.array(z.record(z.unknown())).optional().default([]),
  admissions: z.array(z.record(z.unknown())),
  students: z.array(z.record(z.unknown())).optional().default([]),
  lessons: z.array(z.record(z.unknown())).optional().default([]),
  settings: z.record(z.unknown()).optional(),
});

/**
 * Validates and normalizes JSON backup from either legacy localStorage v1
 * or Vanispace v2 Supabase export.
 */
export function parseAndValidateBackup(rawJson: string): VanispaceData {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    throw new Error('File JSON bị lỗi cú pháp, không thể đọc được.');
  }

  const check = rawBackupSchema.safeParse(parsed);
  if (!check.success) {
    throw new Error(
      'Đây chưa phải file JSON backup hợp lệ của Vanispace (thiếu contents, tasks hoặc admissions). Không ghi đè dữ liệu để tránh mất thông tin.'
    );
  }

  const d = check.data;
  const now = new Date().toISOString();

  const tasks: Task[] = d.tasks
    .filter((x) => String(x.title || '').trim())
    .map((x) => ({
      id: String(x.id || uid()),
      title: String(x.title).trim(),
      project: normalizeTaskProjectId(x.project),
      priority: normalizePriority(x.priority),
      due_date: String(x.due_date ?? x.dueDate ?? ''),
      done_at: x.done_at ? String(x.done_at) : x.doneAt ? String(x.doneAt) : null,
      created_at: String(x.created_at ?? x.createdAt ?? now),
      updated_at: String(x.updated_at ?? x.updatedAt ?? now),
    }));

  const contents: ContentItem[] = d.contents
    .filter((x) => String(x.title || '').trim())
    .map((x) => ({
      id: String(x.id || uid()),
      project: normalizeProjectId(x.project),
      title: String(x.title).trim(),
      status: normalizeStatus(x.status),
      platform: String(x.platform || 'TikTok'),
      format: String(x.format || 'Video'),
      due_date: String(x.due_date ?? x.dueDate ?? ''),
      publish_date: String(x.publish_date ?? x.publishDate ?? ''),
      hook: String(x.hook ?? ''),
      script: String(x.script ?? ''),
      caption: String(x.caption ?? ''),
      hashtags: String(x.hashtags ?? ''),
      references: String(x.references ?? ''),
      media_link: String(x.media_link ?? x.mediaLink ?? ''),
      views: nullableNumber(x.views),
      likes: nullableNumber(x.likes),
      comments: nullableNumber(x.comments),
      shares: nullableNumber(x.shares),
      saves: nullableNumber(x.saves),
      followers: nullableNumber(x.followers),
      watch_time: nullableNumber(x.watch_time ?? x.watchTime),
      completion_rate: nullableNumber(x.completion_rate ?? x.completionRate),
      created_at: String(x.created_at ?? x.createdAt ?? now),
      updated_at: String(x.updated_at ?? x.updatedAt ?? now),
    }));

  const references: ProjectReference[] = d.references
    .filter((x) => String(x.title || '').trim())
    .map((x) => ({
      id: String(x.id || uid()),
      project: normalizeProjectId(x.project),
      title: String(x.title).trim(),
      url: safeUrl(String(x.url ?? '')),
      note: String(x.note ?? ''),
      created_at: String(x.created_at ?? x.createdAt ?? now),
    }));

  const admissions: AdmissionRecord[] = d.admissions
    .filter((x) => String(x.report_date ?? x.date ?? '').trim())
    .map((x) => {
      const rawSources = (x.sources && typeof x.sources === 'object'
        ? x.sources
        : {}) as Record<string, unknown>;
      const sources: AdmissionSources = {
        facebook: safeNumber(rawSources.facebook),
        tiktok: safeNumber(rawSources.tiktok),
        zalo: safeNumber(rawSources.zalo),
        instagram: safeNumber(rawSources.instagram),
        referral: safeNumber(rawSources.referral),
        direct: safeNumber(rawSources.direct),
        other: safeNumber(rawSources.other),
      };
      return {
        id: String(x.id || uid()),
        report_date: String(x.report_date ?? x.date),
        reach: safeNumber(x.reach),
        interested: safeNumber(x.interested),
        consulted: safeNumber(x.consulted),
        mos_1: safeNumber(x.mos_1 ?? x.mos1),
        mos_2: safeNumber(x.mos_2 ?? x.mos2),
        mos_3: safeNumber(x.mos_3 ?? x.mos3),
        english: safeNumber(x.english),
        manual_revenue: safeNumber(x.manual_revenue ?? x.revenue),
        sources,
        note: String(x.note ?? ''),
        updated_at: String(x.updated_at ?? x.updatedAt ?? now),
      };
    });

  const students: StudentNote[] = d.students
    .filter((x) => String(x.name || '').trim())
    .map((x) => ({
      id: String(x.id || uid()),
      name: String(x.name).trim(),
      course: normalizeCourseKey(x.course),
      needs: String(x.needs ?? ''),
      promise: String(x.promise ?? ''),
      remind_date: String(x.remind_date ?? x.remindDate ?? ''),
      done: Boolean(x.done),
      created_at: String(x.created_at ?? x.createdAt ?? now),
    }));

  const lessons: LessonNote[] = d.lessons
    .filter((x) => String(x.title || '').trim())
    .map((x) => ({
      id: String(x.id || uid()),
      title: String(x.title).trim(),
      category: String(x.category || 'Công việc'),
      tags: Array.isArray(x.tags) ? x.tags.map((t) => String(t)) : [],
      body: String(x.body ?? ''),
      takeaway: String(x.takeaway ?? ''),
      url: safeUrl(String(x.url ?? '')),
      pinned: Boolean(x.pinned),
      created_at: String(x.created_at ?? x.createdAt ?? now),
    }));

  const settings: UserSettings = {
    sheet_url: String(d.settings?.sheet_url ?? d.settings?.sheetUrl ?? DEFAULT_SHEET_URL),
    display_name: String(d.settings?.display_name ?? d.settings?.displayName ?? 'Vani'),
  };

  return { tasks, contents, references, admissions, students, lessons, settings };
}

export function buildBackupJson(data: VanispaceData): string {
  return JSON.stringify(
    {
      version: 2,
      exportedAt: new Date().toISOString(),
      contents: data.contents,
      tasks: data.tasks,
      references: data.references,
      admissions: data.admissions,
      students: data.students,
      lessons: data.lessons,
      settings: data.settings,
    },
    null,
    2
  );
}

/** RFC-4180 CSV parser supporting UTF-8 BOM and multiline quoted script cells */
export function parseCSV(src: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;

  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quoted) {
      if (c === '"' && src[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (c === '"') {
        quoted = false;
      } else {
        cell += c;
      }
    } else if (c === '"') {
      quoted = true;
    } else if (c === ',') {
      row.push(cell);
      cell = '';
    } else if (c === '\n') {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else if (c !== '\r') {
      cell += c;
    }
  }
  if (quoted) throw new Error('CSV không hợp lệ: dấu ngoặc kép chưa đóng');
  if (cell || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows;
}

export function toCSVText(rows: (string | number | null | undefined)[][]): string {
  return (
    '\ufeff' +
    rows
      .map((r) => r.map((v) => '"' + String(v ?? '').replaceAll('"', '""') + '"').join(','))
      .join('\r\n')
  );
}

export const CSV_EXPORT_COLUMNS: (keyof ContentItem)[] = [
  'id',
  'project',
  'title',
  'status',
  'platform',
  'format',
  'due_date',
  'publish_date',
  'hook',
  'script',
  'caption',
  'hashtags',
  'references',
  'media_link',
  'views',
  'likes',
  'comments',
  'shares',
  'saves',
  'followers',
  'watch_time',
  'completion_rate',
  'created_at',
  'updated_at',
];

export function exportContentsToCSV(contents: ContentItem[]): string {
  const rows = [
    CSV_EXPORT_COLUMNS,
    ...contents.map((c) => CSV_EXPORT_COLUMNS.map((k) => c[k] ?? '')),
  ];
  return toCSVText(rows);
}

export function importContentsFromCSV(
  rows: string[][],
  defaultProject: ProjectId = 'youtube'
): ContentItem[] {
  if (rows.length < 2) throw new Error('CSV trống hoặc thiếu dòng dữ liệu');

  const headers = rows[0].map((x) => String(x).replace(/^\ufeff/, '').trim().toLowerCase());
  const headerMap: Record<string, string[]> = {
    id: ['id', 'content id'],
    project: ['project', 'dự án'],
    title: ['title', 'tiêu đề', 'chủ đề / content', 'chủ đề'],
    status: ['status', 'trạng thái'],
    platform: ['platform', 'nền tảng'],
    format: ['format', 'định dạng'],
    due_date: ['due_date', 'duedate', 'deadline'],
    publish_date: ['publish_date', 'publishdate', 'ngày air', 'ngày đăng'],
    hook: ['hook'],
    script: ['script', 'kịch bản', 'nội dung'],
    caption: ['caption'],
    hashtags: ['hashtags', 'hashtag group'],
    references: ['references', 'content link', 'link tham khảo'],
    media_link: ['media_link', 'medialink', 'media link'],
    views: ['views', 'lượt xem'],
    likes: ['likes'],
    comments: ['comments'],
    shares: ['shares'],
    saves: ['saves'],
    followers: ['followers'],
    watch_time: ['watch_time', 'watchtime'],
    completion_rate: ['completion_rate', 'completionrate'],
  };

  const indexes = Object.fromEntries(
    Object.entries(headerMap).map(([k, aliases]) => [
      k,
      headers.findIndex((h) => aliases.includes(h)),
    ])
  );

  if (indexes.title < 0) {
    throw new Error('Không tìm thấy cột Title / Tiêu đề trong file CSV');
  }

  const parsed: ContentItem[] = [];
  for (const cells of rows.slice(1)) {
    if (!cells.some((x) => String(x).trim())) continue;
    const base = blankContent(defaultProject);
    const get = (key: string) => (indexes[key] >= 0 ? cells[indexes[key]] ?? '' : undefined);

    const title = String(get('title') ?? '').trim();
    if (!title) continue;

    const item: ContentItem = {
      ...base,
      id: String(get('id') || '').trim() || uid(),
      project: get('project') ? normalizeProjectId(get('project')) : defaultProject,
      title,
      status: get('status') !== undefined ? normalizeStatus(get('status')) : 'idea',
      platform: String(get('platform') || base.platform),
      format: String(get('format') || base.format),
      due_date: String(get('due_date') ?? ''),
      publish_date: String(get('publish_date') ?? ''),
      hook: String(get('hook') ?? ''),
      script: String(get('script') ?? ''),
      caption: String(get('caption') ?? ''),
      hashtags: String(get('hashtags') ?? ''),
      references: String(get('references') ?? ''),
      media_link: String(get('media_link') ?? ''),
      views: nullableNumber(get('views')),
      likes: nullableNumber(get('likes')),
      comments: nullableNumber(get('comments')),
      shares: nullableNumber(get('shares')),
      saves: nullableNumber(get('saves')),
      followers: nullableNumber(get('followers')),
      watch_time: nullableNumber(get('watch_time')),
      completion_rate: nullableNumber(get('completion_rate')),
      updated_at: new Date().toISOString(),
    };
    parsed.push(item);
  }

  return parsed;
}
