import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { AuthScreen } from '@/components/AuthGuard';
import { ContentEditorModal } from '@/components/ContentEditorModal';
import { Layout } from '@/components/Layout';
import { useAuth } from '@/hooks/useAuth';
import { useVanispaceData } from '@/hooks/useVanispaceData';
import { blankContent } from '@/lib/utils';
import { AnalyticsPage } from '@/pages/AnalyticsPage';
import { DashboardPage } from '@/pages/DashboardPage';
import { LessonsPage } from '@/pages/LessonsPage';
import { SettingsPage } from '@/pages/SettingsPage';
import { WorkspacePage } from '@/pages/WorkspacePage';
import type { ContentItem, NavView, ProjectId } from '@/types';

export function App() {
  const auth = useAuth();
  const [view, setView] = useState<NavView>('dashboard');
  const [editingContent, setEditingContent] = useState<ContentItem | null>(null);

  const store = useVanispaceData(auth.user?.id ?? null, auth.localMode);

  if (auth.loading) {
    return (
      <div className="min-h-screen bg-[#fff4f8] flex flex-col items-center justify-center gap-3 text-[#a94477]">
        <Loader2 className="h-7 w-7 animate-spin" />
        <span className="text-sm font-medium">Đang tải không gian Vanispace...</span>
      </div>
    );
  }

  if (!auth.isAuthenticated) {
    return (
      <AuthScreen
        isSupabaseConfigured={auth.isSupabaseConfigured}
        onSignInEmail={auth.signInWithEmail}
        onSignUpEmail={auth.signUpWithEmail}
        onSignInGoogle={auth.signInWithGoogle}
        onEnterLocalMode={auth.enterLocalMode}
      />
    );
  }

  const displayName =
    store.data.settings.display_name ||
    (auth.user?.user_metadata?.full_name as string | undefined) ||
    'Vani';

  const isExistingContent = Boolean(
    editingContent && store.data.contents.some((c) => c.id === editingContent.id)
  );

  const handleOpenNewContent = (project: ProjectId = 'morri') => {
    setEditingContent(blankContent(project));
  };

  return (
    <Layout
      view={view}
      onNavigate={setView}
      displayName={displayName}
      userEmail={auth.user?.email}
      localMode={auth.localMode}
      onSignOut={auth.signOut}
      tasks={store.data.tasks}
      students={store.data.students}
    >
      {store.isLoading ? (
        <div className="py-24 flex flex-col items-center justify-center gap-3 text-[#a94477]">
          <Loader2 className="h-6 w-6 animate-spin" />
          <span className="text-sm">Đang đồng bộ dữ liệu...</span>
        </div>
      ) : (
        <>
          {view === 'dashboard' && (
            <DashboardPage
              displayName={displayName}
              tasks={store.data.tasks}
              contents={store.data.contents}
              onCreateTask={(task) => store.createTask.mutate(task)}
              onToggleTask={(id, done_at) => store.toggleTask.mutate({ id, done_at })}
              onDeleteTask={(id) => store.deleteTask.mutate(id)}
              onNewContent={() => handleOpenNewContent('morri')}
              onOpenContent={(c) => setEditingContent(c)}
              onGoWorkspace={() => setView('workspace')}
            />
          )}

          {view === 'workspace' && (
            <WorkspacePage
              contents={store.data.contents}
              references={store.data.references}
              admissions={store.data.admissions}
              students={store.data.students}
              sheetUrl={store.data.settings.sheet_url}
              onNewContent={handleOpenNewContent}
              onOpenContent={(c) => setEditingContent(c)}
              onPatchContent={(patch) => store.patchContent.mutate(patch)}
              onImportContents={(items) => store.importContents.mutate(items)}
              onSaveReference={(ref) => store.upsertReference.mutate(ref)}
              onDeleteReference={(id) => store.deleteReference.mutate(id)}
              onSaveAdmission={(row) => store.upsertAdmission.mutate(row)}
              onDeleteAdmission={(id) => store.deleteAdmission.mutate(id)}
              onSaveStudent={(row) => store.upsertStudent.mutate(row)}
              onDeleteStudent={(id) => store.deleteStudent.mutate(id)}
            />
          )}

          {view === 'analytics' && (
            <AnalyticsPage
              contents={store.data.contents}
              onOpenContent={(c) => setEditingContent(c)}
            />
          )}

          {view === 'lessons' && (
            <LessonsPage
              lessons={store.data.lessons}
              onSaveLesson={(row) => store.upsertLesson.mutate(row)}
              onDeleteLesson={(id) => store.deleteLesson.mutate(id)}
            />
          )}

          {view === 'settings' && (
            <SettingsPage
              data={store.data}
              localMode={auth.localMode}
              onSaveSettings={(settings) => store.updateSettings.mutate(settings)}
              onImportBackup={(backup) => store.importFullBackup.mutate(backup)}
            />
          )}
        </>
      )}

      <ContentEditorModal
        open={Boolean(editingContent)}
        content={editingContent}
        isExisting={isExistingContent}
        onClose={() => setEditingContent(null)}
        onSave={(item) => store.upsertContent.mutate(item)}
        onDelete={(id) => store.deleteContent.mutate(id)}
      />
    </Layout>
  );
}

export default App;
