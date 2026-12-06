'use strict';
const multer = require('multer');
const crypto = require('crypto');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024, files: 1, fields: 4, fieldSize: 512 }
});
const attempts = new Map();
const WINDOW_MS = 60 * 60 * 1000;
const MAX_PER_WINDOW = 6;

function tokenMatches(req) {
  const expected = process.env.DIAGNOSTICS_UPLOAD_TOKEN || '';
  const supplied = String(req.get('authorization') || '').replace(/^Bearer\s+/i, '');
  if (!expected || !supplied) return false;
  const a = Buffer.from(expected);
  const b = Buffer.from(supplied);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
function limited(ip) {
  const now = Date.now();
  const entry = attempts.get(ip);
  if (!entry || now - entry.start > WINDOW_MS) {
    attempts.set(ip, { start: now, count: 1 });
    return false;
  }
  entry.count += 1;
  return entry.count > MAX_PER_WINDOW;
}
function requireToken(req, res, next) {
  if (!process.env.DIAGNOSTICS_UPLOAD_TOKEN) return res.status(503).json({ error: 'Wysyłka diagnostyki nie jest skonfigurowana.' });
  if (!tokenMatches(req)) return res.status(401).json({ error: 'Brak autoryzacji.' });
  next();
}
function rateLimit(req, res, next) {
  if (limited(String(req.ip || 'unknown'))) return res.status(429).json({ error: 'Limit wysyłek został osiągnięty. Spróbuj później.' });
  next();
}
function safeText(value, max = 80) {
  return String(value || '').replace(/[\r\n\x00-\x1f]/g, ' ').trim().slice(0, max);
}
function mountDiagnostics(app, notifications) {
  app.post('/api/diagnostics/report', requireToken, rateLimit, upload.single('report'), async (req, res) => {
    if (!req.file || req.file.mimetype !== 'application/json') return res.status(400).json({ error: 'Wymagany jest raport JSON.' });
    if (req.body.client !== 'MarkNetDiagnostics/1.0') return res.status(400).json({ error: 'Nieznany klient diagnostyczny.' });
    let report;
    try { report = JSON.parse(req.file.buffer.toString('utf8')); }
    catch { return res.status(400).json({ error: 'Raport JSON jest nieprawidłowy.' }); }
    const hostname = safeText(report.Hostname || req.body.hostname);
    if (!hostname || !report.GeneratedAt || !report.OS || !report.Assessment) return res.status(400).json({ error: 'Raport nie zawiera wymaganych sekcji.' });
    try {
      const messageId = await notifications.diagnosticReport({
        hostname,
        generatedAt: safeText(report.GeneratedAt, 64),
        overallScore: Number.isFinite(Number(report.Assessment.Overall)) ? Number(report.Assessment.Overall) : null,
        report: req.file.buffer
      });
      return res.status(202).json({ accepted: true, hostname, messageId });
    } catch (error) {
      console.error('Diagnostic report delivery failed:', String(error?.message || error).slice(0, 180));
      return res.status(502).json({ error: 'Nie udało się dostarczyć raportu do MarkNet.' });
    }
  });
}
module.exports = { mountDiagnostics };
