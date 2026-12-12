import React, { useEffect } from 'react';
import { AndroidShell } from './components/AndroidShell';
import { BottomNavBar } from './components/BottomNavBar';
import { TopAppBar } from './components/TopAppBar';
import { UploadModal } from './components/VaultModals';
import { VaultProvider, useVault } from './context/VaultContext';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { CategoryListScreen } from './screens/CategoryListScreen';
import { DashboardScreen } from './screens/DashboardScreen';
import { DocumentPreviewScreen } from './screens/DocumentPreviewScreen';
import { LoginScreen } from './screens/LoginScreen';
import { ScannerScreen } from './screens/ScannerScreen';

const VaultRouter: React.FC = () => {
  const { route, toastMessage } = useVault();
  const isOnline = useOnlineStatus();

  useEffect(() => {
    const el = document.getElementById('android-shell-scroll');
    if (el) el.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [route]);

  return (
    <AndroidShell>
      {!isOnline && (
        <div
          role="status"
          className="w-full bg-orange-600 text-white text-[11px] font-semibold px-4 py-1.5 text-center shrink-0"
        >
          Offline Mode — Cached encrypted documents remain available
        </div>
      )}

      {route === 'login' && <LoginScreen />}

      {route === 'dashboard' && (
        <div className="flex-1 flex flex-col bg-surface min-h-full">
          <TopAppBar />
          <div className="flex-1">
            <DashboardScreen />
          </div>
          <BottomNavBar />
        </div>
      )}

      {route === 'categories' && (
        <div className="flex-1 flex flex-col bg-surface min-h-full">
          <TopAppBar />
          <div className="flex-1">
            <CategoryListScreen />
          </div>
          <BottomNavBar />
        </div>
      )}

      {route === 'preview' && <DocumentPreviewScreen />}

      {route === 'scanner' && <ScannerScreen />}

      <UploadModal />

      {/* Global Android Toast Notification */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50 pointer-events-none px-4 py-2 rounded-full bg-slate-900/95 dark:bg-slate-800/95 text-white text-[12px] font-medium shadow-xl border border-slate-700/80 dark:border-slate-600 max-w-[90%] text-center truncate transition-all duration-200"
        >
          {toastMessage}
        </div>
      )}
    </AndroidShell>
  );
};

export default function App() {
  return (
    <VaultProvider>
      <VaultRouter />
    </VaultProvider>
  );
}
