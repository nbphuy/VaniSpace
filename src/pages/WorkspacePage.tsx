import { useMemo, useRef, useState } from 'react';
import {
  ChevronRight,
  Download,
  ExternalLink,
  FolderOpen,
  GripVertical,
  Kanban,
  Pin,
  Plus,
  Search,
  Sheet,
  Table as TableIcon,
  Trash2,
  Upload,
} from 'lucide-react';
import { toast } from 'sonner';
import { MiniHippoAdmissions, MiniHippoStudents } from '@/components/MiniHippoSection';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/dialog';
import { Badge, Card, Input, SelectNative, Textarea } from '@/components/ui/primitives';
import { exportContentsToCSV, importContentsFromCSV, parseCSV } from '@/lib/migration';
import {
  FORMATS,
  PLATFORMS,
  PROJECTS,
  STAGES,
  dateLocal,
  dateView,
  downloadFile,
  fmt,
  projectMeta,
  safeUrl,
  stageMeta,
  truncate,
  uid,
} from '@/lib/utils';
import type {
  AdmissionRecord,
  ContentItem,
  ContentStatus,
  ProjectId,
  ProjectReference,
  StudentNote,
} from '@/types';

interface WorkspacePageProps {
  contents: ContentItem[];
  references: ProjectReference[];
  admissions: AdmissionRecord[];
  students: StudentNote[];
  sheetUrl: string;
  onNewContent: (project: ProjectId) => void;
  onOpenContent: (content: ContentItem) => void;
  onPatchContent: (patch: Partial<ContentItem> & { id: string }) => void;
  onImportContents: (items: ContentItem[]) => void;
  onSaveReference: (ref: ProjectReference) => void;
  onDeleteReference: (id: string) => void;
  onSaveAdmission: (row: AdmissionRecord) => void;
  onDeleteAdmission: (id: string) => void;
  onSaveStudent: (row: StudentNote) => void;
  onDeleteStudent: (id: string) => void;
}

type WorkspaceTab = 'content' | 'refs' | 'admissions' | 'students';

export function WorkspacePage({
  contents,
  references,
  admissions,
  students,
  sheetUrl,
  onNewContent,
  onOpenContent,
  onPatchContent,
  onImportContents,
  onSaveReference,
  onDeleteReference,
  onSaveAdmission,
  onDeleteAdmission,
  onSaveStudent,
  onDeleteStudent,
}: WorkspacePageProps) {
  const [project, setProject] = useState<ProjectId>('morri');
  const [tab, setTab] = useState<WorkspaceTab>('content');
  const [viewMode, setViewMode] = useState<'table' | 'kanban'>('table');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<ContentStatus | 'all'>('all');
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverStage, setDragOverStage] = useState<ContentStatus | null>(null);
  const csvInputRef = useRef<HTMLInputElement>(null);

  // Reference form state
  const [refTitle, setRefTitle] = useState('');
  const [refUrl, setRefUrl] = useState('');
  const [refNote, setRefNote] = useState('');
  const [deleteRefTarget, setDeleteRefTarget] = useState<ProjectReference | null>(null);

  const currentProject = projectMeta(project) || PROJECTS[0];

  const projectContents = useMemo(
    () =>
      contents
        .filter((c) => {
          if (c.project !== project) return false;
          if (statusFilter !== 'all' && c.status !== statusFilter) return false;
          if (!search.trim()) return true;
          const q = search.toLowerCase();
          return [c.title, c.hook, c.caption, c.hashtags].some((v) =>
            String(v || '')
              .toLowerCase()
              .includes(q)
          );
        })
        .sort((a, b) => (b.updated_at || '').localeCompare(a.updated_at || '')),
    [contents, project, statusFilter, search]
  );

  const projectRefs = useMemo(
    () =>
      references
        .filter((r) => r.project === project)
        .sort((a, b) => (b.created_at || '').localeCompare(a.created_at || '')),
    [references, project]
  );

  const handleSelectProject = (id: ProjectId) => {
    setProject(id);
    if (id !== 'mini_hippo' && (tab === 'admissions' || tab === 'students')) {
      setTab('content');
    }
  };

  const handleExportCSV = () => {
    const list = contents.filter((c) => c.project === project);
    downloadFile(
      `vanispace-${project}-${dateLocal()}.csv`,
      exportContentsToCSV(list),
      'text/csv;charset=utf-8'
    );
    toast.success(`Đã xuất ${list.length} dòng Content Plan CSV (UTF-8)`);
  };

  const handleImportCSV = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const imported = importContentsFromCSV(parseCSV(text), project);
      if (imported.length === 0) {
        toast.error('File CSV không có dòng content hợp lệ');
        return;
      }
      onImportContents(imported);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không đọc được file CSV');
    }
  };

  const handleDropOnStage = (targetStage: ContentStatus) => {
    if (!draggedId) return;
    const item = contents.find((c) => c.id === draggedId);
    if (item && item.status !== targetStage) {
      onPatchContent({ id: item.id, status: targetStage });
    }
    setDraggedId(null);
    setDragOverStage(null);
  };

  const handleAddReference = (e: React.FormEvent) => {
    e.preventDefault();
    if (!refTitle.trim()) return;
    onSaveReference({
      id: uid(),
      project,
      title: refTitle.trim(),
      url: safeUrl(refUrl),
      note: refNote.trim(),
      created_at: new Date().toISOString(),
    });
    setRefTitle('');
    setRefUrl('');
    setRefNote('');
  };

  return (
    <div className="space-y-5">
      {/* Pink Hero Banner (matching Mockup 3) */}
      <div className="pink-banner rounded-2xl border border-[#f8d7e6] p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#d16ea0]">
            PLAN • CREATE • PUBLISH ✦
          </div>
          <h1 className="mt-1 font-heading text-2xl sm:text-3xl font-bold text-[#2f2330] flex items-center gap-2">
            My Workspace <span>📁</span>
          </h1>
          <p className="mt-1 text-sm text-[#785e76]">
            Content Plan là nơi lên ý tưởng và làm việc mỗi ngày.
          </p>
        </div>
        <Button onClick={() => onNewContent(project)}>
          <Plus className="h-4 w-4" />
          Thêm content
        </Button>
      </div>

      {/* 4 Project Chips */}
      <div className="flex flex-wrap items-center gap-2.5">
        {PROJECTS.map((p) => {
          const active = p.id === project;
          const count = contents.filter((c) => c.project === p.id).length;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => handleSelectProject(p.id)}
              className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition-all ${
                active
                  ? 'border-[#f1bdd5] bg-[#fdebf3] text-[#bd4b85] shadow-sm'
                  : 'border-[#f3dce6] bg-white text-[#5a4559] hover:bg-[#fff9fb]'
              }`}
            >
              <span>{p.icon}</span>
              <span>{p.name}</span>
              <span
                className={`rounded-full px-2 py-0.5 text-[11px] ${
                  active ? 'bg-white/80 text-[#bd4b85]' : 'bg-[#fff4f8] text-[#8a7288]'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Project Action Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-heading text-xl font-bold text-[#2f2330] flex items-center gap-2">
            <span>{currentProject.icon}</span>
            <span>{currentProject.name} — Content Plan</span>
          </h2>
          <p className="text-xs text-[#8a7288] mt-0.5">{currentProject.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant={tab === 'refs' ? 'default' : 'accent'}
            size="sm"
            onClick={() => setTab(tab === 'refs' ? 'content' : 'refs')}
          >
            <Pin className="h-3.5 w-3.5" />
            Kho tham khảo ({projectRefs.length})
          </Button>
          {safeUrl(sheetUrl) && (
            <Button variant="outline" size="sm" asChild>
              <a href={safeUrl(sheetUrl)} target="_blank" rel="noopener noreferrer">
                <Sheet className="h-3.5 w-3.5 text-[#28845d]" />
                Gắn Google Sheet
              </a>
            </Button>
          )}
          <Button variant="outline" size="sm" onClick={() => csvInputRef.current?.click()}>
            <Upload className="h-3.5 w-3.5" />
            Nhập CSV
          </Button>
          <Button variant="outline" size="sm" onClick={handleExportCSV}>
            <Download className="h-3.5 w-3.5" />
            Xuất CSV
          </Button>
          <input
            ref={csvInputRef}
            type="file"
            accept=".csv,text/csv"
            className="hidden"
            onChange={handleImportCSV}
          />
        </div>
      </div>

      {/* Mini Hippo Extra Module Tabs */}
      {project === 'mini_hippo' && (
        <div className="flex flex-wrap gap-2 border-b border-[#f5dce7] pb-3">
          {(
            [
              ['content', '📋 Content Plan'],
              ['refs', `📌 Kho tham khảo (${projectRefs.length})`],
              ['admissions', '🎓 Tuyển sinh & Hoa hồng'],
              ['students', `💌 Ghi nhớ học viên (${students.filter((s) => !s.done).length})`],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`rounded-xl px-4 py-2 text-xs font-semibold transition-all ${
                tab === id
                  ? 'bg-[#e18eb7] text-white shadow-sm'
                  : 'bg-white border border-[#f5dce7] text-[#6c556a] hover:bg-[#fff0f6]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      )}

      {/* TAB: CONTENT PLAN */}
      {tab === 'content' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex rounded-xl border border-[#f5dce7] bg-white p-1">
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all ${
                  viewMode === 'table'
                    ? 'bg-[#fdebf3] text-[#bd4b85]'
                    : 'text-[#876e85] hover:text-[#2f2330]'
                }`}
              >
                <TableIcon className="h-3.5 w-3.5" />
                Bảng
              </button>
              <button
                type="button"
                onClick={() => setViewMode('kanban')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all ${
                  viewMode === 'kanban'
                    ? 'bg-[#fdebf3] text-[#bd4b85]'
                    : 'text-[#876e85] hover:text-[#2f2330]'
                }`}
              >
                <Kanban className="h-3.5 w-3.5" />
                Kanban
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#b299af]" />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Tìm nội dung..."
                  className="h-9 pl-9 w-52 sm:w-64"
                />
              </div>
              <SelectNative
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as ContentStatus | 'all')}
                className="h-9 w-40"
              >
                <option value="all">Tất cả trạng thái</option>
                {STAGES.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </SelectNative>
            </div>
          </div>

          {viewMode === 'table' ? (
            <Card className="overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-[#fff0f6] border-b border-[#f5dce7] text-left text-xs font-semibold text-[#7b5d77]">
                      <th className="px-4 py-3">Ngày đăng</th>
                      <th className="px-4 py-3">Chủ đề / Content</th>
                      <th className="px-4 py-3">Nền tảng</th>
                      <th className="px-4 py-3">Định dạng</th>
                      <th className="px-4 py-3">Trạng thái</th>
                      <th className="px-4 py-3">Lượt xem</th>
                      <th className="px-4 py-3 text-right">Chi tiết</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#f9eaf1]">
                    {projectContents.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-12 text-center text-sm text-[#9b8499]">
                          <FolderOpen className="mx-auto h-8 w-8 text-[#e7bdd0] mb-2" />
                          Chưa có content nào trong {currentProject.name}. Nhấn{' '}
                          <strong>+ Thêm content</strong> để bắt đầu nha 🌷
                        </td>
                      </tr>
                    ) : (
                      projectContents.map((c) => {
                        const st = stageMeta(c.status);
                        return (
                          <tr key={c.id} className="hover:bg-[#fff9fb] transition-colors">
                            <td className="px-4 py-3 whitespace-nowrap text-xs text-[#6c556a]">
                              {dateView(c.publish_date || c.due_date)}
                            </td>
                            <td className="px-4 py-3 min-w-[220px]">
                              <button
                                type="button"
                                onClick={() => onOpenContent(c)}
                                className="text-left group"
                              >
                                <div className="font-semibold text-[#2f2330] group-hover:text-[#c2548c]">
                                  {c.title}
                                </div>
                                {(c.hook || c.script) && (
                                  <div className="text-xs text-[#9b8499] mt-0.5">
                                    {truncate(c.hook || c.script, 65)}
                                  </div>
                                )}
                              </button>
                            </td>
                            <td className="px-4 py-3">
                              <SelectNative
                                value={c.platform}
                                onChange={(e) =>
                                  onPatchContent({ id: c.id, platform: e.target.value })
                                }
                                className="h-8 text-xs w-28"
                              >
                                {PLATFORMS.map((p) => (
                                  <option key={p} value={p}>
                                    {p}
                                  </option>
                                ))}
                              </SelectNative>
                            </td>
                            <td className="px-4 py-3">
                              <SelectNative
                                value={c.format}
                                onChange={(e) =>
                                  onPatchContent({ id: c.id, format: e.target.value })
                                }
                                className="h-8 text-xs w-28"
                              >
                                {FORMATS.map((f) => (
                                  <option key={f} value={f}>
                                    {f}
                                  </option>
                                ))}
                              </SelectNative>
                            </td>
                            <td className="px-4 py-3">
                              <SelectNative
                                value={c.status}
                                onChange={(e) =>
                                  onPatchContent({
                                    id: c.id,
                                    status: e.target.value as ContentStatus,
                                  })
                                }
                                className={`h-8 text-xs font-semibold w-36 ${st.badgeClass}`}
                              >
                                {STAGES.map((s) => (
                                  <option key={s.id} value={s.id}>
                                    ● {s.label}
                                  </option>
                                ))}
                              </SelectNative>
                            </td>
                            <td className="px-4 py-3 text-xs font-medium text-[#5a4559]">
                              {c.views !== null && c.views !== undefined ? fmt(c.views) : '—'}
                            </td>
                            <td className="px-4 py-3 text-right">
                              <Button
                                variant="soft"
                                size="sm"
                                onClick={() => onOpenContent(c)}
                              >
                                Mở
                                <ChevronRight className="h-3.5 w-3.5" />
                              </Button>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#f7e5ee] bg-[#fffbfd] px-4 py-3 text-xs text-[#8a7288]">
                <span>💡 Nhấn vào một dòng để mở nơi viết hook, kịch bản audio và caption.</span>
                <button
                  type="button"
                  onClick={() => onNewContent(project)}
                  className="font-semibold text-[#c2548c] hover:underline"
                >
                  + Thêm dòng
                </button>
              </div>
            </Card>
          ) : (
            /* 5-Column Drag-and-Drop Kanban */
            <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-5 gap-3.5">
              {STAGES.map((stage) => {
                const colItems = projectContents.filter((c) => c.status === stage.id);
                const isOver = dragOverStage === stage.id;
                return (
                  <div
                    key={stage.id}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragOverStage(stage.id);
                    }}
                    onDragLeave={() => setDragOverStage(null)}
                    onDrop={(e) => {
                      e.preventDefault();
                      handleDropOnStage(stage.id);
                    }}
                    className={`rounded-2xl border p-3 min-h-[340px] flex flex-col gap-2.5 transition-all ${
                      isOver
                        ? 'border-[#e18eb7] bg-[#fdebf3]/60 ring-2 ring-[#e18eb7]/30'
                        : 'border-[#f5dce7] bg-white/80'
                    }`}
                  >
                    <div className="flex items-center justify-between px-1">
                      <div className="flex items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: stage.dotColor }}
                        />
                        <span className="font-heading text-xs font-bold text-[#2f2330]">
                          {stage.label}
                        </span>
                      </div>
                      <Badge className="bg-[#fff4f8] text-[#8a7288] border-[#f5dce7]">
                        {colItems.length}
                      </Badge>
                    </div>

                    <div className="space-y-2.5 flex-1">
                      {colItems.length === 0 ? (
                        <div className="rounded-xl border border-dashed border-[#f2d6e4] py-8 text-center text-xs text-[#b299af]">
                          Kéo thả thẻ vào đây
                        </div>
                      ) : (
                        colItems.map((c) => (
                          <div
                            key={c.id}
                            draggable
                            onDragStart={() => setDraggedId(c.id)}
                            onDragEnd={() => {
                              setDraggedId(null);
                              setDragOverStage(null);
                            }}
                            onClick={() => onOpenContent(c)}
                            className="cursor-grab active:cursor-grabbing rounded-xl border border-[#f5dce7] bg-white p-3 shadow-sm hover:border-[#e18eb7] hover:shadow-soft transition-all space-y-2"
                          >
                            <div className="flex items-start justify-between gap-1.5">
                              <div className="text-sm font-semibold text-[#2f2330] leading-snug">
                                {c.title}
                              </div>
                              <GripVertical className="h-3.5 w-3.5 shrink-0 text-[#cbb4c8]" />
                            </div>
                            {c.hook && (
                              <p className="text-xs text-[#8a7288] line-clamp-2">{c.hook}</p>
                            )}
                            <div className="flex items-center justify-between text-[11px] text-[#9b8499] pt-1">
                              <span className="rounded-md bg-[#fff4f8] px-2 py-0.5 font-medium text-[#b55a88]">
                                {c.format}
                              </span>
                              <span>{dateView(c.publish_date || c.due_date)}</span>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Google Sheets Hint Strip (matching Mockup 3) */}
          <div className="rounded-2xl border border-[#f5dce7] bg-[#fff0f6]/70 px-4 py-3 text-xs text-[#7b5d77] flex items-center gap-2.5">
            <Sheet className="h-4 w-4 shrink-0 text-[#28845d]" />
            <span>
              <strong>Google Sheets:</strong> Xuất CSV (UTF-8) để mở trong Google Sheets, hoặc tải
              CSV từ Google Sheets về rồi nhấn <strong>Nhập CSV</strong> (hỗ trợ kịch bản nhiều
              dòng).
            </span>
          </div>
        </div>
      )}

      {/* TAB: PROJECT REFERENCES */}
      {tab === 'refs' && (
        <div className="space-y-4">
          <Card className="p-5 space-y-4">
            <div>
              <h3 className="font-heading text-base font-bold text-[#2f2330]">
                📌 Kho tài liệu tham khảo — {currentProject.name}
              </h3>
              <p className="text-xs text-[#8a7288]">
                Lưu lại link video, hook hay, mẫu thiết kế và ý tưởng để dùng sau.
              </p>
            </div>
            <form onSubmit={handleAddReference} className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <Input
                required
                value={refTitle}
                onChange={(e) => setRefTitle(e.target.value)}
                placeholder="Tên tài liệu / Ý tưởng *"
              />
              <Input
                type="url"
                value={refUrl}
                onChange={(e) => setRefUrl(e.target.value)}
                placeholder="Link tham khảo (https://...)"
              />
              <Textarea
                rows={2}
                className="md:col-span-2"
                value={refNote}
                onChange={(e) => setRefNote(e.target.value)}
                placeholder="Ghi chú điều muốn áp dụng..."
              />
              <div>
                <Button type="submit">
                  <Plus className="h-4 w-4" />
                  Lưu vào kho tham khảo
                </Button>
              </div>
            </form>
          </Card>

          {projectRefs.length === 0 ? (
            <Card className="p-10 text-center text-sm text-[#9b8499]">
              📌 Chưa có tài liệu tham khảo nào cho {currentProject.name}.
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {projectRefs.map((r) => (
                <Card key={r.id} className="p-4 flex flex-col justify-between gap-3">
                  <div className="space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="font-heading text-sm font-bold text-[#2f2330]">{r.title}</h4>
                      <button
                        type="button"
                        onClick={() => setDeleteRefTarget(r)}
                        className="rounded-lg p-1 text-[#b299af] hover:bg-[#fde9ef] hover:text-[#d63e5c]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <p className="text-xs text-[#6f596d] whitespace-pre-wrap">
                      {r.note || 'Chưa có ghi chú'}
                    </p>
                  </div>
                  {r.url && (
                    <a
                      href={r.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#c2548c] hover:underline"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      Mở link tham khảo
                    </a>
                  )}
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB: MINI HIPPO ADMISSIONS */}
      {tab === 'admissions' && project === 'mini_hippo' && (
        <MiniHippoAdmissions
          admissions={admissions}
          onSaveAdmission={onSaveAdmission}
          onDeleteAdmission={onDeleteAdmission}
        />
      )}

      {/* TAB: MINI HIPPO STUDENTS */}
      {tab === 'students' && project === 'mini_hippo' && (
        <MiniHippoStudents
          students={students}
          onSaveStudent={onSaveStudent}
          onDeleteStudent={onDeleteStudent}
        />
      )}

      <ConfirmDialog
        open={Boolean(deleteRefTarget)}
        onOpenChange={(open) => !open && setDeleteRefTarget(null)}
        title="Xóa tài liệu tham khảo?"
        description={`Bạn chắc chắn muốn xóa "${deleteRefTarget?.title || ''}"?`}
        onConfirm={() => {
          if (deleteRefTarget) onDeleteReference(deleteRefTarget.id);
          setDeleteRefTarget(null);
        }}
      />
    </div>
  );
}
