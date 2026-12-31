import { GOOGLE_SHEETS_BASE_URL } from '../constants';

/**
 * Custom error class carrying Google API status and classification flags
 * so hooks can gracefully handle expired tokens (401), permissions (403),
 * quota limits (429), and network failures.
 */
export class GoogleApiError extends Error {
  constructor(message, { status = 0, code = '', details = null, isNetworkError = false } = {}) {
    super(message);
    this.name = 'GoogleApiError';
    this.status = status;
    this.code = code;
    this.details = details;
    this.isNetworkError = isNetworkError;
    this.isAuthError = status === 401;
    this.isPermissionError = status === 403;
    this.isNotFoundError = status === 404;
    this.isQuotaError = status === 429;
  }
}

/**
 * Flexible API client for Google Sheets REST API.
 * Preserves the direct Bearer-token architecture from the reference implementation.
 * @param {string} endpoint - The API endpoint (relative to base URL, or empty string for POST create, or full URL)
 * @param {Object} options - Fetch options (method, headers, body, accessToken, etc.)
 * @returns {Promise<any>} - The JSON response
 */
export const request = async (endpoint, options = {}) => {
  const { accessToken, ...fetchOptions } = options;

  let url;
  if (!endpoint) {
    url = GOOGLE_SHEETS_BASE_URL;
  } else if (endpoint.startsWith('http')) {
    url = endpoint;
  } else {
    url = `${GOOGLE_SHEETS_BASE_URL}/${endpoint}`;
  }

  const headers = {
    'Content-Type': 'application/json',
    ...fetchOptions.headers,
  };

  if (accessToken) {
    headers['Authorization'] = `Bearer ${accessToken}`;
  }

  let response;
  try {
    response = await fetch(url, {
      ...fetchOptions,
      headers,
    });
  } catch (err) {
    throw new GoogleApiError(
      'Network error: Unable to reach Google Sheets API. Please check your internet connection.',
      { isNetworkError: true, details: err.message }
    );
  }

  const rawText = await response.text();
  let data = {};
  if (rawText) {
    try {
      data = JSON.parse(rawText);
    } catch {
      if (!response.ok) {
        throw new GoogleApiError(
          response.status === 404
            ? 'Invalid Spreadsheet ID or spreadsheet not found.'
            : `Google Sheets API error (${response.status}): ${response.statusText}`,
          { status: response.status }
        );
      }
      throw new GoogleApiError('Unexpected non-JSON response from Google Sheets API.', {
        status: response.status,
      });
    }
  }

  if (!response.ok) {
    const apiMessage = data?.error?.message || response.statusText || 'API request failed';
    const apiStatus = data?.error?.status || '';

    let friendlyMessage = apiMessage;
    if (response.status === 401) {
      friendlyMessage = 'Access token expired or invalid. Re-authenticating...';
    } else if (response.status === 403) {
      friendlyMessage =
        'Permission denied. Make sure you shared the spreadsheet with your Service Account email as an Editor.';
    } else if (response.status === 404) {
      friendlyMessage =
        'Spreadsheet or worksheet not found. Please verify the Spreadsheet ID or URL.';
    } else if (response.status === 429) {
      friendlyMessage =
        'Google Sheets API quota limit exceeded. Please wait a moment and try again.';
    }

    throw new GoogleApiError(friendlyMessage, {
      status: response.status,
      code: apiStatus,
      details: apiMessage,
    });
  }

  return data;
};
