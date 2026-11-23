import type {
  AdmissionRecord,
  AdmissionSourceKey,
  ContentItem,
  CourseKey,
  ProjectId,
  Task,
} from '@/types';
import { COMMISSIONS, dateLocal, monday, safeNumber, sum, sunday } from './utils';

export type ProductivityScope = 'day' | 'week' | 'month';

export function commission(
  row: Partial<Record<CourseKey, number | string | null | undefined>>
): number {
  return (Object.keys(COMMISSIONS) as CourseKey[]).reduce(
    (acc, key) => acc + safeNumber(row[key]) * COMMISSIONS[key],
    0
  );
}

export function registrations(
  row: Partial<Record<CourseKey, number | string | null | undefined>>
): number {
  return (Object.keys(COMMISSIONS) as CourseKey[]).reduce(
    (acc, key) => acc + safeNumber(row[key]),
    0
  );
}

export function conversionRate(totalRegistrations: number, totalReach: number): number | null {
  return totalReach > 0 ? (totalRegistrations / totalReach) * 100 : null;
}

export function engagement(
  row: Pick<Partial<ContentItem>, 'likes' | 'comments' | 'shares' | 'saves'>
): number {
  return (
    safeNumber(row.likes) +
    safeNumber(row.comments) +
    safeNumber(row.shares) +
    safeNumber(row.saves)
  );
}

export function hasEngagementData(row: Partial<ContentItem>): boolean {
  return (['likes', 'comments', 'shares', 'saves'] as const).some(
    (k) => row[k] !== null && row[k] !== undefined && String(row[k]) !== ''
  );
}

export function engagementRate(
  row: Pick<Partial<ContentItem>, 'views' | 'likes' | 'comments' | 'shares' | 'saves'>
): number | null {
  const v = safeNumber(row.views);
  return v > 0 ? (engagement(row) / v) * 100 : null;
}

export interface ProductivityResult {
  items: Task[];
  done: number;
  total: number;
  onTime: number;
  late: number;
  overdue: number;
  percent: number | null;
}

export function productivity(
  tasks: Task[],
  scope: ProductivityScope,
  anchor?: string
): ProductivityResult {
  const current = anchor || dateLocal();
  const start =
    scope === 'day'
      ? current
      : scope === 'week'
        ? monday(current)
        : `${current.slice(0, 7)}-01`;
  const end =
    scope === 'day'
      ? current
      : scope === 'week'
        ? sunday(current)
        : `${current.slice(0, 7)}-31`;

  // Cohort of tasks due in the selected period. Tasks completed earlier still count.
  const items = tasks.filter((x) => Boolean(x.due_date) && x.due_date >= start && x.due_date <= end);
  const doneItems = items.filter((x) => Boolean(x.done_at));
  const onTime = doneItems.filter((x) => (x.done_at || '').slice(0, 10) <= x.due_date).length;
  const overdue = items.filter((x) => !x.done_at && x.due_date < current).length;

  return {
    items,
    done: doneItems.length,
    total: items.length,
    onTime,
    late: doneItems.length - onTime,
    overdue,
    percent: items.length > 0 ? (doneItems.length / items.length) * 100 : null,
  };
}

export interface MonthlyAdmissionsSummary {
  rows: AdmissionRecord[];
  reach: number;
  interested: number;
  consulted: number;
  registrations: number;
  conversionRate: number | null;
  revenue: number;
  commission: number;
  counts: Record<CourseKey, number>;
  sources: Record<AdmissionSourceKey, number>;
}

const SOURCE_KEYS: AdmissionSourceKey[] = [
  'facebook',
  'tiktok',
  'zalo',
  'instagram',
  'referral',
  'direct',
  'other',
];

export function admissionsMonthly(
  rows: AdmissionRecord[],
  month: string
): MonthlyAdmissionsSummary {
  const subset = rows.filter((x) => (x.report_date || '').slice(0, 7) === month);
  const counts = Object.fromEntries(
    (Object.keys(COMMISSIONS) as CourseKey[]).map((k) => [k, sum(subset, (r) => r[k])])
  ) as Record<CourseKey, number>;
  const sources = Object.fromEntries(
    SOURCE_KEYS.map((k) => [k, sum(subset, (r) => r.sources?.[k])])
  ) as Record<AdmissionSourceKey, number>;
  const totalReach = sum(subset, (r) => r.reach);
  const totalRegs = sum(subset, (r) => registrations(r));

  return {
    rows: subset,
    reach: totalReach,
    interested: sum(subset, (r) => r.interested),
    consulted: sum(subset, (r) => r.consulted),
    registrations: totalRegs,
    conversionRate: conversionRate(totalRegs, totalReach),
    revenue: sum(subset, (r) => r.manual_revenue),
    commission: sum(subset, (r) => commission(r)),
    counts,
    sources,
  };
}

export function monthlyChange(current: number, previous: number): number | null {
  return previous > 0 ? ((current - previous) / previous) * 100 : null;
}

export interface AnalyticsFilter {
  days: number;
  project: ProjectId | 'all';
  platform: string;
  format: string;
  anchorDate?: string;
}

export interface AnalyticsPeriodStats {
  posts: ContentItem[];
  postsCount: number;
  postsWithViewsCount: number;
  postsWithFollowersCount: number;
  postsWithWatchTimeCount: number;
  totalViews: number;
  hasViews: boolean;
  totalEngagement: number;
  hasEngagement: boolean;
  engagementRate: number | null;
  totalFollowers: number;
  hasFollowers: boolean;
  avgViewsPerPost: number | null;
  weightedWatchTime: number | null;
  avgCompletionRate: number | null;
}

export function computePeriodAnalytics(posts: ContentItem[]): AnalyticsPeriodStats {
  const withViews = posts.filter((c) => c.views !== null && c.views !== undefined);
  const totalViews = sum(withViews, (c) => c.views);
  const totalEngagement = sum(posts, (c) => engagement(c));
  const engWithViews = sum(withViews, (c) => engagement(c));
  const hasEng = posts.some((c) => hasEngagementData(c));
  const er = totalViews > 0 ? (engWithViews / totalViews) * 100 : null;

  const watchPosts = posts.filter(
    (c) => c.watch_time !== null && c.watch_time !== undefined && safeNumber(c.views) > 0
  );
  const watchViews = sum(watchPosts, (c) => c.views);
  const weightedWatchTime =
    watchViews > 0
      ? sum(watchPosts, (c) => safeNumber(c.watch_time) * safeNumber(c.views)) / watchViews
      : null;

  const completionPosts = posts.filter(
    (c) => c.completion_rate !== null && c.completion_rate !== undefined
  );
  const avgCompletionRate =
    completionPosts.length > 0
      ? sum(completionPosts, (c) => c.completion_rate) / completionPosts.length
      : null;

  const followerPosts = posts.filter((c) => c.followers !== null && c.followers !== undefined);
  const totalFollowers = sum(followerPosts, (c) => c.followers);

  return {
    posts,
    postsCount: posts.length,
    postsWithViewsCount: withViews.length,
    postsWithFollowersCount: followerPosts.length,
    postsWithWatchTimeCount: watchPosts.length,
    totalViews,
    hasViews: withViews.length > 0,
    totalEngagement,
    hasEngagement: hasEng,
    engagementRate: er,
    totalFollowers,
    hasFollowers: followerPosts.length > 0,
    avgViewsPerPost: withViews.length > 0 ? totalViews / withViews.length : null,
    weightedWatchTime,
    avgCompletionRate,
  };
}

export function filterPublishedContents(
  contents: ContentItem[],
  from: string,
  to: string,
  project: ProjectId | 'all',
  platform: string,
  format: string
): ContentItem[] {
  return contents.filter(
    (c) =>
      c.status === 'published' &&
      Boolean(c.publish_date) &&
      c.publish_date >= from &&
      c.publish_date <= to &&
      (project === 'all' || c.project === project) &&
      (platform === 'all' || c.platform === platform) &&
      (format === 'all' || c.format === format)
  );
}

export function buildAnalyticsOverview(contents: ContentItem[], filter: AnalyticsFilter) {
  const anchor = filter.anchorDate || dateLocal();
  const endDate = new Date(`${anchor}T12:00:00`);
  const startDate = new Date(endDate);
  startDate.setDate(startDate.getDate() - filter.days + 1);
  const from = dateLocal(startDate);

  const prevEnd = new Date(startDate);
  prevEnd.setDate(prevEnd.getDate() - 1);
  const prevStart = new Date(prevEnd);
  prevStart.setDate(prevStart.getDate() - filter.days + 1);

  const currentPosts = filterPublishedContents(
    contents,
    from,
    anchor,
    filter.project,
    filter.platform,
    filter.format
  );
  const previousPosts = filterPublishedContents(
    contents,
    dateLocal(prevStart),
    dateLocal(prevEnd),
    filter.project,
    filter.platform,
    filter.format
  );

  const current = computePeriodAnalytics(currentPosts);
  const previous = computePeriodAnalytics(previousPosts);

  // Trend grouped by publish_date
  const byDate = new Map<
    string,
    { date: string; views: number; engagement: number; followers: number; posts: number }
  >();
  for (const post of currentPosts) {
    const key = post.publish_date.slice(0, 10);
    const existing = byDate.get(key) || {
      date: key,
      views: 0,
      engagement: 0,
      followers: 0,
      posts: 0,
    };
    existing.views += safeNumber(post.views);
    existing.engagement += engagement(post);
    existing.followers += safeNumber(post.followers);
    existing.posts += 1;
    byDate.set(key, existing);
  }
  const trend = [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date));

  // Format breakdown
  const formatMap = new Map<string, { format: string; posts: number; views: number; engagement: number }>();
  for (const post of currentPosts) {
    const f = post.format || 'Khác';
    const item = formatMap.get(f) || { format: f, posts: 0, views: 0, engagement: 0 };
    item.posts += 1;
    item.views += safeNumber(post.views);
    item.engagement += engagement(post);
    formatMap.set(f, item);
  }
  const formats = [...formatMap.values()].sort((a, b) => b.engagement - a.engagement || b.posts - a.posts);

  // Platform breakdown
  const platformMap = new Map<string, { platform: string; posts: number; views: number; engagement: number }>();
  for (const post of currentPosts) {
    const p = post.platform || 'Khác';
    const item = platformMap.get(p) || { platform: p, posts: 0, views: 0, engagement: 0 };
    item.posts += 1;
    item.views += safeNumber(post.views);
    item.engagement += engagement(post);
    platformMap.set(p, item);
  }
  const platforms = [...platformMap.values()].sort((a, b) => b.views - a.views || b.posts - a.posts);

  const topByViews = [...currentPosts]
    .filter((c) => c.views !== null && c.views !== undefined)
    .sort((a, b) => safeNumber(b.views) - safeNumber(a.views))
    .slice(0, 10);

  return {
    range: { from, to: anchor },
    current,
    previous,
    deltas: {
      views: monthlyChange(current.totalViews, previous.totalViews),
      engagement: monthlyChange(current.totalEngagement, previous.totalEngagement),
      posts: monthlyChange(current.postsCount, previous.postsCount),
      followers: monthlyChange(current.totalFollowers, previous.totalFollowers),
      avgViews:
        current.avgViewsPerPost !== null && previous.avgViewsPerPost !== null
          ? monthlyChange(current.avgViewsPerPost, previous.avgViewsPerPost)
          : null,
      erDiff:
        current.engagementRate !== null && previous.engagementRate !== null
          ? current.engagementRate - previous.engagementRate
          : null,
    },
    trend,
    formats,
    platforms,
    topByViews,
  };
}
