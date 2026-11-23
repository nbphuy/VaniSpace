import { describe, expect, it } from 'vitest';
import {
  admissionsMonthly,
  buildAnalyticsOverview,
  commission,
  computePeriodAnalytics,
  conversionRate,
  engagement,
  engagementRate,
  monthlyChange,
  productivity,
  registrations,
} from './analytics';
import {
  importContentsFromCSV,
  parseAndValidateBackup,
  parseCSV,
  toCSVText,
} from './migration';
import { blankContent, scriptStats } from './utils';
import type { AdmissionRecord, ContentItem, Task } from '@/types';

describe('Mini Hippo Commission & Admissions', () => {
  it('computes commission strictly from course counts, never revenue', () => {
    const row = { mos_1: 2, mos_2: 1, mos_3: 3, english: 1 };
    // 2*40k + 1*50k + 3*60k + 1*100k = 80k + 50k + 180k + 100k = 410k
    expect(commission(row)).toBe(410_000);
    expect(registrations(row)).toBe(7);
  });

  it('aggregates monthly admissions, manual revenue, sources and conversion rate', () => {
    const rows: AdmissionRecord[] = [
      {
        id: '1',
        report_date: '2026-11-01',
        reach: 20,
        interested: 8,
        consulted: 5,
        mos_1: 2,
        mos_2: 0,
        mos_3: 0,
        english: 0,
        manual_revenue: 1_000_000,
        sources: { facebook: 12, tiktok: 0, zalo: 0, instagram: 0, referral: 0, direct: 0, other: 0 },
        note: '',
        updated_at: '2026-11-01T00:00:00Z',
      },
      {
        id: '2',
        report_date: '2026-11-02',
        reach: 10,
        interested: 4,
        consulted: 3,
        mos_1: 0,
        mos_2: 0,
        mos_3: 0,
        english: 1,
        manual_revenue: 1_500_000,
        sources: { facebook: 0, tiktok: 5, zalo: 0, instagram: 0, referral: 0, direct: 0, other: 0 },
        note: '',
        updated_at: '2026-11-02T00:00:00Z',
      },
      {
        id: '3',
        report_date: '2026-10-02',
        reach: 50,
        interested: 20,
        consulted: 10,
        mos_1: 0,
        mos_2: 0,
        mos_3: 9,
        english: 0,
        manual_revenue: 8_000_000,
        sources: { facebook: 0, tiktok: 0, zalo: 0, instagram: 0, referral: 0, direct: 0, other: 0 },
        note: '',
        updated_at: '2026-10-02T00:00:00Z',
      },
    ];

    const summary = admissionsMonthly(rows, '2026-11');
    expect(summary.reach).toBe(30);
    expect(summary.registrations).toBe(3);
    expect(summary.conversionRate).toBeCloseTo(10, 4);
    expect(summary.commission).toBe(180_000);
    expect(summary.revenue).toBe(2_500_000);
    expect(summary.sources.facebook).toBe(12);
    expect(summary.sources.tiktok).toBe(5);
    expect(conversionRate(3, 0)).toBeNull();
    expect(monthlyChange(120, 100)).toBeCloseTo(20, 4);
    expect(monthlyChange(120, 0)).toBeNull();
  });
});

describe('Dashboard Productivity', () => {
  it('computes due-date cohort, on-time completions (done_at <= due_date) and overdue', () => {
    const tasks: Task[] = [
      {
        id: 't1',
        title: 'On time',
        project: 'youtube',
        priority: 'normal',
        due_date: '2026-11-23',
        done_at: '2026-11-23T09:00:00Z',
        created_at: '2026-11-20T00:00:00Z',
      },
      {
        id: 't2',
        title: 'Overdue',
        project: 'morri',
        priority: 'high',
        due_date: '2026-11-24',
        done_at: null,
        created_at: '2026-11-20T00:00:00Z',
      },
      {
        id: 't3',
        title: 'Late done',
        project: 'mini_hippo',
        priority: 'low',
        due_date: '2026-11-23',
        done_at: '2026-11-24T09:00:00Z',
        created_at: '2026-11-20T00:00:00Z',
      },
    ];

    const result = productivity(tasks, 'week', '2026-11-25');
    expect(result.total).toBe(3);
    expect(result.done).toBe(2);
    expect(result.onTime).toBe(1);
    expect(result.late).toBe(1);
    expect(result.overdue).toBe(1);
    expect(result.percent).toBeCloseTo(66.6667, 2);
  });
});

describe('Social Media Analytics (ER & Weighted Watch Time)', () => {
  it('returns null ER when views are missing and calculates exact ER when present', () => {
    expect(engagementRate({ views: null, likes: 10 })).toBeNull();
    expect(engagementRate({ views: 100, likes: 3, comments: 2, shares: 1, saves: 4 })).toBe(10);
    expect(engagement({ likes: 2, shares: 1 })).toBe(3);
  });

  it('computes weighted average watch time by views and ignores non-published posts', () => {
    const p1: ContentItem = {
      ...blankContent('youtube'),
      id: 'c1',
      title: 'Video 1',
      status: 'published',
      publish_date: '2026-11-20',
      views: 1000,
      likes: 40,
      comments: 5,
      shares: 3,
      saves: 2,
      watch_time: 60,
    };
    const p2: ContentItem = {
      ...blankContent('youtube'),
      id: 'c2',
      title: 'Video 2',
      status: 'published',
      publish_date: '2026-11-22',
      views: 3000,
      likes: 100,
      comments: 20,
      shares: 10,
      saves: 20,
      watch_time: 100,
    };
    const draft: ContentItem = {
      ...blankContent('youtube'),
      id: 'c3',
      title: 'Draft ignored',
      status: 'writing',
      publish_date: '2026-11-22',
      views: 99999,
      watch_time: 500,
    };

    const overview = buildAnalyticsOverview([p1, p2, draft], {
      days: 30,
      project: 'all',
      platform: 'all',
      format: 'all',
      anchorDate: '2026-11-23',
    });

    expect(overview.current.postsCount).toBe(2);
    expect(overview.current.totalViews).toBe(4000);
    // Total engagement = 50 + 150 = 200; ER = 200 / 4000 * 100 = 5%
    expect(overview.current.engagementRate).toBeCloseTo(5, 4);
    // Weighted watch time = (1000*60 + 3000*100) / 4000 = 360000 / 4000 = 90s
    expect(overview.current.weightedWatchTime).toBeCloseTo(90, 4);

    // Posts without views should yield null ER
    const noViews = computePeriodAnalytics([{ ...p1, views: null }]);
    expect(noViews.engagementRate).toBeNull();
  });
});

describe('Script Stats, CSV & Legacy JSON Backup Migration', () => {
  it('calculates reading duration at 130 words/minute', () => {
    const text = Array(260).fill('từ').join(' ');
    const stats = scriptStats(text);
    expect(stats.words).toBe(260);
    expect(stats.minutes).toBe(2);
  });

  it('preserves multiline scripts in UTF-8 CSV roundtrip and imports Vietnamese headers', () => {
    const script = 'Đây là kịch bản\n' + 'audio, "cảm xúc"\n'.repeat(100);
    const csv = toCSVText([
      ['id', 'title', 'script'],
      ['abc', 'Tập 1', script],
    ]);
    expect(parseCSV(csv)[1][2]).toBe(script);

    const imported = importContentsFromCSV(
      [
        ['Title', 'Trạng thái', 'Content link'],
        ['Video thử', 'Đang viết', 'https://example.com'],
      ],
      'morri'
    );
    expect(imported[0].status).toBe('writing');
    expect(imported[0].references).toBe('https://example.com');
    expect(imported[0].project).toBe('morri');
  });

  it('rejects unknown JSON formats and normalizes legacy localStorage v1 backup', () => {
    expect(() => parseAndValidateBackup('{"contentItems":[]}')).toThrow();

    const legacy = JSON.stringify({
      version: 1,
      contents: [
        {
          id: 'old-1',
          project: 'mini',
          title: 'Bài cũ',
          status: 'published',
          dueDate: '2026-11-10',
          publishDate: '2026-11-12',
          watchTime: 45,
          views: 500,
        },
      ],
      tasks: [
        {
          id: 't-1',
          title: 'Việc cũ',
          project: 'mini',
          dueDate: '2026-11-10',
          doneAt: '2026-11-10T08:00:00Z',
        },
      ],
      admissions: [
        {
          id: 'a-1',
          date: '2026-11-10',
          reach: 15,
          mos1: 2,
          revenue: 1200000,
          sources: { facebook: 10 },
        },
      ],
      students: [{ id: 's-1', name: 'An', course: 'mos2', remindDate: '2026-11-25' }],
      lessons: [{ id: 'l-1', title: 'Bài học 1', body: 'Nội dung' }],
      references: [{ id: 'r-1', project: 'mini', title: 'Ref 1', url: 'https://example.com' }],
      settings: { sheetUrl: 'https://docs.google.com/spreadsheets/d/test' },
    });

    const normalized = parseAndValidateBackup(legacy);
    expect(normalized.contents[0].project).toBe('mini_hippo');
    expect(normalized.contents[0].publish_date).toBe('2026-11-12');
    expect(normalized.contents[0].watch_time).toBe(45);
    expect(normalized.tasks[0].project).toBe('mini_hippo');
    expect(normalized.tasks[0].done_at).toBe('2026-11-10T08:00:00Z');
    expect(normalized.admissions[0].report_date).toBe('2026-11-10');
    expect(normalized.admissions[0].mos_1).toBe(2);
    expect(normalized.admissions[0].manual_revenue).toBe(1200000);
    expect(normalized.students[0].course).toBe('mos_2');
    expect(normalized.references[0].project).toBe('mini_hippo');
    expect(normalized.settings.sheet_url).toBe('https://docs.google.com/spreadsheets/d/test');
  });
});
