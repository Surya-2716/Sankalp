import { useEffect, useState } from 'react';
import { SankalpProvider, useSankalpStore } from './store/useSankalpStore';
import { NavSection } from './types/sankalp';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { WelcomeBanner } from './components/WelcomeBanner';
import { StatCards, StatFilterType } from './components/StatCards';
import { FocusTimerPanel } from './components/FocusTimerPanel';
import { MyTasksPanel } from './components/MyTasksPanel';
import { CalendarPanel } from './components/CalendarPanel';
import { ProductivityOverviewPanel } from './components/ProductivityOverviewPanel';
import { ProjectsPanel } from './components/ProjectsPanel';
import { QuickActionsPanel } from './components/QuickActionsPanel';
import { RecentActivityPanel } from './components/RecentActivityPanel';
import { FloatingAssistant } from './components/FloatingAssistant';
import {
  CommandSearchModal,
  DigestModal,
  NewProjectModal,
  NewTaskModal,
  RevertInfoModal,
} from './components/Modals';
import { SecondaryViews } from './components/SecondaryViews';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LegalDocType, LegalFooter, LegalModal } from './components/LegalModals';
import { AuthAndPinGate } from './components/AuthAndPinGate';
import { ConfettiBurst } from './components/ConfettiBurst';
import { CreatorAdminPortal } from './components/CreatorAdminPortal';

function SankalpShell() {
  const { state, isLoggedIn, completionBurstKey } = useSankalpStore();
  const [activeSection, setActiveSection] = useState<NavSection>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statFilter, setStatFilter] = useState<StatFilterType>('all');
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);

  const [commandOpen, setCommandOpen] = useState(false);
  const [newTaskOpen, setNewTaskOpen] = useState(false);
  const [newProjectOpen, setNewProjectOpen] = useState(false);
  const [digestOpen, setDigestOpen] = useState(false);
  const [revertInfoOpen, setRevertInfoOpen] = useState(false);
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [legalDoc, setLegalDoc] = useState<LegalDocType>(null);
  const [isLocked, setIsLocked] = useState<boolean>(() => state.securitySettings.pinEnabled);
  const [creatorPortalOpen, setCreatorPortalOpen] = useState<boolean>(() =>
    typeof window !== 'undefined' && window.location.search.includes('creator=admin')
  );
  const [focusStartSignal, setFocusStartSignal] = useState(0);

  const isAuthGateBlocking = !isLoggedIn || (state.securitySettings.pinEnabled && isLocked);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'a') {
        if (isAuthGateBlocking) return;
        e.preventDefault();
        setCreatorPortalOpen((v) => !v);
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        if (isAuthGateBlocking) return;
        e.preventDefault();
        setCommandOpen((v) => !v);
      } else if (e.key === 'Escape') {
        setCommandOpen(false);
        setNewTaskOpen(false);
        setNewProjectOpen(false);
        setDigestOpen(false);
        setRevertInfoOpen(false);
        setAssistantOpen(false);
        setLegalDoc(null);
        setCreatorPortalOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isAuthGateBlocking]);

  const handleSelectStatFilter = (filter: StatFilterType) => {
    setStatFilter((prev) => (prev === filter ? 'all' : filter));
  };

  return (
    <div className="flex h-screen w-full overflow-hidden sankalp-canvas text-[#1B1740] dark:text-white">
      {/* Left Sidebar */}
      <Sidebar
        activeSection={activeSection}
        onSelectSection={(sec) => {
          setSelectedProjectId(null);
          setActiveSection(sec);
        }}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        onRequestRevertInfo={() => setRevertInfoOpen(true)}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-y-auto overflow-x-hidden">
        <TopBar
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onOpenCommandSearch={() => setCommandOpen(true)}
          onOpenQuickAddTask={() => setNewTaskOpen(true)}
          onOpenAiTutor={() => setAssistantOpen((v) => !v)}
          onOpenDigest={() => setDigestOpen(true)}
          onNavigate={setActiveSection}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
        />

        <main className="flex-1 px-4 lg:px-6 pb-6 pt-1 max-w-[1680px] w-full mx-auto">
          {activeSection === 'dashboard' ? (
            <div className="flex flex-col gap-4">
              {/* Row 1: (Welcome Banner + 4 Stat Cards) | Focus Timer */}
              <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,2.44fr)_minmax(296px,0.9fr)] gap-4 items-stretch">
                <div className="flex flex-col gap-4 min-w-0">
                  <WelcomeBanner />
                  <StatCards
                    activeFilter={statFilter}
                    onSelectFilter={handleSelectStatFilter}
                  />
                </div>
                <FocusTimerPanel externalTriggerStart={focusStartSignal} />
              </div>

              {/* Row 2: My Tasks | Calendar | Productivity Overview */}
              <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.38fr)_minmax(0,1.06fr)_minmax(296px,0.9fr)] gap-4 items-stretch">
                <MyTasksPanel
                  searchQuery={searchQuery}
                  statFilter={statFilter}
                  onClearStatFilter={() => setStatFilter('all')}
                  onViewAll={() => setActiveSection('today')}
                />
                <CalendarPanel />
                <ProductivityOverviewPanel />
              </div>

              {/* Row 3: Projects | Quick Actions | Recent Activity */}
              <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.38fr)_minmax(0,1.06fr)_minmax(296px,0.9fr)] gap-4 items-stretch">
                <ProjectsPanel
                  onViewAll={() => {
                    setSelectedProjectId(null);
                    setActiveSection('projects');
                  }}
                  onSelectProject={(projectId) => {
                    setSelectedProjectId(projectId);
                    setActiveSection('projects');
                  }}
                />
                <QuickActionsPanel
                  onAddTask={() => setNewTaskOpen(true)}
                  onNewProject={() => setNewProjectOpen(true)}
                  onOpenCalendar={() => setActiveSection('calendar')}
                  onStartFocus={() => setFocusStartSignal((n) => n + 1)}
                />
                <RecentActivityPanel />
              </div>
            </div>
          ) : (
            <SecondaryViews
              section={activeSection}
              selectedProjectId={selectedProjectId}
              onBackToDashboard={() => setActiveSection('dashboard')}
              onOpenNewTask={() => setNewTaskOpen(true)}
              onOpenNewProject={() => setNewProjectOpen(true)}
              onLockApp={() => setIsLocked(true)}
            />
          )}

          {/* Bottom Copyright & Legal Bar */}
          <LegalFooter onOpenDoc={setLegalDoc} />
        </main>
      </div>

      {/* Floating AI Assistant */}
      <FloatingAssistant
        isOpen={assistantOpen}
        onToggle={() => setAssistantOpen((v) => !v)}
        onOpenFullView={() => {
          setAssistantOpen(false);
          setActiveSection('ai-tutor');
        }}
      />

      {/* Interactive Modals */}
      <CommandSearchModal
        open={commandOpen}
        onClose={() => setCommandOpen(false)}
        onNavigate={(sec, projId) => {
          setSelectedProjectId(projId ?? null);
          setActiveSection(sec);
        }}
      />
      <NewTaskModal open={newTaskOpen} onClose={() => setNewTaskOpen(false)} />
      <NewProjectModal open={newProjectOpen} onClose={() => setNewProjectOpen(false)} />
      <DigestModal open={digestOpen} onClose={() => setDigestOpen(false)} />
      <RevertInfoModal open={revertInfoOpen} onClose={() => setRevertInfoOpen(false)} />
      <LegalModal doc={legalDoc} onClose={() => setLegalDoc(null)} />
      <AuthAndPinGate pinLocked={isLocked} onUnlockPin={() => setIsLocked(false)} />
      <ConfettiBurst triggerKey={completionBurstKey} />
      <CreatorAdminPortal
        open={creatorPortalOpen && !isAuthGateBlocking}
        onClose={() => setCreatorPortalOpen(false)}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <SankalpProvider>
        <SankalpShell />
      </SankalpProvider>
    </ErrorBoundary>
  );
}
