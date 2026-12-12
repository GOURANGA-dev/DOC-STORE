import React, { useState } from 'react';
import {
  DeleteConfirmModal,
  RenameModal,
  ShareDocumentModal,
} from '../components/VaultModals';
import { useVault } from '../context/VaultContext';
import { VaultDocument } from '../types';
import { triggerDocumentDownload } from '../utils/fileHelpers';

const DocumentCanvasPreview: React.FC<{
  doc: VaultDocument;
  pageIndex: number;
}> = ({ doc, pageIndex }) => {
  const [imgFailed, setImgFailed] = useState(false);

  // Scanned or uploaded file preview
  const pageSrc = doc.dataUrl || doc.pages?.[pageIndex];

  // If the file is a PDF data URL or has a PDF document source
  if (pageSrc && !imgFailed) {
    const isPdf =
      pageSrc.startsWith('data:application/pdf') ||
      pageSrc.includes('application/pdf') ||
      doc.fileType === 'PDF';

    if (isPdf && !pageSrc.startsWith('data:image/')) {
      return (
        <div className="w-full bg-surface-container-lowest border border-outline-variant/70 rounded-xl p-3 shadow-sm flex flex-col items-center">
          <iframe
            src={pageSrc}
            title={doc.name}
            className="w-full h-[420px] rounded-lg border border-outline-variant/40 bg-white"
          />
          <div className="flex items-center gap-2 mt-2.5 text-xs text-on-surface-variant font-medium">
            <span className="material-symbols-outlined text-[16px] text-primary">
              picture_as_pdf
            </span>
            <span>{doc.name} · Encrypted PDF View</span>
          </div>
        </div>
      );
    }

    return (
      <div className="bg-surface-container-lowest border border-outline-variant/70 rounded-xl p-3 shadow-sm">
        <img
          src={pageSrc}
          alt={`${doc.name} page ${pageIndex + 1}`}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full max-h-[420px] object-contain rounded-lg bg-surface-container-low"
        />
      </div>
    );
  }

  // Authentic Document Record Card for uploaded or non-image files
  return (
    <div className="bg-surface-container-lowest border border-outline-variant/70 rounded-xl p-5 shadow-sm space-y-4">
      <div className="flex items-center justify-between border-b border-outline-variant/40 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-primary-fixed flex items-center justify-center text-primary">
            <span className="material-symbols-outlined text-[20px]">
              {doc.icon || 'description'}
            </span>
          </div>
          <div>
            <p className="text-[13px] font-bold tracking-wide text-on-surface uppercase">
              {doc.category}
            </p>
            <p className="text-[11px] text-on-surface-variant">
              Encrypted Cloud Document
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary bg-primary-fixed px-2.5 py-1 rounded-full">
          <span className="material-symbols-outlined icon-filled text-[13px]">
            verified
          </span>
          CLOUD VERIFIED
        </span>
      </div>

      <div className="space-y-3">
        <div>
          <p className="text-[11px] font-semibold text-on-surface-variant">
            Document Title
          </p>
          <p className="text-[17px] font-bold text-on-surface truncate">
            {doc.name}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 pt-1">
          <div>
            <p className="text-[11px] font-semibold text-on-surface-variant">
              Upload Date
            </p>
            <p className="text-[13px] font-medium text-on-surface tabular-nums">
              {doc.uploadDate}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-semibold text-on-surface-variant">
              File Format & Size
            </p>
            <p className="text-[13px] font-medium text-on-surface tabular-nums">
              {doc.fileType} · {doc.sizeLabel}
            </p>
          </div>
        </div>

        {doc.metadata?.holderName && (
          <div>
            <p className="text-[11px] font-semibold text-on-surface-variant">
              Holder
            </p>
            <p className="text-[13px] font-semibold text-on-surface">
              {doc.metadata.holderName}
            </p>
          </div>
        )}
      </div>

      <div className="pt-3 border-t border-outline-variant/40 flex items-center justify-between">
        <div>
          <p className="text-[11px] font-semibold text-on-surface-variant">
            Encryption Status
          </p>
          <p className="text-[12px] font-mono font-semibold text-primary">
            {doc.storageStatus}
          </p>
        </div>
        <div className="w-10 h-10 rounded-lg bg-surface-container-low border border-outline-variant/50 flex items-center justify-center text-on-surface-variant">
          <span className="material-symbols-outlined text-[22px]">
            qr_code_2
          </span>
        </div>
      </div>
    </div>
  );
};

export const DocumentPreviewScreen: React.FC = () => {
  const {
    documents,
    selectedDocId,
    previousRoute,
    navigate,
    toggleFavourite,
    renameDocument,
    deleteDocument,
    showToast,
  } = useVault();

  const doc = documents.find((d) => d.id === selectedDocId) ?? documents[0];

  const [zoom, setZoom] = useState(100);
  const [pageIndex, setPageIndex] = useState(0);
  const [renameOpen, setRenameOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);

  if (!doc) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6 text-center space-y-3">
        <p className="text-base font-semibold text-on-surface">
          No document selected
        </p>
        <button
          type="button"
          onClick={() => navigate('categories')}
          className="px-4 py-2 rounded-lg bg-primary-container text-on-primary text-sm font-semibold"
        >
          Browse Files
        </button>
      </div>
    );
  }

  const totalPages = doc.pages?.length || 1;
  const safePageIndex = Math.min(pageIndex, totalPages - 1);

  return (
    <div className="flex-1 bg-background text-on-surface flex flex-col">
      {/* Task-Focused Sticky Top App Bar */}
      <header className="sticky top-0 z-40 bg-surface-container-lowest/95 backdrop-blur-md shadow-sm border-b border-outline-variant/40">
        <div className="max-w-2xl mx-auto px-4 h-16 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              aria-label="Go back"
              onClick={() =>
                navigate(
                  previousRoute === 'preview' ||
                    previousRoute === 'login' ||
                    previousRoute === 'scanner'
                    ? 'categories'
                    : previousRoute
                )
              }
              className="w-11 h-11 -ml-2 flex items-center justify-center rounded-full text-on-surface hover:bg-surface-container-low active:scale-95 transition-all"
            >
              <span className="material-symbols-outlined text-[22px]">
                arrow_back
              </span>
            </button>
            <div className="min-w-0">
              <h1 className="text-[16px] leading-[22px] font-semibold text-on-surface truncate">
                {doc.name}
              </h1>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-primary-fixed text-primary text-[11px] font-semibold">
                  <span className="material-symbols-outlined icon-filled text-[13px]">
                    lock
                  </span>
                  Encrypted
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            aria-label="Toggle favourite"
            onClick={() => toggleFavourite(doc.id)}
            className={`w-11 h-11 -mr-2 flex items-center justify-center rounded-full hover:bg-surface-container-low active:scale-95 transition-all ${
              doc.favourite ? 'text-primary' : 'text-on-surface-variant'
            }`}
          >
            <span
              className={`material-symbols-outlined text-[22px] ${
                doc.favourite ? 'icon-filled' : ''
              }`}
            >
              star
            </span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-2xl mx-auto px-4 pt-4 space-y-4">
        {/* Document Preview Card */}
        <section
          aria-label="Document Preview"
          className="bg-surface-container-lowest border border-outline-variant/60 rounded-xl shadow-sm overflow-hidden"
        >
          {/* Preview Toolbar */}
          <div className="px-4 py-2.5 bg-surface-container-low/60 border-b border-outline-variant/40 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              {totalPages > 1 && (
                <button
                  type="button"
                  aria-label="Previous page"
                  disabled={safePageIndex === 0}
                  onClick={() => setPageIndex((p) => Math.max(0, p - 1))}
                  className="w-7 h-7 flex items-center justify-center rounded text-on-surface-variant hover:bg-surface-container disabled:opacity-40"
                >
                  <span className="material-symbols-outlined text-[18px]">
                    chevron_left
                  </span>
                </button>
              )}
              <span className="text-[11px] font-semibold text-on-surface-variant tabular-nums">
                {totalPages === 2
                  ? `${safePageIndex === 0 ? 'Front Side' : 'Back Side'} (Page ${safePageIndex + 1}/2)`
                  : `Page ${safePageIndex + 1} of ${totalPages}`}
              </span>
              {totalPages > 1 && (
                <button
                  type="button"
                  aria-label="Next page"
                  disabled={safePageIndex >= totalPages - 1}
                  onClick={() =>
                    setPageIndex((p) => Math.min(totalPages - 1, p + 1))
                  }
                  className="w-7 h-7 flex items-center justify-center rounded text-on-surface-variant hover:bg-surface-container disabled:opacity-40"
                >
                  <span className="material-symbols-outlined text-[18px]">
                    chevron_right
                  </span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-label="Zoom out"
                onClick={() => setZoom((z) => Math.max(70, z - 10))}
                className="w-9 h-9 flex items-center justify-center rounded-lg text-on-surface-variant hover:bg-surface-container hover:text-on-surface active:scale-95 transition-all"
              >
                <span className="material-symbols-outlined text-[18px]">
                  zoom_out
                </span>
              </button>
              <span className="text-[12px] font-medium text-on-surface min-w-[44px] text-center tabular-nums">
                {zoom}%
              </span>
              <button
                type="button"
                aria-label="Zoom in"
                onClick={() => setZoom((z) => Math.min(150, z + 10))}
                className="w-9 h-9 flex items-center justify-center rounded-lg text-on-surface-variant hover:bg-surface-container hover:text-on-surface active:scale-95 transition-all"
              >
                <span className="material-symbols-outlined text-[18px]">
                  zoom_in
                </span>
              </button>
              <button
                type="button"
                aria-label="Fit to screen"
                onClick={() => {
                  setZoom(100);
                  showToast('Fit to screen');
                }}
                className="w-9 h-9 flex items-center justify-center rounded-lg text-on-surface-variant hover:bg-surface-container hover:text-on-surface active:scale-95 transition-all"
              >
                <span className="material-symbols-outlined text-[18px]">
                  fit_screen
                </span>
              </button>
            </div>
          </div>

          {/* Preview Canvas */}
          <div className="p-4 bg-surface-container-low/40 flex items-center justify-center overflow-auto min-h-[280px]">
            <div
              className="w-full max-w-md transition-transform duration-200 origin-center"
              style={{ transform: `scale(${zoom / 100})` }}
            >
              <DocumentCanvasPreview doc={doc} pageIndex={safePageIndex} />
            </div>
          </div>
        </section>

        {/* Document Details Card */}
        <section
          aria-label="Document Details"
          className="bg-surface-container-lowest border border-outline-variant/60 rounded-xl shadow-sm p-4"
        >
          <h2 className="font-display text-[18px] leading-[24px] font-semibold text-on-surface mb-3">
            Document Details
          </h2>
          <dl className="divide-y divide-outline-variant/40">
            <div className="py-3 flex items-center justify-between gap-4">
              <dt className="flex items-center gap-2.5 text-[14px] text-on-surface-variant">
                <span className="material-symbols-outlined text-[18px] text-primary">
                  badge
                </span>
                Category
              </dt>
              <dd className="text-[14px] font-semibold text-on-surface text-right">
                {doc.category}
              </dd>
            </div>

            <div className="py-3 flex items-center justify-between gap-4">
              <dt className="flex items-center gap-2.5 text-[14px] text-on-surface-variant">
                <span className="material-symbols-outlined text-[18px] text-primary">
                  description
                </span>
                File Type
              </dt>
              <dd className="text-[14px] font-semibold text-on-surface text-right">
                {doc.fileType}
              </dd>
            </div>

            <div className="py-3 flex items-center justify-between gap-4">
              <dt className="flex items-center gap-2.5 text-[14px] text-on-surface-variant">
                <span className="material-symbols-outlined text-[18px] text-primary">
                  hard_drive
                </span>
                File Size
              </dt>
              <dd className="text-[14px] font-semibold text-on-surface text-right tabular-nums">
                {doc.sizeLabel}
              </dd>
            </div>

            <div className="py-3 flex items-center justify-between gap-4">
              <dt className="flex items-center gap-2.5 text-[14px] text-on-surface-variant">
                <span className="material-symbols-outlined text-[18px] text-primary">
                  calendar_today
                </span>
                Upload Date
              </dt>
              <dd className="text-[14px] font-semibold text-on-surface text-right tabular-nums">
                {doc.uploadDate}
              </dd>
            </div>

            <div className="pt-3 flex items-center justify-between gap-4">
              <dt className="flex items-center gap-2.5 text-[14px] text-on-surface-variant">
                <span className="material-symbols-outlined text-[18px] text-primary">
                  cloud_done
                </span>
                Storage Status
              </dt>
              <dd className="text-[14px] font-semibold text-primary text-right">
                {doc.storageStatus}
              </dd>
            </div>
          </dl>
        </section>
      </main>

      {/* Bottom Action Bar */}
      <footer className="sticky bottom-0 w-full z-40 bg-surface-container-lowest/95 backdrop-blur-md border-t border-outline-variant/40 shadow-[0_-2px_10px_0_rgba(15,23,42,0.06)] mt-4">
        <div className="max-w-2xl mx-auto px-4 py-3 flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShareOpen(true)}
            className="flex-1 min-h-[44px] px-3 rounded-lg bg-primary-container text-on-primary text-[13px] font-semibold flex items-center justify-center gap-1.5 hover:bg-primary active:scale-[0.98] transition-all whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[18px]">share</span>
            Share PDF / Masked
          </button>

          <button
            type="button"
            onClick={async () => {
              showToast(`Preparing ${doc.name}...`);
              const filename = await triggerDocumentDownload(doc, 'original');
              showToast(`Downloaded ${filename}`);
            }}
            className="min-h-[44px] px-3 rounded-lg bg-surface-container-lowest border border-outline-variant text-on-surface text-[13px] font-semibold flex items-center justify-center gap-1.5 hover:bg-surface-container-low active:scale-[0.98] transition-all"
          >
            <span className="material-symbols-outlined text-[18px]">
              download
            </span>
            PDF
          </button>

          <button
            type="button"
            aria-label="Rename document"
            onClick={() => setRenameOpen(true)}
            className="min-h-[44px] px-3 rounded-lg bg-surface-container-lowest border border-outline-variant text-on-surface text-[13px] font-semibold flex items-center justify-center gap-1 hover:bg-surface-container-low active:scale-[0.98] transition-all"
          >
            <span className="material-symbols-outlined text-[18px]">edit</span>
          </button>

          <button
            type="button"
            aria-label="Delete document"
            onClick={() => setDeleteOpen(true)}
            className="min-h-[44px] px-3 rounded-lg bg-surface-container-lowest border border-error/40 text-error text-[13px] font-semibold flex items-center justify-center gap-1 hover:bg-error-container/40 active:scale-[0.98] transition-all"
          >
            <span className="material-symbols-outlined text-[18px]">delete</span>
          </button>
        </div>
      </footer>

      <ShareDocumentModal
        open={shareOpen}
        doc={doc}
        onClose={() => setShareOpen(false)}
      />

      <RenameModal
        open={renameOpen}
        initialName={doc.name}
        onClose={() => setRenameOpen(false)}
        onSave={(newName) => renameDocument(doc.id, newName)}
      />

      <DeleteConfirmModal
        open={deleteOpen}
        docName={doc.name}
        onClose={() => setDeleteOpen(false)}
        onConfirm={() => {
          deleteDocument(doc.id);
          navigate('categories');
        }}
      />
    </div>
  );
};
