import React, { useState } from 'react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'header' | 'card' | 'menu';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'header',
}) => {
  const { isInstallable, isInstalled, isIOS, isAndroid, install } =
    usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleInstallClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuide(true);
  };

  if (variant === 'menu') {
    if (!isInstallable && !isIOS && !isAndroid) {
      return (
        <>
          <button
            type="button"
            onClick={() => setShowGuide(true)}
            className="w-full px-3 py-2 rounded-xl text-left text-xs font-semibold text-orange-700 dark:text-orange-300 bg-orange-50 dark:bg-orange-500/15 hover:bg-orange-100 dark:hover:bg-orange-500/25 flex items-center gap-2 transition-colors"
          >
            <span className="material-symbols-outlined text-[16px]">
              install_mobile
            </span>
            <span>Install on Android / Mobile</span>
          </button>
          {showGuide && (
            <InstallGuideModal
              isIOS={isIOS}
              onClose={() => setShowGuide(false)}
            />
          )}
        </>
      );
    }

    return (
      <>
        <button
          type="button"
          onClick={handleInstallClick}
          className="w-full px-3 py-2 rounded-xl text-left text-xs font-semibold text-white bg-orange-600 hover:bg-orange-700 flex items-center gap-2 transition-colors"
        >
          <span className="material-symbols-outlined text-[16px]">
            install_mobile
          </span>
          <span>
            {isInstallable
              ? 'Install Android App'
              : isIOS
              ? 'Install on iPhone / iPad'
              : 'Add to Android Home Screen'}
          </span>
        </button>
        {showGuide && (
          <InstallGuideModal
            isIOS={isIOS}
            onClose={() => setShowGuide(false)}
          />
        )}
      </>
    );
  }

  if (variant === 'card') {
    return (
      <>
        <button
          type="button"
          onClick={handleInstallClick}
          className="w-full min-h-[44px] px-4 py-2.5 rounded-xl border border-orange-200 dark:border-orange-500/30 bg-orange-50/70 dark:bg-orange-500/15 hover:bg-orange-100/80 dark:hover:bg-orange-500/25 text-orange-700 dark:text-orange-300 text-[13px] font-semibold flex items-center justify-center gap-2 transition-colors active:scale-[0.99]"
        >
          <span className="material-symbols-outlined text-[18px]">
            install_mobile
          </span>
          <span>
            {isInstallable
              ? 'Install DOC STORE Android App'
              : isIOS
              ? 'Install on iPhone / iPad'
              : 'Install as Android App'}
          </span>
        </button>
        {showGuide && (
          <InstallGuideModal
            isIOS={isIOS}
            onClose={() => setShowGuide(false)}
          />
        )}
      </>
    );
  }

  // Header compact pill button
  if (!isInstallable && !isIOS && !isAndroid) {
    return null;
  }

  return (
    <>
      <button
        type="button"
        onClick={handleInstallClick}
        className="inline-flex items-center gap-1.5 rounded-full bg-orange-600 hover:bg-orange-700 px-3 py-1.5 text-[11px] font-semibold text-white shadow-xs transition-colors whitespace-nowrap shrink-0"
      >
        <span className="material-symbols-outlined text-[15px]">
          install_mobile
        </span>
        <span>{isIOS ? 'Install' : 'Install App'}</span>
      </button>
      {showGuide && (
        <InstallGuideModal isIOS={isIOS} onClose={() => setShowGuide(false)} />
      )}
    </>
  );
};

const InstallGuideModal: React.FC<{
  isIOS: boolean;
  onClose: () => void;
}> = ({ isIOS, onClose }) => (
  <div
    role="dialog"
    aria-modal="true"
    aria-labelledby="pwa-install-guide-title"
    className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/65 backdrop-blur-xs p-0 sm:p-4"
  >
    <div className="w-full sm:max-w-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-t-3xl sm:rounded-2xl p-5 shadow-2xl space-y-4">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-orange-50 dark:bg-orange-500/15 border border-orange-200 dark:border-orange-500/30 flex items-center justify-center text-orange-600 dark:text-orange-400 shrink-0">
            <span className="material-symbols-outlined text-[22px]">
              android
            </span>
          </div>
          <div>
            <h3
              id="pwa-install-guide-title"
              className="font-display text-base font-bold text-slate-900 dark:text-slate-100"
            >
              {isIOS ? 'Install on iPhone / iPad' : 'Install Android App'}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Launch full-screen with offline vault access
            </p>
          </div>
        </div>
        <button
          type="button"
          aria-label="Close install guide"
          onClick={onClose}
          className="w-9 h-9 rounded-full flex items-center justify-center text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          <span className="material-symbols-outlined">close</span>
        </button>
      </div>

      {isIOS ? (
        <ol className="text-xs text-slate-700 dark:text-slate-200 space-y-2 bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-xl p-3.5 list-decimal list-inside">
          <li>
            Tap the <strong>Share</strong> icon in Safari&apos;s toolbar.
          </li>
          <li>
            Scroll down and tap <strong>Add to Home Screen</strong>.
          </li>
          <li>
            Tap <strong>Add</strong> to install on your device.
          </li>
        </ol>
      ) : (
        <ol className="text-xs text-slate-700 dark:text-slate-200 space-y-2 bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-xl p-3.5 list-decimal list-inside">
          <li>
            Open the published app link in <strong>Google Chrome</strong> on
            your Android phone.
          </li>
          <li>
            Tap the <strong>⋮ Menu</strong> in the top-right corner of Chrome.
          </li>
          <li>
            Tap <strong>Install app</strong> (or <strong>Add to Home screen</strong>) to install it like a native Android app.
          </li>
        </ol>
      )}

      <button
        type="button"
        onClick={onClose}
        className="w-full min-h-[44px] rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-sm font-semibold transition-colors"
      >
        Got it
      </button>
    </div>
  </div>
);
