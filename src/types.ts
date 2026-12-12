export type Language = 'en' | 'hi' | 'bn';

export type ScreenRoute =
  | 'login'
  | 'dashboard'
  | 'categories'
  | 'preview'
  | 'scanner';

export type DocumentCategory =
  | 'Aadhaar Card'
  | 'PAN Card'
  | 'Passport'
  | 'Driving Licence'
  | 'Voter ID'
  | 'Ration Card'
  | 'Birth Certificate'
  | 'Educational Certificates'
  | 'Bank Documents'
  | 'More';

export type PreviewVariant =
  | 'aadhaar'
  | 'pan'
  | 'passport'
  | 'driving'
  | 'voter'
  | 'bank'
  | 'education'
  | 'scanned'
  | 'uploaded';

export interface VaultDocument {
  id: string;
  ownerId?: string;
  name: string;
  category: DocumentCategory;
  icon: string;
  fileType: 'PDF' | 'JPG' | 'PNG';
  sizeBytes: number;
  sizeLabel: string;
  uploadDate: string;
  favourite: boolean;
  storageStatus: string;
  previewVariant: PreviewVariant;
  pages?: string[];
  dataUrl?: string;
  metadata?: {
    holderName?: string;
    docNumber?: string;
    dob?: string;
    gender?: string;
    issuer?: string;
    validUntil?: string;
    scanSides?: 'single' | 'both';
    autoCropEnabled?: boolean;
    e2eeCipherPreview?: string;
  };
  createdAt?: string;
  updatedAt?: string;
}

export interface VaultNotification {
  id: string;
  title: string;
  detail: string;
  time: string;
  read: boolean;
}

export interface UserSession {
  authenticated: boolean;
  uid?: string;
  name: string;
  initials: string;
  identifier: string;
  method: 'mobile' | 'email' | 'google' | 'password';
}

export interface RegisteredUser {
  name: string;
  mobile: string;
  password?: string;
  passwordHash?: string;
  otpVerified?: boolean;
  createdAt: string;
}
