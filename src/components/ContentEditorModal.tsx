import { useEffect, useMemo, useRef, useState } from 'react';
import { Clock, FileText, Save, Sparkles, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { ConfirmDialog, Dialog, DialogContent } from '@/components/ui/dialog';
import { Input, SelectNative, Textarea } from '@/components/ui/primitives';
import {
  FORMATS,
  PLATFORMS,
  PROJECTS,
  STAGES,
  fmt,
  nullableNumber,
  scriptStats,
} from '@/lib/utils';
import type { ContentItem, ContentStatus, ProjectId } from '@/types';

interface ContentEditorModalProps {
  open: boolean;
  content: ContentItem | null;
  isExisting: boolean;
  onClose: () => void;
  onSave: (item: ContentItem) => void;
  onDelete: (id: string) => void;
}

function getDraftKey(content: ContentItem, isExisting: boolean) {
  return isExisting
    ? `vanispace_draft_${content.id}`
    : `vanispace_draft_new_${content.project}`;
}

export function ContentEditorModal({
  open,
  content,
  isExisting,
  onClose,
  onSave,
  onDelete,
}: ContentEditorModalProps) {
  const [form, setForm] = useState<ContentItem | null>(null);
  const [draftStatus, setDraftStatus] = useState<string>('Nội dung được lưu lên máy chủ khi nhấn Lưu');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const initializedRef = useRef<string | null>(null);

  // Load content + recover localStorage draft if any
  useEffect(() => {
    if (!open || !content) {
      initializedRef.current = null;
      setForm(null);
      return;
    }
    const key = getDraftKey(content, isExisting);
    if (initializedRef.current === `${content.id}:${open}`) return;
    initializedRef.current = `${content.id}:${open}`;

    let initial = { ...content };
    try {
      const savedDraft = localStorage.getItem(key);
      if (savedDraft) {
        const parsed = JSON.parse(savedDraft);
        if (parsed && typeof parsed === 'object') {
          initial = { ...initial, ...parsed, id: content.id };
          setDraftStatus('Đã khôi phục bản nháp tự động từ trình duyệt');
        }
      } else {
        setDraftStatus('Tự động lưu nháp mỗi 1 giây khi bạn gõ');
      }
    } catch {
      setDraftStatus('Tự động lưu nháp mỗi 1 giây khi bạn gõ');
    }
    setForm(initial);
  }, [open, content, isExisting]);

  // Auto-save draft to localStorage every 1 second while typing
  useEffect(() => {
    if (!open || !form || !content) return;
    const key = getDraftKey(content, isExisting);
    const timer = window.setTimeout(() => {
      try {
        localStorage.setItem(key, JSON.stringify(form));
        const now = new Date();
        const hh = String(now.getHours()).padStart(2, '0');
        const mm = String(now.getMinutes()).padStart(2, '0');
        const ss = String(now.getSeconds()).padStart(2, '0');
        setDraftStatus(`Đã tự động lưu nháp tạm lúc ${hh}:${mm}:${ss}`);
      } catch {
        setDraftStatus('Không thể lưu nháp tạm — hãy nhấn Lưu content');
      }
    }, 1000);

    return () => window.clearTimeout(timer);
  }, [form, open, content, isExisting]);

  const stats = useMemo(() => scriptStats(form?.script || ''), [form?.script]);

  if (!form || !content) return null;

  const showMetrics = ['production', 'scheduled', 'published'].includes(form.status);

  const clearDraft = () => {
    try {
      localStorage.removeItem(getDraftKey(content, isExisting));
    } catch {
      // ignore
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) {
      toast.error('Content cần có tiêu đề nha');
      return;
    }
    const payload: ContentItem = {
      ...form,
      title: form.title.trim(),
      updated_at: new Date().toISOString(),
    };
    clearDraft();
    onSave(payload);
    onClose();
  };

  const handleNumChange = (field: keyof ContentItem, val: string) => {
    setForm((prev) => (prev ? { ...prev, [field]: nullableNumber(val) } : prev));
  };

  return (
    <>
      <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
        <DialogContent className="max-w-4xl p-0 overflow-hidden">
          <div className="pink-banner px-6 py-4 border-b border-[#f5dce7]">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#b65a8a]">
              Content Editor
            </div>
            <h2 className="font-heading text-xl font-bold text-[#2f2330] mt-0.5">
              {isExisting ? '✍️ Chỉnh sửa content' : '✿ Tạo content mới'}
            </h2>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col max-h-[calc(90vh-88px)]">
            <div className="overflow-y-auto px-6 py-5 space-y-5">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#5a4559]">Tiêu đề content *</label>
                <Input
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="Nhập tiêu đề hoặc chủ đề content..."
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[#5a4559]">Dự án</label>
                  <SelectNative
                    value={form.project}
                    onChange={(e) => setForm({ ...form, project: e.target.value as ProjectId })}
                  >
                    {PROJECTS.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.icon} {p.name}
                      </option>
                    ))}
                  </SelectNative>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[#5a4559]">Trạng thái</label>
                  <SelectNative
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value as ContentStatus })}
                  >
                    {STAGES.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.label}
                      </option>
                    ))}
                  </SelectNative>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[#5a4559]">Nền tảng</label>
                  <SelectNative
                    value={form.platform}
                    onChange={(e) => setForm({ ...form, platform: e.target.value })}
                  >
                    {PLATFORMS.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </SelectNative>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[#5a4559]">Định dạng</label>
                  <SelectNative
                    value={form.format}
                    onChange={(e) => setForm({ ...form, format: e.target.value })}
                  >
                    {FORMATS.map((f) => (
                      <option key={f} value={f}>
                        {f}
                      </option>
                    ))}
                  </SelectNative>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[#5a4559]">Deadline</label>
                  <Input
                    type="date"
                    value={form.due_date}
                    onChange={(e) => setForm({ ...form, due_date: e.target.value })}
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[#5a4559]">Ngày đăng</label>
                  <Input
                    type="date"
                    value={form.publish_date}
                    onChange={(e) => setForm({ ...form, publish_date: e.target.value })}
                  />
                </div>
              </div>

              <div className="border-t border-[#f5dce7] pt-4 space-y-4">
                <div className="flex items-center gap-2 font-heading text-sm font-bold text-[#a94477]">
                  <Sparkles className="h-4 w-4" />
                  Nội dung sáng tạo
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[#5a4559]">
                    Hook / Ý tưởng mở đầu
                  </label>
                  <Textarea
                    rows={2}
                    value={form.hook}
                    onChange={(e) => setForm({ ...form, hook: e.target.value })}
                    placeholder="Gợi ý câu mở đầu để giữ chân người xem..."
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="text-xs font-semibold text-[#5a4559]">
                      Kịch bản / Nội dung chi tiết (hỗ trợ kịch bản audio dài)
                    </label>
                    <div className="flex items-center gap-3 rounded-full bg-[#fff4f8] border border-[#f5dce7] px-3 py-1 text-xs font-medium text-[#8b5573]">
                      <span className="flex items-center gap-1">
                        <FileText className="h-3 w-3" />
                        {stats.chars.toLocaleString('vi-VN')} ký tự
                      </span>
                      <span>·</span>
                      <span>{stats.words.toLocaleString('vi-VN')} từ</span>
                      <span>·</span>
                      <span className="flex items-center gap-1 font-semibold text-[#c2548c]">
                        <Clock className="h-3 w-3" />~ {fmt(stats.minutes)} phút (130 từ/phút)
                      </span>
                    </div>
                  </div>
                  <Textarea
                    rows={10}
                    value={form.script}
                    onChange={(e) => setForm({ ...form, script: e.target.value })}
                    placeholder="Viết kịch bản audio 5.000–8.000 ký tự hoặc dài hơn tại đây..."
                    className="leading-relaxed"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-[#5a4559]">Caption</label>
                    <Textarea
                      rows={3}
                      value={form.caption}
                      onChange={(e) => setForm({ ...form, caption: e.target.value })}
                      placeholder="Caption khi đăng bài..."
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-[#5a4559]">
                      Link tham khảo / Ghi chú
                    </label>
                    <Textarea
                      rows={3}
                      value={form.references}
                      onChange={(e) => setForm({ ...form, references: e.target.value })}
                      placeholder="Link bài tham khảo, tài liệu..."
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-[#5a4559]">Hashtags</label>
                    <Input
                      value={form.hashtags}
                      onChange={(e) => setForm({ ...form, hashtags: e.target.value })}
                      placeholder="#vanispace #content"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-[#5a4559]">
                      Link Canva / Drive / Video
                    </label>
                    <Input
                      type="url"
                      value={form.media_link}
                      onChange={(e) => setForm({ ...form, media_link: e.target.value })}
                      placeholder="https://..."
                    />
                  </div>
                </div>
              </div>

              {showMetrics && (
                <div className="rounded-2xl border border-[#e7d6f5] bg-[#faf5fe] p-4 space-y-3">
                  <div>
                    <h3 className="font-heading text-sm font-bold text-[#6d3ea8]">
                      📊 Chỉ số hiệu quả sau đăng
                    </h3>
                    <p className="text-xs text-[#846b99]">
                      Nhập khi bài đang sản xuất, đã lên lịch hoặc đã đăng. Chưa có số liệu cứ để trống.
                    </p>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {(
                      [
                        ['views', 'Views'],
                        ['likes', 'Likes'],
                        ['comments', 'Comments'],
                        ['shares', 'Shares'],
                        ['saves', 'Saves'],
                        ['followers', 'Followers tăng'],
                        ['watch_time', 'Watch time TB (giây)'],
                        ['completion_rate', 'Tỷ lệ xem hết (%)'],
                      ] as const
                    ).map(([key, label]) => (
                      <div key={key} className="space-y-1">
                        <label className="text-[11px] font-medium text-[#6c557d]">{label}</label>
                        <Input
                          type="number"
                          min="0"
                          step="any"
                          placeholder="—"
                          value={form[key] ?? ''}
                          onChange={(e) => handleNumChange(key, e.target.value)}
                          className="h-9 bg-white"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#f5dce7] bg-[#fff9fb] px-6 py-3.5">
              <span className="text-xs text-[#8c7388]">{draftStatus}</span>
              <div className="flex items-center gap-2">
                {isExisting && (
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    onClick={() => setConfirmDelete(true)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Xóa
                  </Button>
                )}
                <Button type="button" variant="outline" onClick={onClose}>
                  Hủy
                </Button>
                <Button type="submit">
                  <Save className="h-4 w-4" />
                  Lưu content
                </Button>
              </div>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title="Xóa content này?"
        description={`Bạn chắc chắn muốn xóa vĩnh viễn "${form.title || 'content này'}"? Thao tác không thể hoàn tác.`}
        onConfirm={() => {
          clearDraft();
          onDelete(form.id);
          setConfirmDelete(false);
          onClose();
        }}
      />
    </>
  );
}
