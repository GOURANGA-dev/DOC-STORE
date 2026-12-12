import {
  DocumentCategory,
  VaultDocument,
  VaultNotification,
} from '../types';

export const CATEGORY_DEFINITIONS: Array<{
  category: DocumentCategory;
  icon: string;
  showOnDashboard?: boolean;
}> = [
  { category: 'Aadhaar Card', icon: 'badge', showOnDashboard: true },
  { category: 'PAN Card', icon: 'credit_card', showOnDashboard: true },
  { category: 'Passport', icon: 'flight_takeoff', showOnDashboard: true },
  { category: 'Driving Licence', icon: 'directions_car', showOnDashboard: true },
  { category: 'Voter ID', icon: 'how_to_vote', showOnDashboard: true },
  { category: 'Ration Card', icon: 'receipt_long', showOnDashboard: false },
  { category: 'Birth Certificate', icon: 'child_care', showOnDashboard: false },
  { category: 'Educational Certificates', icon: 'school', showOnDashboard: true },
  { category: 'Bank Documents', icon: 'account_balance', showOnDashboard: true },
  { category: 'More', icon: 'apps', showOnDashboard: true },
];

export const CATEGORY_ICON_MAP: Record<DocumentCategory, string> = {
  'Aadhaar Card': 'badge',
  'PAN Card': 'credit_card',
  Passport: 'flight_takeoff',
  'Driving Licence': 'directions_car',
  'Voter ID': 'how_to_vote',
  'Ration Card': 'receipt_long',
  'Birth Certificate': 'child_care',
  'Educational Certificates': 'school',
  'Bank Documents': 'account_balance',
  More: 'apps',
};

// All mock/sample documents removed per user request: "sample gulo bad dau"
export const INITIAL_DOCUMENTS: VaultDocument[] = [];

export const INITIAL_NOTIFICATIONS: VaultNotification[] = [
  {
    id: 'notif-1',
    title: 'Cloud Vault Ready',
    detail: 'Encrypted document storage initialized with Google Firebase Firestore.',
    time: 'Just now',
    read: false,
  },
];
