import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Clock,
  Eye,
  FileCheck2,
  Heart,
  Lightbulb,
  Sparkles,
  TrendingUp,
  Trophy,
  Users,
} from 'lucide-react';
import { Badge, Card, SelectNative } from '@/components/ui/primitives';
import { buildAnalyticsOverview, engagement, engagementRate } from '@/lib/analytics';
import {
  FORMATS,
  PLATFORMS,
  PROJECTS,
  dateShort,
  dateView,
  fmt,
  percent,
  projectMeta,
} from '@/lib/utils';
import type { ContentItem, ProjectId } from '@/types';

interface AnalyticsPageProps {
  contents: ContentItem[];
  onOpenContent: (content: ContentItem) => void;
}

const DONUT_COLORS = ['#e18eb7', '#c99bdf', '#f2b880', '#7cc1a6', '#8db9e8', '#d9a0c7'];

function DeltaPill({ value, suffix = '%' }: { value: number | null; suffix?: string }) {
  if (value === null) return null;
  const positive = value >= 0;
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold ${
        positive ? 'bg-[#e7f8ef] text-[#24825a]' : 'bg-[#fde9ef] text-[#c93456]'
      }`}
    >
      {positive ? '↑ +' : '↓ '}
      {fmt(Math.abs(value), 1)}
      {suffix}
    </span>
  );
}

export function AnalyticsPage({ contents, onOpenContent }: AnalyticsPageProps) {
  const [days, setDays] = useState(30);
  const [project, setProject] = useState<ProjectId | 'all'>('all');
  const [platform, setPlatform] = useState<string>('all');
  const [format, setFormat] = useState<string>('all');
  const [trendMetric, setTrendMetric] = useState<'views' | 'engagement' | 'followers'>('views');
  const [topSort, setTopSort] = useState<'views' | 'engagement' | 'er'>('views');

  const data = useMemo(
    () => buildAnalyticsOverview(contents, { days, project, platform, format }),
    [contents, days, project, platform, format]
  );

  const sortedTop = useMemo(() => {
    const list = [...data.current.posts];
    return list
      .sort((a, b) => {
        if (topSort === 'engagement') return engagement(b) - engagement(a);
        if (topSort === 'er') return (engagementRate(b) ?? -1) - (engagementRate(a) ?? -1);
        return (b.views ?? -1) - (a.views ?? -1);
      })
      .slice(0, 10);
  }, [data.current.posts, topSort]);

  const totalPlatformViews = useMemo(
    () => data.platforms.reduce((acc, p) => acc + p.views, 0),
    [data.platforms]
  );

  const totalFormatMetric = useMemo(
    () =>
      data.formats.reduce(
        (acc, f) => acc + (data.current.totalEngagement > 0 ? f.engagement : f.posts),
        0
      ),
    [data.formats, data.current.totalEngagement]
  );

  // Real data-only key findings
  const findings = useMemo(() => {
    const items: string[] = [];
    if (data.current.postsCount === 0) return items;
    if (data.deltas.views !== null) {
      items.push(
        `Lượt xem ${data.deltas.views >= 0 ? 'tăng' : 'giảm'} ${fmt(Math.abs(data.deltas.views), 1)}% so với ${days} ngày trước.`
      );
    }
    if (data.formats.length > 0 && totalFormatMetric > 0) {
      const topF = data.formats[0];
      const val = data.current.totalEngagement > 0 ? topF.engagement : topF.posts;
      items.push(
        `Định dạng "${topF.format}" đang dẫn đầu với ${percent(val, totalFormatMetric)}% ${
          data.current.totalEngagement > 0 ? 'tổng tương tác' : 'số bài đăng'
        }.`
      );
    }
    if (data.current.weightedWatchTime !== null) {
      items.push(
        `Thời gian xem trung bình gia quyền theo views đạt ${fmt(data.current.weightedWatchTime, 1)} giây trên ${data.current.postsWithWatchTimeCount} bài có số liệu.`
      );
    }
    return items;
  }, [data, days, totalFormatMetric]);

  return (
    <div className="space-y-5">
      {/* Pink Gradient Header + 4 Filters (matching Mockup 2) */}
      <div className="pink-banner rounded-2xl border border-[#f8d7e6] p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#d16ea0]">
            SEE YOUR GROWTH ✦ CONTENT PERFORMANCE INTELLIGENCE
          </div>
          <h1 className="mt-1 font-heading text-2xl sm:text-3xl font-bold text-[#2f2330]">
            Social Media Overview
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-[#785e76]">
            Chỉ tổng hợp bài có trạng thái <strong>Đã đăng</strong> và có <strong>Ngày đăng</strong> trong kỳ ({dateView(data.range.from)} – {dateView(data.range.to)}).
          </p>
        </div>

        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
          <SelectNative
            value={String(days)}
            onChange={(e) => setDays(Number(e.target.value))}
            className="h-9 bg-white/95 text-xs w-full sm:w-28"
          >
            <option value="7">7 ngày</option>
            <option value="30">30 ngày</option>
            <option value="90">90 ngày</option>
            <option value="365">365 ngày</option>
          </SelectNative>

          <SelectNative
            value={project}
            onChange={(e) => setProject(e.target.value as ProjectId | 'all')}
            className="h-9 bg-white/95 text-xs w-full sm:w-36"
          >
            <option value="all">Tất cả dự án</option>
            {PROJECTS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </SelectNative>

          <SelectNative
            value={platform}
            onChange={(e) => setPlatform(e.target.value)}
            className="h-9 bg-white/95 text-xs w-full sm:w-32"
          >
            <option value="all">Tất cả nền tảng</option>
            {PLATFORMS.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </SelectNative>

          <SelectNative
            value={format}
            onChange={(e) => setFormat(e.target.value)}
            className="h-9 bg-white/95 text-xs w-full sm:w-32"
          >
            <option value="all">Mọi định dạng</option>
            {FORMATS.map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </SelectNative>
        </div>
      </div>

      {/* 6 KPI Cards (2 rows x 3 cols matching Mockup 2) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <Card className="p-5 bg-gradient-to-br from-white to-[#f7effc]">
          <div className="flex items-center gap-2 text-xs font-medium text-[#7b6579]">
            <Eye className="h-4 w-4 text-[#9b6cd1]" />
            Total Views
          </div>
          <div className="mt-2.5 flex items-baseline gap-2.5">
            <span className="font-heading text-3xl font-bold text-[#2f2330]">
              {data.current.hasViews ? fmt(data.current.totalViews, 0) : '—'}
            </span>
            <DeltaPill value={data.deltas.views} />
          </div>
          <div className="mt-1 text-xs text-[#9b8499]">
            {data.current.postsWithViewsCount > 0
              ? `${data.current.postsWithViewsCount} bài có dữ liệu views`
              : `So với ${days} ngày trước`}
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-center gap-2 text-xs font-medium text-[#7b6579]">
            <Heart className="h-4 w-4 text-[#e05779]" />
            Engagement Rate
          </div>
          <div className="mt-2.5 flex items-baseline gap-2.5">
            <span className="font-heading text-3xl font-bold text-[#2f2330]">
              {data.current.engagementRate !== null
                ? `${fmt(data.current.engagementRate, 2)}%`
                : '—'}
            </span>
            <DeltaPill value={data.deltas.erDiff} suffix=" pp" />
          </div>
          <div className="mt-1 text-xs text-[#9b8499]">
            Tổng tương tác / Tổng views (các bài có views)
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-center gap-2 text-xs font-medium text-[#7b6579]">
            <Sparkles className="h-4 w-4 text-[#e18eb7]" />
            Total Engagement
          </div>
          <div className="mt-2.5 flex items-baseline gap-2.5">
            <span className="font-heading text-3xl font-bold text-[#2f2330]">
              {data.current.hasEngagement ? fmt(data.current.totalEngagement, 0) : '—'}
            </span>
            <DeltaPill value={data.deltas.engagement} />
          </div>
          <div className="mt-1 text-xs text-[#9b8499]">Likes + Comments + Shares + Saves</div>
        </Card>

        <Card className="p-5">
          <div className="flex items-center gap-2 text-xs font-medium text-[#7b6579]">
            <FileCheck2 className="h-4 w-4 text-[#5fa8d3]" />
            Posts Published
          </div>
          <div className="mt-2.5 flex items-baseline gap-2.5">
            <span className="font-heading text-3xl font-bold text-[#2f2330]">
              {fmt(data.current.postsCount, 0)}
            </span>
            <DeltaPill value={data.deltas.posts} />
          </div>
          <div className="mt-1 text-xs text-[#9b8499]">Bài đã đăng trong {days} ngày</div>
        </Card>

        <Card className="p-5">
          <div className="flex items-center gap-2 text-xs font-medium text-[#7b6579]">
            <Users className="h-4 w-4 text-[#7cc1a6]" />
            Followers tăng
          </div>
          <div className="mt-2.5 flex items-baseline gap-2.5">
            <span className="font-heading text-3xl font-bold text-[#2f2330]">
              {data.current.hasFollowers ? `+${fmt(data.current.totalFollowers, 0)}` : '—'}
            </span>
            <DeltaPill value={data.deltas.followers} />
          </div>
          <div className="mt-1 text-xs text-[#9b8499]">
            {data.current.postsWithFollowersCount} bài có dữ liệu followers
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-center gap-2 text-xs font-medium text-[#7b6579]">
            <Clock className="h-4 w-4 text-[#f0b875]" />
            Xem trung bình
          </div>
          <div className="mt-2.5 flex items-baseline gap-2.5">
            <span className="font-heading text-3xl font-bold text-[#2f2330]">
              {data.current.avgViewsPerPost !== null
                ? fmt(data.current.avgViewsPerPost, 0)
                : '—'}
            </span>
            <DeltaPill value={data.deltas.avgViews} />
          </div>
          <div className="mt-1 text-xs text-[#9b8499]">Views trung bình mỗi bài đăng</div>
        </Card>
      </div>

      {/* Lavender Watch Performance Strip (matching Mockup 2) */}
      <div className="lavender-strip rounded-2xl border border-[#e7d6f5] p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="font-heading text-sm font-bold text-[#4b2d73] flex items-center gap-2">
            🎬 Watch Performance
          </div>
          <p className="text-xs text-[#7c6196] mt-0.5">
            Watch time trung bình gia quyền theo views của các bài có đủ views & watch time
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-6 sm:gap-10">
          <div>
            <div className="font-heading text-xl font-bold text-[#6d3ea8]">
              {data.current.weightedWatchTime !== null
                ? `${fmt(data.current.weightedWatchTime, 1)}s`
                : '—'}
            </div>
            <div className="text-[11px] text-[#7c6196]">Watch time TB (gia quyền)</div>
          </div>
          <div>
            <div className="font-heading text-xl font-bold text-[#6d3ea8]">
              {data.current.avgCompletionRate !== null
                ? `${fmt(data.current.avgCompletionRate, 1)}%`
                : '—'}
            </div>
            <div className="text-[11px] text-[#7c6196]">Tỷ lệ xem hết TB</div>
          </div>
          <div>
            <div className="font-heading text-xl font-bold text-[#6d3ea8]">
              {data.current.postsWithWatchTimeCount}
            </div>
            <div className="text-[11px] text-[#7c6196]">Bài có dữ liệu xem TB</div>
          </div>
        </div>
      </div>

      {/* Performance Trend + Content Format */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-7 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-heading text-base font-bold text-[#2f2330] flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-[#d16ea0]" />
                Performance Trend
              </h3>
              <p className="text-xs text-[#8a7288]">Hiệu quả tổng hợp theo ngày đăng</p>
            </div>
            <SelectNative
              value={trendMetric}
              onChange={(e) =>
                setTrendMetric(e.target.value as 'views' | 'engagement' | 'followers')
              }
              className="h-8 text-xs w-32"
            >
              <option value="views">Views</option>
              <option value="engagement">Engagement</option>
              <option value="followers">Followers</option>
            </SelectNative>
          </div>

          {data.trend.length === 0 ? (
            <div className="h-60 flex items-center justify-center text-sm text-[#9b8499]">
              Chưa có bài đã đăng trong khoảng thời gian này.
            </div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data.trend} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                  <defs>
                    <linearGradient id="pinkArea" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#e18eb7" stopOpacity={0.38} />
                      <stop offset="95%" stopColor="#e18eb7" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f7e3ed" vertical={false} />
                  <XAxis
                    dataKey="date"
                    tickFormatter={(v) => dateShort(v)}
                    tick={{ fontSize: 11, fill: '#8a7288' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#8a7288' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    labelFormatter={(v) => `Ngày ${dateView(String(v))}`}
                    contentStyle={{
                      borderRadius: 14,
                      borderColor: '#f5dce7',
                      fontSize: 12,
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey={trendMetric}
                    stroke="#d96ea4"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#pinkArea)"
                    activeDot={{ r: 5, fill: '#d96ea4', stroke: '#fff', strokeWidth: 2 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        <Card className="lg:col-span-5 p-5 space-y-4">
          <div>
            <h3 className="font-heading text-base font-bold text-[#2f2330]">Content Format</h3>
            <p className="text-xs text-[#8a7288]">Định dạng nào đang hiệu quả?</p>
          </div>

          {data.formats.length === 0 ? (
            <div className="h-60 flex items-center justify-center text-sm text-[#9b8499]">
              Chưa có dữ liệu định dạng.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 items-center gap-4">
              <div className="h-52 relative">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={data.formats}
                      dataKey={data.current.totalEngagement > 0 ? 'engagement' : 'posts'}
                      nameKey="format"
                      innerRadius={52}
                      outerRadius={78}
                      paddingAngle={3}
                    >
                      {data.formats.map((entry, idx) => (
                        <Cell
                          key={entry.format}
                          fill={DONUT_COLORS[idx % DONUT_COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{ borderRadius: 12, borderColor: '#f5dce7', fontSize: 12 }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <span className="font-heading text-lg font-bold text-[#2f2330]">
                    {data.current.totalEngagement > 0
                      ? fmt(data.current.totalEngagement, 0)
                      : data.current.postsCount}
                  </span>
                  <span className="text-[10px] text-[#8a7288]">
                    {data.current.totalEngagement > 0 ? 'Engagement' : 'Bài đăng'}
                  </span>
                </div>
              </div>

              <div className="space-y-2.5">
                {data.formats.map((f, idx) => {
                  const val = data.current.totalEngagement > 0 ? f.engagement : f.posts;
                  return (
                    <div key={f.format} className="flex items-center justify-between text-xs gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="h-2.5 w-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: DONUT_COLORS[idx % DONUT_COLORS.length] }}
                        />
                        <span className="truncate font-medium text-[#3b283a]">{f.format}</span>
                      </div>
                      <span className="font-semibold text-[#6f596d]">
                        {percent(val, totalFormatMetric)}%
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </Card>
      </div>

      {/* Platform Performance + Key Findings */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card className="p-5 space-y-4">
          <div>
            <h3 className="font-heading text-base font-bold text-[#2f2330]">
              Platform Performance
            </h3>
            <p className="text-xs text-[#8a7288]">So sánh theo nền tảng có bài đăng</p>
          </div>

          {data.platforms.length === 0 ? (
            <p className="py-8 text-center text-sm text-[#9b8499]">Chưa có dữ liệu nền tảng.</p>
          ) : (
            <div className="space-y-3.5">
              {data.platforms.map((p) => {
                const pct =
                  totalPlatformViews > 0
                    ? percent(p.views, totalPlatformViews)
                    : percent(p.posts, data.current.postsCount);
                return (
                  <div key={p.platform} className="space-y-1.5">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-semibold text-[#2f2330]">
                        {p.platform}{' '}
                        <span className="text-xs font-normal text-[#9b8499]">
                          ({p.posts} bài)
                        </span>
                      </span>
                      <span className="text-xs font-semibold text-[#6f596d]">
                        {totalPlatformViews > 0 ? `${fmt(p.views, 0)} views · ` : ''}
                        {pct}%
                      </span>
                    </div>
                    <div className="h-2.5 w-full rounded-full bg-[#f9e9f1] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#e18eb7] to-[#c99bdf]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        <Card className="p-5 space-y-3.5">
          <div>
            <h3 className="font-heading text-base font-bold text-[#2f2330] flex items-center gap-2">
              <Lightbulb className="h-4 w-4 text-[#e8a24e]" />
              Key Findings
            </h3>
            <p className="text-xs text-[#8a7288]">Tổng hợp trực tiếp từ dữ liệu thật của bạn</p>
          </div>

          {findings.length === 0 ? (
            <p className="py-8 text-center text-sm text-[#9b8499]">
              Nhập ngày đăng và số liệu cho các bài đã đăng để xem nhận xét tự động.
            </p>
          ) : (
            <div className="space-y-2.5">
              {findings.map((text, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-[#f5dce7] bg-[#fff9fb] px-4 py-3 text-xs leading-relaxed text-[#4b384a]"
                >
                  ✦ {text}
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Top Performing Content Table */}
      <Card className="p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-heading text-base font-bold text-[#2f2330] flex items-center gap-2">
              <Trophy className="h-4 w-4 text-[#e8a24e]" />
              Top Performing Content
            </h3>
            <p className="text-xs text-[#8a7288]">
              Tối đa 10 bài đã đăng có kết quả cao nhất (nhấn vào bài để cập nhật số liệu)
            </p>
          </div>
          <SelectNative
            value={topSort}
            onChange={(e) => setTopSort(e.target.value as 'views' | 'engagement' | 'er')}
            className="h-8 text-xs w-40"
          >
            <option value="views">Xếp theo Views</option>
            <option value="engagement">Xếp theo Engagement</option>
            <option value="er">Xếp theo ER (%)</option>
          </SelectNative>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-[#fff0f6] border-b border-[#f5dce7] text-left text-xs font-semibold text-[#7b5d77]">
                <th className="rounded-l-xl px-3.5 py-2.5">#</th>
                <th className="px-3.5 py-2.5">Tiêu đề / Chủ đề</th>
                <th className="px-3.5 py-2.5">Nền tảng</th>
                <th className="px-3.5 py-2.5">Định dạng</th>
                <th className="px-3.5 py-2.5 text-right">Views</th>
                <th className="px-3.5 py-2.5 text-right">Engagement</th>
                <th className="rounded-r-xl px-3.5 py-2.5 text-right">ER</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f9eaf1]">
              {sortedTop.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-sm text-[#9b8499]">
                    Chưa có bài đã đăng trong kỳ được chọn.
                  </td>
                </tr>
              ) : (
                sortedTop.map((c, idx) => {
                  const p = projectMeta(c.project);
                  const er = engagementRate(c);
                  return (
                    <tr
                      key={c.id}
                      onClick={() => onOpenContent(c)}
                      className="cursor-pointer hover:bg-[#fff9fb] transition-colors"
                    >
                      <td className="px-3.5 py-3 font-heading font-bold text-[#c2548c]">
                        {idx + 1}
                      </td>
                      <td className="px-3.5 py-3">
                        <div className="font-semibold text-[#2f2330]">{c.title}</div>
                        <div className="text-xs text-[#9b8499]">
                          {p?.icon} {p?.name} · {dateView(c.publish_date)}
                        </div>
                      </td>
                      <td className="px-3.5 py-3 text-xs font-medium text-[#5a4559]">
                        {c.platform}
                      </td>
                      <td className="px-3.5 py-3">
                        <Badge className="bg-[#fdebf3] text-[#bd4b85] border-[#f8d5e5]">
                          {c.format}
                        </Badge>
                      </td>
                      <td className="px-3.5 py-3 text-right font-semibold text-[#2f2330]">
                        {c.views !== null && c.views !== undefined ? fmt(c.views, 0) : '—'}
                      </td>
                      <td className="px-3.5 py-3 text-right font-medium text-[#5a4559]">
                        {fmt(engagement(c), 0)}
                      </td>
                      <td className="px-3.5 py-3 text-right font-semibold text-[#7c4cc4]">
                        {er !== null ? `${fmt(er, 2)}%` : '—'}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
