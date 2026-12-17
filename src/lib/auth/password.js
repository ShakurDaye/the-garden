export const hashPw = (p) => {
  let h = 5381;
  for (const c of p) h = ((h * 33) ^ c.charCodeAt(0)) >>> 0;
  return 'sim$' + h.toString(36);
}; // demo only — not secure
