import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  ChevronLeft,
  ChevronRight,
  Edit3,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/dialog';
import { Badge, Card, Input, SelectNative, Textarea } from '@/components/ui/primitives';
import {
  admissionsMonthly,
  commission,
  monthlyChange,
  registrations,
} from '@/lib/analytics';
import {
  COURSE_NAMES,
  SOURCE_NAMES,
  dateLocal,
  dateView,
  fmt,
  isoMonth,
  money,
  percent,
  safeNumber,
  sum,
  uid,
} from '@/lib/utils';
import type {
  AdmissionRecord,
  AdmissionSourceKey,
  AdmissionSources,
  CourseKey,
  StudentNote,
} from '@/types';

const EMPTY_SOURCES: AdmissionSources = {
  facebook: 0,
  tiktok: 0,
  zalo: 0,
  instagram: 0,
  referral: 0,
  direct: 0,
  other: 0,
};

interface AdmissionsTabProps {
  admissions: AdmissionRecord[];
  onSaveAdmission: (row: AdmissionRecord) => void;
  onDeleteAdmission: (id: string) => void;
}

export function MiniHippoAdmissions({
  admissions,
  onSaveAdmission,
  onDeleteAdmission,
}: AdmissionsTabProps) {
  const today = dateLocal();
  const [month, setMonth] = useState(today.slice(0, 7));
  const [selectedDate, setSelectedDate] = useState(today);
  const [deleteTarget, setDeleteTarget] = useState<AdmissionRecord | null>(null);

  const existingForDate = useMemo(
    () => admissions.find((a) => a.report_date === selectedDate),
    [admissions, selectedDate]
  );

  const [reach, setReach] = useState('');
  const [interested, setInterested] = useState('');
  const [consulted, setConsulted] = useState('');
  const [mos1, setMos1] = useState('');
  const [mos2, setMos2] = useState('');
  const [mos3, setMos3] = useState('');
  const [english, setEnglish] = useState('');
  const [manualRevenue, setManualRevenue] = useState('');
  const [sources, setSources] = useState<Record<AdmissionSourceKey, string>>({
    facebook: '',
    tiktok: '',
    zalo: '',
    instagram: '',
    referral: '',
    direct: '',
    other: '',
  });
  const [note, setNote] = useState('');

  const loadDateIntoForm = (dateStr: string) => {
    setSelectedDate(dateStr);
    const found = admissions.find((a) => a.report_date === dateStr);
    setReach(found ? String(found.reach || '') : '');
    setInterested(found ? String(found.interested || '') : '');
    setConsulted(found ? String(found.consulted || '') : '');
    setMos1(found ? String(found.mos_1 || '') : '');
    setMos2(found ? String(found.mos_2 || '') : '');
    setMos3(found ? String(found.mos_3 || '') : '');
    setEnglish(found ? String(found.english || '') : '');
    setManualRevenue(found ? String(found.manual_revenue || '') : '');
    setSources({
      facebook: found?.sources?.facebook ? String(found.sources.facebook) : '',
      tiktok: found?.sources?.tiktok ? String(found.sources.tiktok) : '',
      zalo: found?.sources?.zalo ? String(found.sources.zalo) : '',
      instagram: found?.sources?.instagram ? String(found.sources.instagram) : '',
      referral: found?.sources?.referral ? String(found.sources.referral) : '',
      direct: found?.sources?.direct ? String(found.sources.direct) : '',
      other: found?.sources?.other ? String(found.sources.other) : '',
    });
    setNote(found?.note || '');
  };

  const currentSummary = useMemo(() => admissionsMonthly(admissions, month), [admissions, month]);
  const prevSummary = useMemo(() => {
    const d = new Date(`${month}-01T12:00:00`);
    d.setMonth(d.getMonth() - 1);
    return admissionsMonthly(admissions, dateLocal(d).slice(0, 7));
  }, [admissions, month]);

  const stepMonth = (delta: number) => {
    const d = new Date(`${month}-01T12:00:00`);
    d.setMonth(d.getMonth() + delta);
    setMonth(dateLocal(d).slice(0, 7));
  };

  const liveCounts = {
    mos_1: safeNumber(mos1),
    mos_2: safeNumber(mos2),
    mos_3: safeNumber(mos3),
    english: safeNumber(english),
  };
  const liveRegs = registrations(liveCounts);
  const liveCommission = commission(liveCounts);
  const liveSourceSum = (Object.keys(SOURCE_NAMES) as AdmissionSourceKey[]).reduce(
    (acc, k) => acc + safeNumber(sources[k]),
    0
  );

  const sourceTotal = sum(Object.values(currentSummary.sources), (x) => x);
  const sourcesSorted = (
    Object.entries(currentSummary.sources) as [AdmissionSourceKey, number][]
  ).sort((a, b) => b[1] - a[1]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDate) return;
    const cleanSources: AdmissionSources = { ...EMPTY_SOURCES };
    for (const k of Object.keys(SOURCE_NAMES) as AdmissionSourceKey[]) {
      cleanSources[k] = safeNumber(sources[k]);
    }
    const row: AdmissionRecord = {
      id: existingForDate?.id || uid(),
      report_date: selectedDate,
      reach: safeNumber(reach),
      interested: safeNumber(interested),
      consulted: safeNumber(consulted),
      mos_1: safeNumber(mos1),
      mos_2: safeNumber(mos2),
      mos_3: safeNumber(mos3),
      english: safeNumber(english),
      manual_revenue: safeNumber(manualRevenue),
      sources: cleanSources,
      note: note.trim(),
      updated_at: new Date().toISOString(),
    };
    onSaveAdmission(row);
    setMonth(isoMonth(selectedDate));
  };

  return (
    <div className="space-y-5">
      {/* Month Switcher + KPIs */}
      <Card className="p-5 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-heading text-lg font-bold text-[#2f2330]">
              🎓 Tuyển sinh & Hoa hồng Mini Hippo
            </h3>
            <p className="text-xs text-[#8a7288]">
              Hoa hồng tự tính: MOS 1 (40k) · MOS 2 (50k) · MOS 3 (60k) · Tiếng Anh (100k). Doanh thu nhập thực thu thủ công.
            </p>
          </div>
          <div className="flex items-center gap-2 rounded-xl border border-[#f5dce7] bg-[#fff9fb] p-1">
            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => stepMonth(-1)}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="px-2 font-heading text-sm font-bold text-[#2f2330]">
              Tháng {month.slice(5)}/{month.slice(0, 4)}
            </span>
            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => stepMonth(1)}>
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-2xl border border-[#f5dce7] bg-[#fffbfd] p-4">
            <div className="text-xs text-[#8a7288]">Lượt tiếp cận</div>
            <div className="mt-1.5 font-heading text-2xl font-bold text-[#2f2330]">
              {fmt(currentSummary.reach)}
            </div>
            <div className="mt-1 text-xs text-[#9b8499]">bạn trong tháng</div>
          </div>

          <div className="rounded-2xl border border-[#e7d6f5] bg-[#faf5fe] p-4">
            <div className="text-xs text-[#7e5e99]">Tổng đăng ký</div>
            <div className="mt-1.5 font-heading text-2xl font-bold text-[#7c4cc4]">
              {fmt(currentSummary.registrations)}
            </div>
            <div className="mt-1 text-xs text-[#8b6ba6]">
              {currentSummary.conversionRate !== null
                ? `Tỷ lệ chuyển đổi: ${fmt(currentSummary.conversionRate)}%`
                : 'Chưa có tỷ lệ chuyển đổi'}
            </div>
          </div>

          <div className="rounded-2xl border border-[#cdecd9] bg-[#f1fbf5] p-4">
            <div className="text-xs text-[#3b7f5d]">Doanh thu thực thu</div>
            <div className="mt-1.5 font-heading text-2xl font-bold text-[#237a52]">
              {money(currentSummary.revenue)}
            </div>
            <div className="mt-1 text-xs text-[#4b8a6b]">Số tiền nhập thủ công</div>
          </div>

          <div className="rounded-2xl border border-[#f8d5e5] bg-[#fff0f6] p-4">
            <div className="text-xs text-[#a94477]">Hoa hồng tự tính</div>
            <div className="mt-1.5 font-heading text-2xl font-bold text-[#c2548c]">
              {money(currentSummary.commission)}
            </div>
            <div className="mt-1 text-xs text-[#b65a8a]">Theo số học viên đăng ký</div>
          </div>
        </div>

        {/* Comparison & Sources */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="rounded-2xl border border-[#f5dce7] bg-[#fffbfd] p-4 space-y-2.5">
            <h4 className="font-heading text-sm font-bold text-[#2f2330]">So sánh tháng trước</h4>
            {(
              [
                ['Tiếp cận', currentSummary.reach, prevSummary.reach],
                ['Đăng ký', currentSummary.registrations, prevSummary.registrations],
                ['Doanh thu', currentSummary.revenue, prevSummary.revenue],
                ['Hoa hồng', currentSummary.commission, prevSummary.commission],
              ] as const
            ).map(([label, curr, prev]) => {
              const delta = monthlyChange(curr, prev);
              return (
                <div
                  key={label}
                  className="flex items-center justify-between text-sm py-1.5 border-b border-[#f9eaf1] last:border-0"
                >
                  <span className="text-[#6f596d]">{label}</span>
                  <span
                    className={`font-semibold text-xs ${
                      delta === null
                        ? 'text-[#9b8499]'
                        : delta >= 0
                          ? 'text-[#28845d]'
                          : 'text-[#d63e5c]'
                    }`}
                  >
                    {delta === null
                      ? 'Chưa đủ dữ liệu'
                      : `${delta >= 0 ? '+' : '-'}${fmt(Math.abs(delta))}%`}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="rounded-2xl border border-[#f5dce7] bg-[#fffbfd] p-4 space-y-2.5">
            <h4 className="font-heading text-sm font-bold text-[#2f2330]">
              Nguồn tiếp cận học viên
            </h4>
            {sourcesSorted.some(([, v]) => v > 0) ? (
              <div className="space-y-2.5">
                {sourcesSorted
                  .filter(([, v]) => v > 0)
                  .map(([key, val]) => (
                    <div key={key} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-semibold text-[#3b283a]">{SOURCE_NAMES[key]}</span>
                        <span className="text-[#8a7288]">
                          {val} bạn ({percent(val, sourceTotal)}%)
                        </span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-[#f6e8f0] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#c99bdf]"
                          style={{ width: `${percent(val, sourceTotal)}%` }}
                        />
                      </div>
                    </div>
                  ))}
              </div>
            ) : (
              <p className="py-5 text-center text-xs text-[#9b8499]">
                Chưa có số liệu nguồn tiếp cận trong tháng này.
              </p>
            )}
          </div>
        </div>
      </Card>

      {/* Daily Entry Form */}
      <Card className="p-5 space-y-4">
        <div>
          <h4 className="font-heading text-base font-bold text-[#2f2330]">
            ✍️ Nhập báo cáo tuyển sinh theo ngày
          </h4>
          <p className="text-xs text-[#8a7288]">
            Chọn ngày để nhập mới hoặc chỉnh sửa lại báo cáo đã có.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#5a4559]">Ngày báo cáo *</label>
              <Input
                type="date"
                required
                value={selectedDate}
                onChange={(e) => loadDateIntoForm(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#5a4559]">Tiếp cận</label>
              <Input
                type="number"
                min="0"
                placeholder="0"
                value={reach}
                onChange={(e) => setReach(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#5a4559]">Quan tâm</label>
              <Input
                type="number"
                min="0"
                placeholder="0"
                value={interested}
                onChange={(e) => setInterested(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#5a4559]">Đã tư vấn</label>
              <Input
                type="number"
                min="0"
                placeholder="0"
                value={consulted}
                onChange={(e) => setConsulted(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-bold uppercase tracking-wider text-[#b65a8a]">
              Học viên đăng ký theo gói (tự tính hoa hồng)
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-medium text-[#5a4559]">MOS 1 môn (40k)</label>
                <Input
                  type="number"
                  min="0"
                  placeholder="0"
                  value={mos1}
                  onChange={(e) => setMos1(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-[#5a4559]">MOS 2 môn (50k)</label>
                <Input
                  type="number"
                  min="0"
                  placeholder="0"
                  value={mos2}
                  onChange={(e) => setMos2(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-[#5a4559]">MOS 3 môn (60k)</label>
                <Input
                  type="number"
                  min="0"
                  placeholder="0"
                  value={mos3}
                  onChange={(e) => setMos3(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-[#5a4559]">Tiếng Anh (100k)</label>
                <Input
                  type="number"
                  min="0"
                  placeholder="0"
                  value={english}
                  onChange={(e) => setEnglish(e.target.value)}
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
            <div className="rounded-xl bg-[#fff0f6] border border-[#f8d5e5] px-4 py-2.5 flex items-center justify-between">
              <span className="text-xs text-[#9b4a74]">Đăng ký tự cộng</span>
              <strong className="font-heading text-lg text-[#c2548c]">{liveRegs}</strong>
            </div>
            <div className="rounded-xl bg-[#f5ecfc] border border-[#e5d2f7] px-4 py-2.5 flex items-center justify-between">
              <span className="text-xs text-[#6d3ea8]">Hoa hồng tự tính</span>
              <strong className="font-heading text-lg text-[#7c4cc4]">
                {money(liveCommission)}
              </strong>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#237a52]">
                💰 Doanh thu thực thu (nhập tay)
              </label>
              <Input
                type="number"
                min="0"
                placeholder="VD: 1500000"
                value={manualRevenue}
                onChange={(e) => setManualRevenue(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-bold uppercase tracking-wider text-[#8a7288]">
              Nguồn tiếp cận
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
              {(Object.entries(SOURCE_NAMES) as [AdmissionSourceKey, string][]).map(
                ([key, label]) => (
                  <div key={key} className="space-y-1">
                    <label className="text-[11px] font-medium text-[#6c556a]">{label}</label>
                    <Input
                      type="number"
                      min="0"
                      placeholder="0"
                      value={sources[key]}
                      onChange={(e) => setSources({ ...sources, [key]: e.target.value })}
                      className="h-9"
                    />
                  </div>
                )
              )}
            </div>
            {safeNumber(reach) > 0 && liveSourceSum > safeNumber(reach) && (
              <p className="text-xs text-[#b86d1b]">
                Lưu ý: Tổng số bạn theo nguồn ({liveSourceSum}) lớn hơn tổng tiếp cận ({safeNumber(reach)}). Bạn vẫn có thể lưu.
              </p>
            )}
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-[#5a4559]">Ghi chú trong ngày</label>
            <Textarea
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Điểm đáng chú ý trong ngày..."
            />
          </div>

          <Button type="submit">
            <Check className="h-4 w-4" />
            Lưu báo cáo ngày {dateView(selectedDate)}
          </Button>
        </form>
      </Card>

      {/* Monthly Log Table */}
      <Card className="p-5 space-y-3">
        <h4 className="font-heading text-base font-bold text-[#2f2330]">
          Nhật ký tuyển sinh tháng {month.slice(5)}/{month.slice(0, 4)}
        </h4>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#f5dce7] bg-[#fff4f8] text-left text-xs font-semibold text-[#7b5d77]">
                <th className="rounded-l-xl px-3.5 py-2.5">Ngày</th>
                <th className="px-3.5 py-2.5">Tiếp cận</th>
                <th className="px-3.5 py-2.5">Đăng ký</th>
                <th className="px-3.5 py-2.5">Doanh thu</th>
                <th className="px-3.5 py-2.5">Hoa hồng</th>
                <th className="rounded-r-xl px-3.5 py-2.5 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f9eaf1]">
              {currentSummary.rows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-sm text-[#9b8499]">
                    Chưa có nhật ký tuyển sinh trong tháng này.
                  </td>
                </tr>
              ) : (
                [...currentSummary.rows]
                  .sort((a, b) => b.report_date.localeCompare(a.report_date))
                  .map((r) => (
                    <tr key={r.id} className="hover:bg-[#fff9fb]">
                      <td className="px-3.5 py-2.5">
                        <button
                          type="button"
                          onClick={() => loadDateIntoForm(r.report_date)}
                          className="font-semibold text-[#c2548c] hover:underline"
                        >
                          {dateView(r.report_date)}
                        </button>
                      </td>
                      <td className="px-3.5 py-2.5">{fmt(r.reach)}</td>
                      <td className="px-3.5 py-2.5 font-semibold">{registrations(r)}</td>
                      <td className="px-3.5 py-2.5 text-[#237a52] font-medium">
                        {money(r.manual_revenue)}
                      </td>
                      <td className="px-3.5 py-2.5 text-[#7c4cc4] font-semibold">
                        {money(commission(r))}
                      </td>
                      <td className="px-3.5 py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(r)}
                          className="rounded-lg p-1.5 text-[#a890a6] hover:bg-[#fde9ef] hover:text-[#d63e5c]"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Xóa báo cáo ngày này?"
        description={`Xóa số liệu tuyển sinh ngày ${dateView(deleteTarget?.report_date)}?`}
        onConfirm={() => {
          if (deleteTarget) onDeleteAdmission(deleteTarget.id);
          setDeleteTarget(null);
        }}
      />
    </div>
  );
}

interface StudentsTabProps {
  students: StudentNote[];
  onSaveStudent: (row: StudentNote) => void;
  onDeleteStudent: (id: string) => void;
}

export function MiniHippoStudents({
  students,
  onSaveStudent,
  onDeleteStudent,
}: StudentsTabProps) {
  const today = dateLocal();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [course, setCourse] = useState<CourseKey>('mos_1');
  const [needs, setNeeds] = useState('');
  const [promise, setPromise] = useState('');
  const [remindDate, setRemindDate] = useState(today);
  const [deleteTarget, setDeleteTarget] = useState<StudentNote | null>(null);

  const in3Days = useMemo(() => {
    const d = new Date(`${today}T12:00:00`);
    d.setDate(d.getDate() + 3);
    return dateLocal(d);
  }, [today]);

  const sorted = useMemo(
    () =>
      [...students].sort((a, b) => {
        if (a.done !== b.done) return a.done ? 1 : -1;
        return (a.remind_date || '9999').localeCompare(b.remind_date || '9999');
      }),
    [students]
  );

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setCourse('mos_1');
    setNeeds('');
    setPromise('');
    setRemindDate(today);
  };

  const startEdit = (s: StudentNote) => {
    setEditingId(s.id);
    setName(s.name);
    setCourse(s.course);
    setNeeds(s.needs);
    setPromise(s.promise);
    setRemindDate(s.remind_date || today);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const existing = students.find((s) => s.id === editingId);
    onSaveStudent({
      id: existing?.id || uid(),
      name: name.trim(),
      course,
      needs: needs.trim(),
      promise: promise.trim(),
      remind_date: remindDate,
      done: existing?.done || false,
      created_at: existing?.created_at || new Date().toISOString(),
    });
    resetForm();
  };

  return (
    <div className="space-y-5">
      <Card className="p-5 space-y-4">
        <div>
          <h3 className="font-heading text-lg font-bold text-[#2f2330]">💌 Ghi nhớ học viên</h3>
          <p className="text-xs text-[#8a7288]">
            Ghi lại lời hứa hẹn và ngày nhắc lịch — các lịch sắp đến hạn hoặc quá hạn sẽ tự động nổi bật.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-[#5a4559]">Tên học viên *</label>
            <Input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Tên hoặc mã học viên"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#5a4559]">Khóa học</label>
              <SelectNative
                value={course}
                onChange={(e) => setCourse(e.target.value as CourseKey)}
              >
                {(Object.entries(COURSE_NAMES) as [CourseKey, string][]).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </SelectNative>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#5a4559]">Ngày nhắc lịch</label>
              <Input
                type="date"
                value={remindDate}
                onChange={(e) => setRemindDate(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-[#5a4559]">Học viên cần gì?</label>
            <Textarea
              rows={2}
              value={needs}
              onChange={(e) => setNeeds(e.target.value)}
              placeholder="VD: cần lịch học ca tối..."
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold text-[#5a4559]">Đã hứa gì với học viên?</label>
            <Textarea
              rows={2}
              value={promise}
              onChange={(e) => setPromise(e.target.value)}
              placeholder="VD: gửi đề ôn trước thứ 5..."
            />
          </div>

          <div className="md:col-span-2 flex gap-2">
            <Button type="submit">
              <Plus className="h-4 w-4" />
              {editingId ? 'Cập nhật ghi nhớ' : 'Lưu ghi nhớ học viên'}
            </Button>
            {editingId && (
              <Button type="button" variant="outline" onClick={resetForm}>
                Hủy sửa
              </Button>
            )}
          </div>
        </form>
      </Card>

      {sorted.length === 0 ? (
        <Card className="p-10 text-center text-sm text-[#9b8499]">
          💌 Chưa có ghi nhớ học viên nào. Thêm một lời hứa hoặc lịch nhắc nha!
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {sorted.map((s) => {
            const isOverdue = !s.done && Boolean(s.remind_date) && s.remind_date < today;
            const isUpcoming =
              !s.done && Boolean(s.remind_date) && s.remind_date >= today && s.remind_date <= in3Days;

            return (
              <Card
                key={s.id}
                className={`p-4 flex flex-col justify-between gap-3 transition-all ${
                  isOverdue
                    ? 'border-[#f19db1] bg-[#fff5f7]'
                    : isUpcoming
                      ? 'border-[#f4cd92] bg-[#fffaf2]'
                      : s.done
                        ? 'opacity-70 bg-[#faf7f9]'
                        : ''
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    {s.done ? (
                      <Badge className="bg-[#e8f8f0] text-[#28845d] border-[#c8eedc]">
                        Đã xử lý
                      </Badge>
                    ) : isOverdue ? (
                      <Badge className="bg-[#fde6ec] text-[#c93456] border-[#f6b8c7]">
                        <AlertTriangle className="h-3 w-3" />
                        Quá hạn nhắc
                      </Badge>
                    ) : isUpcoming ? (
                      <Badge className="bg-[#fef2de] text-[#b46a16] border-[#f8d7a1]">
                        Sắp đến hạn
                      </Badge>
                    ) : (
                      <Badge className="bg-[#fdebf3] text-[#bd4b85] border-[#f8d5e5]">
                        Đang theo dõi
                      </Badge>
                    )}

                    <button
                      type="button"
                      onClick={() => setDeleteTarget(s)}
                      className="rounded-lg p-1 text-[#b299af] hover:bg-[#fde9ef] hover:text-[#d63e5c]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div>
                    <h4 className="font-heading text-base font-bold text-[#2f2330]">{s.name}</h4>
                    <div className="text-xs text-[#8a7288]">
                      {COURSE_NAMES[s.course]} · Nhắc: {dateView(s.remind_date)}
                    </div>
                  </div>

                  <div className="text-xs text-[#4b384a] space-y-1">
                    <p>
                      <strong className="text-[#7c539e]">Cần:</strong> {s.needs || '—'}
                    </p>
                    <p>
                      <strong className="text-[#c2548c]">Đã hứa:</strong> {s.promise || '—'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-2 border-t border-[#f5dce7]">
                  <Button variant="soft" size="sm" onClick={() => startEdit(s)}>
                    <Edit3 className="h-3.5 w-3.5" />
                    Sửa
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => onSaveStudent({ ...s, done: !s.done })}
                  >
                    {s.done ? (
                      <>
                        <RotateCcw className="h-3.5 w-3.5" />
                        Mở lại
                      </>
                    ) : (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        Đã xử lý
                      </>
                    )}
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Xóa ghi nhớ học viên?"
        description={`Bạn chắc chắn muốn xóa ghi nhớ về học viên "${deleteTarget?.name || ''}"?`}
        onConfirm={() => {
          if (deleteTarget) onDeleteStudent(deleteTarget.id);
          setDeleteTarget(null);
        }}
      />
    </div>
  );
}
