import { useEffect, useState } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';

const LOCAL_MODE_KEY = 'vanispace_local_preview_mode';

export function useAuth() {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [localMode, setLocalMode] = useState<boolean>(() => {
    if (isSupabaseConfigured) return false;
    return localStorage.getItem(LOCAL_MODE_KEY) === '1';
  });

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }

    let mounted = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      setSession(data.session);
      setUser(data.session?.user ?? null);
      setLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setUser(nextSession?.user ?? null);
      setLoading(false);
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  const signInWithEmail = async (email: string, password: string) => {
    if (!supabase) throw new Error('Chưa cấu hình Supabase (.env)');
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
  };

  const signUpWithEmail = async (email: string, password: string, displayName: string) => {
    if (!supabase) throw new Error('Chưa cấu hình Supabase (.env)');
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: displayName || 'Vani' } },
    });
    if (error) throw error;
  };

  const signInWithGoogle = async () => {
    if (!supabase) throw new Error('Chưa cấu hình Supabase (.env)');
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: window.location.origin,
      },
    });
    if (error) throw error;
  };

  const signOut = async () => {
    if (localMode) {
      localStorage.removeItem(LOCAL_MODE_KEY);
      setLocalMode(false);
      return;
    }
    if (!supabase) return;
    await supabase.auth.signOut();
  };

  const enterLocalMode = () => {
    localStorage.setItem(LOCAL_MODE_KEY, '1');
    setLocalMode(true);
  };

  return {
    session,
    user,
    loading,
    localMode,
    isAuthenticated: Boolean(user) || localMode,
    isSupabaseConfigured,
    signInWithEmail,
    signUpWithEmail,
    signInWithGoogle,
    signOut,
    enterLocalMode,
  };
}
