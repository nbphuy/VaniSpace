import { useState } from 'react';
import { Flower2, Loader2, Mail, Lock, User, Sparkles, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, Input } from '@/components/ui/primitives';

interface AuthScreenProps {
  isSupabaseConfigured: boolean;
  onSignInEmail: (email: string, password: string) => Promise<void>;
  onSignUpEmail: (email: string, password: string, name: string) => Promise<void>;
  onSignInGoogle: () => Promise<void>;
  onEnterLocalMode: () => void;
}

export function AuthScreen({
  isSupabaseConfigured,
  onSignInEmail,
  onSignUpEmail,
  onSignInGoogle,
  onEnterLocalMode,
}: AuthScreenProps) {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('Vani');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      toast.error('Vui lòng nhập đầy đủ email và mật khẩu nha');
      return;
    }
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await onSignInEmail(email.trim(), password);
        toast.success('Chào mừng bạn quay lại Vanispace 🌷');
      } else {
        await onSignUpEmail(email.trim(), password, displayName.trim());
        toast.success('Đăng ký thành công! Kiểm tra email hoặc đăng nhập ngay nhé 💗');
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Đăng nhập không thành công');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogle = async () => {
    setSubmitting(true);
    try {
      await onSignInGoogle();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không thể đăng nhập bằng Google');
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#fff4f8] flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-5">
        <div className="text-center space-y-2">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#e18eb7] to-[#c99bdf] text-white shadow-soft">
            <Flower2 className="h-7 w-7" />
          </div>
          <h1 className="font-heading text-2xl font-bold tracking-tight text-[#2f2330]">
            Vanispace<span className="text-[#e18eb7]">.</span>
          </h1>
          <p className="text-sm text-[#7b6579]">
            Personal Work OS — Không gian sáng tạo và theo dõi tiến độ mỗi ngày
          </p>
        </div>

        {!isSupabaseConfigured && (
          <div className="rounded-2xl border border-[#f5c8dc] bg-[#fff0f6] p-4 text-xs text-[#7a3c5c] space-y-2">
            <div className="flex items-center gap-2 font-semibold">
              <AlertCircle className="h-4 w-4 text-[#d66ba0] shrink-0" />
              <span>Chưa phát hiện biến môi trường Supabase (.env)</span>
            </div>
            <p className="leading-relaxed">
              Hãy xem file <code className="rounded bg-white/80 px-1.5 py-0.5 font-mono">SUPABASE_SETUP.md</code> để
              dán <code className="font-mono">VITE_SUPABASE_URL</code> và <code className="font-mono">VITE_SUPABASE_ANON_KEY</code>.
              Hoặc bạn có thể trải nghiệm ngay ở chế độ cục bộ:
            </p>
            <Button variant="soft" size="sm" className="w-full" onClick={onEnterLocalMode}>
              <Sparkles className="h-3.5 w-3.5" />
              Mở chế độ dùng thử cục bộ (không cần đăng nhập)
            </Button>
          </div>
        )}

        <Card className="p-6 space-y-5">
          <div className="flex rounded-xl bg-[#fff4f8] p-1 border border-[#f5dce7]">
            <button
              type="button"
              onClick={() => setMode('login')}
              className={`flex-1 rounded-lg py-2 text-sm font-medium transition-all ${
                mode === 'login'
                  ? 'bg-white text-[#a94477] shadow-sm'
                  : 'text-[#876e85] hover:text-[#2f2330]'
              }`}
            >
              Đăng nhập
            </button>
            <button
              type="button"
              onClick={() => setMode('signup')}
              className={`flex-1 rounded-lg py-2 text-sm font-medium transition-all ${
                mode === 'signup'
                  ? 'bg-white text-[#a94477] shadow-sm'
                  : 'text-[#876e85] hover:text-[#2f2330]'
              }`}
            >
              Tạo tài khoản
            </button>
          </div>

          <Button
            type="button"
            variant="outline"
            className="w-full h-11 font-medium"
            disabled={!isSupabaseConfigured || submitting}
            onClick={handleGoogle}
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24">
              <path
                fill="#EA4335"
                d="M12 5.04c1.94 0 3.51.68 4.75 1.81l3.5-3.5C18.08 1.29 15.27 0 12 0 7.31 0 3.25 2.69 1.26 6.61l4.08 3.17C6.31 6.91 8.93 5.04 12 5.04z"
              />
              <path
                fill="#4285F4"
                d="M23.49 12.27c0-.85-.08-1.67-.22-2.45H12v4.64h6.44c-.28 1.48-1.12 2.74-2.38 3.58l3.7 2.87c2.16-1.99 3.73-4.93 3.73-8.64z"
              />
              <path
                fill="#FBBC05"
                d="M5.34 14.22a7.17 7.17 0 0 1-.37-2.22c0-.77.14-1.52.37-2.22L1.26 6.61A11.97 11.97 0 0 0 0 12c0 1.94.46 3.77 1.26 5.39l4.08-3.17z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.07 7.94-2.91l-3.7-2.87c-1.07.72-2.44 1.15-4.24 1.15-3.07 0-5.69-1.87-6.66-4.74l-4.08 3.17C3.25 21.31 7.31 24 12 24z"
              />
            </svg>
            Tiếp tục với Google
          </Button>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t border-[#f3dce6]" />
            </div>
            <div className="relative flex justify-center text-xs">
              <span className="bg-white px-3 text-[#9b8499]">hoặc dùng Email</span>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {mode === 'signup' && (
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#6b5569]">Tên hiển thị</label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#b299af]" />
                  <Input
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Vani"
                    className="pl-9"
                  />
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[#6b5569]">Email</label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#b299af]" />
                <Input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="vani@example.com"
                  className="pl-9"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[#6b5569]">Mật khẩu</label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#b299af]" />
                <Input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="pl-9"
                />
              </div>
            </div>

            <Button
              type="submit"
              className="w-full h-11"
              disabled={!isSupabaseConfigured || submitting}
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {mode === 'login' ? 'Đăng nhập vào Vanispace' : 'Tạo tài khoản mới'}
            </Button>
          </form>
        </Card>

        <p className="text-center text-xs text-[#9b8499]">
          Dữ liệu của bạn được bảo vệ riêng tư bằng Supabase Row Level Security.
        </p>
      </div>
    </div>
  );
}
