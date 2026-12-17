import { BOOKS } from '../content/scripture.js';

export function validRef(r) {
  const m = r.trim().match(/^((?:[1-3]\s?)?[A-Za-z][A-Za-z ]*?)\s+(\d{1,3})(?::(\d{1,3})(?:\s?[–-]\s?(\d{1,3}))?)?$/);
  if (!m) return false;
  const b = m[1]
    .replace(/^([1-3])\s?/, '$1 ')
    .toLowerCase()
    .trim();
  return BOOKS.includes(b);
}
export const pwOk = (p) => p.length >= 8 && /[A-Z]/.test(p) && /[a-z]/.test(p) && /\d/.test(p);
