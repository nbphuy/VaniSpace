import { useState } from 'react';
import {
  BarChart3,
  Bell,
  Database,
  Flower2,
  FolderKanban,
  LayoutGrid,
  LogOut,
  Menu,
  Sparkles,
  X,
} from 'lucide-react';
import { cn, dateLocal, dateView, fullVietnameseDate } from '@/lib/utils';
import type { NavView, StudentNote, Task } from '@/types';

interface LayoutProps {
  view: NavView;
  onNavigate: (view: NavView) => void;
  displayName: string;
  userEmail?: string;
  localMode: boolean;
  onSignOut: () => void;
  tasks: Task[];
  students: StudentNote[];
  children: React.ReactNode;
}

const NAV_ITEMS: { id: NavView; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutGrid },
  { id: 'workspace', label: 'My Workspace', icon: FolderKanban },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'lessons', label: 'Điều tui học được', icon: Sparkles },
  { id: 'settings', label: 'Sao lưu & Cài đặt', icon: Database },
];

const VIEW_TITLES: Record<NavView, string> = {
  dashboard: 'Dashboard',
  workspace: 'My Workspace',
  analytics: 'Analytics',
  lessons: 'Điều tui học được',
  settings: 'Sao lưu & Cài đặt',
};

export function Layout({
  view,
  onNavigate,
  displayName,
  userEmail,
  localMode,
  onSignOut,
  tasks,
  students,
  children,
}: LayoutProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);

  const today = dateLocal();
  const overdueTasks = tasks.filter((t) => !t.done_at && t.due_date && t.due_date < today);
  const dueSoonStudents = students.filter(
    (s) => !s.done && s.remind_date && s.remind_date <= today
  );
  const alertCount = overdueTasks.length + dueSoonStudents.length;

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between p-4">
      <div className="space-y-6">
        {/* Brand */}
        <button
          type="button"
          onClick={() => {
            onNavigate('dashboard');
            setMobileOpen(false);
          }}
          className="flex items-center gap-2.5 px-1.5 text-left"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#e18eb7] to-[#d67aa8] text-white shadow-sm">
            <Flower2 className="h-5 w-5" />
          </div>
          <div>
            <div className="font-heading text-lg font-bold leading-none text-[#2f2330]">
              Vanispace<span className="text-[#e18eb7]">.</span>
            </div>
            {localMode && (
              <span className="mt-0.5 inline-block text-[10px] font-medium text-[#b5678e]">
                Chế độ cục bộ
              </span>
            )}
          </div>
        </button>

        {/* Nav */}
        <div className="space-y-1.5">
          <div className="px-3 text-[11px] font-semibold uppercase tracking-wider text-[#a890a6]">
            Workspace
          </div>
          <nav className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = view === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onNavigate(item.id);
                    setMobileOpen(false);
                  }}
                  className={cn(
                    'flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all',
                    active
                      ? 'bg-[#fdebf3] text-[#c2548c] shadow-[inset_0_0_0_1px_#f8d5e5]'
                      : 'text-[#6c576b] hover:bg-[#fff4f8] hover:text-[#2f2330]'
                  )}
                >
                  <Icon
                    className={cn(
                      'h-4 w-4 shrink-0',
                      active ? 'text-[#d96ea4]' : 'text-[#9e869c]'
                    )}
                  />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Bottom Motivational Card + User */}
      <div className="space-y-3">
        <div className="rounded-2xl border border-[#f9d8e7] bg-gradient-to-br from-[#fff0f6] to-[#fce7f2] p-4">
          <div className="text-xl leading-none">🌷</div>
          <div className="mt-2 font-heading text-sm font-bold text-[#3b283a]">
            Make space for progress.
          </div>
          <p className="mt-1 text-xs leading-relaxed text-[#7c6179]">
            Mỗi ý tưởng nhỏ đều đáng giá. Cùng làm từng chút một nha.
          </p>
        </div>

        <div className="flex items-center justify-between gap-2 rounded-xl border border-[#f5dce7] bg-white px-3 py-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#e18eb7] to-[#c99bdf] font-heading text-xs font-bold text-white">
              {(displayName || 'V').charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <div className="truncate text-sm font-semibold text-[#2f2330]">{displayName}</div>
              {userEmail && (
                <div className="truncate text-[11px] text-[#9b8499]">{userEmail}</div>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onSignOut}
            title="Đăng xuất"
            className="rounded-lg p-1.5 text-[#9a8298] hover:bg-[#fdebf3] hover:text-[#c2548c] transition-colors"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#fff4f8] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-[240px] shrink-0 border-r border-[#f5dce7] bg-white/95 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#2f1d2b]/30 backdrop-blur-[1px]"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 w-[260px] bg-white h-full shadow-xl">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="absolute right-3 top-3 rounded-lg p-1.5 text-[#8c7388] hover:bg-[#fdebf3]"
            >
              <X className="h-4 w-4" />
            </button>
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-[#f5dce7] bg-[#fff4f8]/90 backdrop-blur-md px-4 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden rounded-xl border border-[#f1d5e2] bg-white p-2 text-[#6c556a]"
              aria-label="Mở menu"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="text-sm text-[#8e768c]">
              <span>Vanispace</span>
              <span className="mx-2 text-[#d6b7c8]">/</span>
              <span className="font-semibold text-[#2f2330]">{VIEW_TITLES[view]}</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden sm:inline-block text-xs font-medium text-[#8a7288]">
              {fullVietnameseDate()}
            </span>

            {/* Notification Bell */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setBellOpen((o) => !o)}
                className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-[#f1d5e2] bg-white text-[#7e647c] hover:border-[#e18eb7] hover:text-[#c2548c] transition-colors"
                aria-label="Thông báo nhắc lịch"
              >
                <Bell className="h-4 w-4" />
                {alertCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#e55d78] px-1 text-[10px] font-bold text-white">
                    {alertCount}
                  </span>
                )}
              </button>

              {bellOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setBellOpen(false)} />
                  <div className="absolute right-0 mt-2 z-50 w-80 rounded-2xl border border-[#f5dce7] bg-white p-4 shadow-soft-lg">
                    <div className="flex items-center justify-between pb-2 border-b border-[#f7e5ee]">
                      <span className="font-heading text-sm font-semibold text-[#2f2330]">
                        Nhắc nhở hôm nay
                      </span>
                      <span className="text-xs text-[#9b8499]">{alertCount} mục</span>
                    </div>
                    <div className="mt-2.5 max-h-64 overflow-y-auto space-y-2">
                      {alertCount === 0 ? (
                        <p className="py-4 text-center text-xs text-[#9b8499]">
                          Không có việc quá hạn hay lịch hẹn học viên hôm nay 🌸
                        </p>
                      ) : (
                        <>
                          {overdueTasks.map((t) => (
                            <button
                              key={t.id}
                              type="button"
                              onClick={() => {
                                onNavigate('dashboard');
                                setBellOpen(false);
                              }}
                              className="w-full rounded-xl bg-[#fff5f8] p-2.5 text-left hover:bg-[#fdebf3] transition-colors"
                            >
                              <div className="text-xs font-semibold text-[#c94163]">
                                Việc quá hạn · {dateView(t.due_date)}
                              </div>
                              <div className="text-xs text-[#3b283a] mt-0.5 line-clamp-1">
                                {t.title}
                              </div>
                            </button>
                          ))}
                          {dueSoonStudents.map((s) => (
                            <button
                              key={s.id}
                              type="button"
                              onClick={() => {
                                onNavigate('workspace');
                                setBellOpen(false);
                              }}
                              className="w-full rounded-xl bg-[#fef6eb] p-2.5 text-left hover:bg-[#fdecd6] transition-colors"
                            >
                              <div className="text-xs font-semibold text-[#b86d1b]">
                                Nhắc học viên · {dateView(s.remind_date)}
                              </div>
                              <div className="text-xs text-[#3b283a] mt-0.5 line-clamp-1">
                                {s.name}: {s.promise || s.needs}
                              </div>
                            </button>
                          ))}
                        </>
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() => onNavigate('settings')}
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#e18eb7] to-[#c99bdf] font-heading text-xs font-bold text-white shadow-sm"
              title="Sao lưu & Cài đặt"
            >
              {(displayName || 'V').charAt(0).toUpperCase()}
            </button>
          </div>
        </header>

        <main className="flex-1 px-4 py-6 lg:px-8 max-w-[1320px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
