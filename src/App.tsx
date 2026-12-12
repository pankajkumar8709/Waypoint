import React from 'react';
import { DemoControlsView } from './components/demo/DemoControlsView';
import { SplitStage } from './components/demo/SplitStage';
import { TopNav } from './components/common/TopNav';
import { StaffShell } from './components/staff/StaffShell';
import { StudentShell } from './components/student/StudentShell';
import { useWaypointStore, WaypointProvider } from './store/useWaypointStore';

const WaypointWorkspace: React.FC = () => {
  const { roleView } = useWaypointStore();

  return (
    <div className="min-h-screen bg-cream text-forest-deep">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-butter focus:px-4 focus:py-2 focus:text-base focus:font-semibold focus:text-forest-deep"
      >
        Skip to main content
      </a>

      <TopNav />

      <main id="main-content">
        {roleView === 'student' && <StudentShell />}
        {roleView === 'staff' && <StaffShell />}
        {roleView === 'split' && <SplitStage />}
        {roleView === 'demo' && <DemoControlsView />}
      </main>
    </div>
  );
};

export function App() {
  return (
    <WaypointProvider>
      <WaypointWorkspace />
    </WaypointProvider>
  );
}

export default App;
