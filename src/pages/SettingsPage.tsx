import { useRef, useState } from 'react';
import { CheckCircle2, Cloud, Download, HardDrive, Save, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/dialog';
import { Card, Input } from '@/components/ui/primitives';
import { buildBackupJson, parseAndValidateBackup } from '@/lib/migration';
import { dateLocal, downloadFile } from '@/lib/utils';
import type { UserSettings, VanispaceData } from '@/types';

interface SettingsPageProps {
  data: VanispaceData;
  localMode: boolean;
  onSaveSettings: (settings: UserSettings) => void;
  onImportBackup: (backup: VanispaceData) => void;
}

export function SettingsPage({
  data,
  localMode,
  onSaveSettings,
  onImportBackup,
}: SettingsPageProps) {
  const [displayName, setDisplayName] = useState(data.settings.display_name || 'Vani');
  const [sheetUrl, setSheetUrl] = useState(data.settings.sheet_url || '');
  const [pendingBackup, setPendingBackup] = useState<VanispaceData | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveSettings({
      display_name: displayName.trim() || 'Vani',
      sheet_url: sheetUrl.trim(),
    });
  };

  const handleExportJson = () => {
    const json = buildBackupJson(data);
    downloadFile(`vanispace-backup-${dateLocal()}.json`, json, 'application/json;charset=utf-8');
    toast.success('Đã tải file sao lưu JSON thành công 🌷');
  };

  const handlePickBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const validated = parseAndValidateBackup(text);
      setPendingBackup(validated);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'File backup không hợp lệ');
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <div className="text-[11px] font-bold uppercase tracking-wider text-[#d16ea0]">
          SETTINGS & DATA MIGRATION ✦
        </div>
        <h1 className="mt-1 font-heading text-2xl sm:text-3xl font-bold text-[#2f2330]">
          Sao lưu & Cài đặt
        </h1>
        <p className="mt-1 text-sm text-[#7b6579]">
          Quản lý cấu hình cá nhân, sao lưu JSON và di chuyển dữ liệu từ bản Vanispace cũ lên Supabase.
        </p>
      </div>

      {/* Sync status */}
      <Card className="p-5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div
            className={`flex h-11 w-11 items-center justify-center rounded-xl ${
              localMode ? 'bg-[#fef3e4] text-[#b46d1e]' : 'bg-[#e8f8f0] text-[#28845d]'
            }`}
          >
            {localMode ? <HardDrive className="h-5 w-5" /> : <Cloud className="h-5 w-5" />}
          </div>
          <div>
            <div className="font-heading text-sm font-bold text-[#2f2330]">
              {localMode
                ? 'Đang chạy ở Chế độ cục bộ (chưa kết nối Supabase)'
                : 'Đã kết nối Supabase PostgreSQL + Row Level Security'}
            </div>
            <p className="text-xs text-[#8a7288] mt-0.5">
              {localMode
                ? 'Xem file SUPABASE_SETUP.md để điền VITE_SUPABASE_URL & VITE_SUPABASE_ANON_KEY vào file .env.'
                : 'Toàn bộ dữ liệu của bạn được đồng bộ an toàn theo tài khoản riêng.'}
            </p>
          </div>
        </div>
        {!localMode && <CheckCircle2 className="h-5 w-5 text-[#28845d] shrink-0" />}
      </Card>

      {/* Profile & Sheet Settings */}
      <Card className="p-5 space-y-4">
        <h2 className="font-heading text-base font-bold text-[#2f2330]">Cấu hình cá nhân</h2>
        <form onSubmit={handleSaveSettings} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#5a4559]">Tên hiển thị</label>
              <Input
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Vani"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#5a4559]">
                Link Google Sheet (Content Plan)
              </label>
              <Input
                type="url"
                value={sheetUrl}
                onChange={(e) => setSheetUrl(e.target.value)}
                placeholder="https://docs.google.com/spreadsheets/d/..."
              />
            </div>
          </div>
          <Button type="submit">
            <Save className="h-4 w-4" />
            Lưu cài đặt
          </Button>
        </form>
      </Card>

      {/* JSON Backup & Legacy Migration */}
      <Card className="p-5 space-y-4">
        <div>
          <h2 className="font-heading text-base font-bold text-[#2f2330]">
            Sao lưu & Di chuyển dữ liệu (JSON Migration)
          </h2>
          <p className="text-xs text-[#8a7288] mt-0.5">
            Hỗ trợ file JSON backup từ bản Vanispace cũ (<code>localStorage</code>) hoặc bản mới. Dữ liệu được kiểm tra bằng Zod trước khi upsert lên Supabase.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-6 gap-2.5 text-center">
          {[
            ['Tasks', data.tasks.length],
            ['Contents', data.contents.length],
            ['Tham khảo', data.references.length],
            ['Tuyển sinh', data.admissions.length],
            ['Học viên', data.students.length],
            ['Bài học', data.lessons.length],
          ].map(([label, count]) => (
            <div
              key={String(label)}
              className="rounded-xl border border-[#f5dce7] bg-[#fffbfd] p-3"
            >
              <div className="font-heading text-lg font-bold text-[#c2548c]">{count}</div>
              <div className="text-[11px] text-[#8a7288]">{label}</div>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap gap-3 pt-1">
          <Button onClick={handleExportJson}>
            <Download className="h-4 w-4" />
            Xuất JSON Backup
          </Button>
          <Button variant="soft" onClick={() => fileRef.current?.click()}>
            <Upload className="h-4 w-4" />
            Nhập JSON Backup (từ bản cũ / mới)
          </Button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={handlePickBackup}
          />
        </div>
      </Card>

      <ConfirmDialog
        open={Boolean(pendingBackup)}
        onOpenChange={(open) => !open && setPendingBackup(null)}
        title="Xác nhận nhập dữ liệu JSON Backup?"
        description={
          pendingBackup
            ? `File hợp lệ gồm: ${pendingBackup.contents.length} content, ${pendingBackup.tasks.length} việc, ${pendingBackup.admissions.length} báo cáo tuyển sinh, ${pendingBackup.students.length} học viên, ${pendingBackup.lessons.length} bài học và ${pendingBackup.references.length} tài liệu tham khảo. Hệ thống sẽ đồng bộ (upsert) toàn bộ vào tài khoản của bạn.`
            : ''
        }
        confirmLabel="Đồng bộ lên hệ thống"
        onConfirm={() => {
          if (pendingBackup) onImportBackup(pendingBackup);
          setPendingBackup(null);
        }}
      />
    </div>
  );
}
