import React, { useEffect, useMemo, useState } from 'react';
import {
  DeleteConfirmModal,
  RenameModal,
  ShareDocumentModal,
} from '../components/VaultModals';
import { CATEGORY_DEFINITIONS } from '../data/initialData';
import { useVault } from '../context/VaultContext';
import { DocumentCategory, VaultDocument } from '../types';
import { triggerDocumentDownload } from '../utils/fileHelpers';

export const CategoryListScreen: React.FC = () => {
  const {
    documents,
    selectedCategory,
    setSelectedCategory,
    navigate,
    openDocumentPreview,
    toggleFavourite,
    renameDocument,
    deleteDocument,
    setUploadModalOpen,
    showToast,
  } = useVault();

  const [onlyFavourites, setOnlyFavourites] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [renameTarget, setRenameTarget] = useState<VaultDocument | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<VaultDocument | null>(null);
  const [shareTarget, setShareTarget] = useState<VaultDocument | null>(null);

  useEffect(() => {
    const closeMenu = () => setOpenMenuId(null);
    document.addEventListener('click', closeMenu);
    return () => document.removeEventListener('click', closeMenu);
  }, []);

  const filterTabs: Array<DocumentCategory | 'All'> = [
    'All',
    ...CATEGORY_DEFINITIONS.map((c) => c.category),
  ];

  const filteredDocs = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return documents.filter((doc) => {
      const matchesCat =
        selectedCategory === 'All' || doc.category === selectedCategory;
      const matchesFav = !onlyFavourites || doc.favourite;
      const matchesSearch =
        !q ||
        doc.name.toLowerCase().includes(q) ||
        doc.category.toLowerCase().includes(q);
      return matchesCat && matchesFav && matchesSearch;
    });
  }, [documents, selectedCategory, onlyFavourites, searchQuery]);

  return (
    <div className="flex-1 bg-slate-50/40 dark:bg-slate-950/60 text-slate-900 dark:text-slate-100 pb-6 min-h-full transition-colors">
      {/* Sub-Header / Task Header */}
      <div className="sticky top-16 z-30 bg-white dark:bg-slate-900 border-b border-slate-200/80 dark:border-slate-800 transition-colors">
        <div className="flex justify-between items-center w-full px-4 md:px-6 h-16 max-w-5xl mx-auto">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              aria-label="Go back"
              onClick={() => navigate('dashboard')}
              className="w-11 h-11 -ml-2 flex items-center justify-center rounded-full text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-95 transition-all"
            >
              <span className="material-symbols-outlined">arrow_back</span>
            </button>
            <h1 className="font-display text-[18px] leading-[24px] font-bold text-slate-900 dark:text-slate-100 tracking-tight truncate">
              Document Categories
            </h1>
          </div>

          <button
            type="button"
            onClick={() => setOnlyFavourites((prev) => !prev)}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-full text-[12px] font-semibold tracking-wide transition-all duration-200 active:scale-95 shrink-0 ${
              onlyFavourites
                ? 'bg-orange-600 text-white shadow-xs'
                : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-orange-300 dark:hover:border-orange-500/60 hover:text-orange-600 dark:hover:text-orange-400'
            }`}
          >
            <span
              className={`material-symbols-outlined text-[16px] ${
                onlyFavourites ? 'icon-filled' : ''
              }`}
            >
              star
            </span>
            <span>Favourites</span>
          </button>
        </div>
      </div>

      {/* Main Content */}
      <main className="max-w-5xl mx-auto px-4 md:px-6 pt-4 space-y-4">
        {/* Search Bar */}
        <div className="relative">
          <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 text-[20px] pointer-events-none">
            search
          </span>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search documents, IDs, or files..."
            className="w-full h-12 pl-11 pr-10 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-[14px] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100 dark:focus:ring-orange-500/20 transition-all"
          />
          {searchQuery.length > 0 && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => setSearchQuery('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center rounded-full text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <span className="material-symbols-outlined text-[18px]">
                close
              </span>
            </button>
          )}
        </div>

        {/* Horizontal Scrollable Category Filter Tabs (Orange Active Tab) */}
        <div
          role="tablist"
          aria-label="Category filter tabs"
          className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1 -mx-4 px-4 md:mx-0 md:px-0"
        >
          {filterTabs.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedCategory(cat)}
                className={`shrink-0 min-h-[40px] px-4 py-2 rounded-full text-[12px] font-semibold transition-all duration-200 active:scale-95 whitespace-nowrap ${
                  active
                    ? 'bg-orange-600 text-white shadow-xs'
                    : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-orange-300 dark:hover:border-orange-500/60 hover:text-orange-600 dark:hover:text-orange-400'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {/* Results Summary */}
        <div className="flex items-center justify-between pt-1">
          <p className="text-[12px] font-medium text-slate-500 dark:text-slate-400 tabular-nums">
            Showing {filteredDocs.length} encrypted{' '}
            {filteredDocs.length === 1 ? 'document' : 'documents'}
          </p>
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-orange-50 dark:bg-orange-500/15 border border-orange-200/70 dark:border-orange-500/30 text-orange-700 dark:text-orange-300 text-[11px] font-semibold">
            <span className="material-symbols-outlined icon-filled text-[14px]">
              verified_user
            </span>
            <span>256-bit AES</span>
          </span>
        </div>

        {/* Document List or Empty State */}
        {filteredDocs.length === 0 ? (
          <div className="py-12 text-center space-y-3 bg-surface-container-lowest border border-outline-variant rounded-xl">
            <div className="w-14 h-14 mx-auto rounded-full bg-surface-container-low flex items-center justify-center text-on-surface-variant">
              <span className="material-symbols-outlined text-[28px]">
                folder_off
              </span>
            </div>
            <div className="space-y-1 px-4">
              <p className="text-[16px] font-semibold text-on-surface">
                No documents found
              </p>
              <p className="text-[12px] text-on-surface-variant">
                Try adjusting your search or category filter.
              </p>
            </div>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => setUploadModalOpen(true)}
                className="px-4 py-2 rounded-lg bg-primary-container text-on-primary text-xs font-semibold hover:bg-primary"
              >
                Upload Document
              </button>
            </div>
          </div>
        ) : (
          <section className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {filteredDocs.map((doc) => {
              const menuOpen = openMenuId === doc.id;
              return (
                <article
                  key={doc.id}
                  onClick={() => openDocumentPreview(doc.id)}
                  className="relative bg-surface-container-lowest border border-outline-variant rounded-xl p-4 shadow-sm flex items-center justify-between gap-3 transition-all duration-200 cursor-pointer hover:bg-surface-container-low/40"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-11 h-11 shrink-0 rounded-lg bg-surface-container-low text-primary-container flex items-center justify-center">
                      <span className="material-symbols-outlined text-[22px]">
                        {doc.icon}
                      </span>
                    </div>
                    <div className="min-w-0">
                      <h2 className="text-[15px] leading-[20px] font-semibold text-on-surface truncate">
                        {doc.name}
                      </h2>
                      <p className="text-[12px] text-on-surface-variant mt-0.5 tabular-nums">
                        {doc.sizeLabel} • {doc.uploadDate}
                      </p>
                    </div>
                  </div>

                  <div
                    className="flex items-center shrink-0"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      aria-label="Toggle favourite"
                      onClick={() => toggleFavourite(doc.id)}
                      className="w-11 h-11 flex items-center justify-center rounded-full hover:bg-surface-container-low active:scale-95 transition-all"
                    >
                      <span
                        className={`material-symbols-outlined text-[22px] ${
                          doc.favourite
                            ? 'icon-filled text-primary-container'
                            : 'text-on-surface-variant'
                        }`}
                      >
                        star
                      </span>
                    </button>

                    <div className="relative">
                      <button
                        type="button"
                        aria-label="Quick actions"
                        onClick={(e) => {
                          e.stopPropagation();
                          setOpenMenuId(menuOpen ? null : doc.id);
                        }}
                        className="w-11 h-11 flex items-center justify-center rounded-full text-on-surface-variant hover:bg-surface-container-low active:scale-95 transition-all"
                      >
                        <span className="material-symbols-outlined text-[22px]">
                          more_vert
                        </span>
                      </button>

                      {menuOpen && (
                        <div className="absolute right-0 top-11 z-30 w-44 bg-surface-container-lowest border border-outline-variant rounded-xl shadow-lg py-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setOpenMenuId(null);
                              openDocumentPreview(doc.id);
                            }}
                            className="w-full px-4 py-2.5 text-left flex items-center gap-2.5 text-[14px] text-on-surface hover:bg-surface-container-low"
                          >
                            <span className="material-symbols-outlined text-[18px] text-on-surface-variant">
                              visibility
                            </span>
                            <span>Preview</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setOpenMenuId(null);
                              setRenameTarget(doc);
                            }}
                            className="w-full px-4 py-2.5 text-left flex items-center gap-2.5 text-[14px] text-on-surface hover:bg-surface-container-low"
                          >
                            <span className="material-symbols-outlined text-[18px] text-on-surface-variant">
                              edit
                            </span>
                            <span>Rename</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setOpenMenuId(null);
                              setShareTarget(doc);
                            }}
                            className="w-full px-4 py-2.5 text-left flex items-center gap-2.5 text-[14px] text-on-surface hover:bg-surface-container-low"
                          >
                            <span className="material-symbols-outlined text-[18px] text-primary">
                              share
                            </span>
                            <span>Share PDF / Masked</span>
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              setOpenMenuId(null);
                              showToast(`Downloading ${doc.name}...`);
                              await triggerDocumentDownload(doc, 'original');
                            }}
                            className="w-full px-4 py-2.5 text-left flex items-center gap-2.5 text-[14px] text-on-surface hover:bg-surface-container-low"
                          >
                            <span className="material-symbols-outlined text-[18px] text-on-surface-variant">
                              download
                            </span>
                            <span>Download PDF</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setOpenMenuId(null);
                              setDeleteTarget(doc);
                            }}
                            className="w-full px-4 py-2.5 text-left flex items-center gap-2.5 text-[14px] text-error hover:bg-error-container/50"
                          >
                            <span className="material-symbols-outlined text-[18px]">
                              delete
                            </span>
                            <span>Delete</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </section>
        )}
      </main>

      {/* Floating "+" Upload/Scan Button */}
      <div className="sticky bottom-4 flex justify-end px-4 pointer-events-none z-30 mt-4">
        <button
          type="button"
          aria-label="Open Document Scanner"
          onClick={() => navigate('scanner')}
          className="pointer-events-auto w-14 h-14 rounded-full bg-primary-container text-on-primary shadow-lg flex items-center justify-center hover:bg-primary active:scale-95 transition-all duration-200"
        >
          <span className="material-symbols-outlined text-[28px]">add</span>
        </button>
      </div>

      <RenameModal
        open={Boolean(renameTarget)}
        initialName={renameTarget?.name ?? ''}
        onClose={() => setRenameTarget(null)}
        onSave={(newName) => {
          if (renameTarget) renameDocument(renameTarget.id, newName);
        }}
      />

      <ShareDocumentModal
        open={Boolean(shareTarget)}
        doc={shareTarget}
        onClose={() => setShareTarget(null)}
      />

      <DeleteConfirmModal
        open={Boolean(deleteTarget)}
        docName={deleteTarget?.name ?? ''}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteDocument(deleteTarget.id);
        }}
      />
    </div>
  );
};
