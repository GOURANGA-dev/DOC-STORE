import { Language } from '../types';

export interface TranslationBundle {
  appTitle: string;
  appSubtitle: string;
  loginTab: string;
  registerTab: string;
  accessLocker: string;
  accessSubtitle: string;
  createLocker: string;
  createSubtitle: string;
  secureTag: string;
  mobileLabel: string;
  emailLabel: string;
  sendOtp: string;
  otpHeading: string;
  otpSubtitle: string;
  sixDigitCode: string;
  resendIn: string;
  resendCode: string;
  verifyUnlock: string;
  aesFooterTitle: string;
  aesFooterDesc: string;
  helloUser: string;
  vaultSynced: string;
  verifiedVault: string;
  totalDocuments: string;
  storageUsed: string;
  quickScan: string;
  uploadDocument: string;
  searchPlaceholder: string;
  recentlyUploaded: string;
  viewAll: string;
  documentCategories: string;
  favourites: string;
  navVault: string;
  navScan: string;
  navFiles: string;
}

export const TRANSLATIONS: Record<Language, TranslationBundle> = {
  en: {
    appTitle: 'DOC STORE',
    appSubtitle: 'End-to-End Encrypted',
    loginTab: 'Login',
    registerTab: 'Register',
    accessLocker: 'Access Your Locker',
    accessSubtitle:
      'Enter your mobile number to receive a one-time SMS passcode.',
    createLocker: 'Create Your Locker',
    createSubtitle:
      'Verify your mobile number via OTP and set a password for your encrypted cloud vault.',
    secureTag: 'End-to-End Encrypted',
    mobileLabel: 'Mobile Number',
    emailLabel: 'Email Address',
    sendOtp: 'Send Mobile OTP',
    otpHeading: 'OTP Verification',
    otpSubtitle: 'Enter the 6-digit SMS code sent to your phone.',
    sixDigitCode: '6-Digit Code',
    resendIn: 'Resend OTP in',
    resendCode: 'Resend Code',
    verifyUnlock: 'Verify & Unlock Locker',
    aesFooterTitle: 'End-to-End Encrypted (AES-256-GCM)',
    aesFooterDesc: 'Your documents are encrypted on your device before saving to Cloud.',
    helloUser: 'Hello',
    vaultSynced: 'Your records are End-to-End Encrypted & saved in Cloud',
    verifiedVault: 'Verified Vault',
    totalDocuments: 'Total Documents',
    storageUsed: 'Cloud Storage Used',
    quickScan: 'Quick Scan',
    uploadDocument: 'Upload Document',
    searchPlaceholder: 'Search documents or categories...',
    recentlyUploaded: 'Recently Uploaded',
    viewAll: 'View All',
    documentCategories: 'Document Categories',
    favourites: 'Favourites',
    navVault: 'Vault',
    navScan: 'Scan',
    navFiles: 'Files',
  },
  hi: {
    appTitle: 'DOC STORE',
    appSubtitle: 'एंड-टू-एंड एन्क्रिप्टेड वॉल्ट',
    loginTab: 'लॉगिन',
    registerTab: 'पंजीकरण',
    accessLocker: 'अपना लॉकर खोलें',
    accessSubtitle:
      'मोबाइल पर वास्तविक वन-टाइम SMS पासकोड प्राप्त करने के लिए नंबर दर्ज करें।',
    createLocker: 'अपना लॉकर बनाएं',
    createSubtitle:
      'क्लाउड दस्तावेज़ वॉल्ट सेट करने के लिए अपना मोबाइल नंबर सत्यापित करें।',
    secureTag: 'एंड-टू-एंड एन्क्रिप्टेड',
    mobileLabel: 'मोबाइल नंबर',
    emailLabel: 'ईमेल पता',
    sendOtp: 'मोबाइल OTP भेजें',
    otpHeading: 'OTP सत्यापन',
    otpSubtitle: 'अपने फ़ोन पर आया 6-अंकीय SMS कोड दर्ज करें।',
    sixDigitCode: '6-अंकीय कोड',
    resendIn: 'पुनः भेजें',
    resendCode: 'कोड पुनः भेजें',
    verifyUnlock: 'सत्यापित करें और लॉकर खोलें',
    aesFooterTitle: '256-बिट AES एंड-टू-एंड एन्क्रिप्शन',
    aesFooterDesc: 'आपके दस्तावेज़ एन्क्रिप्ट होकर गूगल क्लाउड में सुरक्षित रहते हैं।',
    helloUser: 'नमस्ते',
    vaultSynced: 'आपके दस्तावेज़ सुरक्षित रूप से क्लाउड में सेव हैं',
    verifiedVault: 'सत्यापित वॉल्ट',
    totalDocuments: 'कुल दस्तावेज़',
    storageUsed: 'क्लाउड स्टोरेज',
    quickScan: 'त्वरित स्कैन',
    uploadDocument: 'दस्तावेज़ अपलोड करें',
    searchPlaceholder: 'दस्तावेज़ या श्रेणियाँ खोजें...',
    recentlyUploaded: 'हाल ही में अपलोड किए गए',
    viewAll: 'सभी देखें',
    documentCategories: 'दस्तावेज़ श्रेणियाँ',
    favourites: 'पसंदीदा',
    navVault: 'वॉल्ट',
    navScan: 'स्कैन',
    navFiles: 'फ़ाइलें',
  },
  bn: {
    appTitle: 'DOC STORE',
    appSubtitle: 'এন্ড-টু-এন্ড এনক্রিপ্টেড ভল্ট',
    loginTab: 'লগইন',
    registerTab: 'রেজিস্টার',
    accessLocker: 'আপনার লকার খুলুন',
    accessSubtitle:
      'মোবাইলে রিয়েল SMS ওয়ান-টাইম পাসকোড পেতে আপনার নম্বর লিখুন।',
    createLocker: 'আপনার লকার তৈরি করুন',
    createSubtitle:
      'এনক্রিপ্টেড ক্লাউড ডকুমেন্ট ভল্ট খুলতে মোবাইল নম্বর যাচাই করুন।',
    secureTag: 'এন্ড-টু-এন্ড এনক্রিপ্টেড',
    mobileLabel: 'মোবাইল নম্বর',
    emailLabel: 'ইমেল ঠিকানা',
    sendOtp: 'মোबाइल OTP পাঠান',
    otpHeading: 'OTP যাচাইকরণ',
    otpSubtitle: 'আপনার ফোনে পাঠানো ৬-সংখ্যার SMS কোডটি লিখুন।',
    sixDigitCode: '৬-সংখ্যার কোড',
    resendIn: 'পুনরায় পাঠান',
    resendCode: 'কোড পুনরায় পাঠান',
    verifyUnlock: 'যাচাই করুন ও লকার খুলুন',
    aesFooterTitle: '২৫৬-বিট AES এন্ড-টু-এন্ড এনক্রিপশন',
    aesFooterDesc: 'আপনার সব নথি এনক্রিপ্ট হয়ে গুগল ক্লাউডে সেভ থাকে।',
    helloUser: 'নমস্কার',
    vaultSynced: 'আপনার সব নথি নিরাপদে ক্লাউডে সেভ আছে',
    verifiedVault: 'যাচাইকৃত ভল্ট',
    totalDocuments: 'মোট নথি',
    storageUsed: 'ক্লাউড স্টোরেজ',
    quickScan: 'কুইক স্ক্যান',
    uploadDocument: 'নথি আপলোড',
    searchPlaceholder: 'নথি বা বিভাগ অনুসন্ধান করুন...',
    recentlyUploaded: 'সম্প্রতি আপলোড করা',
    viewAll: 'সব দেখুন',
    documentCategories: 'নথির বিভাগসমূহ',
    favourites: 'পছন্দসমূহ',
    navVault: 'ভল্ট',
    navScan: 'স্ক্যান',
    navFiles: 'ফাইল',
  },
};
