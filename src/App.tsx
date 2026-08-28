import React, { useState } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { Header } from './components/common/Header';
import { Sidebar, ActiveTab } from './components/common/Sidebar';
import { MyDayView } from './views/MyDayView';
import { KPIDashboardView } from './views/KPIDashboardView';
import { ServiceRequestsView } from './views/ServiceRequestsView';
import { ProjectsView } from './views/ProjectsView';
import { ProjectDetailView } from './views/ProjectDetailView';
import { TasksView } from './views/TasksView';
import { MeetingsView } from './views/MeetingsView';
import { CalendarView } from './views/CalendarView';
import { ReportsView } from './views/ReportsView';
import { ConfigurationView } from './views/ConfigurationView';
import { ErrorBoundary } from './components/common/ErrorBoundary';

// Modals & Drawers
import { DailyCheckInModal } from './components/modals/DailyCheckInModal';
import { DailyCheckOutModal } from './components/modals/DailyCheckOutModal';
import { TaskDetailModal } from './components/modals/TaskDetailModal';
import { NewTaskModal } from './components/modals/NewTaskModal';
import { NewProjectModal } from './components/modals/NewProjectModal';
import { NewMeetingModal } from './components/modals/NewMeetingModal';
import { NewServiceRequestModal } from './components/modals/NewServiceRequestModal';
import { NewChangeRequestModal } from './components/modals/NewChangeRequestModal';
import { NewDeliverableModal } from './components/modals/NewDeliverableModal';
import { LoginView } from './views/LoginView';
import { UserProfileModal } from './components/modals/UserProfileModal';
import { AuthModal } from './components/auth/AuthModal';
import { NotificationDrawer } from './components/drawers/NotificationDrawer';
import { Task } from './types';

const MainApp: React.FC = () => {
  const { tasks, projects, meetings, authStatus, isSigningOut, signOutError } = useApp();
  const [activeTab, setActiveTab] = useState<ActiveTab>('my-day');
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [selectedMeetingId, setSelectedMeetingId] = useState<string | null>(null);

  // Modals state
  const [isCheckInOpen, setIsCheckInOpen] = useState(false);
  const [isCheckOutOpen, setIsCheckOutOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [isNewTaskOpen, setIsNewTaskOpen] = useState(false);
  const [newTaskDefaultProjectId, setNewTaskDefaultProjectId] = useState<string | null>(null);
  const [isNewProjectOpen, setIsNewProjectOpen] = useState(false);
  const [isNewMeetingOpen, setIsNewMeetingOpen] = useState(false);
  const [isNewSROpen, setIsNewSROpen] = useState(false);
  const [isNewCROpen, setIsNewCROpen] = useState(false);
  const [isNewDelivOpen, setIsNewDelivOpen] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [detailTask, setDetailTask] = useState<Task | null>(null);

  // Auto-cleanup selected entities if they are removed/deleted
  React.useEffect(() => {
    if (selectedProjectId && !projects.some(p => p.id === selectedProjectId)) {
      setSelectedProjectId(null);
    }
  }, [projects, selectedProjectId]);

  React.useEffect(() => {
    if (detailTask && !tasks.some(t => t.id === detailTask.id)) {
      setDetailTask(null);
    }
  }, [tasks, detailTask]);

  React.useEffect(() => {
    if (selectedMeetingId && !meetings.some(m => m.id === selectedMeetingId)) {
      setSelectedMeetingId(null);
    }
  }, [meetings, selectedMeetingId]);

  const handleOpenTaskDetail = (task: Task) => {
    setDetailTask(task);
  };

  const handleOpenNewTaskWithProject = (projectId: string) => {
    setNewTaskDefaultProjectId(projectId);
    setIsNewTaskOpen(true);
  };

  const handleOpenMeetingDetail = (meetingId: string) => {
    setSelectedMeetingId(meetingId);
    setActiveTab('meetings');
  };

  const handleSelectNotificationTask = (taskId: string) => {
    const targetTask = tasks.find(t => t.id === taskId);
    if (targetTask) {
      setDetailTask(targetTask);
    }
  };

  // 1. Initial Loading Screen
  if (authStatus === 'AUTH_LOADING') {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-6 text-center">
        <div className="relative flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-amber-400 via-amber-500 to-amber-600 shadow-2xl shadow-amber-500/30 border border-amber-300/40 mb-4 animate-pulse">
          <span className="font-black text-slate-950 text-2xl tracking-tight">B</span>
        </div>
        <h2 className="text-lg font-bold text-white tracking-wide">BeeAng Command Center</h2>
        <p className="text-xs text-slate-400 mt-1 font-mono">Initializing Workspace & Supabase Security...</p>
        <div className="w-48 h-1 bg-slate-850 rounded-full mt-4 overflow-hidden">
          <div className="w-full h-full bg-amber-500 rounded-full animate-pulse"></div>
        </div>
      </div>
    );
  }

  // 2. Unauthenticated Screen (Guarded Protected Route)
  if (authStatus === 'UNAUTHENTICATED') {
    return <LoginView />;
  }

  // 3. Authenticated Protected Workspace
  return (
    <div className="min-h-screen bg-slate-950 flex flex-col font-sans relative">
      {/* Signing Out Modal / Overlay */}
      {isSigningOut && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center animate-fade-in">
          <div className="w-12 h-12 border-3 border-amber-500 border-t-transparent rounded-full animate-spin mb-4"></div>
          <h3 className="text-base font-bold text-white">Signing Out from BeeAng...</h3>
          <p className="text-xs text-slate-400 mt-1">Clearing active session and securing workspace data</p>
        </div>
      )}

      {/* Top Sticky Header */}
      <Header
        onOpenCheckIn={() => setIsCheckInOpen(true)}
        onOpenCheckOut={() => setIsCheckOutOpen(true)}
        onOpenNotifications={() => setIsNotificationsOpen(true)}
        onOpenNewTask={() => {
          setNewTaskDefaultProjectId(null);
          setIsNewTaskOpen(true);
        }}
        onOpenNewMeeting={() => setIsNewMeetingOpen(true)}
        onOpenAuth={() => setIsAuthModalOpen(true)}
        onOpenProfile={() => setIsProfileModalOpen(true)}
      />

      {/* Main Layout: Sidebar + Viewport */}
      <div className="flex-1 flex overflow-hidden">
        <Sidebar
          activeTab={activeTab}
          setActiveTab={(tab) => {
            setActiveTab(tab);
            if (tab !== 'projects') setSelectedProjectId(null);
          }}
          selectedProjectId={selectedProjectId}
          setSelectedProjectId={setSelectedProjectId}
        />

        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full">
          <ErrorBoundary fallbackTitle="My Day Command Center Sementara Terkendala">
            {activeTab === 'my-day' && (
              <MyDayView
                onOpenCheckIn={() => setIsCheckInOpen(true)}
                onOpenCheckOut={() => setIsCheckOutOpen(true)}
                onOpenTaskDetail={handleOpenTaskDetail}
                onOpenNewTask={() => {
                  setNewTaskDefaultProjectId(null);
                  setIsNewTaskOpen(true);
                }}
                onOpenMeetingDetail={handleOpenMeetingDetail}
              />
            )}

            {activeTab === 'kpi' && (
              <KPIDashboardView
                onOpenNewSR={() => setIsNewSROpen(true)}
                onOpenNewCR={() => setIsNewCROpen(true)}
                onOpenNewDeliverable={() => setIsNewDelivOpen(true)}
                onNavigateToConfig={() => setActiveTab('settings')}
              />
            )}

            {activeTab === 'service-requests' && (
              <ServiceRequestsView />
            )}

            {activeTab === 'projects' && (
              selectedProjectId ? (
                <ProjectDetailView
                  projectId={selectedProjectId}
                  onBack={() => setSelectedProjectId(null)}
                  onOpenTaskDetail={handleOpenTaskDetail}
                  onOpenNewTaskWithProject={handleOpenNewTaskWithProject}
                />
              ) : (
                <ProjectsView
                  onSelectProject={(id) => setSelectedProjectId(id)}
                  onOpenNewProject={() => setIsNewProjectOpen(true)}
                  onOpenTaskDetail={handleOpenTaskDetail}
                />
              )
            )}

            {activeTab === 'tasks' && (
              <TasksView
                onOpenTaskDetail={handleOpenTaskDetail}
                onOpenNewTask={() => {
                  setNewTaskDefaultProjectId(null);
                  setIsNewTaskOpen(true);
                }}
              />
            )}

            {activeTab === 'meetings' && (
              <MeetingsView
                onOpenNewMeeting={() => setIsNewMeetingOpen(true)}
                onSelectMeetingId={selectedMeetingId}
              />
            )}

            {activeTab === 'calendar' && (
              <CalendarView
                onOpenTaskDetail={handleOpenTaskDetail}
                onOpenMeetingDetail={handleOpenMeetingDetail}
              />
            )}

            {activeTab === 'reports' && (
              <ReportsView />
            )}

            {activeTab === 'settings' && (
              <ConfigurationView />
            )}
          </ErrorBoundary>
        </main>
      </div>

      {/* Global Modals & Drawers */}
      <DailyCheckInModal
        isOpen={isCheckInOpen}
        onClose={() => setIsCheckInOpen(false)}
      />

      <DailyCheckOutModal
        isOpen={isCheckOutOpen}
        onClose={() => setIsCheckOutOpen(false)}
      />

      <TaskDetailModal
        task={detailTask}
        isOpen={!!detailTask}
        onClose={() => setDetailTask(null)}
      />

      <NewTaskModal
        isOpen={isNewTaskOpen}
        onClose={() => setIsNewTaskOpen(false)}
        defaultProjectId={newTaskDefaultProjectId}
      />

      <NewProjectModal
        isOpen={isNewProjectOpen}
        onClose={() => setIsNewProjectOpen(false)}
      />

      <NewMeetingModal
        isOpen={isNewMeetingOpen}
        onClose={() => setIsNewMeetingOpen(false)}
      />

      <NewServiceRequestModal
        isOpen={isNewSROpen}
        onClose={() => setIsNewSROpen(false)}
      />

      <NewChangeRequestModal
        isOpen={isNewCROpen}
        onClose={() => setIsNewCROpen(false)}
      />

      <NewDeliverableModal
        isOpen={isNewDelivOpen}
        onClose={() => setIsNewDelivOpen(false)}
      />

      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
      />

      <UserProfileModal
        isOpen={isProfileModalOpen}
        onClose={() => setIsProfileModalOpen(false)}
      />

      <NotificationDrawer
        isOpen={isNotificationsOpen}
        onClose={() => setIsNotificationsOpen(false)}
        onSelectTask={handleSelectNotificationTask}
      />
    </div>
  );
};

export default function App() {
  return (
    <AppProvider>
      <MainApp />
    </AppProvider>
  );
}
