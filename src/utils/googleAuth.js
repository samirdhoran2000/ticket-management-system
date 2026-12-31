import * as jose from 'jose';
import { GOOGLE_AUTH_URL, GOOGLE_SHEETS_SCOPE } from '../constants';
import { signJwtRs256Fallback } from './rsaFallback';

/**
 * Validates that an uploaded JSON object contains required Google Service Account fields.
 * @param {Object} credentials
 * @returns {{ valid: boolean, error?: string }}
 */
export const validateServiceAccountCredentials = (credentials) => {
  if (!credentials || typeof credentials !== 'object') {
    return { valid: false, error: 'Credentials must be a valid JSON object.' };
  }
  if (!credentials.client_email || typeof credentials.client_email !== 'string') {
    return { valid: false, error: 'Missing "client_email" in service account JSON.' };
  }
  if (!credentials.private_key || typeof credentials.private_key !== 'string') {
    return { valid: false, error: 'Missing "private_key" in service account JSON.' };
  }
  if (!credentials.private_key.includes('BEGIN PRIVATE KEY')) {
    return { valid: false, error: 'Invalid PKCS#8 "private_key" format.' };
  }
  return { valid: true };
};

/**
 * Fetches an access token from Google using Service Account credentials.
 * Reuses the jose RS256 JWT assertion flow directly against oauth2.googleapis.com/token.
 * @param {Object} credentials - The Google Service Account JSON credentials
 * @returns {Promise<{ accessToken: string, expiresAt: number }>} - The access token and expiry timestamp (ms)
 */
export const getAccessTokenWithExpiry = async (credentials) => {
  const validation = validateServiceAccountCredentials(credentials);
  if (!validation.valid) {
    throw new Error(validation.error);
  }

  const { client_email, private_key } = credentials;
  const nowSeconds = Math.floor(Date.now() / 1000);

  // Normalize escaped newlines in private_key if pasted/serialized differently
  const normalizedPrivateKey = private_key.replace(/\\n/g, '\n');

  const jwtPayload = {
    iss: client_email,
    scope: GOOGLE_SHEETS_SCOPE,
    aud: GOOGLE_AUTH_URL,
    exp: nowSeconds + 3600,
    iat: nowSeconds,
  };

  let jwt;
  const hasWebCrypto = typeof globalThis.crypto?.subtle?.importKey === 'function';

  if (hasWebCrypto) {
    let signingKey;
    try {
      signingKey = await jose.importPKCS8(normalizedPrivateKey, 'RS256');
    } catch (err) {
      throw new Error(`Invalid private key: ${err.message}`);
    }

    jwt = await new jose.SignJWT(jwtPayload)
      .setProtectedHeader({ alg: 'RS256' })
      .sign(signingKey);
  } else {
    try {
      jwt = signJwtRs256Fallback(jwtPayload, normalizedPrivateKey);
    } catch (err) {
      throw new Error(`Invalid private key: ${err.message}`);
    }
  }

  let response;
  try {
    response = await fetch(GOOGLE_AUTH_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
        assertion: jwt,
      }),
    });
  } catch (err) {
    const netErr = new Error('Network error while contacting Google OAuth token endpoint.');
    netErr.isNetworkError = true;
    throw netErr;
  }

  let tokenData;
  try {
    tokenData = await response.json();
  } catch {
    throw new Error(`Authentication failed with status ${response.status}`);
  }

  if (!response.ok) {
    throw new Error(
      `Auth failed: ${tokenData.error_description || tokenData.error || response.statusText}`
    );
  }

  const expiresInMs = (tokenData.expires_in || 3600) * 1000;
  return {
    accessToken: tokenData.access_token,
    expiresAt: Date.now() + expiresInMs,
  };
};

/**
 * Backwards-compatible helper returning only the access token string.
 * @param {Object} credentials
 * @returns {Promise<string>}
 */
export const getAccessToken = async (credentials) => {
  const { accessToken } = await getAccessTokenWithExpiry(credentials);
  return accessToken;
};
