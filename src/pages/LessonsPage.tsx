import { useMemo, useState } from 'react';
import {
  Edit3,
  ExternalLink,
  Pin,
  Plus,
  Search,
  Sparkles,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/dialog';
import { Badge, Card, Input, SelectNative, Textarea } from '@/components/ui/primitives';
import { LESSON_CATEGORIES, dateView, safeUrl, uid } from '@/lib/utils';
import type { LessonNote } from '@/types';

interface LessonsPageProps {
  lessons: LessonNote[];
  onSaveLesson: (lesson: LessonNote) => void;
  onDeleteLesson: (id: string) => void;
}

export function LessonsPage({ lessons, onSaveLesson, onDeleteLesson }: LessonsPageProps) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [pinFilter, setPinFilter] = useState<'all' | 'pinned'>('all');
  const [composerOpen, setComposerOpen] = useState(false);

  // Inline create/edit state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Công việc');
  const [tagsText, setTagsText] = useState('');
  const [body, setBody] = useState('');
  const [takeaway, setTakeaway] = useState('');
  const [url, setUrl] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<LessonNote | null>(null);

  const pinnedCount = useMemo(() => lessons.filter((l) => l.pinned).length, [lessons]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return lessons
      .filter((l) => {
        if (categoryFilter !== 'all' && l.category !== categoryFilter) return false;
        if (pinFilter === 'pinned' && !l.pinned) return false;
        if (!q) return true;
        return [l.title, l.body, l.takeaway, l.category, ...(l.tags || [])].some((v) =>
          String(v || '')
            .toLowerCase()
            .includes(q)
        );
      })
      .sort((a, b) => {
        if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
        return (b.created_at || '').localeCompare(a.created_at || '');
      });
  }, [lessons, search, categoryFilter, pinFilter]);

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setCategory('Công việc');
    setTagsText('');
    setBody('');
    setTakeaway('');
    setUrl('');
    setComposerOpen(false);
  };

  const openNew = () => {
    resetForm();
    setComposerOpen(true);
  };

  const openEdit = (l: LessonNote) => {
    setEditingId(l.id);
    setTitle(l.title);
    setCategory(l.category || 'Công việc');
    setTagsText((l.tags || []).join(', '));
    setBody(l.body);
    setTakeaway(l.takeaway);
    setUrl(l.url);
    setComposerOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const existing = lessons.find((l) => l.id === editingId);
    const tags = tagsText
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    onSaveLesson({
      id: existing?.id || uid(),
      title: title.trim(),
      category,
      tags,
      body: body.trim(),
      takeaway: takeaway.trim(),
      url: safeUrl(url),
      pinned: existing?.pinned || false,
      created_at: existing?.created_at || new Date().toISOString(),
    });
    resetForm();
  };

  return (
    <div className="space-y-5">
      {/* Header (matching Mockup 1) */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#d16ea0]">
            A LITTLE THING I LEARNED ✦
          </div>
          <h1 className="mt-1 font-heading text-2xl sm:text-3xl font-bold text-[#2f2330] flex items-center gap-2">
            Điều tui học được <span>🌱</span>
          </h1>
          <p className="mt-1 text-sm text-[#7b6579]">
            Gom những điều hay trong công việc và cuộc sống để không quên.
          </p>
        </div>
        <Button onClick={openNew}>
          <Plus className="h-4 w-4" />
          Ghi điều mới
        </Button>
      </div>

      {/* Pink Pastel Knowledge Garden Banner (matching Mockup 1) */}
      <div className="pink-banner rounded-2xl border border-[#f8d7e6] p-6 sm:p-7 flex items-center justify-between gap-4">
        <div className="max-w-xl">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/85 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#c2548c]">
            🌱 MY LITTLE KNOWLEDGE GARDEN
          </span>
          <h2 className="mt-3 font-heading text-xl sm:text-2xl font-bold text-[#2f2330] leading-snug">
            Một điều nhỏ hôm nay, có thể giúp mình rất nhiều ngày mai.
          </h2>
          <p className="mt-1.5 text-sm text-[#785e76]">
            Cứ viết thật tự nhiên nha — không cần phải là bài học gì to tát.
          </p>
        </div>
        <div className="hidden sm:flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-white/80 text-4xl shadow-soft">
          🪴
        </div>
      </div>

      {/* Inline Quick Create/Edit Card */}
      {composerOpen && (
        <Card className="p-5 border-[#e7bdd0] bg-[#fffbfd] space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-heading text-base font-bold text-[#2f2330]">
              {editingId ? '✎ Chỉnh sửa bài học' : '🌱 Ghi điều mới học được'}
            </h3>
            <button
              type="button"
              onClick={resetForm}
              className="rounded-lg p-1 text-[#9b8499] hover:bg-[#fdebf3]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#5a4559]">Tiêu đề bài học *</label>
              <Input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Hôm nay tui nhận ra..."
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#5a4559]">Chủ đề</label>
                <SelectNative value={category} onChange={(e) => setCategory(e.target.value)}>
                  {LESSON_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </SelectNative>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#5a4559]">
                  Tags (cách nhau dấu phẩy)
                </label>
                <Input
                  value={tagsText}
                  onChange={(e) => setTagsText(e.target.value)}
                  placeholder="content, mindset, excel"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#5a4559]">Tui học được gì?</label>
              <Textarea
                rows={4}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Viết lại những điều hay bạn vừa rút ra..."
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#5a4559]">
                Điều muốn nhớ / áp dụng ngay
              </label>
              <Textarea
                rows={4}
                value={takeaway}
                onChange={(e) => setTakeaway(e.target.value)}
                placeholder="Một hành động nhỏ mình sẽ áp dụng..."
              />
            </div>

            <div className="md:col-span-2 flex flex-wrap items-center gap-3">
              <Input
                type="url"
                className="flex-1 min-w-[220px]"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="Link tài liệu tham khảo (không bắt buộc)..."
              />
              <Button type="button" variant="outline" onClick={resetForm}>
                Hủy
              </Button>
              <Button type="submit">
                <Sparkles className="h-4 w-4" />
                {editingId ? 'Lưu thay đổi' : 'Lưu bài học'}
              </Button>
            </div>
          </form>
        </Card>
      )}

      {/* Search + Category + Pin Filters (matching Mockup 1) */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-[#b299af]" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm bài học, ghi chú, tag..."
            className="pl-10 bg-white"
          />
        </div>
        <SelectNative
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="w-40 bg-white"
        >
          <option value="all">Tất cả chủ đề</option>
          {LESSON_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </SelectNative>
        <SelectNative
          value={pinFilter}
          onChange={(e) => setPinFilter(e.target.value as 'all' | 'pinned')}
          className="w-40 bg-white"
        >
          <option value="all">Tất cả ghi chú</option>
          <option value="pinned">Đã ghim ({pinnedCount})</option>
        </SelectNative>
      </div>

      <div className="text-xs text-[#8a7288]">
        {filtered.length} ghi chú · {pinnedCount} đã ghim
      </div>

      {/* Cards Grid or Empty State (matching Mockup 1) */}
      {filtered.length === 0 ? (
        <Card className="py-14 px-6 text-center space-y-4">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#fff0f6] text-3xl">
            📒
          </div>
          <p className="text-sm text-[#6f596d]">
            🌱 Chưa có ghi chú phù hợp. Bắt đầu ghi điều đầu tiên, khu vườn kiến thức sẽ lớn dần nè.
          </p>
          <div>
            <Button onClick={openNew}>
              <Plus className="h-4 w-4" />
              Ghi điều mới
            </Button>
          </div>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((l) => (
            <Card
              key={l.id}
              className={`p-5 flex flex-col justify-between gap-3.5 transition-all hover:shadow-soft-lg ${
                l.pinned ? 'border-[#e18eb7] bg-[#fffbfd]' : ''
              }`}
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <Badge className="bg-[#f4ecfe] text-[#7c4cc4] border-[#e4d4fb]">
                    {l.category || 'Khác'}
                  </Badge>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onSaveLesson({ ...l, pinned: !l.pinned })}
                      className={`rounded-lg p-1.5 transition-colors ${
                        l.pinned
                          ? 'bg-[#fdebf3] text-[#c2548c]'
                          : 'text-[#b299af] hover:bg-[#fff0f6] hover:text-[#c2548c]'
                      }`}
                      title={l.pinned ? 'Bỏ ghim' : 'Ghim ghi chú'}
                    >
                      <Pin className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => openEdit(l)}
                      className="rounded-lg p-1.5 text-[#b299af] hover:bg-[#fff0f6] hover:text-[#2f2330]"
                      title="Sửa"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(l)}
                      className="rounded-lg p-1.5 text-[#b299af] hover:bg-[#fde9ef] hover:text-[#d63e5c]"
                      title="Xóa"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <h3 className="font-heading text-base font-bold text-[#2f2330] leading-snug">
                  {l.title}
                </h3>

                {l.body && (
                  <p className="text-xs leading-relaxed text-[#5a4559] whitespace-pre-wrap">
                    {l.body}
                  </p>
                )}

                {l.takeaway && (
                  <div className="rounded-xl bg-[#fff0f6] border border-[#f8d5e5] px-3 py-2 text-xs text-[#9b3d6d]">
                    <strong>✧ Muốn nhớ:</strong> {l.takeaway}
                  </div>
                )}

                {l.tags && l.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {l.tags.map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => setSearch(tag)}
                        className="inline-flex items-center gap-1 rounded-full bg-[#faf5fe] border border-[#e9dcf6] px-2 py-0.5 text-[11px] text-[#7c539e] hover:bg-[#f0e2f9]"
                      >
                        <Tag className="h-2.5 w-2.5" />
                        {tag}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-[#f7e5ee] text-[11px] text-[#9b8499]">
                <span>{dateView(l.created_at)}</span>
                {l.url && (
                  <a
                    href={l.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-[#c2548c] hover:underline"
                  >
                    Tài liệu <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Xóa bài học này?"
        description={`Bạn chắc chắn muốn xóa ghi chú "${deleteTarget?.title || ''}"?`}
        onConfirm={() => {
          if (deleteTarget) onDeleteLesson(deleteTarget.id);
          setDeleteTarget(null);
        }}
      />
    </div>
  );
}
