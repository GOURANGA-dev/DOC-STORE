import React from 'react';
import { useVault } from '../context/VaultContext';
import { ScreenRoute } from '../types';

export const BottomNavBar: React.FC = () => {
  const { route, navigate, setSelectedCategory, t } = useVault();

  const items: Array<{ route: ScreenRoute; icon: string; label: string }> = [
    { route: 'dashboard', icon: 'home', label: t.navVault },
    { route: 'scanner', icon: 'document_scanner', label: t.navScan },
    { route: 'categories', icon: 'folder', label: t.navFiles },
  ];

  return (
    <nav
      aria-label="Mobile Web Navigation"
      className="fixed bottom-0 left-0 right-0 w-full z-40 md:hidden bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 flex justify-around items-center px-4 py-2 shrink-0 transition-colors"
    >
      <div className="flex justify-around items-center w-full max-w-md mx-auto gap-2">
        {items.map((item) => {
          const isActive = route === item.route;
          return (
            <button
              key={item.route}
              type="button"
              aria-current={isActive ? 'page' : undefined}
              onClick={() => {
                if (item.route === 'categories') {
                  setSelectedCategory('All');
                }
                navigate(item.route);
              }}
              className={`flex-1 min-h-[46px] flex flex-col items-center justify-center rounded-2xl px-4 py-1.5 transition-all duration-200 active:scale-95 ${
                isActive
                  ? 'bg-orange-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-orange-50 dark:hover:bg-orange-500/15 hover:text-orange-600 dark:hover:text-orange-400'
              }`}
            >
              <span
                className={`material-symbols-outlined text-[22px] ${
                  isActive ? 'icon-filled' : ''
                }`}
              >
                {item.icon}
              </span>
              <span className="text-[11px] font-semibold tracking-wide mt-0.5 whitespace-nowrap">
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
