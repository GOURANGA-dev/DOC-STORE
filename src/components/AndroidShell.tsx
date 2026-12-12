import React, { useEffect, useState } from 'react';

export const AndroidStatusBar: React.FC = () => {
  const [timeStr, setTimeStr] = useState('09:41');

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      const hours = now.getHours();
      const mins = now.getMinutes();
      const formatted = `${hours % 12 || 12}:${mins < 10 ? '0' : ''}${mins}`;
      setTimeStr(formatted);
    };
    updateTime();
    const interval = setInterval(updateTime, 30000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div
      aria-label="Android Status Bar"
      className="w-full h-8 px-5 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md text-slate-900 dark:text-slate-100 flex items-center justify-between text-[12px] font-semibold tracking-tight select-none z-50 shrink-0 border-b border-slate-100 dark:border-slate-800 transition-colors"
    >
      {/* Time & Camera Hole */}
      <div className="flex items-center gap-1.5 font-sans tabular-nums">
        <span>{timeStr}</span>
        <span className="material-symbols-outlined text-[13px] text-orange-600 dark:text-orange-400">
          lock
        </span>
      </div>

      {/* Front camera cutout pin */}
      <div className="w-3.5 h-3.5 rounded-full bg-slate-200 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 hidden sm:block" />

      {/* Android System Icons: 5G, Wi-Fi, Battery */}
      <div className="flex items-center gap-2 tabular-nums">
        <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 font-mono">
          5G
        </span>
        <span className="material-symbols-outlined text-[15px] text-slate-800 dark:text-slate-200">
          signal_cellular_alt
        </span>
        <span className="material-symbols-outlined text-[15px] text-slate-800 dark:text-slate-200">
          wifi
        </span>
        <div className="flex items-center gap-1">
          <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
            85%
          </span>
          <span className="material-symbols-outlined text-[15px] text-orange-600 dark:text-orange-400 rotate-90">
            battery_5_bar
          </span>
        </div>
      </div>
    </div>
  );
};

export const AndroidGestureBar: React.FC = () => {
  return (
    <div
      aria-hidden="true"
      className="w-full h-5 bg-white dark:bg-slate-900 flex items-center justify-center select-none shrink-0 pointer-events-none transition-colors"
    >
      <div className="w-28 h-1 rounded-full bg-slate-200 dark:bg-slate-700" />
    </div>
  );
};

export const AndroidShell: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [deviceMode, setDeviceMode] = useState<'mobile' | 'full'>('mobile');
  const [isStandalone, setIsStandalone] = useState(false);

  useEffect(() => {
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone ===
        true;
    setIsStandalone(standalone);
  }, []);

  if (isStandalone) {
    return (
      <div className="min-h-screen bg-white dark:bg-slate-900 flex flex-col selection:bg-orange-100 dark:selection:bg-orange-900/40 selection:text-orange-900 dark:selection:text-orange-100 transition-colors">
        <div
          id="android-shell-scroll"
          className="flex-1 overflow-y-auto no-scrollbar relative flex flex-col bg-white dark:bg-slate-900"
        >
          {children}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-slate-950 flex flex-col items-center justify-center p-0 md:p-4 selection:bg-orange-100 dark:selection:bg-orange-900/40 selection:text-orange-900 dark:selection:text-orange-100 transition-colors">
      {/* Desktop Mode Switcher Bar */}
      <aside
        aria-label="Viewport display controls"
        className="hidden md:flex items-center gap-2 mb-3 px-3 py-1.5 rounded-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs text-xs text-slate-600 dark:text-slate-300"
      >
        <span className="font-semibold text-slate-800 dark:text-slate-100 flex items-center gap-1.5 pl-1">
          <span className="material-symbols-outlined text-[16px] text-orange-600 dark:text-orange-400">
            android
          </span>
          Mobile View
        </span>
        <span className="text-slate-300 dark:text-slate-700">|</span>
        <button
          type="button"
          onClick={() => setDeviceMode('mobile')}
          className={`px-3 py-1 rounded-full font-semibold transition-all ${
            deviceMode === 'mobile'
              ? 'bg-orange-600 text-white shadow-xs'
              : 'hover:bg-orange-50 dark:hover:bg-orange-500/15 hover:text-orange-600 dark:hover:text-orange-400 text-slate-600 dark:text-slate-300'
          }`}
        >
          Phone Frame
        </button>
        <button
          type="button"
          onClick={() => setDeviceMode('full')}
          className={`px-3 py-1 rounded-full font-semibold transition-all ${
            deviceMode === 'full'
              ? 'bg-orange-600 text-white shadow-xs'
              : 'hover:bg-orange-50 dark:hover:bg-orange-500/15 hover:text-orange-600 dark:hover:text-orange-400 text-slate-600 dark:text-slate-300'
          }`}
        >
          Full Screen
        </button>
      </aside>

      {/* Main App Container */}
      <div
        className={`@container w-full transition-all duration-300 flex flex-col bg-white dark:bg-slate-900 ${
          deviceMode === 'mobile'
            ? 'max-w-md h-[100dvh] md:max-w-[420px] md:h-[90vh] md:max-h-[890px] md:rounded-[40px] md:border-[8px] md:border-slate-200 dark:md:border-slate-800 md:shadow-[0_20px_50px_-15px_rgba(15,23,42,0.12)] dark:md:shadow-[0_24px_60px_-15px_rgba(0,0,0,0.65)] overflow-hidden relative'
            : 'max-w-5xl min-h-screen md:rounded-2xl md:border md:border-slate-200 dark:md:border-slate-800 md:shadow-sm overflow-hidden'
        }`}
      >
        <AndroidStatusBar />
        <div
          id="android-shell-scroll"
          className="flex-1 overflow-y-auto no-scrollbar relative flex flex-col bg-white dark:bg-slate-900"
        >
          {children}
        </div>
        <AndroidGestureBar />
      </div>
    </div>
  );
};
