import { randomInt } from "node:crypto";

const otpStore = new Map<
  string,
  { otp: string; expiresAt: number }
>();

export function generateOtp(phone: string) {
  const otp = randomInt(100000, 1000000).toString();

  otpStore.set(phone, {
    otp,
    expiresAt: Date.now() + 5 * 60 * 1000,
  });

  return otp;
}

export function verifyOtp(phone: string, otp: string) {
  const record = otpStore.get(phone);

  if (!record) {
    return false;
  }

  if (Date.now() > record.expiresAt) {
    otpStore.delete(phone);
    return false;
  }

  if (record.otp !== otp) {
    return false;
  }

  otpStore.delete(phone);
  return true;
}