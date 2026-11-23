import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { supabase } from '@/lib/supabase';
import { DEFAULT_SHEET_URL, normalizeProjectId, normalizeTaskProjectId } from '@/lib/utils';
import type {
  AdmissionRecord,
  ContentItem,
  ContentStatus,
  LessonNote,
  ProjectReference,
  StudentNote,
  Task,
  UserSettings,
  VanispaceData,
} from '@/types';

const LOCAL_DATA_KEY = 'vanispace_v2_local_data';

const EMPTY_DATA: VanispaceData = {
  tasks: [],
  contents: [],
  references: [],
  admissions: [],
  students: [],
  lessons: [],
  settings: {
    sheet_url: DEFAULT_SHEET_URL,
    display_name: 'Vani',
  },
};

function readLocalData(): VanispaceData {
  try {
    const raw = localStorage.getItem(LOCAL_DATA_KEY);
    if (!raw) return EMPTY_DATA;
    return { ...EMPTY_DATA, ...JSON.parse(raw) };
  } catch {
    return EMPTY_DATA;
  }
}

function writeLocalData(next: VanispaceData) {
  localStorage.setItem(LOCAL_DATA_KEY, JSON.stringify(next));
}

async function fetchAllData(userId: string | null, localMode: boolean): Promise<VanispaceData> {
  if (localMode || !supabase || !userId) {
    return readLocalData();
  }

  const [tasksRes, contentsRes, refsRes, admissionsRes, studentsRes, lessonsRes, settingsRes] =
    await Promise.all([
      supabase.from('tasks').select('*').order('created_at', { ascending: false }),
      supabase.from('contents').select('*').order('updated_at', { ascending: false }),
      supabase.from('project_references').select('*').order('created_at', { ascending: false }),
      supabase.from('admissions').select('*').order('report_date', { ascending: false }),
      supabase.from('students').select('*').order('remind_date', { ascending: true }),
      supabase.from('lessons').select('*').order('created_at', { ascending: false }),
      supabase.from('user_settings').select('*').eq('user_id', userId).maybeSingle(),
    ]);

  const errors = [
    tasksRes.error,
    contentsRes.error,
    refsRes.error,
    admissionsRes.error,
    studentsRes.error,
    lessonsRes.error,
    settingsRes.error,
  ].filter(Boolean);

  if (errors.length > 0) {
    throw new Error(errors[0]?.message || 'Không thể tải dữ liệu từ Supabase');
  }

  return {
    tasks: (tasksRes.data || []).map((t) => ({
      ...t,
      project: normalizeTaskProjectId(t.project),
    })) as Task[],
    contents: (contentsRes.data || []).map((c) => ({
      ...c,
      project: normalizeProjectId(c.project),
    })) as ContentItem[],
    references: (refsRes.data || []) as ProjectReference[],
    admissions: (admissionsRes.data || []) as AdmissionRecord[],
    students: (studentsRes.data || []) as StudentNote[],
    lessons: (lessonsRes.data || []) as LessonNote[],
    settings: (settingsRes.data as UserSettings | null) || EMPTY_DATA.settings,
  };
}

export function useVanispaceData(userId: string | null, localMode: boolean) {
  const queryClient = useQueryClient();
  const queryKey = ['vanispace', localMode ? 'local' : userId];

  const query = useQuery({
    queryKey,
    queryFn: () => fetchAllData(userId, localMode),
    enabled: Boolean(userId) || localMode,
    staleTime: 30_000,
  });

  const data = query.data || EMPTY_DATA;

  const updateCache = (updater: (prev: VanispaceData) => VanispaceData) => {
    const prev = queryClient.getQueryData<VanispaceData>(queryKey) || EMPTY_DATA;
    const next = updater(prev);
    queryClient.setQueryData(queryKey, next);
    if (localMode) writeLocalData(next);
    return prev;
  };

  // --- TASKS ---
  const createTask = useMutation({
    mutationFn: async (task: Task) => {
      if (localMode || !supabase || !userId) return task;
      const { error } = await supabase.from('tasks').insert({ ...task, user_id: userId });
      if (error) throw error;
      return task;
    },
    onMutate: async (task) => {
      await queryClient.cancelQueries({ queryKey });
      return updateCache((prev) => ({ ...prev, tasks: [task, ...prev.tasks] }));
    },
    onSuccess: () => toast.success('Đã thêm việc vào checklist 🌷'),
    onError: (err, _v, prev) => {
      if (prev) queryClient.setQueryData(queryKey, prev);
      toast.error(`Không thể thêm việc: ${err.message}`);
    },
  });

  const toggleTask = useMutation({
    mutationFn: async ({ id, done_at }: { id: string; done_at: string | null }) => {
      if (localMode || !supabase || !userId) return;
      const { error } = await supabase
        .from('tasks')
        .update({ done_at, updated_at: new Date().toISOString() })
        .eq('id', id);
      if (error) throw error;
    },
    onMutate: async ({ id, done_at }) => {
      await queryClient.cancelQueries({ queryKey });
      return updateCache((prev) => ({
        ...prev,
        tasks: prev.tasks.map((t) => (t.id === id ? { ...t, done_at } : t)),
      }));
    },
    onSuccess: (_data, vars) => {
      toast.success(
        vars.done_at ? 'Giỏi quá, xong một việc rồi! 🌷' : 'Đã đưa việc về chưa hoàn thành'
      );
    },
    onError: (err, _v, prev) => {
      if (prev) queryClient.setQueryData(queryKey, prev);
      toast.error(`Lỗi cập nhật việc: ${err.message}`);
    },
  });

  const deleteTask = useMutation({
    mutationFn: async (id: string) => {
      if (localMode || !supabase || !userId) return;
      const { error } = await supabase.from('tasks').delete().eq('id', id);
      if (error) throw error;
    },
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey });
      return updateCache((prev) => ({
        ...prev,
        tasks: prev.tasks.filter((t) => t.id !== id),
      }));
    },
    onSuccess: () => toast.success('Đã xóa công việc'),
    onError: (err, _v, prev) => {
      if (prev) queryClient.setQueryData(queryKey, prev);
      toast.error(`Lỗi xóa công việc: ${err.message}`);
    },
  });

  // --- CONTENTS ---
  const upsertContent = useMutation({
    mutationFn: async (item: ContentItem) => {
      if (localMode || !supabase || !userId) return item;
      const { error } = await supabase.from('contents').upsert({ ...item, user_id: userId });
      if (error) throw error;
      return item;
    },
    onMutate: async (item) => {
      await queryClient.cancelQueries({ queryKey });
      return updateCache((prev) => {
        const exists = prev.contents.some((c) => c.id === item.id);
        return {
          ...prev,
          contents: exists
            ? prev.contents.map((c) => (c.id === item.id ? item : c))
            : [item, ...prev.contents],
        };
      });
    },
    onSuccess: () => toast.success('Đã lưu content thành công 💗'),
    onError: (err, _v, prev) => {
      if (prev) queryClient.setQueryData(queryKey, prev);
      toast.error(`Không lưu được content: ${err.message}`);
    },
  });

  const patchContent = useMutation({
    mutationFn: async (patch: Partial<ContentItem> & { id: string }) => {
      const updated_at = new Date().toISOString();
      if (localMode || !supabase || !userId) return;
      const { id, ...rest } = patch;
      const { error } = await supabase
        .from('contents')
        .update({ ...rest, updated_at })
        .eq('id', id);
      if (error) throw error;
    },
    onMutate: async (patch) => {
      await queryClient.cancelQueries({ queryKey });
      const updated_at = new Date().toISOString();
      return updateCache((prev) => ({
        ...prev,
        contents: prev.contents.map((c) =>
          c.id === patch.id ? { ...c, ...patch, updated_at } : c
        ),
      }));
    },
    onSuccess: (_d, vars) => {
      if (vars.status) {
        const labels: Record<ContentStatus, string> = {
          idea: 'Ý tưởng',
          writing: 'Đang viết',
          production: 'Đang sản xuất',
          scheduled: 'Đã lên lịch',
          published: 'Đã đăng',
        };
        toast.success(`Đã chuyển sang "${labels[vars.status]}"`);
      }
    },
    onError: (err, _v, prev) => {
      if (prev) queryClient.setQueryData(queryKey, prev);
      toast.error(`Không thể cập nhật: ${err.message}`);
    },
  });

  const deleteContent = useMutation({
    mutationFn: async (id: string) => {
      if (localMode || !supabase || !userId) return;
      const { error } = await supabase.from('contents').delete().eq('id', id);
      if (error) throw error;
    },
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey });
      return updateCache((prev) => ({
        ...prev,
        contents: prev.contents.filter((c) => c.id !== id),
      }));
    },
    onSuccess: () => toast.success('Đã xóa content'),
    onError: (err, _v, prev) => {
      if (prev) queryClient.setQueryData(queryKey, prev);
      toast.error(`Lỗi xóa content: ${err.message}`);
    },
  });

  const importContents = useMutation({
    mutationFn: async (items: ContentItem[]) => {
      if (localMode || !supabase || !userId) return items;
      const payload = items.map((c) => ({ ...c, user_id: userId }));
      const { error } = await supabase.from('contents').upsert(payload);
      if (error) throw error;
      return items;
    },
    onMutate: async (items) => {
      await queryClient.cancelQueries({ queryKey });
      return updateCache((prev) => {
        const map = new Map(prev.contents.map((c) => [c.id, c]));
        for (const item of items) map.set(item.id, item);
        return { ...prev, contents: [...map.values()] };
      });
    },
    onSuccess: (items) => toast.success(`Đã nhập ${items.length} content từ CSV ✨`),
    onError: (err, _v, prev) => {
      if (prev) queryClient.setQueryData(queryKey, prev);
      toast.error(`Lỗi nhập CSV: ${err.message}`);
    },
  });

  // --- PROJECT REFERENCES ---
  const upsertReference = useMutation({
    mutationFn: async (ref: ProjectReference) => {
      if (localMode || !supabase || !userId) return ref;
      const { error } = await supabase
        .from('project_references')
        .upsert({ ...ref, user_id: userId });
      if (error) throw error;
      return ref;
    },
    onMutate: async (ref) => {
      await queryClient.cancelQueries({ queryKey });
      return updateCache((prev) => {
        const exists = prev.references.some((r) => r.id === ref.id);
        return {
          ...prev,
          references: exists
            ? prev.references.map((r) => (r.id === ref.id ? ref : r))
            : [ref, ...prev.references],
        };
      });
    },
    onSuccess: () => toast.success('Đã lưu vào kho tham khảo 📌'),
    onError: (err, _v, prev) => {
      if (prev) queryClient.setQueryData(queryKey, prev);
      toast.error(`Lỗi lưu tham khảo: ${err.message}`);
    },
  });

  const deleteReference = useMutation({
    mutationFn: async (id: string) => {
      if (localMode || !supabase || !userId) return;
      const { error } = await supabase.from('project_references').delete().eq('id', id);
      if (error) throw error;
    },
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey });
      return updateCache((prev) => ({
        ...prev,
        references: prev.references.filter((r) => r.id !== id),
      }));
    },
    onSuccess: () => toast.success('Đã xóa tài liệu tham khảo'),
    onError: (err, _v, prev) => {
      if (prev) queryClient.setQueryData(queryKey, prev);
      toast.error(`Lỗi xóa tham khảo: ${err.message}`);
    },
  });

  // --- ADMISSIONS ---
  const upsertAdmission = useMutation({
    mutationFn: async (row: AdmissionRecord) => {
      if (localMode || !supabase || !userId) return row;
      const { error } = await supabase
        .from('admissions')
        .upsert({ ...row, user_id: userId }, { onConflict: 'user_id,report_date' });
      if (error) throw error;
      return row;
    },
    onMutate: async (row) => {
      await queryClient.cancelQueries({ queryKey });
      return updateCache((prev) => ({
        ...prev,
        admissions: [
          row,
          ...prev.admissions.filter((a) => a.report_date !== row.report_date && a.id !== row.id),
        ],
      }));
    },
    onSuccess: () => toast.success('Đã lưu số liệu tuyển sinh & tính hoa hồng 💗'),
    onError: (err, _v, prev) => {
      if (prev) queryClient.setQueryData(queryKey, prev);
      toast.error(`Lỗi lưu tuyển sinh: ${err.message}`);
    },
  });

  const deleteAdmission = useMutation({
    mutationFn: async (id: string) => {
      if (localMode || !supabase || !userId) return;
      const { error } = await supabase.from('admissions').delete().eq('id', id);
      if (error) throw error;
    },
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey });
      return updateCache((prev) => ({
        ...prev,
        admissions: prev.admissions.filter((a) => a.id !== id),
      }));
    },
    onSuccess: () => toast.success('Đã xóa báo cáo ngày'),
    onError: (err, _v, prev) => {
      if (prev) queryClient.setQueryData(queryKey, prev);
      toast.error(`Lỗi xóa báo cáo: ${err.message}`);
    },
  });

  // --- STUDENTS ---
  const upsertStudent = useMutation({
    mutationFn: async (row: StudentNote) => {
      if (localMode || !supabase || !userId) return row;
      const { error } = await supabase.from('students').upsert({ ...row, user_id: userId });
      if (error) throw error;
      return row;
    },
    onMutate: async (row) => {
      await queryClient.cancelQueries({ queryKey });
      return updateCache((prev) => {
        const exists = prev.students.some((s) => s.id === row.id);
        return {
          ...prev,
          students: exists
            ? prev.students.map((s) => (s.id === row.id ? row : s))
            : [row, ...prev.students],
        };
      });
    },
    onSuccess: () => toast.success('Đã lưu ghi nhớ học viên 💌'),
    onError: (err, _v, prev) => {
      if (prev) queryClient.setQueryData(queryKey, prev);
      toast.error(`Lỗi lưu ghi nhớ: ${err.message}`);
    },
  });

  const deleteStudent = useMutation({
    mutationFn: async (id: string) => {
      if (localMode || !supabase || !userId) return;
      const { error } = await supabase.from('students').delete().eq('id', id);
      if (error) throw error;
    },
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey });
      return updateCache((prev) => ({
        ...prev,
        students: prev.students.filter((s) => s.id !== id),
      }));
    },
    onSuccess: () => toast.success('Đã xóa ghi nhớ học viên'),
    onError: (err, _v, prev) => {
      if (prev) queryClient.setQueryData(queryKey, prev);
      toast.error(`Lỗi xóa ghi nhớ: ${err.message}`);
    },
  });

  // --- LESSONS ---
  const upsertLesson = useMutation({
    mutationFn: async (row: LessonNote) => {
      if (localMode || !supabase || !userId) return row;
      const { error } = await supabase.from('lessons').upsert({ ...row, user_id: userId });
      if (error) throw error;
      return row;
    },
    onMutate: async (row) => {
      await queryClient.cancelQueries({ queryKey });
      return updateCache((prev) => {
        const exists = prev.lessons.some((l) => l.id === row.id);
        return {
          ...prev,
          lessons: exists
            ? prev.lessons.map((l) => (l.id === row.id ? row : l))
            : [row, ...prev.lessons],
        };
      });
    },
    onSuccess: () => toast.success('Đã lưu điều tui học được 🌱'),
    onError: (err, _v, prev) => {
      if (prev) queryClient.setQueryData(queryKey, prev);
      toast.error(`Lỗi lưu bài học: ${err.message}`);
    },
  });

  const deleteLesson = useMutation({
    mutationFn: async (id: string) => {
      if (localMode || !supabase || !userId) return;
      const { error } = await supabase.from('lessons').delete().eq('id', id);
      if (error) throw error;
    },
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey });
      return updateCache((prev) => ({
        ...prev,
        lessons: prev.lessons.filter((l) => l.id !== id),
      }));
    },
    onSuccess: () => toast.success('Đã xóa bài học'),
    onError: (err, _v, prev) => {
      if (prev) queryClient.setQueryData(queryKey, prev);
      toast.error(`Lỗi xóa bài học: ${err.message}`);
    },
  });

  // --- SETTINGS ---
  const updateSettings = useMutation({
    mutationFn: async (settings: UserSettings) => {
      if (localMode || !supabase || !userId) return settings;
      const { error } = await supabase.from('user_settings').upsert({
        ...settings,
        user_id: userId,
        updated_at: new Date().toISOString(),
      });
      if (error) throw error;
      return settings;
    },
    onMutate: async (settings) => {
      await queryClient.cancelQueries({ queryKey });
      return updateCache((prev) => ({ ...prev, settings }));
    },
    onSuccess: () => toast.success('Đã lưu cài đặt cá nhân ✨'),
    onError: (err, _v, prev) => {
      if (prev) queryClient.setQueryData(queryKey, prev);
      toast.error(`Lỗi lưu cài đặt: ${err.message}`);
    },
  });

  // --- FULL JSON MIGRATION / BACKUP IMPORT ---
  const importFullBackup = useMutation({
    mutationFn: async (backup: VanispaceData) => {
      if (localMode || !supabase || !userId) {
        writeLocalData(backup);
        return backup;
      }

      if (backup.tasks.length > 0) {
        const { error } = await supabase
          .from('tasks')
          .upsert(backup.tasks.map((x) => ({ ...x, user_id: userId })));
        if (error) throw error;
      }
      if (backup.contents.length > 0) {
        const { error } = await supabase
          .from('contents')
          .upsert(backup.contents.map((x) => ({ ...x, user_id: userId })));
        if (error) throw error;
      }
      if (backup.references.length > 0) {
        const { error } = await supabase
          .from('project_references')
          .upsert(backup.references.map((x) => ({ ...x, user_id: userId })));
        if (error) throw error;
      }
      if (backup.admissions.length > 0) {
        const { error } = await supabase
          .from('admissions')
          .upsert(
            backup.admissions.map((x) => ({ ...x, user_id: userId })),
            { onConflict: 'user_id,report_date' }
          );
        if (error) throw error;
      }
      if (backup.students.length > 0) {
        const { error } = await supabase
          .from('students')
          .upsert(backup.students.map((x) => ({ ...x, user_id: userId })));
        if (error) throw error;
      }
      if (backup.lessons.length > 0) {
        const { error } = await supabase
          .from('lessons')
          .upsert(backup.lessons.map((x) => ({ ...x, user_id: userId })));
        if (error) throw error;
      }
      const { error: settingsError } = await supabase.from('user_settings').upsert({
        ...backup.settings,
        user_id: userId,
        updated_at: new Date().toISOString(),
      });
      if (settingsError) throw settingsError;

      return backup;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey });
      toast.success('Đã di chuyển & đồng bộ toàn bộ dữ liệu backup thành công 🎉');
    },
    onError: (err) => {
      toast.error(`Lỗi nhập backup: ${err.message}`);
    },
  });

  return {
    data,
    isLoading: query.isLoading,
    error: query.error,
    createTask,
    toggleTask,
    deleteTask,
    upsertContent,
    patchContent,
    deleteContent,
    importContents,
    upsertReference,
    deleteReference,
    upsertAdmission,
    deleteAdmission,
    upsertStudent,
    deleteStudent,
    upsertLesson,
    deleteLesson,
    updateSettings,
    importFullBackup,
  };
}
