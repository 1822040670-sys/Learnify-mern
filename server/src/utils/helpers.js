// Tiện ích dùng chung (v12)
export const escapeRegex = s => String(s ?? '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export const pick = (obj, keys) => Object.fromEntries(keys.filter(k => obj && obj[k] !== undefined).map(k => [k, obj[k]]));
export const isId = v => /^[a-f\d]{24}$/i.test(String(v || ''));
export const httpError = (status, message) => Object.assign(new Error(message), { status });
// Chỉ cho phép link http/https (chặn javascript:, data: ...)
export const safeUrl = v => { const s = String(v || '').trim(); return /^https?:\/\/\S+$/i.test(s) ? s.slice(0, 500) : ''; };
