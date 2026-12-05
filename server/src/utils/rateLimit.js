// Giới hạn tần suất request theo IP, bộ nhớ trong tiến trình (không cần thư viện ngoài).
// Dùng cho đăng nhập/đăng ký để chặn dò mật khẩu. Khi chạy nhiều instance hãy thay bằng Redis.
export function rateLimit({ windowMs = 15 * 60 * 1000, max = 20, message = 'Bạn thao tác quá nhanh, vui lòng thử lại sau ít phút.', keyFn } = {}) {
  const hits = new Map();
  setInterval(() => { const now = Date.now(); for (const [k, v] of hits) if (v.reset <= now) hits.delete(k); }, Math.min(windowMs, 60000)).unref();
  return (req, res, next) => {
    const key = keyFn ? keyFn(req) : req.ip;
    const now = Date.now();
    let h = hits.get(key);
    if (!h || h.reset <= now) { h = { count: 0, reset: now + windowMs }; hits.set(key, h); }
    h.count += 1;
    res.setHeader('RateLimit-Limit', max);
    res.setHeader('RateLimit-Remaining', Math.max(0, max - h.count));
    if (h.count > max) {
      res.setHeader('Retry-After', Math.ceil((h.reset - now) / 1000));
      return res.status(429).json({ message });
    }
    next();
  };
}
