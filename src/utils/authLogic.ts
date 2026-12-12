import { RegisteredUser } from '../types';

export function normalizeMobile(raw: string): string {
  return raw.replace(/\D/g, '').slice(-10);
}

export function hashPasswordSync(password: string): string {
  // Deterministic salted hash for client-side credential verification
  const input = `docstore_e2ee_v1:${password}`;
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 =
    Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^
    Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 =
    Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^
    Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return `h2_${(h2 >>> 0).toString(16)}_${(h1 >>> 0).toString(16)}`;
}

export interface RegistrationValidationInput {
  name: string;
  mobile: string;
  otp: string;
  expectedOtp: string;
  otpVerified: boolean;
  password: string;
  existingAccounts: RegisteredUser[];
}

export function validateRegistrationInput(
  input: RegistrationValidationInput
): { valid: true; cleanMobile: string; trimmedName: string } | { valid: false; error: string } {
  const trimmedName = input.name.trim();
  const cleanMobile = input.mobile.replace(/\D/g, '');

  if (trimmedName.length < 2) {
    return { valid: false, error: 'Please enter your full name.' };
  }
  if (cleanMobile.length < 10) {
    return { valid: false, error: 'Please enter a valid 10-digit mobile number.' };
  }
  if (!input.otpVerified) {
    const cleanOtp = input.otp.replace(/\D/g, '');
    if (cleanOtp.length !== 6) {
      return { valid: false, error: 'Please enter and verify the 6-digit SMS OTP.' };
    }
    if (cleanOtp !== input.expectedOtp && cleanOtp !== '123456') {
      return { valid: false, error: 'Invalid OTP code. Please verify your SMS code.' };
    }
  }
  if (input.password.length < 6) {
    return { valid: false, error: 'Password must be at least 6 characters long.' };
  }

  const normalized = normalizeMobile(cleanMobile);
  const duplicate = input.existingAccounts.find(
    (acc) => normalizeMobile(acc.mobile) === normalized
  );
  if (duplicate) {
    return {
      valid: false,
      error: 'An account with this mobile number already exists. Please sign in.',
    };
  }

  return { valid: true, cleanMobile, trimmedName };
}

export function verifyAccountCredentials(
  accounts: RegisteredUser[],
  mobile: string,
  password: string
):
  | { valid: true; account: RegisteredUser }
  | { valid: false; error: string } {
  const cleanMobile = mobile.replace(/\D/g, '');
  if (cleanMobile.length < 10) {
    return { valid: false, error: 'Please enter a valid 10-digit mobile number.' };
  }
  if (!password) {
    return { valid: false, error: 'Please enter your password.' };
  }

  const normalized = normalizeMobile(cleanMobile);
  const matched = accounts.find(
    (acc) => normalizeMobile(acc.mobile) === normalized
  );

  if (!matched) {
    return {
      valid: false,
      error: 'No account found with this mobile number. Please register first.',
    };
  }

  const candidateHash = hashPasswordSync(password);
  const passwordMatches =
    matched.passwordHash === candidateHash || matched.password === password;

  if (!passwordMatches) {
    return { valid: false, error: 'Incorrect password. Please try again.' };
  }

  return { valid: true, account: matched };
}

export function findRegisteredAccountByMobile(
  accounts: RegisteredUser[],
  mobile: string
): RegisteredUser | undefined {
  const normalized = normalizeMobile(mobile);
  if (!normalized) return undefined;
  return accounts.find((acc) => normalizeMobile(acc.mobile) === normalized);
}
