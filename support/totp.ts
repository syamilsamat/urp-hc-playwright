/**
 * Generates a TOTP code from a base32 secret using the WebCrypto API.
 * Compatible with Google Authenticator, Microsoft Authenticator, FreeOTP, etc.
 *
 * HOW TO USE:
 *   1. On the portal's 2FA setup page, look for the text secret shown below the QR code
 *      (a string of uppercase letters and numbers like "JBSWY3DPEHPK3PXP...").
 *   2. Add it to .env:  CRED_<ROLE>_OTP=<base32secret>
 *      e.g. CRED_MOHST_ADMIN_OTP=JBSWY3DPEHPK3PXPABCDEF234567
 *   3. That's it — handleOptionalTotp() in fixtures/loginAs.ts picks it up automatically
 *      and fills the OTP field whenever the authenticator screen appears after login.
 */

const BASE32_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

function base32Decode(encoded: string): Uint8Array {
  const cleaned = encoded.toUpperCase().replace(/=+$/, '');
  let bits = 0;
  let value = 0;
  let index = 0;
  const output = new Uint8Array(Math.floor((cleaned.length * 5) / 8));

  for (const char of cleaned) {
    value = (value << 5) | BASE32_CHARS.indexOf(char);
    bits += 5;
    if (bits >= 8) {
      output[index++] = (value >>> (bits - 8)) & 0xff;
      bits -= 8;
    }
  }
  return output;
}

async function hmacSha1(key: Uint8Array, data: Uint8Array): Promise<Uint8Array> {
  const cryptoKey = await crypto.subtle.importKey(
    'raw', key.buffer as ArrayBuffer, { name: 'HMAC', hash: 'SHA-1' }, false, ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', cryptoKey, data.buffer as ArrayBuffer);
  return new Uint8Array(sig);
}

export async function generateTotp(secret: string, digits = 6, period = 30): Promise<string> {
  const key = base32Decode(secret);
  const counter = Math.floor(Date.now() / 1000 / period);
  const data = new Uint8Array(8);
  let tmp = counter;
  for (let i = 7; i >= 0; i--) {
    data[i] = tmp & 0xff;
    tmp = tmp >>> 8;
  }
  const hmac = await hmacSha1(key, data);
  const offset = hmac[hmac.length - 1] & 0x0f;
  const code =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);
  return (code % Math.pow(10, digits)).toString().padStart(digits, '0');
}
