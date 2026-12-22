// Finds credential-shaped strings. Reports the kind only, never the value.
const RULES = [
  ['Google API key', /AIza[0-9A-Za-z_-]{30,}/],
  ['Vercel Blob token', /vercel_blob_rw_[A-Za-z0-9]+_[A-Za-z0-9]+/],
  ['LLM provider key', /\b(?:sk-(?:ant-|proj-|or-)?[A-Za-z0-9_-]{24,}|gsk_[A-Za-z0-9]{30,})/],
  ['GitHub token', /\bgh[pousr]_[A-Za-z0-9]{30,}/],
  ['AWS access key', /\bAKIA[0-9A-Z]{16}\b/],
  // A header with real key material after it; documentation shows the header alone.
  ['Private key', /-----BEGIN [A-Z ]*PRIVATE KEY-----(?:\\n|\s)*[A-Za-z0-9+/=]{40,}/],
  ['Signed JWT', /\beyJ[\w-]{20,}\.eyJ[\w-]{20,}/],
];

export function scanText(text) {
  return RULES.filter(([, pattern]) => pattern.test(text)).map(([kind]) => kind);
}
