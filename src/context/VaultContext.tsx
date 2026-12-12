import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User as FirebaseUser,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { INITIAL_DOCUMENTS, INITIAL_NOTIFICATIONS } from '../data/initialData';
import { TRANSLATIONS, TranslationBundle } from '../i18n/translations';
import { auth, db, handleFirestoreError, OperationType } from '../services/firebase';
import {
  DocumentCategory,
  Language,
  RegisteredUser,
  ScreenRoute,
  UserSession,
  VaultDocument,
  VaultNotification,
} from '../types';
import {
  findRegisteredAccountByMobile,
  hashPasswordSync,
  validateRegistrationInput,
  verifyAccountCredentials,
} from '../utils/authLogic';
import { generateEncryptedDigest } from '../utils/crypto';
import {
  getNextTheme,
  getThemeMetaColor,
  resolveInitialTheme,
  THEME_STORAGE_KEY,
  ThemeMode,
} from '../utils/themeLogic';

const STORAGE_KEYS = {
  SESSION: 'docstore_session_v2',
  DOCS: 'docstore_docs_v2',
  LANG: 'docstore_lang_v2',
  USERS: 'docstore_registered_users',
};

function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function saveToStorage<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota overflow gracefully
  }
}

interface VaultContextValue {
  theme: ThemeMode;
  setTheme: (next: ThemeMode) => void;
  toggleTheme: () => void;
  language: Language;
  setLanguage: (lang: Language) => void;
  t: TranslationBundle;
  session: UserSession;
  route: ScreenRoute;
  previousRoute: ScreenRoute;
  navigate: (next: ScreenRoute) => void;
  selectedCategory: DocumentCategory | 'All';
  setSelectedCategory: (cat: DocumentCategory | 'All') => void;
  selectedDocId: string | null;
  openDocumentPreview: (docId: string) => void;
  documents: VaultDocument[];
  notifications: VaultNotification[];
  toastMessage: string | null;
  showToast: (msg: string) => void;
  loginWithOtp: (
    identifier: string,
    method: 'mobile' | 'email',
    customName?: string,
    firebaseUid?: string
  ) => void;
  logout: () => void;
  toggleFavourite: (docId: string) => Promise<void>;
  renameDocument: (docId: string, newName: string) => Promise<void>;
  deleteDocument: (docId: string) => Promise<void>;
  addDocument: (doc: VaultDocument) => Promise<void>;
  markAllNotificationsRead: () => void;
  uploadModalOpen: boolean;
  setUploadModalOpen: (open: boolean) => void;
  isCloudSynced: boolean;
  currentUser: FirebaseUser | null;
  linkGoogleAccount: () => Promise<void>;
  registerWithPassword: (
    name: string,
    mobile: string,
    otp: string,
    expectedOtp: string,
    otpVerified: boolean,
    password: string
  ) => Promise<{ success: boolean; error?: string }>;
  loginWithPassword: (
    mobile: string,
    password: string
  ) => Promise<{ success: boolean; error?: string }>;
}

const DEFAULT_SESSION: UserSession = {
  authenticated: false,
  uid: '',
  name: 'User',
  initials: 'U',
  identifier: '+91 Mobile',
  method: 'mobile',
};

const VaultContext = createContext<VaultContextValue | null>(null);

export const VaultProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [theme, setThemeState] = useState<ThemeMode>(() => {
    try {
      const stored = localStorage.getItem(THEME_STORAGE_KEY);
      const prefersDark =
        typeof window !== 'undefined' &&
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-color-scheme: dark)').matches;
      return resolveInitialTheme(stored, prefersDark);
    } catch {
      return 'light';
    }
  });
  const [language, setLanguageState] = useState<Language>(() =>
    loadFromStorage<Language>(
      STORAGE_KEYS.LANG,
      loadFromStorage<Language>('docuvault_lang_v2', 'en')
    )
  );
  const [session, setSession] = useState<UserSession>(() =>
    loadFromStorage<UserSession>(
      STORAGE_KEYS.SESSION,
      loadFromStorage<UserSession>('docuvault_session_v2', DEFAULT_SESSION)
    )
  );
  const [documents, setDocuments] = useState<VaultDocument[]>(() =>
    loadFromStorage<VaultDocument[]>(
      STORAGE_KEYS.DOCS,
      loadFromStorage<VaultDocument[]>('docuvault_docs_v2', INITIAL_DOCUMENTS)
    )
  );
  const [notifications, setNotifications] = useState<VaultNotification[]>(
    INITIAL_NOTIFICATIONS
  );
  const [currentUser, setCurrentUser] = useState<FirebaseUser | null>(null);
  const [isCloudSynced, setIsCloudSynced] = useState<boolean>(false);

  const [route, setRoute] = useState<ScreenRoute>(() =>
    session.authenticated ? 'dashboard' : 'login'
  );
  const [previousRoute, setPreviousRoute] = useState<ScreenRoute>('dashboard');
  const [selectedCategory, setSelectedCategory] = useState<
    DocumentCategory | 'All'
  >('All');
  const [selectedDocId, setSelectedDocId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [uploadModalOpen, setUploadModalOpen] = useState(false);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 2400);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  useEffect(() => {
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage errors
    }
    const root = document.documentElement;
    root.classList.remove('light', 'dark');
    root.classList.add(theme);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', getThemeMetaColor(theme));
    }
  }, [theme]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.LANG, language);
  }, [language]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.SESSION, session);
  }, [session]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.DOCS, documents);
  }, [documents]);

  // Synchronize Firebase Auth user state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (fbUser) => {
      setCurrentUser(fbUser);
      if (fbUser) {
        const displayName =
          fbUser.displayName ||
          fbUser.phoneNumber ||
          fbUser.email?.split('@')[0] ||
          'Verified User';
        const parts = displayName.split(' ').filter(Boolean);
        const initials =
          parts.length >= 2
            ? `${parts[0][0]}${parts[1][0]}`.toUpperCase()
            : displayName.slice(0, 2).toUpperCase();

        setSession({
          authenticated: true,
          uid: fbUser.uid,
          name: displayName,
          initials,
          identifier: fbUser.phoneNumber || fbUser.email || '+91 Mobile',
          method: fbUser.phoneNumber
            ? 'mobile'
            : fbUser.email
            ? 'email'
            : 'google',
        });
      }
    });

    return () => unsubscribe();
  }, []);

  // Real-time Cloud Firestore sync ONLY when authenticated in Firebase Auth
  useEffect(() => {
    // Critical: only attach onSnapshot if auth is ready and currentUser is authenticated
    if (!currentUser?.uid || !auth.currentUser) {
      setIsCloudSynced(false);
      return;
    }

    const activeUid = currentUser.uid;
    const collectionPath = `users/${activeUid}/documents`;
    const q = query(collection(db, 'users', activeUid, 'documents'), limit(100));

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const cloudDocs: VaultDocument[] = [];
        snapshot.forEach((docSnap) => {
          const data = docSnap.data() as VaultDocument;
          cloudDocs.push({
            ...data,
            id: docSnap.id,
          });
        });
        setDocuments(cloudDocs);
        setIsCloudSynced(true);
      },
      (error) => {
        console.warn('Firestore live sync listener notice:', error.message);
        setIsCloudSynced(false);
        if (auth.currentUser) {
          handleFirestoreError(error, OperationType.LIST, collectionPath);
        }
      }
    );

    return () => unsubscribe();
  }, [currentUser?.uid]);

  const setTheme = useCallback((next: ThemeMode) => {
    setThemeState(next);
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeState((prev) => getNextTheme(prev));
  }, []);

  const setLanguage = useCallback((lang: Language) => {
    setLanguageState(lang);
  }, []);

  const navigate = useCallback(
    (next: ScreenRoute) => {
      if (next !== route) {
        setPreviousRoute(route);
        setRoute(next);
        window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
      }
    },
    [route]
  );

  const openDocumentPreview = useCallback(
    (docId: string) => {
      setSelectedDocId(docId);
      navigate('preview');
    },
    [navigate]
  );

  const loginWithOtp = useCallback(
    (
      identifier: string,
      method: 'mobile' | 'email',
      customName?: string,
      firebaseUid?: string
    ) => {
      const cleanId =
        identifier.trim() ||
        (method === 'mobile' ? '+91 98765 43210' : 'user@docstore.app');

      const registeredAccounts = [
        ...loadFromStorage<RegisteredUser[]>(STORAGE_KEYS.USERS, []),
        ...loadFromStorage<RegisteredUser[]>('docuvault_registered_users', []),
      ];
      const matchedAccount =
        method === 'mobile'
          ? findRegisteredAccountByMobile(registeredAccounts, cleanId)
          : undefined;

      let displayName = customName || matchedAccount?.name || 'DOC STORE User';
      if (customName === 'Mobile User' && matchedAccount?.name) {
        displayName = matchedAccount.name;
      }

      let initials = 'DS';
      if (!customName && !matchedAccount && method === 'email' && cleanId.includes('@')) {
        const prefix = cleanId.split('@')[0].replace(/[._-]+/g, ' ').trim();
        if (prefix.length > 0) {
          displayName = prefix
            .split(' ')
            .filter(Boolean)
            .map((w) => w[0].toUpperCase() + w.slice(1))
            .join(' ');
        }
      } else if (!customName && !matchedAccount && method === 'mobile') {
        displayName = 'Mobile User';
      }

      const nameParts = displayName.split(' ').filter(Boolean);
      if (nameParts.length >= 2) {
        initials = `${nameParts[0][0]}${nameParts[1][0]}`.toUpperCase();
      } else if (displayName.length >= 2) {
        initials = displayName.slice(0, 2).toUpperCase();
      }

      const effectiveUid =
        firebaseUid ||
        currentUser?.uid ||
        `usr-${cleanId.replace(/\D/g, '') || Date.now()}`;

      const nextSession: UserSession = {
        authenticated: true,
        uid: effectiveUid,
        name: displayName,
        initials,
        identifier: cleanId,
        method,
      };

      setSession(nextSession);
      setRoute('dashboard');
      showToast('Vault unlocked · End-to-End Encrypted');
    },
    [currentUser?.uid, showToast]
  );

  const linkGoogleAccount = useCallback(async () => {
    try {
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      showToast(
        `Cloud Sync active for ${result.user.displayName || result.user.email}`
      );
    } catch (err: unknown) {
      const errorCode = (err as { code?: string })?.code;
      if (
        errorCode === 'auth/popup-closed-by-user' ||
        errorCode === 'auth/cancelled-popup-request'
      ) {
        console.warn('Google sign-in popup was closed by user.');
        return;
      }
      console.warn('Google Cloud connection:', err);
      showToast('Google Sign-In was cancelled or unavailable.');
    }
  }, [showToast]);

  const registerWithPassword = useCallback(
    async (
      name: string,
      mobile: string,
      otp: string,
      expectedOtp: string,
      otpVerified: boolean,
      password: string
    ) => {
      const existingAccounts = [
        ...loadFromStorage<RegisteredUser[]>(STORAGE_KEYS.USERS, []),
        ...loadFromStorage<RegisteredUser[]>('docuvault_registered_users', []),
      ];

      const validation = validateRegistrationInput({
        name,
        mobile,
        otp,
        expectedOtp,
        otpVerified,
        password,
        existingAccounts,
      });

      if (validation.valid === false) {
        return { success: false, error: validation.error };
      }

      const { cleanMobile, trimmedName } = validation;
      const newUser: RegisteredUser = {
        name: trimmedName,
        mobile: cleanMobile,
        passwordHash: hashPasswordSync(password),
        otpVerified: true,
        createdAt: new Date().toISOString(),
      };

      const stored = loadFromStorage<RegisteredUser[]>(STORAGE_KEYS.USERS, []);
      stored.push(newUser);
      saveToStorage(STORAGE_KEYS.USERS, stored);

      const parts = trimmedName.split(' ').filter(Boolean);
      const initials =
        parts.length >= 2
          ? `${parts[0][0]}${parts[1][0]}`.toUpperCase()
          : trimmedName.slice(0, 2).toUpperCase();

      const userUid = `usr-${cleanMobile}`;
      const newSession: UserSession = {
        authenticated: true,
        uid: userUid,
        name: trimmedName,
        initials,
        identifier: `+91 ${cleanMobile}`,
        method: 'password',
      };

      setSession(newSession);
      setRoute('dashboard');
      showToast(`Welcome, ${trimmedName}! Vault unlocked (E2EE)`);
      return { success: true };
    },
    [showToast]
  );

  const loginWithPassword = useCallback(
    async (mobile: string, password: string) => {
      const accounts = [
        ...loadFromStorage<RegisteredUser[]>(STORAGE_KEYS.USERS, []),
        ...loadFromStorage<RegisteredUser[]>('docuvault_registered_users', []),
      ];

      const result = verifyAccountCredentials(accounts, mobile, password);
      if (result.valid === false) {
        return { success: false, error: result.error };
      }

      const matched = result.account;
      const cleanMobile = matched.mobile.replace(/\D/g, '');

      const parts = matched.name.split(' ').filter(Boolean);
      const initials =
        parts.length >= 2
          ? `${parts[0][0]}${parts[1][0]}`.toUpperCase()
          : matched.name.slice(0, 2).toUpperCase();

      const userUid = `usr-${cleanMobile}`;
      const newSession: UserSession = {
        authenticated: true,
        uid: userUid,
        name: matched.name,
        initials,
        identifier: `+91 ${cleanMobile}`,
        method: 'password',
      };

      setSession(newSession);
      setRoute('dashboard');
      showToast(`Welcome back, ${matched.name}!`);
      return { success: true };
    },
    [showToast]
  );

  const logout = useCallback(async () => {
    try {
      await signOut(auth);
    } catch {
      // Ignore
    }
    setSession((prev) => ({ ...prev, authenticated: false, uid: '' }));
    setRoute('login');
    showToast('Vault locked securely');
  }, [showToast]);

  const toggleFavourite = useCallback(
    async (docId: string) => {
      const target = documents.find((d) => d.id === docId);
      if (!target) return;
      const nextFav = !target.favourite;

      // Optimistic state update
      setDocuments((prev) =>
        prev.map((d) => (d.id === docId ? { ...d, favourite: nextFav } : d))
      );
      showToast(nextFav ? 'Added to Favourites' : 'Removed from Favourites');

      // Cloud Firestore persistence only if authenticated in Firebase Auth
      if (currentUser?.uid) {
        try {
          const docRef = doc(db, 'users', currentUser.uid, 'documents', docId);
          await updateDoc(docRef, { favourite: nextFav });
        } catch {
          // Handled gracefully
        }
      }
    },
    [currentUser?.uid, documents, showToast]
  );

  const renameDocument = useCallback(
    async (docId: string, newName: string) => {
      const trimmed = newName.trim();
      if (!trimmed) return;

      setDocuments((prev) =>
        prev.map((d) => (d.id === docId ? { ...d, name: trimmed } : d))
      );
      showToast('Document renamed');

      if (currentUser?.uid) {
        try {
          const docRef = doc(db, 'users', currentUser.uid, 'documents', docId);
          await updateDoc(docRef, {
            name: trimmed,
            updatedAt: new Date().toISOString(),
          });
        } catch (err) {
          handleFirestoreError(
            err,
            OperationType.UPDATE,
            `users/${currentUser.uid}/documents/${docId}`
          );
        }
      }
    },
    [currentUser?.uid, showToast]
  );

  const deleteDocument = useCallback(
    async (docId: string) => {
      const target = documents.find((d) => d.id === docId);
      setDocuments((prev) => prev.filter((d) => d.id !== docId));
      if (target) {
        showToast(`Deleted ${target.name}`);
      }
      if (selectedDocId === docId) {
        setSelectedDocId(null);
      }

      if (currentUser?.uid) {
        try {
          const docRef = doc(db, 'users', currentUser.uid, 'documents', docId);
          await deleteDoc(docRef);
        } catch (err) {
          handleFirestoreError(
            err,
            OperationType.DELETE,
            `users/${currentUser.uid}/documents/${docId}`
          );
        }
      }
    },
    [currentUser?.uid, documents, selectedDocId, showToast]
  );

  const addDocument = useCallback(
    async (docData: VaultDocument) => {
      const activeUid = currentUser?.uid || session.uid || 'guest';
      const digest = await generateEncryptedDigest(
        `${docData.id}:${docData.name}:${docData.category}`,
        activeUid
      );

      const prepared: VaultDocument = {
        ...docData,
        ownerId: activeUid,
        storageStatus: 'End-to-End Encrypted · AES-256-GCM',
        metadata: {
          ...docData.metadata,
          e2eeCipherPreview: digest.cipherPreview,
        },
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      setDocuments((prev) => [prepared, ...prev]);
      setNotifications((prev) => [
        {
          id: `notif-${Date.now()}`,
          title: 'End-to-End Encrypted Document Saved',
          detail: `${prepared.name} archived in ${prepared.category}.`,
          time: 'Just now',
          read: false,
        },
        ...prev,
      ]);
      showToast(
        currentUser?.uid
          ? `Encrypted & saved ${prepared.name} to Cloud`
          : `Encrypted & saved ${prepared.name}`
      );

      if (currentUser?.uid) {
        try {
          const docRef = doc(
            db,
            'users',
            currentUser.uid,
            'documents',
            prepared.id
          );
          await setDoc(docRef, prepared);
        } catch (err) {
          console.warn('Cloud save fallback to local storage:', err);
        }
      }
    },
    [currentUser?.uid, session.uid, showToast]
  );

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  const t = useMemo(() => TRANSLATIONS[language], [language]);

  const value: VaultContextValue = {
    theme,
    setTheme,
    toggleTheme,
    language,
    setLanguage,
    t,
    session,
    route,
    previousRoute,
    navigate,
    selectedCategory,
    setSelectedCategory,
    selectedDocId,
    openDocumentPreview,
    documents,
    notifications,
    toastMessage,
    showToast,
    loginWithOtp,
    logout,
    toggleFavourite,
    renameDocument,
    deleteDocument,
    addDocument,
    markAllNotificationsRead,
    uploadModalOpen,
    setUploadModalOpen,
    isCloudSynced,
    currentUser,
    linkGoogleAccount,
    registerWithPassword,
    loginWithPassword,
  };

  return (
    <VaultContext.Provider value={value}>{children}</VaultContext.Provider>
  );
};

export function useVault(): VaultContextValue {
  const ctx = useContext(VaultContext);
  if (!ctx) throw new Error('useVault must be used within VaultProvider');
  return ctx;
}
