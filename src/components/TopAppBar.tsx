import React, { useEffect, useRef, useState } from 'react';
import { useVault } from '../context/VaultContext';
import { Language, ScreenRoute } from '../types';
import { PWAInstallButton } from './PWAInstallButton';

export const TopAppBar: React.FC = () => {
  const {
    theme,
    toggleTheme,
    route,
    navigate,
    language,
    setLanguage,
    t,
    session,
    logout,
    notifications,
    markAllNotificationsRead,
    setSelectedCategory,
    isCloudSynced,
    currentUser,
    linkGoogleAccount,
  } = useVault();

  const [openMenu, setOpenMenu] = useState<'lang' | 'notif' | 'profile' | null>(
    null
  );
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const navItems: Array<{ route: ScreenRoute; label: string }> = [
    { route: 'dashboard', label: t.navVault },
    { route: 'scanner', label: t.navScan },
    { route: 'categories', label: t.navFiles },
  ];

  const languages: Array<{ code: Language; label: string }> = [
    { code: 'en', label: 'English' },
    { code: 'hi', label: 'हिंदी' },
    { code: 'bn', label: 'বাংলা' },
  ];

  return (
    <header className="sticky top-0 z-40 w-full bg-white dark:bg-slate-900 border-b border-slate-200/80 dark:border-slate-800 shrink-0 transition-colors">
      <div className="flex justify-between items-center w-full px-2.5 @[640px]:px-6 h-16 max-w-7xl mx-auto gap-1.5 @[640px]:gap-8">
        {/* Brand / Security Status Zone (App name removed on Dashboard per user request) */}
        <button
          type="button"
          onClick={() => navigate('dashboard')}
          aria-label="Personal Encrypted Vault"
          className="flex items-center gap-1.5 @[640px]:gap-2 min-w-0 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 rounded-lg py-1"
        >
          <div className="w-8 h-8 @[640px]:w-9 @[640px]:h-9 rounded-xl bg-orange-50 dark:bg-orange-500/15 border border-orange-200/80 dark:border-orange-500/30 flex items-center justify-center text-orange-600 dark:text-orange-400 shrink-0">
            <span className="material-symbols-outlined icon-filled text-[18px] @[640px]:text-[20px]">
              verified_user
            </span>
          </div>
          {route === 'dashboard' ? (
            <span className="inline-flex items-center gap-1 px-2 py-1 @[640px]:px-2.5 rounded-full bg-orange-50 dark:bg-orange-500/15 border border-orange-200/80 dark:border-orange-500/30 text-orange-700 dark:text-orange-300 text-[10px] @[640px]:text-[11px] font-bold tracking-wide whitespace-nowrap min-w-0 truncate">
              <span className="material-symbols-outlined icon-filled text-[13px] @[640px]:text-[14px] shrink-0">
                enhanced_encryption
              </span>
              <span className="truncate">End-to-End Encrypted</span>
            </span>
          ) : (
            <span className="font-display text-[17px] @[640px]:text-[19px] font-bold text-slate-900 dark:text-slate-100 tracking-tight whitespace-nowrap truncate">
              DOC STORE
            </span>
          )}
        </button>

        {/* Desktop Nav Tabs (Orange active tabs) */}
        <nav
          aria-label="Primary desktop navigation"
          className="hidden @[640px]:flex items-center gap-2"
        >
          {navItems.map((item) => {
            const active = route === item.route;
            return (
              <button
                key={item.route}
                type="button"
                onClick={() => {
                  if (item.route === 'categories') {
                    setSelectedCategory('All');
                  }
                  navigate(item.route);
                }}
                className={`text-sm font-semibold whitespace-nowrap shrink-0 px-4 py-2 rounded-xl transition-all ${
                  active
                    ? 'bg-orange-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-orange-50 dark:hover:bg-orange-500/15 hover:text-orange-600 dark:hover:text-orange-400'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Utility / Profile Action Zone */}
        <div className="flex items-center gap-0.5 @[640px]:gap-1 shrink-0 relative" ref={menuRef}>
          <PWAInstallButton variant="header" />

          <button
            type="button"
            aria-label={
              theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'
            }
            aria-pressed={theme === 'dark'}
            onClick={toggleTheme}
            className="w-8 h-8 @[640px]:w-10 @[640px]:h-10 rounded-full flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors active:scale-95"
          >
            <span className="material-symbols-outlined text-[20px] @[640px]:text-[21px]">
              {theme === 'dark' ? 'light_mode' : 'dark_mode'}
            </span>
          </button>

          <button
            type="button"
            aria-label="Language"
            onClick={() => setOpenMenu(openMenu === 'lang' ? null : 'lang')}
            className="w-8 h-8 @[640px]:w-10 @[640px]:h-10 rounded-full flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors active:scale-95"
          >
            <span className="material-symbols-outlined text-[20px] @[640px]:text-[22px]">
              translate
            </span>
          </button>

          <button
            type="button"
            aria-label="Notifications"
            onClick={() => {
              const next = openMenu === 'notif' ? null : 'notif';
              setOpenMenu(next);
              if (next === 'notif') markAllNotificationsRead();
            }}
            className="relative w-8 h-8 @[640px]:w-10 @[640px]:h-10 rounded-full flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors active:scale-95"
          >
            <span className="material-symbols-outlined text-[20px] @[640px]:text-[22px]">
              notifications
            </span>
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 @[640px]:top-2.5 @[640px]:right-2.5 w-2 h-2 rounded-full bg-orange-600" />
            )}
          </button>

          <button
            type="button"
            aria-label="Profile"
            onClick={() =>
              setOpenMenu(openMenu === 'profile' ? null : 'profile')
            }
            className="w-8 h-8 @[640px]:w-10 @[640px]:h-10 rounded-full flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors active:scale-95"
          >
            <div className="w-7 h-7 @[640px]:w-8 @[640px]:h-8 rounded-full bg-orange-600 text-white flex items-center justify-center text-[11px] @[640px]:text-xs font-semibold">
              {session.initials}
            </div>
          </button>

          {/* Language Dropdown */}
          {openMenu === 'lang' && (
            <div className="absolute right-0 top-12 w-44 bg-surface-container-lowest border border-outline-variant rounded-2xl shadow-xl py-1.5 z-50">
              {languages.map((lang) => (
                <button
                  key={lang.code}
                  type="button"
                  onClick={() => {
                    setLanguage(lang.code);
                    setOpenMenu(null);
                  }}
                  className={`w-full px-4 py-2.5 text-left text-sm flex items-center justify-between hover:bg-surface-container-low ${
                    language === lang.code
                      ? 'text-primary font-semibold bg-primary-fixed/40'
                      : 'text-on-surface'
                  }`}
                >
                  <span>{lang.label}</span>
                  {language === lang.code && (
                    <span className="material-symbols-outlined text-[18px]">
                      check
                    </span>
                  )}
                </button>
              ))}
            </div>
          )}

          {/* Notifications Popover */}
          {openMenu === 'notif' && (
            <div className="absolute right-0 top-12 w-72 sm:w-80 bg-surface-container-lowest border border-outline-variant rounded-2xl shadow-xl p-3 z-50 space-y-2.5">
              <div className="flex items-center justify-between pb-1.5 border-b border-outline-variant/50">
                <span className="text-sm font-semibold text-on-surface">
                  Cloud Vault Alerts
                </span>
                <span className="text-xs text-primary font-medium">
                  {isCloudSynced ? 'Firestore Synced' : 'Syncing'}
                </span>
              </div>
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {notifications.map((n) => (
                  <div
                    key={n.id}
                    className="p-2.5 rounded-xl bg-surface-container-low/70 space-y-0.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-on-surface">
                        {n.title}
                      </p>
                      <span className="text-[11px] text-on-surface-variant shrink-0">
                        {n.time}
                      </span>
                    </div>
                    <p className="text-xs text-on-surface-variant">{n.detail}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Profile Menu */}
          {openMenu === 'profile' && (
            <div className="absolute right-0 top-12 w-64 bg-surface-container-lowest border border-outline-variant rounded-2xl shadow-xl p-3 z-50 space-y-2.5">
              <div className="pb-2 border-b border-outline-variant/50">
                <p className="text-sm font-semibold text-on-surface truncate">
                  {session.name}
                </p>
                <p className="text-xs text-on-surface-variant truncate">
                  {session.identifier}
                </p>
                <div className="inline-flex items-center gap-1 mt-1 text-[11px] font-semibold text-primary">
                  <span className="material-symbols-outlined text-[14px]">
                    {isCloudSynced ? 'cloud_done' : 'lock'}
                  </span>
                  <span>
                    {isCloudSynced ? 'Google Cloud Storage' : 'AES-256 Encrypted'}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={toggleTheme}
                className="w-full px-3 py-2 rounded-xl text-left text-xs font-semibold text-on-surface bg-surface-container-low hover:bg-surface-container flex items-center justify-between transition-colors"
              >
                <span className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[17px] text-primary">
                    {theme === 'dark' ? 'light_mode' : 'dark_mode'}
                  </span>
                  <span>{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
                </span>
                <span className="text-[11px] text-primary font-bold">
                  {theme === 'dark' ? 'ON' : 'OFF'}
                </span>
              </button>

              {!currentUser && (
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenu(null);
                    linkGoogleAccount();
                  }}
                  className="w-full px-3 py-2 rounded-xl text-left text-xs font-semibold text-primary bg-primary-fixed/40 hover:bg-primary-fixed/70 flex items-center gap-2 transition-colors"
                >
                  <span className="material-symbols-outlined text-[16px]">
                    cloud_sync
                  </span>
                  <span>Connect Google Cloud Sync</span>
                </button>
              )}

              <PWAInstallButton variant="menu" />

              <button
                type="button"
                onClick={() => {
                  setOpenMenu(null);
                  logout();
                }}
                className="w-full px-3 py-2 rounded-xl text-left text-sm text-error hover:bg-error-container/50 flex items-center gap-2.5 transition-colors"
              >
                <span className="material-symbols-outlined text-[18px]">
                  lock
                </span>
                <span>Lock Vault & Sign Out</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
