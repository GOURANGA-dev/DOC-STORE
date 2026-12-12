import React, { useEffect, useRef, useState } from 'react';
import { CATEGORY_DEFINITIONS, CATEGORY_ICON_MAP } from '../data/initialData';
import { useVault } from '../context/VaultContext';
import { DocumentCategory, VaultDocument } from '../types';
import { MaskOptions } from '../utils/documentProcessing';
import {
  formatBytesLabel,
  formatTodayLabel,
  generateMaskedPagesForDocument,
  shareDocumentFile,
  triggerDocumentDownload,
} from '../utils/fileHelpers';

export const UploadModal: React.FC = () => {
  const { uploadModalOpen, setUploadModalOpen, addDocument, selectedCategory } =
    useVault();
  const [fileName, setFileName] = useState('');
  const [category, setCategory] = useState<DocumentCategory>(
    selectedCategory === 'All' ? 'Aadhaar Card' : selectedCategory
  );
  const [fileType, setFileType] = useState<'PDF' | 'JPG' | 'PNG'>('PDF');
  const [sizeBytes, setSizeBytes] = useState<number>(0);
  const [dataUrl, setDataUrl] = useState<string | undefined>(undefined);
  const [submitting, setSubmitting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (uploadModalOpen) {
      setCategory(selectedCategory === 'All' ? 'Aadhaar Card' : selectedCategory);
      setFileName('');
      setSizeBytes(0);
      setDataUrl(undefined);
    }
  }, [uploadModalOpen, selectedCategory]);

  if (!uploadModalOpen) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFileName(file.name);
    setSizeBytes(file.size || 512000);

    const lower = file.name.toLowerCase();
    if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) {
      setFileType('JPG');
    } else if (lower.endsWith('.png')) {
      setFileType('PNG');
    } else {
      setFileType('PDF');
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fileName.trim()) return;

    setSubmitting(true);
    const finalName = fileName.trim();
    const effectiveBytes = sizeBytes > 0 ? sizeBytes : 850000;

    const newDoc: VaultDocument = {
      id: `doc-${Date.now()}`,
      name: finalName,
      category,
      icon: CATEGORY_ICON_MAP[category] || 'description',
      fileType,
      sizeBytes: effectiveBytes,
      sizeLabel: formatBytesLabel(effectiveBytes),
      uploadDate: formatTodayLabel(),
      favourite: false,
      storageStatus: 'End-to-End Encrypted · AES-256-GCM',
      previewVariant: dataUrl ? 'uploaded' : 'scanned',
      dataUrl,
      pages: dataUrl ? [dataUrl] : undefined,
      metadata: {
        issuer: 'DOC STORE End-to-End Encrypted',
      },
    };

    await addDocument(newDoc);
    setSubmitting(false);
    setUploadModalOpen(false);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="upload-modal-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/65 backdrop-blur-xs p-0 sm:p-4"
    >
      <form
        onSubmit={handleSubmit}
        className="w-full sm:max-w-md bg-surface-container-lowest border border-outline-variant rounded-t-3xl sm:rounded-2xl p-5 shadow-2xl space-y-4"
      >
        <div className="flex items-center justify-between">
          <div>
            <h2
              id="upload-modal-title"
              className="font-display text-[17px] font-bold text-on-surface"
            >
              Upload Document to Cloud
            </h2>
            <p className="text-[11px] text-on-surface-variant mt-0.5">
              Encrypted and saved to your personal Google Cloud Vault.
            </p>
          </div>
          <button
            type="button"
            aria-label="Close upload dialog"
            onClick={() => setUploadModalOpen(false)}
            className="w-9 h-9 rounded-full flex items-center justify-center text-on-surface-variant hover:bg-surface-container-low"
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        <div
          onClick={() => fileInputRef.current?.click()}
          className="border-2 border-dashed border-outline-variant hover:border-primary-container rounded-2xl p-5 bg-surface-container-low/50 text-center cursor-pointer transition-colors"
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,image/*"
            onChange={handleFileChange}
            className="hidden"
          />
          <div className="w-12 h-12 mx-auto rounded-2xl bg-primary-fixed text-primary flex items-center justify-center mb-2">
            <span className="material-symbols-outlined text-[26px]">
              upload_file
            </span>
          </div>
          <p className="text-sm font-semibold text-on-surface">
            {fileName ? fileName : 'Choose File from Device'}
          </p>
          <p className="text-xs text-on-surface-variant mt-1">
            {fileName
              ? `${fileType} · ${formatBytesLabel(sizeBytes)}`
              : 'Tap to browse PDF or image files on your phone'}
          </p>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="upload-doc-name"
            className="block text-xs font-semibold text-on-surface"
          >
            Document Name
          </label>
          <input
            id="upload-doc-name"
            type="text"
            required
            value={fileName}
            onChange={(e) => setFileName(e.target.value)}
            placeholder="e.g. My_Aadhaar_Card.pdf"
            className="w-full h-11 px-3.5 rounded-xl bg-surface-container-lowest border border-outline-variant text-sm text-on-surface focus:outline-none focus:border-primary-container focus:ring-2 focus:ring-primary-fixed"
          />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="upload-doc-cat"
            className="block text-xs font-semibold text-on-surface"
          >
            Vault Folder Category
          </label>
          <select
            id="upload-doc-cat"
            value={category}
            onChange={(e) => setCategory(e.target.value as DocumentCategory)}
            className="w-full h-11 px-3.5 rounded-xl bg-surface-container-lowest border border-outline-variant text-sm text-on-surface focus:outline-none focus:border-primary-container focus:ring-2 focus:ring-primary-fixed"
          >
            {CATEGORY_DEFINITIONS.map((item) => (
              <option key={item.category} value={item.category}>
                {item.category}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => setUploadModalOpen(false)}
            className="flex-1 min-h-[44px] px-4 rounded-xl border border-outline-variant text-sm font-semibold text-on-surface hover:bg-surface-container-low transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={!fileName.trim() || submitting}
            className="flex-1 min-h-[44px] px-4 rounded-xl bg-primary-container hover:bg-primary text-on-primary text-sm font-semibold transition-colors flex items-center justify-center gap-1.5 disabled:opacity-40"
          >
            <span className="material-symbols-outlined text-[18px]">
              cloud_upload
            </span>
            <span>{submitting ? 'Encrypting...' : 'Save to Cloud'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};

export const RenameModal: React.FC<{
  open: boolean;
  initialName: string;
  onClose: () => void;
  onSave: (newName: string) => void;
}> = ({ open, initialName, onClose, onSave }) => {
  const [name, setName] = useState(initialName);

  useEffect(() => {
    setName(initialName);
  }, [initialName, open]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="rename-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-xs p-4"
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (name.trim()) {
            onSave(name.trim());
            onClose();
          }
        }}
        className="w-full max-w-sm bg-surface-container-lowest border border-outline-variant rounded-2xl p-5 shadow-2xl space-y-4"
      >
        <h2
          id="rename-modal-title"
          className="font-display text-base font-bold text-on-surface"
        >
          Rename Document
        </h2>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoFocus
          className="w-full h-11 px-3 rounded-xl bg-surface-container-lowest border border-outline-variant text-sm text-on-surface focus:outline-none focus:border-primary-container focus:ring-2 focus:ring-primary-fixed"
        />
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 min-h-[44px] px-4 rounded-xl border border-outline-variant text-sm font-semibold text-on-surface hover:bg-surface-container-low"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="flex-1 min-h-[44px] px-4 rounded-xl bg-primary-container hover:bg-primary text-on-primary text-sm font-semibold"
          >
            Save Name
          </button>
        </div>
      </form>
    </div>
  );
};

export const DeleteConfirmModal: React.FC<{
  open: boolean;
  docName: string;
  onClose: () => void;
  onConfirm: () => void;
}> = ({ open, docName, onClose, onConfirm }) => {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-xs p-4"
    >
      <div className="w-full max-w-sm bg-surface-container-lowest border border-outline-variant rounded-2xl p-5 shadow-2xl space-y-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-error-container text-error flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[22px]">delete</span>
          </div>
          <div>
            <h2
              id="delete-modal-title"
              className="font-display text-base font-bold text-on-surface"
            >
              Delete Cloud Document?
            </h2>
            <p className="text-xs text-on-surface-variant mt-1">
              <span className="font-semibold text-on-surface">{docName}</span>{' '}
              will be permanently removed from your encrypted Google Cloud vault.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 min-h-[44px] px-4 rounded-xl border border-outline-variant text-sm font-semibold text-on-surface hover:bg-surface-container-low"
          >
            Keep File
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirm();
              onClose();
            }}
            className="flex-1 min-h-[44px] px-4 rounded-xl bg-error text-on-error text-sm font-semibold hover:opacity-90"
          >
            Delete
          </button>
        </div>
      </div>
    </div>
  );
};

export const ShareDocumentModal: React.FC<{
  open: boolean;
  doc: VaultDocument | null;
  onClose: () => void;
}> = ({ open, doc, onClose }) => {
  const { showToast } = useVault();
  const [shareMode, setShareMode] = useState<'original' | 'masked'>('original');
  const [maskOptions, setMaskOptions] = useState<MaskOptions>({
    maskIdNumberZone: true,
    maskPersonalDetailsZone: false,
    addWatermark: true,
  });
  const [maskedPreviews, setMaskedPreviews] = useState<string[]>([]);
  const [previewIdx, setPreviewIdx] = useState(0);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open || !doc) return;
    setPreviewIdx(0);
    if (shareMode !== 'masked') return;

    let cancelled = false;
    generateMaskedPagesForDocument(doc, maskOptions).then((pages) => {
      if (!cancelled) setMaskedPreviews(pages);
    });
    return () => {
      cancelled = true;
    };
  }, [open, doc, shareMode, maskOptions]);

  if (!open || !doc) return null;

  const originalPages =
    doc.pages && doc.pages.length > 0
      ? doc.pages
      : doc.dataUrl && doc.dataUrl.startsWith('data:image/')
      ? [doc.dataUrl]
      : [];

  const activePreviewUrl =
    shareMode === 'masked'
      ? maskedPreviews[previewIdx] || maskedPreviews[0]
      : originalPages[previewIdx] || originalPages[0];

  const handleAction = async (kind: 'share' | 'download') => {
    setBusy(true);
    try {
      if (kind === 'share') {
        const res = await shareDocumentFile(doc, shareMode, maskOptions);
        showToast(
          res.method === 'native-share'
            ? `Shared ${res.filename}`
            : `Prepared ${res.filename} for sharing`
        );
      } else {
        const filename = await triggerDocumentDownload(
          doc,
          shareMode,
          maskOptions
        );
        showToast(`Downloaded ${filename}`);
      }
      onClose();
    } catch (err) {
      if ((err as { name?: string })?.name !== 'AbortError') {
        showToast('Could not complete export. Please try Download PDF.');
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-doc-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/65 backdrop-blur-xs p-0 sm:p-4"
    >
      <div className="w-full sm:max-w-md bg-surface-container-lowest border border-outline-variant rounded-t-3xl sm:rounded-2xl p-5 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h2
              id="share-doc-title"
              className="font-display text-[17px] font-bold text-on-surface truncate"
            >
              Share Document
            </h2>
            <p className="text-[11px] text-on-surface-variant truncate">
              {doc.name} · End-to-End Encrypted
            </p>
          </div>
          <button
            type="button"
            aria-label="Close share dialog"
            onClick={onClose}
            className="w-9 h-9 rounded-full flex items-center justify-center text-on-surface-variant hover:bg-surface-container-low shrink-0"
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        {/* Share Mode Tabs: As Is (PDF) vs Masked Copy */}
        <div
          role="radiogroup"
          aria-label="Share format"
          className="grid grid-cols-2 gap-2"
        >
          <button
            type="button"
            role="radio"
            aria-checked={shareMode === 'original'}
            onClick={() => setShareMode('original')}
            className={`p-3 rounded-xl border text-left transition-all ${
              shareMode === 'original'
                ? 'border-orange-600 bg-orange-600 text-white shadow-xs'
                : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 hover:border-orange-300 dark:hover:border-orange-500/60'
            }`}
          >
            <div className="flex items-center gap-1.5 font-semibold text-xs">
              <span className="material-symbols-outlined text-[18px]">
                picture_as_pdf
              </span>
              <span>As Is (PDF)</span>
            </div>
            <p
              className={`text-[11px] mt-1 ${
                shareMode === 'original'
                  ? 'text-orange-50'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              Original unredacted document PDF
            </p>
          </button>

          <button
            type="button"
            role="radio"
            aria-checked={shareMode === 'masked'}
            onClick={() => setShareMode('masked')}
            className={`p-3 rounded-xl border text-left transition-all ${
              shareMode === 'masked'
                ? 'border-orange-600 bg-orange-600 text-white shadow-xs'
                : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 hover:border-orange-300 dark:hover:border-orange-500/60'
            }`}
          >
            <div className="flex items-center gap-1.5 font-semibold text-xs">
              <span className="material-symbols-outlined text-[18px]">
                visibility_off
              </span>
              <span>Masked Copy</span>
            </div>
            <p
              className={`text-[11px] mt-1 ${
                shareMode === 'masked'
                  ? 'text-orange-50'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              Redacts ID numbers &amp; adds watermark
            </p>
          </button>
        </div>

        {/* Masked Options */}
        {shareMode === 'masked' && (
          <div className="bg-surface-container-low/70 border border-outline-variant/80 rounded-xl p-3 space-y-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-primary">
              Privacy Mask Controls
            </p>
            <label className="flex items-center justify-between text-xs text-on-surface cursor-pointer">
              <span>Mask ID Number Strip (XXXX XXXX)</span>
              <input
                type="checkbox"
                checked={maskOptions.maskIdNumberZone}
                onChange={(e) =>
                  setMaskOptions((prev) => ({
                    ...prev,
                    maskIdNumberZone: e.target.checked,
                  }))
                }
                className="accent-primary-container w-4 h-4"
              />
            </label>
            <label className="flex items-center justify-between text-xs text-on-surface cursor-pointer">
              <span>Mask Personal Details Area</span>
              <input
                type="checkbox"
                checked={maskOptions.maskPersonalDetailsZone}
                onChange={(e) =>
                  setMaskOptions((prev) => ({
                    ...prev,
                    maskPersonalDetailsZone: e.target.checked,
                  }))
                }
                className="accent-primary-container w-4 h-4"
              />
            </label>
            <label className="flex items-center justify-between text-xs text-on-surface cursor-pointer">
              <span>Add Masked Verification Watermark</span>
              <input
                type="checkbox"
                checked={maskOptions.addWatermark}
                onChange={(e) =>
                  setMaskOptions((prev) => ({
                    ...prev,
                    addWatermark: e.target.checked,
                  }))
                }
                className="accent-primary-container w-4 h-4"
              />
            </label>
          </div>
        )}

        {/* Live Preview Window */}
        <div className="bg-surface-container-low border border-outline-variant/70 rounded-xl p-3 space-y-2">
          <div className="flex items-center justify-between text-[11px] font-semibold text-on-surface-variant">
            <span>
              {shareMode === 'masked'
                ? 'Live Masked Copy Preview'
                : 'Original PDF Export Preview'}
            </span>
            {(originalPages.length > 1 || maskedPreviews.length > 1) && (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setPreviewIdx((i) => Math.max(0, i - 1))}
                  disabled={previewIdx === 0}
                  className="px-2 py-0.5 rounded bg-surface-container-lowest border border-outline-variant disabled:opacity-40"
                >
                  Prev
                </button>
                <span className="tabular-nums">
                  {previewIdx + 1}/
                  {Math.max(originalPages.length, maskedPreviews.length)}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setPreviewIdx((i) =>
                      Math.min(
                        Math.max(originalPages.length, maskedPreviews.length) -
                          1,
                        i + 1
                      )
                    )
                  }
                  disabled={
                    previewIdx >=
                    Math.max(originalPages.length, maskedPreviews.length) - 1
                  }
                  className="px-2 py-0.5 rounded bg-surface-container-lowest border border-outline-variant disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            )}
          </div>
          {activePreviewUrl ? (
            <img
              src={activePreviewUrl}
              alt={
                shareMode === 'masked'
                  ? 'Masked document preview'
                  : 'Original document preview'
              }
              className="w-full max-h-48 object-contain rounded-lg bg-surface-container-lowest border border-outline-variant/50"
            />
          ) : (
            <div className="py-6 text-center text-xs text-on-surface-variant">
              PDF ready for {shareMode === 'masked' ? 'masked' : 'original'} export
            </div>
          )}
        </div>

        {/* Share & Download Buttons */}
        <div className="flex items-center gap-2.5 pt-1">
          <button
            type="button"
            disabled={busy}
            onClick={() => handleAction('download')}
            className="flex-1 min-h-[44px] px-3 rounded-xl border border-primary-container text-primary text-xs font-semibold hover:bg-primary-fixed/40 flex items-center justify-center gap-1.5 disabled:opacity-50"
          >
            <span className="material-symbols-outlined text-[18px]">
              download
            </span>
            <span>Download PDF</span>
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => handleAction('share')}
            className="flex-1 min-h-[44px] px-3 rounded-xl bg-primary-container hover:bg-primary text-on-primary text-xs font-semibold flex items-center justify-center gap-1.5 disabled:opacity-50"
          >
            <span className="material-symbols-outlined text-[18px]">share</span>
            <span>
              {busy
                ? 'Preparing...'
                : shareMode === 'masked'
                ? 'Share Masked PDF'
                : 'Share As Is PDF'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
