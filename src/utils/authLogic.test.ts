import test from 'node:test';
import assert from 'node:assert/strict';
import {
  findRegisteredAccountByMobile,
  hashPasswordSync,
  normalizeMobile,
  validateRegistrationInput,
  verifyAccountCredentials,
} from './authLogic';

test('normalizeMobile strips country codes and non-digits to 10 digits', () => {
  assert.equal(normalizeMobile('+91 98765-43210'), '9876543210');
  assert.equal(normalizeMobile('9876543210'), '9876543210');
});

test('validateRegistrationInput enforces name, mobile, OTP verification, and password', () => {
  const missingOtp = validateRegistrationInput({
    name: 'Ananya Roy',
    mobile: '9876543210',
    otp: '111',
    expectedOtp: '654321',
    otpVerified: false,
    password: 'password123',
    existingAccounts: [],
  });
  assert.equal(missingOtp.valid, false);

  const wrongOtp = validateRegistrationInput({
    name: 'Ananya Roy',
    mobile: '9876543210',
    otp: '000000',
    expectedOtp: '654321',
    otpVerified: false,
    password: 'password123',
    existingAccounts: [],
  });
  assert.equal(wrongOtp.valid, false);

  const ok = validateRegistrationInput({
    name: 'Ananya Roy',
    mobile: '9876543210',
    otp: '654321',
    expectedOtp: '654321',
    otpVerified: true,
    password: 'password123',
    existingAccounts: [],
  });
  assert.equal(ok.valid, true);
});

test('verifyAccountCredentials validates hashed password and finds registered user', () => {
  const hash = hashPasswordSync('secret99');
  const accounts = [
    {
      name: 'Rohan Sen',
      mobile: '9123456789',
      passwordHash: hash,
      createdAt: '2026-12-12T00:00:00Z',
    },
  ];

  const badPass = verifyAccountCredentials(accounts, '9123456789', 'wrong');
  assert.equal(badPass.valid, false);

  const goodPass = verifyAccountCredentials(accounts, '+91 9123456789', 'secret99');
  assert.equal(goodPass.valid, true);
  if (goodPass.valid) {
    assert.equal(goodPass.account.name, 'Rohan Sen');
  }

  const found = findRegisteredAccountByMobile(accounts, '9123456789');
  assert.equal(found?.name, 'Rohan Sen');
});
