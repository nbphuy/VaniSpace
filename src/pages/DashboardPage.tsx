import { useMemo, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  ChevronRight,
  Eye,
  Heart,
  Layers,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/dialog';
import { Badge, Card, Input, SelectNative } from '@/components/ui/primitives';
import {
  computePeriodAnalytics,
  productivity,
  type ProductivityScope,
} from '@/lib/analytics';
import {
  PROJECTS,
  dateLocal,
  dateShort,
  dateView,
  fmt,
  monday,
  percent,
  projectMeta,
  projectName,
  stageMeta,
  uid,
} from '@/lib/utils';
import type { ContentItem, Task, TaskPriority, TaskProjectId } from '@/types';

interface DashboardPageProps {
  displayName: string;
  tasks: Task[];
  contents: ContentItem[];
  onCreateTask: (task: Task) => void;
  onToggleTask: (id: string, done_at: string | null) => void;
  onDeleteTask: (id: string) => void;
  onNewContent: () => void;
  onOpenContent: (content: ContentItem) => void;
  onGoWorkspace: () => void;
}

export function DashboardPage({
  displayName,
  tasks,
  contents,
  onCreateTask,
  onToggleTask,
  onDeleteTask,
  onNewContent,
  onOpenContent,
  onGoWorkspace,
}: DashboardPageProps) {
  const today = dateLocal();
  const [taskTitle, setTaskTitle] = useState('');
  const [taskProject, setTaskProject] = useState<TaskProjectId>('personal');
  const [taskDueDate, setTaskDueDate] = useState(today);
  const [taskPriority, setTaskPriority] = useState<TaskPriority>('normal');
  const [taskFilter, setTaskFilter] = useState<'today' | 'all'>('today');
  const [period, setPeriod] = useState<ProductivityScope>('week');
  const [deleteTarget, setDeleteTarget] = useState<Task | null>(null);

  const prod = useMemo(() => productivity(tasks, period, today), [tasks, period, today]);
  const priorProd = useMemo(() => {
    const d = new Date(`${today}T12:00:00`);
    d.setDate(d.getDate() - (period === 'day' ? 1 : period === 'week' ? 7 : 30));
    return productivity(tasks, period, dateLocal(d));
  }, [tasks, period, today]);

  const prodDelta =
    prod.percent !== null && priorProd.percent !== null
      ? `${Math.round(prod.percent - priorProd.percent) >= 0 ? '+' : ''}${Math.round(prod.percent - priorProd.percent)} điểm % so với kỳ trước`
      : 'Chưa đủ dữ liệu kỳ trước';

  const overdueGlobal = useMemo(
    () => tasks.filter((t) => !t.done_at && t.due_date && t.due_date < today).length,
    [tasks, today]
  );

  const visibleTasks = useMemo(() => {
    const pending = tasks.filter((t) => {
      if (t.done_at) return false;
      if (taskFilter === 'today') return !t.due_date || t.due_date <= today;
      return true;
    });
    const priorityRank: Record<TaskPriority, number> = { high: 0, normal: 1, low: 2 };
    return pending.sort(
      (a, b) =>
        priorityRank[a.priority] - priorityRank[b.priority] ||
        (a.due_date || '9999').localeCompare(b.due_date || '9999')
    );
  }, [tasks, taskFilter, today]);

  const completedTasks = useMemo(
    () =>
      tasks
        .filter((t) => Boolean(t.done_at))
        .sort((a, b) => (b.done_at || '').localeCompare(a.done_at || '')),
    [tasks]
  );

  // Content overview stats
  const publishedContents = useMemo(
    () => contents.filter((c) => c.status === 'published'),
    [contents]
  );
  const overallAnalytics = useMemo(
    () => computePeriodAnalytics(publishedContents),
    [publishedContents]
  );

  const attentionContents = useMemo(
    () =>
      contents
        .filter((c) => c.status !== 'published')
        .sort((a, b) =>
          (a.publish_date || a.due_date || '9999').localeCompare(
            b.publish_date || b.due_date || '9999'
          )
        )
        .slice(0, 4),
    [contents]
  );

  const upcomingContents = useMemo(
    () =>
      contents
        .filter((c) => Boolean(c.publish_date || c.due_date))
        .sort((a, b) =>
          (a.publish_date || a.due_date).localeCompare(b.publish_date || b.due_date)
        )
        .slice(0, 4),
    [contents]
  );

  // Weekly work rhythm chart (T2 - CN)
  const weeklyChart = useMemo(() => {
    const start = monday(today);
    const labels = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
    return labels.map((label, i) => {
      const d = new Date(`${start}T12:00:00`);
      d.setDate(d.getDate() + i);
      const iso = dateLocal(d);
      const count = tasks.filter((t) => (t.done_at || '').slice(0, 10) === iso).length;
      return { day: label, count };
    });
  }, [tasks, today]);

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;
    onCreateTask({
      id: uid(),
      title: taskTitle.trim(),
      project: taskProject,
      priority: taskPriority,
      due_date: taskDueDate || today,
      done_at: null,
      created_at: new Date().toISOString(),
    });
    setTaskTitle('');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#d16ea0]">
            YOUR CREATIVE CONTROL CENTER ✦
          </div>
          <h1 className="mt-1 font-heading text-2xl sm:text-3xl font-bold text-[#2f2330]">
            Chào {displayName}, mình bắt đầu nha! 👋
          </h1>
          <p className="mt-1 text-sm text-[#7b6579]">
            Không gian sáng tạo và theo dõi tiến độ mỗi ngày.
          </p>
        </div>
        <Button onClick={onNewContent}>
          <Plus className="h-4 w-4" />
          Content mới
        </Button>
      </div>

      {/* Hero Banner */}
      <div className="pink-banner relative overflow-hidden rounded-2xl border border-[#f8d7e6] p-6 sm:p-7 flex items-center justify-between gap-4">
        <div className="relative z-10 max-w-xl">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/85 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#c2548c]">
            ✦ A LITTLE PROGRESS EVERY DAY
          </span>
          <h2 className="mt-3 font-heading text-xl sm:text-2xl font-bold text-[#2f2330] leading-snug">
            Mọi kế hoạch sáng tạo, gói gọn trong một không gian.
          </h2>
          <p className="mt-1.5 text-sm text-[#785e76]">
            Hôm nay mình cùng biến ý tưởng thành nội dung thật hay nhé!
          </p>
        </div>
        <div className="hidden sm:flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-white/80 text-4xl shadow-soft">
          🎨
        </div>
      </div>

      {/* Daily Focus Checklist */}
      <Card className="p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#d16ea0]">
              YOUR DAILY FOCUS 🌸
            </div>
            <h2 className="mt-0.5 font-heading text-lg font-bold text-[#2f2330]">
              ☑️ Checklist việc cần làm
            </h2>
            <p className="text-xs text-[#8a7288]">
              Tick xong sẽ tự động ghi nhận thời gian hoàn thành và tính năng suất.
            </p>
          </div>
          <Badge className="bg-[#fdebf3] text-[#bd4b85] border-[#f8d5e5] py-1 px-3">
            {visibleTasks.length} việc cần làm
          </Badge>
        </div>

        <form onSubmit={handleAddTask} className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
          <Input
            className="md:col-span-5"
            value={taskTitle}
            onChange={(e) => setTaskTitle(e.target.value)}
            placeholder={`Hôm nay ${displayName} cần làm gì nè?`}
            maxLength={240}
          />
          <SelectNative
            className="md:col-span-2"
            value={taskProject}
            onChange={(e) => setTaskProject(e.target.value as TaskProjectId)}
          >
            <option value="personal">🌷 Cá nhân</option>
            {PROJECTS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.icon} {p.name}
              </option>
            ))}
          </SelectNative>
          <Input
            type="date"
            className="md:col-span-2"
            value={taskDueDate}
            onChange={(e) => setTaskDueDate(e.target.value)}
          />
          <SelectNative
            className="md:col-span-1"
            value={taskPriority}
            onChange={(e) => setTaskPriority(e.target.value as TaskPriority)}
          >
            <option value="normal">Vừa</option>
            <option value="high">Cao</option>
            <option value="low">Thấp</option>
          </SelectNative>
          <Button type="submit" className="md:col-span-2">
            <Plus className="h-4 w-4" />
            Thêm việc
          </Button>
        </form>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex rounded-xl bg-[#fff4f8] p-1 border border-[#f5dce7]">
            <button
              type="button"
              onClick={() => setTaskFilter('today')}
              className={`rounded-lg px-3 py-1 text-xs font-semibold transition-all ${
                taskFilter === 'today'
                  ? 'bg-white text-[#bd4b85] shadow-sm'
                  : 'text-[#876e85] hover:text-[#2f2330]'
              }`}
            >
              Hôm nay
            </button>
            <button
              type="button"
              onClick={() => setTaskFilter('all')}
              className={`rounded-lg px-3 py-1 text-xs font-semibold transition-all ${
                taskFilter === 'all'
                  ? 'bg-white text-[#bd4b85] shadow-sm'
                  : 'text-[#876e85] hover:text-[#2f2330]'
              }`}
            >
              Tất cả ({tasks.filter((t) => !t.done_at).length})
            </button>
          </div>
          <span className="text-xs text-[#8a7288]">{completedTasks.length} việc đã hoàn thành</span>
        </div>

        <div className="space-y-2">
          {visibleTasks.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#f2cde0] bg-[#fff9fb] py-5 text-center text-sm text-[#977d95]">
              🌸 Hôm nay chưa có việc tồn đọng nào. Thêm việc đầu tiên nha!
            </div>
          ) : (
            visibleTasks.map((t) => {
              const isOverdue = !t.done_at && Boolean(t.due_date) && t.due_date < today;
              return (
                <div
                  key={t.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#f5dce7] bg-[#fffbfd] px-3.5 py-2.5 hover:border-[#e7bdd0] transition-colors"
                >
                  <label className="flex items-center gap-3 cursor-pointer flex-1 min-w-[200px]">
                    <input
                      type="checkbox"
                      checked={Boolean(t.done_at)}
                      onChange={(e) =>
                        onToggleTask(t.id, e.target.checked ? new Date().toISOString() : null)
                      }
                      className="h-4 w-4 rounded border-[#e18eb7] accent-[#e18eb7]"
                    />
                    <span className="text-sm font-medium text-[#2f2330]">{t.title}</span>
                  </label>
                  <div className="flex items-center gap-2">
                    <Badge className="bg-[#f8f2fc] text-[#7c539e] border-[#e9dcf6]">
                      {projectName(t.project)}
                    </Badge>
                    {t.priority === 'high' && (
                      <Badge className="bg-[#fde9ef] text-[#c94163] border-[#f9c7d5]">
                        Ưu tiên cao
                      </Badge>
                    )}
                    <span
                      className={`text-xs font-medium ${
                        isOverdue ? 'text-[#d63e5c] font-semibold' : 'text-[#8a7288]'
                      }`}
                    >
                      {dateView(t.due_date)}
                    </span>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(t)}
                      className="rounded-lg p-1 text-[#b299af] hover:bg-[#fde9ef] hover:text-[#d63e5c]"
                      title="Xóa việc"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {completedTasks.length > 0 && (
          <details className="pt-1">
            <summary className="cursor-pointer text-xs font-semibold text-[#8a7288] hover:text-[#bd4b85]">
              ✓ Xem việc đã hoàn thành ({completedTasks.length})
            </summary>
            <div className="mt-2 space-y-1.5">
              {completedTasks.slice(0, 10).map((t) => (
                <div
                  key={t.id}
                  className="flex items-center justify-between gap-2 rounded-xl bg-[#faf5f8] px-3.5 py-2 text-sm text-[#9b8499]"
                >
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked
                      onChange={() => onToggleTask(t.id, null)}
                      className="h-4 w-4 accent-[#e18eb7]"
                    />
                    <span className="line-through">{t.title}</span>
                  </label>
                  <div className="flex items-center gap-2">
                    <span className="text-xs">{dateView(t.done_at)}</span>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(t)}
                      className="rounded-lg p-1 hover:text-[#d63e5c]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </details>
        )}
      </Card>

      {/* Productivity Period Stats */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-heading text-base font-bold text-[#2f2330]">
              Năng suất công việc
            </h2>
            <p className="text-xs text-[#8a7288]">
              Tính theo nhóm việc có ngày đến hạn trong kỳ & tỷ lệ hoàn thành đúng hạn (done ≤ due)
            </p>
          </div>
          <div className="inline-flex rounded-xl bg-white p-1 border border-[#f5dce7]">
            {(
              [
                ['day', 'Ngày'],
                ['week', 'Tuần'],
                ['month', 'Tháng'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setPeriod(id)}
                className={`rounded-lg px-3 py-1 text-xs font-semibold transition-all ${
                  period === id
                    ? 'bg-[#fdebf3] text-[#bd4b85]'
                    : 'text-[#876e85] hover:text-[#2f2330]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="p-4">
            <div className="text-xs font-medium text-[#8a7288]">Đã hoàn thành</div>
            <div className="mt-2 font-heading text-2xl font-bold text-[#2f2330]">
              {prod.total ? `${prod.done}/${prod.total}` : '—'}
            </div>
            <div className="mt-1 text-xs text-[#9b8499]">Công việc đến hạn trong kỳ</div>
          </Card>

          <Card className="p-4 bg-gradient-to-br from-white to-[#f8f2fc]">
            <div className="text-xs font-medium text-[#8a7288]">Năng suất kỳ</div>
            <div className="mt-2 font-heading text-2xl font-bold text-[#7c4cc4]">
              {prod.percent !== null ? `${Math.round(prod.percent)}%` : '—'}
            </div>
            <div className="mt-1 text-xs text-[#9b8499]">{prodDelta}</div>
          </Card>

          <Card className="p-4 bg-gradient-to-br from-white to-[#eefaf4]">
            <div className="text-xs font-medium text-[#8a7288]">Hoàn thành đúng hạn</div>
            <div className="mt-2 font-heading text-2xl font-bold text-[#28845d]">
              {prod.total ? `${prod.onTime} (${percent(prod.onTime, prod.done || prod.total)}%)` : '—'}
            </div>
            <div className="mt-1 text-xs text-[#9b8499]">Trễ hạn: {prod.late} việc</div>
          </Card>

          <Card className="p-4 bg-gradient-to-br from-white to-[#fff2f5]">
            <div className="text-xs font-medium text-[#8a7288]">Quá hạn hiện tại</div>
            <div className="mt-2 font-heading text-2xl font-bold text-[#d63e5c]">
              {overdueGlobal}
            </div>
            <div className="mt-1 text-xs text-[#9b8499]">Chưa hoàn thành & quá hạn</div>
          </Card>
        </div>
      </div>

      {/* 4 Content Overview KPI Cards (matching Mockup 4) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-4 flex items-center gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#f5ecfc] text-[#8d5cc9]">
            <Layers className="h-5 w-5" />
          </div>
          <div>
            <div className="text-xs text-[#8a7288]">Tổng content</div>
            <div className="font-heading text-xl font-bold text-[#2f2330]">{contents.length}</div>
            <div className="text-[11px] text-[#9b8499]">Trong 4 dự án</div>
          </div>
        </Card>

        <Card className="p-4 flex items-center gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#eaf8f1] text-[#2c8a62]">
            <CheckCircle2 className="h-5 w-5" />
          </div>
          <div>
            <div className="text-xs text-[#8a7288]">Đã đăng</div>
            <div className="font-heading text-xl font-bold text-[#2f2330]">
              {publishedContents.length}
            </div>
            <div className="text-[11px] text-[#9b8499]">
              {percent(publishedContents.length, contents.length)}% hoàn thành
            </div>
          </div>
        </Card>

        <Card className="p-4 flex items-center gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#fdebf3] text-[#c2548c]">
            <Eye className="h-5 w-5" />
          </div>
          <div>
            <div className="text-xs text-[#8a7288]">Tổng lượt xem</div>
            <div className="font-heading text-xl font-bold text-[#2f2330]">
              {overallAnalytics.hasViews ? fmt(overallAnalytics.totalViews) : '0'}
            </div>
            <div className="text-[11px] text-[#9b8499]">Từ nội dung đã đăng</div>
          </div>
        </Card>

        <Card className="p-4 flex items-center gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#fff0f3] text-[#e05779]">
            <Heart className="h-5 w-5" />
          </div>
          <div>
            <div className="text-xs text-[#8a7288]">Engagement rate</div>
            <div className="font-heading text-xl font-bold text-[#2f2330]">
              {overallAnalytics.engagementRate !== null
                ? `${fmt(overallAnalytics.engagementRate, 2)}%`
                : '—'}
            </div>
            <div className="text-[11px] text-[#9b8499]">Trên lượt xem đã nhập</div>
          </div>
        </Card>
      </div>

      {/* Attention Today + Project Progress */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card className="p-5 space-y-3.5">
          <div className="flex items-center justify-between">
            <h3 className="font-heading text-base font-bold text-[#2f2330]">
              📌 Cần chú ý hôm nay
            </h3>
            <button
              type="button"
              onClick={onGoWorkspace}
              className="text-xs font-semibold text-[#c2548c] hover:underline"
            >
              Mở Content Plan
            </button>
          </div>
          <div className="space-y-2">
            {attentionContents.length === 0 ? (
              <p className="py-6 text-center text-sm text-[#9b8499]">
                Chưa có content nào đang triển khai.
              </p>
            ) : (
              attentionContents.map((c) => {
                const p = projectMeta(c.project);
                const st = stageMeta(c.status);
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => onOpenContent(c)}
                    className="flex w-full items-center justify-between gap-3 rounded-xl border border-[#f7e2ec] bg-[#fffbfd] p-3 text-left hover:border-[#e18eb7] transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#fff0f6] text-base">
                        {p?.icon || '📝'}
                      </span>
                      <div className="min-w-0">
                        <div className="truncate text-sm font-semibold text-[#2f2330]">
                          {c.title}
                        </div>
                        <div className="text-xs text-[#8a7288]">
                          {p?.name} · {dateShort(c.publish_date || c.due_date)}
                        </div>
                      </div>
                    </div>
                    <Badge className={st.badgeClass}>{st.shortLabel}</Badge>
                  </button>
                );
              })
            )}
          </div>
        </Card>

        <Card className="p-5 space-y-4">
          <h3 className="font-heading text-base font-bold text-[#2f2330]">
            🌈 Tiến độ từng dự án
          </h3>
          <div className="space-y-3.5">
            {PROJECTS.map((p) => {
              const list = contents.filter((c) => c.project === p.id);
              const pub = list.filter((c) => c.status === 'published').length;
              const pct = percent(pub, list.length);
              return (
                <div key={p.id} className="space-y-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-semibold text-[#2f2330]">
                      {p.icon} {p.name}
                    </span>
                    <span className="text-xs font-medium text-[#8a7288]">
                      {pub}/{list.length} · {pct}%
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#f9e9f1]">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{ width: `${pct}%`, backgroundColor: p.color }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Mini weekly work rhythm */}
          <div className="pt-2 border-t border-[#f5dce7]">
            <div className="text-xs font-semibold text-[#6f596d] mb-2">
              Nhịp hoàn thành checklist tuần này (T2 – CN)
            </div>
            <div className="h-28 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={weeklyChart} margin={{ top: 4, right: 4, left: -24, bottom: 0 }}>
                  <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#8a7288' }} axisLine={false} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#8a7288' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    cursor={{ fill: '#fff0f6' }}
                    contentStyle={{
                      borderRadius: 12,
                      borderColor: '#f5dce7',
                      fontSize: 12,
                    }}
                    formatter={(val: number) => [`${val} việc`, 'Hoàn thành']}
                  />
                  <Bar dataKey="count" fill="#e18eb7" radius={[6, 6, 0, 0]} maxBarSize={28} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </Card>
      </div>

      {/* Upcoming Content Schedule */}
      <Card className="p-5 space-y-3.5">
        <div className="flex items-center justify-between">
          <h3 className="font-heading text-base font-bold text-[#2f2330] flex items-center gap-2">
            <Calendar className="h-4 w-4 text-[#d16ea0]" />
            Lịch nội dung sắp tới
          </h3>
          <button
            type="button"
            onClick={onGoWorkspace}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#c2548c] hover:underline"
          >
            Xem bảng đầy đủ
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {upcomingContents.length === 0 ? (
          <p className="py-5 text-center text-sm text-[#9b8499]">
            Chưa có lịch nội dung nào. Thêm ngày đăng hoặc deadline cho content nha!
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {upcomingContents.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => onOpenContent(c)}
                className="rounded-xl border border-[#f5dce7] bg-[#fffbfd] p-3.5 text-left hover:border-[#e18eb7] hover:shadow-soft transition-all"
              >
                <div className="text-xs font-bold text-[#c2548c]">
                  {dateShort(c.publish_date || c.due_date)}
                </div>
                <div className="mt-1 line-clamp-1 text-sm font-semibold text-[#2f2330]">
                  {c.title}
                </div>
                <div className="mt-1 text-xs text-[#8a7288]">{projectName(c.project)}</div>
              </button>
            ))}
          </div>
        )}
      </Card>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Xóa công việc này?"
        description={`Bạn chắc chắn muốn xóa "${deleteTarget?.title || ''}" khỏi checklist?`}
        onConfirm={() => {
          if (deleteTarget) onDeleteTask(deleteTarget.id);
          setDeleteTarget(null);
        }}
      />
    </div>
  );
}
