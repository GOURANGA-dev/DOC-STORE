import React, { useMemo, useState } from 'react';
import { CATEGORY_DEFINITIONS } from '../data/initialData';
import { useVault } from '../context/VaultContext';
import { formatBytesLabel } from '../utils/fileHelpers';

export const DashboardScreen: React.FC = () => {
  const {
    session,
    t,
    documents,
    navigate,
    setSelectedCategory,
    openDocumentPreview,
    toggleFavourite,
    setUploadModalOpen,
    isCloudSynced,
    currentUser,
    linkGoogleAccount,
  } = useVault();

  const [searchQuery, setSearchQuery] = useState('');

  const firstName = session.name.split(' ')[0] || 'User';

  const totalBytes = useMemo(
    () => documents.reduce((acc, doc) => acc + (doc.sizeBytes || 0), 0),
    [documents]
  );

  const totalStorageFormatted = formatBytesLabel(totalBytes);
  const storagePercent = Math.min(
    100,
    Math.max(1, Math.round((totalBytes / (2 * 1024 * 1024 * 1024)) * 100))
  );

  const dashboardCategories = useMemo(
    () => CATEGORY_DEFINITIONS.filter((c) => c.showOnDashboard),
    []
  );

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const def of CATEGORY_DEFINITIONS) {
      counts[def.category] = 0;
    }
    for (const doc of documents) {
      counts[doc.category] = (counts[doc.category] ?? 0) + 1;
    }
    return counts;
  }, [documents]);

  const normalizedQuery = searchQuery.toLowerCase().trim();

  const recentDocs = useMemo(() => {
    const list = normalizedQuery
      ? documents.filter(
          (d) =>
            d.name.toLowerCase().includes(normalizedQuery) ||
            d.category.toLowerCase().includes(normalizedQuery)
        )
      : documents.slice(0, 4);
    return list;
  }, [documents, normalizedQuery]);

  const filteredCategories = useMemo(() => {
    if (!normalizedQuery) return dashboardCategories;
    return dashboardCategories.filter((c) =>
      c.category.toLowerCase().includes(normalizedQuery)
    );
  }, [dashboardCategories, normalizedQuery]);

  return (
    <main className="max-w-7xl mx-auto px-4 md:px-6 pt-4 pb-28 md:pb-12 space-y-4 bg-slate-50/40 dark:bg-slate-950/60 min-h-full transition-colors">
      {/* Greeting & Cloud Sync Status */}
      <section className="flex items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-[22px] md:text-[26px] leading-[28px] font-bold text-slate-900 dark:text-slate-100 tracking-tight">
            {t.helloUser}, {firstName}
          </h1>
          <p className="text-[12px] md:text-[13px] text-slate-500 dark:text-slate-400 mt-0.5">
            {isCloudSynced
              ? 'End-to-End Encrypted · Backed up to Cloud'
              : 'End-to-End Encrypted · AES-256-GCM'}
          </p>
        </div>
        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white dark:bg-slate-900 border border-orange-200 dark:border-orange-500/30 text-orange-700 dark:text-orange-300 shrink-0 shadow-2xs">
          <span className="material-symbols-outlined icon-filled text-[16px]">
            {isCloudSynced ? 'cloud_done' : 'lock'}
          </span>
          <span className="text-[11px] font-semibold tracking-wide whitespace-nowrap">
            {isCloudSynced ? 'Cloud Synced' : 'E2EE Secured'}
          </span>
        </div>
      </section>

      {/* Cloud Sync Connection Banner for Local Sessions */}
      {!currentUser && (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 flex items-center justify-between gap-3 shadow-2xs">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-orange-50 dark:bg-orange-500/15 border border-orange-200/70 dark:border-orange-500/30 flex items-center justify-center text-orange-600 dark:text-orange-400 shrink-0">
              <span className="material-symbols-outlined text-[18px]">cloud</span>
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                Enable Google Cloud Firestore Backup
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                Connect your Google Account to sync documents across all devices
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={linkGoogleAccount}
            className="px-3.5 py-2 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-xs font-semibold shrink-0 transition-colors"
          >
            Connect
          </button>
        </section>
      )}

      {/* Bento Summary KPI Cards */}
      <section className="grid grid-cols-2 gap-3 md:gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-medium text-slate-500 dark:text-slate-400">
              {t.totalDocuments}
            </span>
            <div className="w-8 h-8 rounded-lg bg-orange-50 dark:bg-orange-500/15 flex items-center justify-center text-orange-600 dark:text-orange-400">
              <span className="material-symbols-outlined text-[20px]">
                description
              </span>
            </div>
          </div>
          <div className="mt-2.5">
            <p className="font-display text-[22px] leading-[28px] font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
              {documents.length} {documents.length === 1 ? 'File' : 'Files'}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
              {dashboardCategories.length} categories available
            </p>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-medium text-slate-500 dark:text-slate-400">
              {t.storageUsed}
            </span>
            <div className="w-8 h-8 rounded-lg bg-orange-50 dark:bg-orange-500/15 flex items-center justify-center text-orange-600 dark:text-orange-400">
              <span className="material-symbols-outlined text-[20px]">
                cloud_done
              </span>
            </div>
          </div>
          <div className="mt-2.5">
            <p className="text-[15px] leading-[20px] font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
              {totalBytes === 0 ? '0 KB' : totalStorageFormatted}{' '}
              <span className="text-[11px] font-normal text-slate-500 dark:text-slate-400">
                / 2 GB
              </span>
            </p>
            <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full mt-2 overflow-hidden">
              <div
                className="h-full bg-orange-500 rounded-full transition-all duration-300"
                style={{ width: `${storagePercent}%` }}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Android Primary Action Buttons */}
      <section className="grid grid-cols-2 gap-3 md:gap-4">
        <button
          type="button"
          onClick={() => navigate('scanner')}
          className="min-h-[48px] bg-orange-600 hover:bg-orange-700 text-white rounded-xl px-4 py-3 flex items-center justify-center gap-2 shadow-xs transition-all duration-200 active:scale-[0.98]"
        >
          <span className="material-symbols-outlined text-[20px]">
            photo_camera
          </span>
          <span className="text-[14px] font-semibold whitespace-nowrap">
            {t.quickScan}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setUploadModalOpen(true)}
          className="min-h-[48px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-orange-300 dark:hover:border-orange-500/50 hover:bg-orange-50/40 dark:hover:bg-orange-500/10 text-slate-900 dark:text-slate-100 rounded-xl px-4 py-3 flex items-center justify-center gap-2 shadow-2xs transition-all duration-200 active:scale-[0.98]"
        >
          <span className="material-symbols-outlined text-[20px] text-orange-600 dark:text-orange-400">
            upload_file
          </span>
          <span className="text-[14px] font-semibold whitespace-nowrap">
            {t.uploadDocument}
          </span>
        </button>
      </section>

      {/* Search Bar */}
      <section>
        <div className="relative">
          <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant text-[20px] pointer-events-none">
            search
          </span>
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t.searchPlaceholder}
            className="w-full h-12 pl-11 pr-4 bg-surface-container-lowest border border-outline-variant rounded-xl text-[14px] text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:border-primary-container focus:ring-2 focus:ring-primary-fixed transition-all"
          />
        </div>
      </section>

      {/* Recently Uploaded Documents or Clean Android Empty State */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-[17px] leading-[22px] font-semibold text-on-surface">
            {t.recentlyUploaded}
          </h2>
          {documents.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('All');
                navigate('categories');
              }}
              className="text-[13px] font-semibold text-primary-container hover:text-primary transition-colors"
            >
              {t.viewAll}
            </button>
          )}
        </div>

        {documents.length === 0 ? (
          <div className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-6 text-center space-y-3">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-surface-container-low text-primary flex items-center justify-center">
              <span className="material-symbols-outlined text-[30px]">
                cloud_upload
              </span>
            </div>
            <div className="space-y-1">
              <p className="font-semibold text-on-surface text-[15px]">
                No Documents in Cloud Vault Yet
              </p>
              <p className="text-xs text-on-surface-variant max-w-sm mx-auto">
                Scan via camera or upload documents from your phone. They will be
                encrypted and saved to your private Google Cloud storage.
              </p>
            </div>
            <div className="flex items-center justify-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => navigate('scanner')}
                className="px-3.5 py-2 rounded-lg bg-primary-container text-on-primary text-xs font-semibold hover:bg-primary"
              >
                Scan with Camera
              </button>
              <button
                type="button"
                onClick={() => setUploadModalOpen(true)}
                className="px-3.5 py-2 rounded-lg border border-outline-variant bg-surface-container-low text-on-surface text-xs font-semibold hover:bg-surface-container"
              >
                Upload File
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {recentDocs.map((doc) => (
              <article
                key={doc.id}
                onClick={() => openDocumentPreview(doc.id)}
                className="bg-surface-container-lowest border border-outline-variant rounded-xl p-3.5 shadow-xs flex items-center justify-between gap-3 cursor-pointer hover:bg-surface-container-low/50 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-lg bg-surface-container-low text-primary-container flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-[20px]">
                      {doc.icon}
                    </span>
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-[14px] leading-[18px] font-semibold text-on-surface truncate">
                      {doc.name}
                    </h3>
                    <p className="text-[11px] text-on-surface-variant mt-0.5 truncate tabular-nums">
                      {doc.category} • {doc.sizeLabel}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  aria-label="Favourite document"
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleFavourite(doc.id);
                  }}
                  className={`w-9 h-9 rounded-full flex items-center justify-center hover:bg-surface-container-low transition-colors shrink-0 ${
                    doc.favourite
                      ? 'text-primary-container'
                      : 'text-on-surface-variant'
                  }`}
                >
                  <span
                    className={`material-symbols-outlined text-[20px] ${
                      doc.favourite ? 'icon-filled' : ''
                    }`}
                  >
                    star
                  </span>
                </button>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Document Categories */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-[17px] leading-[22px] font-semibold text-on-surface">
            {t.documentCategories}
          </h2>
          <span className="text-[11px] font-semibold text-on-surface-variant tracking-wide">
            {dashboardCategories.length} Folders
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
          {filteredCategories.map((item) => {
            const count = categoryCounts[item.category] ?? 0;

            return (
              <button
                key={item.category}
                type="button"
                onClick={() => {
                  setSelectedCategory(
                    item.category === 'More' ? 'All' : item.category
                  );
                  navigate('categories');
                }}
                className="bg-surface-container-lowest border border-outline-variant rounded-xl p-3.5 shadow-xs flex items-center gap-3 text-left hover:bg-surface-container-low transition-all duration-200 active:scale-[0.98]"
              >
                <div
                  className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                    item.category === 'More'
                      ? 'bg-surface-container text-on-surface-variant'
                      : 'bg-primary-fixed text-primary'
                  }`}
                >
                  <span className="material-symbols-outlined text-[20px]">
                    {item.icon}
                  </span>
                </div>
                <div className="min-w-0">
                  <p className="text-[14px] leading-[18px] font-semibold text-on-surface truncate">
                    {item.category}
                  </p>
                  <p className="text-[11px] text-on-surface-variant tabular-nums">
                    {count} {count === 1 ? 'File' : 'Files'}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </main>
  );
};
