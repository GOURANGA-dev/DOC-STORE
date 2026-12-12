import React, { useEffect, useRef, useState } from 'react';
import { CATEGORY_DEFINITIONS, CATEGORY_ICON_MAP } from '../data/initialData';
import { useVault } from '../context/VaultContext';
import { DocumentCategory, VaultDocument } from '../types';
import {
  applyCanvasFilterAndCrop,
  formatBytesLabel,
  formatTodayLabel,
} from '../utils/fileHelpers';

const ENHANCEMENT_FILTERS = [
  { id: 'original', label: 'Original', css: 'none' },
  {
    id: 'magic',
    label: 'Magic Color',
    css: 'contrast(1.18) saturate(1.15) brightness(1.04)',
  },
  {
    id: 'gray',
    label: 'Grayscale',
    css: 'grayscale(100%) contrast(1.1)',
  },
  {
    id: 'bw',
    label: 'B&W',
    css: 'grayscale(100%) contrast(1.65) brightness(1.08)',
  },
];

export const ScannerScreen: React.FC = () => {
  const {
    previousRoute,
    navigate,
    addDocument,
    openDocumentPreview,
    showToast,
  } = useVault();

  const [flashOn, setFlashOn] = useState(false);
  const [activeFilterId, setActiveFilterId] = useState('magic');
  const [captureFlashActive, setCaptureFlashActive] = useState(false);

  // Dual-side & Auto-crop state
  const [scanSides, setScanSides] = useState<'both' | 'single'>('both');
  const [activeSide, setActiveSide] = useState<'front' | 'back'>('front');
  const [frontPage, setFrontPage] = useState<string | null>(null);
  const [backPage, setBackPage] = useState<string | null>(null);
  const [singlePages, setSinglePages] = useState<string[]>([]);
  const [autoCropEnabled, setAutoCropEnabled] = useState<boolean>(true);

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [saveDialogOpen, setSaveDialogOpen] = useState(false);
  const [docCategory, setDocCategory] =
    useState<DocumentCategory>('Aadhaar Card');
  const [docTitle, setDocTitle] = useState('');

  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const activeFilter =
    ENHANCEMENT_FILTERS.find((f) => f.id === activeFilterId) ??
    ENHANCEMENT_FILTERS[1];

  const capturedPages: string[] =
    scanSides === 'both'
      ? [frontPage, backPage].filter((p): p is string => Boolean(p))
      : singlePages;

  const startCamera = async () => {
    try {
      setCameraError(null);
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraError('Camera API is not supported in this browser environment.');
        return;
      }

      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: 'environment',
            width: { ideal: 1920 },
            height: { ideal: 1080 },
          },
        });
      } catch {
        stream = await navigator.mediaDevices.getUserMedia({ video: true });
      }

      streamRef.current = stream;
      setCameraActive(true);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
      }
    } catch (err) {
      console.warn('Camera access message:', err);
      setCameraError(
        'Camera unavailable. Choose Front & Back images from your device.'
      );
      setCameraActive(false);
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    startCamera();
    return () => {
      stopCamera();
    };
  }, []);

  const recordCapturedImage = (processedDataUrl: string) => {
    if (scanSides === 'both') {
      if (activeSide === 'front') {
        setFrontPage(processedDataUrl);
        setActiveSide('back');
        showToast(
          autoCropEnabled
            ? 'Front side auto-cropped! Now scan Back side.'
            : 'Front side captured! Now scan Back side.'
        );
      } else {
        setBackPage(processedDataUrl);
        showToast(
          autoCropEnabled
            ? 'Back side auto-cropped & ready to save.'
            : 'Back side captured & ready to save.'
        );
      }
    } else {
      setSinglePages((prev) => {
        const next = [...prev, processedDataUrl];
        showToast(`Page ${next.length} captured`);
        return next;
      });
    }
  };

  const handleCapture = async () => {
    setCaptureFlashActive(true);
    window.setTimeout(() => setCaptureFlashActive(false), 160);

    if (cameraActive && videoRef.current) {
      const video = videoRef.current;
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth || 720;
      canvas.height = video.videoHeight || 960;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const rawData = canvas.toDataURL('image/jpeg', 0.9);
        const processed = await applyCanvasFilterAndCrop(
          rawData,
          activeFilter.css,
          autoCropEnabled
        );
        recordCapturedImage(processed);
        return;
      }
    }

    fileInputRef.current?.click();
  };

  const handleGalleryUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      if (typeof reader.result === 'string') {
        const processed = await applyCanvasFilterAndCrop(
          reader.result,
          activeFilter.css,
          autoCropEnabled
        );
        recordCapturedImage(processed);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleOpenSaveDialog = () => {
    if (capturedPages.length === 0) {
      showToast('Capture or upload at least 1 side first.');
      return;
    }
    const defaultName = `${docCategory.replace(/\s+/g, '_')}_${
      scanSides === 'both' ? 'BothSides' : 'Scan'
    }_${Date.now().toString().slice(-4)}.pdf`;
    setDocTitle(defaultName);
    setSaveDialogOpen(true);
  };

  const handleSavePdf = async (e: React.FormEvent) => {
    e.preventDefault();
    if (capturedPages.length === 0) return;

    const cleanName =
      docTitle.trim() ||
      `${docCategory.replace(/\s+/g, '_')}_${Date.now().toString().slice(-4)}.pdf`;
    const estimatedBytes = capturedPages.length * 420 * 1024;

    const newDoc: VaultDocument = {
      id: `scan-${Date.now()}`,
      name: cleanName.endsWith('.pdf') ? cleanName : `${cleanName}.pdf`,
      category: docCategory,
      icon: CATEGORY_ICON_MAP[docCategory] || 'description',
      fileType: 'PDF',
      sizeBytes: estimatedBytes,
      sizeLabel: formatBytesLabel(estimatedBytes),
      uploadDate: formatTodayLabel(),
      favourite: false,
      storageStatus: 'End-to-End Encrypted · AES-256-GCM',
      previewVariant: 'scanned',
      pages: capturedPages,
      metadata: {
        scanSides,
        autoCropEnabled,
        issuer: `DOC STORE E2EE Scanner (${capturedPages.length} ${
          capturedPages.length === 1 ? 'side' : 'sides'
        }${autoCropEnabled ? ' · Auto-Cropped' : ''})`,
      },
    };

    stopCamera();
    await addDocument(newDoc);
    setSaveDialogOpen(false);
    openDocumentPreview(newDoc.id);
  };

  return (
    <div className="flex-1 h-full bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 flex items-center justify-center transition-colors">
      <div className="w-full max-w-md md:max-w-2xl h-full min-h-full flex flex-col bg-white dark:bg-slate-900 relative overflow-hidden">
        {/* Top Bar */}
        <header className="flex items-center justify-between px-4 h-16 bg-white dark:bg-slate-900 border-b border-slate-200/80 dark:border-slate-800 z-20 shrink-0 gap-2">
          <button
            type="button"
            aria-label="Close scanner"
            onClick={() => {
              stopCamera();
              navigate(
                previousRoute === 'scanner' || previousRoute === 'login'
                  ? 'dashboard'
                  : previousRoute
              );
            }}
            className="w-10 h-10 flex items-center justify-center rounded-full text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors active:scale-95 shrink-0"
          >
            <span className="material-symbols-outlined text-[24px]">close</span>
          </button>

          {/* Auto-Crop Enable / Disable Toggle */}
          <button
            type="button"
            aria-pressed={autoCropEnabled}
            onClick={() => {
              const next = !autoCropEnabled;
              setAutoCropEnabled(next);
              showToast(next ? 'Auto-Crop Enabled' : 'Auto-Crop Disabled');
            }}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[11px] font-semibold border transition-all shrink-0 ${
              autoCropEnabled
                ? 'bg-orange-600 text-white border-orange-600 shadow-xs'
                : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-orange-300 dark:hover:border-orange-500/60'
            }`}
          >
            <span className="material-symbols-outlined text-[15px]">crop</span>
            <span>Auto-Crop: {autoCropEnabled ? 'ON' : 'OFF'}</span>
          </button>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              aria-label="Toggle live camera"
              onClick={() => {
                if (cameraActive) stopCamera();
                else startCamera();
              }}
              className={`w-10 h-10 flex items-center justify-center rounded-full transition-colors active:scale-95 ${
                cameraActive
                  ? 'bg-orange-600 text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <span className="material-symbols-outlined text-[20px]">
                {cameraActive ? 'videocam' : 'videocam_off'}
              </span>
            </button>
            <button
              type="button"
              aria-label="Toggle flash"
              onClick={() => {
                setFlashOn((f) => !f);
                showToast(flashOn ? 'Flash turned off' : 'Flash enabled');
              }}
              className={`w-10 h-10 flex items-center justify-center rounded-full transition-colors active:scale-95 ${
                flashOn
                  ? 'bg-orange-50 dark:bg-orange-500/15 text-orange-600 dark:text-orange-400'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <span className="material-symbols-outlined text-[22px]">
                {flashOn ? 'flash_on' : 'flash_off'}
              </span>
            </button>
          </div>
        </header>

        {/* Both Sides vs Single Side Mode Tabs + Side Slots */}
        <section className="px-4 py-2.5 bg-slate-50/70 dark:bg-slate-950/60 border-b border-slate-200/80 dark:border-slate-800 z-20 shrink-0 space-y-2">
          <div
            role="tablist"
            aria-label="Scan mode"
            className="flex items-center justify-between gap-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-1 rounded-xl shadow-2xs"
          >
            <button
              type="button"
              role="tab"
              aria-selected={scanSides === 'both'}
              aria-pressed={scanSides === 'both'}
              onClick={() => setScanSides('both')}
              className={`flex-1 py-2 px-2 rounded-lg text-[11px] sm:text-xs font-semibold whitespace-nowrap transition-all ${
                scanSides === 'both'
                  ? 'bg-orange-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-orange-50 dark:hover:bg-orange-500/15 hover:text-orange-600 dark:hover:text-orange-400'
              }`}
            >
              Both Sides (Front &amp; Back)
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={scanSides === 'single'}
              aria-pressed={scanSides === 'single'}
              onClick={() => setScanSides('single')}
              className={`flex-1 py-2 px-2 rounded-lg text-[11px] sm:text-xs font-semibold whitespace-nowrap transition-all ${
                scanSides === 'single'
                  ? 'bg-orange-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-orange-50 dark:hover:bg-orange-500/15 hover:text-orange-600 dark:hover:text-orange-400'
              }`}
            >
              Single Side
            </button>
          </div>

          {scanSides === 'both' && (
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setActiveSide('front')}
                className={`flex items-center gap-2 p-2 rounded-xl border text-left transition-all ${
                  activeSide === 'front'
                    ? 'border-orange-500 bg-orange-50 dark:bg-orange-500/15 text-orange-800 dark:text-orange-200 shadow-2xs'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-orange-200 dark:hover:border-orange-500/40'
                }`}
              >
                <div className="w-8 h-10 rounded-md bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 overflow-hidden flex items-center justify-center shrink-0">
                  {frontPage ? (
                    <img
                      src={frontPage}
                      alt="Front side"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="material-symbols-outlined text-[16px] text-orange-600 dark:text-orange-400">
                      flip_to_front
                    </span>
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] font-bold truncate">Front Side</p>
                  <p className="text-[10px] opacity-80 truncate">
                    {frontPage ? 'Captured ✓' : activeSide === 'front' ? 'Scanning now' : 'Tap to scan'}
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setActiveSide('back')}
                className={`flex items-center gap-2 p-2 rounded-xl border text-left transition-all ${
                  activeSide === 'back'
                    ? 'border-orange-500 bg-orange-50 dark:bg-orange-500/15 text-orange-800 dark:text-orange-200 shadow-2xs'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-orange-200 dark:hover:border-orange-500/40'
                }`}
              >
                <div className="w-8 h-10 rounded-md bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 overflow-hidden flex items-center justify-center shrink-0">
                  {backPage ? (
                    <img
                      src={backPage}
                      alt="Back side"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="material-symbols-outlined text-[16px] text-orange-600 dark:text-orange-400">
                      flip_to_back
                    </span>
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] font-bold truncate">Back Side</p>
                  <p className="text-[10px] opacity-80 truncate">
                    {backPage ? 'Captured ✓' : activeSide === 'back' ? 'Scanning now' : 'Tap to scan'}
                  </p>
                </div>
              </button>
            </div>
          )}
        </section>

        {/* Viewfinder Main Camera Area */}
        <main className="relative flex-1 flex flex-col items-center justify-center px-4 py-3 bg-slate-50/50 dark:bg-slate-950 overflow-hidden">
          <div className="mb-2.5 z-10 flex items-center gap-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-3 py-1 rounded-full shadow-2xs">
            <span className="w-2 h-2 rounded-full bg-orange-500" />
            <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-200 tracking-wide">
              {scanSides === 'both'
                ? `Scanning ${activeSide === 'front' ? 'Front Side' : 'Back Side'}`
                : cameraActive
                ? 'Live Camera Active'
                : 'Scanner Ready'}{' '}
              · {autoCropEnabled ? 'Auto-Crop ON' : 'Full Frame'}
            </span>
          </div>

          {/* Camera Video / Viewfinder Viewport */}
          <div className="relative w-full max-w-[235px] aspect-[3/4] bg-white dark:bg-slate-900 rounded-2xl shadow-lg overflow-visible z-10">
            <div className="w-full h-full rounded-2xl overflow-hidden relative bg-slate-900 flex items-center justify-center">
              {cameraActive ? (
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full h-full object-cover transition-all duration-300"
                  style={{ filter: activeFilter.css }}
                />
              ) : (
                <div className="p-5 text-center space-y-2.5 bg-white dark:bg-slate-900 w-full h-full flex flex-col items-center justify-center border border-slate-200 dark:border-slate-800 rounded-2xl">
                  <div className="w-12 h-12 mx-auto rounded-full bg-orange-50 dark:bg-orange-500/15 text-orange-600 dark:text-orange-400 flex items-center justify-center">
                    <span className="material-symbols-outlined text-[28px]">
                      photo_camera
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {scanSides === 'both'
                      ? `Upload or Capture ${
                          activeSide === 'front' ? 'Front Side' : 'Back Side'
                        }`
                      : 'Tap Shutter or Choose File'}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {cameraError || 'Position your document inside the frame.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="px-3.5 py-2 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-xs font-semibold transition-colors"
                  >
                    Choose {scanSides === 'both' ? `${activeSide} image` : 'file'}
                  </button>
                </div>
              )}

              {/* Auto-Crop Inner Detection Frame */}
              {autoCropEnabled && (
                <div className="absolute inset-3 border-2 border-dashed border-orange-500/85 rounded-xl pointer-events-none" />
              )}
              <div className="absolute inset-0 border-2 border-slate-300/80 dark:border-slate-700/80 rounded-2xl pointer-events-none" />
            </div>

            {/* Corner Detection Handles */}
            <div
              className={`absolute -top-2 -left-2 w-6 h-6 border-t-4 border-l-4 rounded-tl-md flex items-center justify-center pointer-events-none ${
                autoCropEnabled ? 'border-orange-500' : 'border-slate-400 dark:border-slate-600'
              }`}
            >
              <div
                className={`w-2.5 h-2.5 rounded-full border-2 border-white dark:border-slate-900 shadow ${
                  autoCropEnabled ? 'bg-orange-500' : 'bg-slate-400 dark:bg-slate-600'
                }`}
              />
            </div>
            <div
              className={`absolute -top-2 -right-2 w-6 h-6 border-t-4 border-r-4 rounded-tr-md flex items-center justify-center pointer-events-none ${
                autoCropEnabled ? 'border-orange-500' : 'border-slate-400 dark:border-slate-600'
              }`}
            >
              <div
                className={`w-2.5 h-2.5 rounded-full border-2 border-white dark:border-slate-900 shadow ${
                  autoCropEnabled ? 'bg-orange-500' : 'bg-slate-400 dark:bg-slate-600'
                }`}
              />
            </div>
            <div
              className={`absolute -bottom-2 -left-2 w-6 h-6 border-b-4 border-l-4 rounded-bl-md flex items-center justify-center pointer-events-none ${
                autoCropEnabled ? 'border-orange-500' : 'border-slate-400 dark:border-slate-600'
              }`}
            >
              <div
                className={`w-2.5 h-2.5 rounded-full border-2 border-white dark:border-slate-900 shadow ${
                  autoCropEnabled ? 'bg-orange-500' : 'bg-slate-400 dark:bg-slate-600'
                }`}
              />
            </div>
            <div
              className={`absolute -bottom-2 -right-2 w-6 h-6 border-b-4 border-r-4 rounded-br-md flex items-center justify-center pointer-events-none ${
                autoCropEnabled ? 'border-orange-500' : 'border-slate-400 dark:border-slate-600'
              }`}
            >
              <div
                className={`w-2.5 h-2.5 rounded-full border-2 border-white dark:border-slate-900 shadow ${
                  autoCropEnabled ? 'bg-orange-500' : 'bg-slate-400 dark:bg-slate-600'
                }`}
              />
            </div>
          </div>

          <div
            className={`absolute inset-0 bg-white pointer-events-none transition-opacity duration-150 z-30 ${
              captureFlashActive ? 'opacity-70' : 'opacity-0'
            }`}
          />
        </main>

        {/* Enhancement Filter Tabs */}
        <section
          aria-label="Enhancement filters"
          className="bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 px-4 py-2.5 z-20 shrink-0"
        >
          <div className="flex items-center justify-between gap-2 overflow-x-auto no-scrollbar">
            {ENHANCEMENT_FILTERS.map((filter) => {
              const active = activeFilterId === filter.id;
              return (
                <button
                  key={filter.id}
                  type="button"
                  onClick={() => setActiveFilterId(filter.id)}
                  className={`flex-1 min-w-[74px] py-2 px-2.5 rounded-lg text-[12px] font-semibold transition-all whitespace-nowrap ${
                    active
                      ? 'bg-orange-600 text-white shadow-xs'
                      : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-orange-300 dark:hover:border-orange-500/60 hover:text-orange-600 dark:hover:text-orange-400'
                  }`}
                >
                  {filter.label}
                </button>
              );
            })}
          </div>
        </section>

        {/* Bottom Control Bar */}
        <footer className="bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800 px-4 pt-2 pb-5 flex items-center justify-between gap-3 z-20 shrink-0">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleGalleryUpload}
            className="hidden"
          />

          <button
            type="button"
            aria-label="Pick from gallery"
            onClick={() => fileInputRef.current?.click()}
            className="relative w-12 h-12 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 flex items-center justify-center shrink-0 active:scale-95 transition-transform text-slate-700 dark:text-slate-200 hover:border-orange-300 dark:hover:border-orange-500/60"
          >
            {capturedPages.length > 0 ? (
              <img
                src={capturedPages[capturedPages.length - 1]}
                alt="Last captured thumbnail"
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="material-symbols-outlined text-[24px] text-orange-600 dark:text-orange-400">
                photo_library
              </span>
            )}
          </button>

          <button
            type="button"
            aria-label="Capture page"
            onClick={handleCapture}
            className="w-16 h-16 rounded-full bg-orange-600 p-1 flex items-center justify-center shadow-md active:scale-90 transition-transform shrink-0 hover:bg-orange-700"
          >
            <div className="w-full h-full rounded-full border-2 border-white bg-orange-600 flex items-center justify-center">
              <span className="material-symbols-outlined text-[28px] text-white">
                photo_camera
              </span>
            </div>
          </button>

          <button
            type="button"
            disabled={capturedPages.length === 0}
            onClick={handleOpenSaveDialog}
            className="h-11 px-4 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-[14px] font-semibold flex items-center gap-1.5 shadow-xs active:scale-95 transition-all shrink-0 whitespace-nowrap disabled:bg-slate-100 dark:disabled:bg-slate-800 disabled:text-slate-400 dark:disabled:text-slate-500 disabled:border disabled:border-slate-200 dark:disabled:border-slate-700 disabled:shadow-none disabled:hover:bg-slate-100 dark:disabled:hover:bg-slate-800"
          >
            <span className="material-symbols-outlined text-[18px]">save</span>
            <span className="tabular-nums">
              Save ({capturedPages.length})
            </span>
          </button>
        </footer>

        {/* Save Scanned PDF Dialog */}
        {saveDialogOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="save-scan-title"
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/65 backdrop-blur-xs p-0 sm:p-4 text-on-surface"
          >
            <form
              onSubmit={handleSavePdf}
              className="w-full sm:max-w-md bg-surface-container-lowest border border-outline-variant rounded-t-2xl sm:rounded-2xl p-5 shadow-xl space-y-4"
            >
              <div className="flex items-center justify-between">
                <div>
                  <h2
                    id="save-scan-title"
                    className="font-display text-lg font-semibold text-on-surface"
                  >
                    Save Encrypted Scan
                  </h2>
                  <p className="text-xs text-on-surface-variant mt-0.5">
                    {capturedPages.length}{' '}
                    {capturedPages.length === 1 ? 'side' : 'sides'} ·{' '}
                    {autoCropEnabled ? 'Auto-Cropped' : 'Original Frame'} · End-to-End Encrypted
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="Close save dialog"
                  onClick={() => setSaveDialogOpen(false)}
                  className="w-9 h-9 rounded-full flex items-center justify-center text-on-surface-variant hover:bg-surface-container-low"
                >
                  <span className="material-symbols-outlined">close</span>
                </button>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="scan-doc-name"
                  className="block text-xs font-semibold text-on-surface"
                >
                  Document Name
                </label>
                <input
                  id="scan-doc-name"
                  type="text"
                  required
                  value={docTitle}
                  onChange={(e) => setDocTitle(e.target.value)}
                  placeholder="e.g. Aadhaar_Card_BothSides.pdf"
                  className="w-full h-11 px-3 rounded-xl bg-surface-container-lowest border border-outline-variant text-sm text-on-surface focus:outline-none focus:border-primary-container focus:ring-2 focus:ring-primary-fixed"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="scan-doc-cat"
                  className="block text-xs font-semibold text-on-surface"
                >
                  Vault Folder Category
                </label>
                <select
                  id="scan-doc-cat"
                  value={docCategory}
                  onChange={(e) =>
                    setDocCategory(e.target.value as DocumentCategory)
                  }
                  className="w-full h-11 px-3 rounded-xl bg-surface-container-lowest border border-outline-variant text-sm text-on-surface focus:outline-none focus:border-primary-container focus:ring-2 focus:ring-primary-fixed"
                >
                  {CATEGORY_DEFINITIONS.map((c) => (
                    <option key={c.category} value={c.category}>
                      {c.category}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setSaveDialogOpen(false)}
                  className="flex-1 min-h-[44px] px-4 rounded-xl border border-outline-variant text-sm font-semibold text-on-surface hover:bg-surface-container-low"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 min-h-[44px] px-4 rounded-xl bg-primary-container hover:bg-primary text-on-primary text-sm font-semibold"
                >
                  Encrypt &amp; Save
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};
