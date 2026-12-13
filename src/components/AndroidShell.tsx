import React from 'react';

export const AndroidShell: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  return (
    <div className="min-h-[100dvh] w-full flex flex-col bg-slate-50/50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 selection:bg-orange-100 dark:selection:bg-orange-900/40 selection:text-orange-900 dark:selection:text-orange-100 transition-colors">
      <div
        id="android-shell-scroll"
        className="flex-1 w-full flex flex-col relative"
      >
        {children}
      </div>
    </div>
  );
};
