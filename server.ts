import 'dotenv/config';
import crypto from 'node:crypto';
import express, { type NextFunction, type Request, type Response } from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  createAppointmentState,
  createOrderState,
  deleteProductState,
  getAdminRecordsState,
  getCatalogState,
  saveSettingsState,
  seedCatalogState,
  toggleProductStockState,
  upsertProductState,
  updateAppointmentState,
  updateOrderStatusState,
} from './server/store';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.join(__dirname, 'dist');
const srcAssetsDir = path.join(__dirname, 'src', 'assets');

const COOKIE_NAME = 'toshal_admin_session';
const SESSION_TTL_MS = 24 * 60 * 60 * 1000;
const ADMIN_PASSCODE = process.env.ADMIN_PASSCODE || 'TOSHAL2026';
const SESSION_SECRET =
  process.env.SESSION_SECRET ||
  crypto.createHash('sha256').update(`${ADMIN_PASSCODE}:${__dirname}`).digest('hex');

const failedAttempts = new Map<string, { count: number; resetAt: number }>();
const MAX_ATTEMPTS = 8;
const ATTEMPT_WINDOW_MS = 5 * 60 * 1000;

function sha256(value: string): Buffer {
  return crypto.createHash('sha256').update(value).digest();
}

function parseCookies(header: string | undefined): Record<string, string> {
  if (!header) return {};
  const result: Record<string, string> = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = decodeURIComponent(part.slice(idx + 1).trim());
    result[key] = val;
  }
  return result;
}

function createSessionToken(): string {
  const payload = Buffer.from(
    JSON.stringify({ role: 'admin', exp: Date.now() + SESSION_TTL_MS }),
    'utf8',
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifySessionToken(token: string | undefined): boolean {
  if (!token) return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return false;
  }
  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      role?: string;
      exp?: number;
    };
    return decoded.role === 'admin' && typeof decoded.exp === 'number' && decoded.exp > Date.now();
  } catch {
    return false;
  }
}

function isAdminRequest(req: Request): boolean {
  const cookies = parseCookies(req.headers.cookie);
  return verifySessionToken(cookies[COOKIE_NAME]);
}

function requireAdmin(req: Request, res: Response, next: NextFunction) {
  if (!isAdminRequest(req)) {
    res.status(401).json({ error: 'Passcode authentication required.' });
    return;
  }
  next();
}

const app = express();
const port = Number(process.env.PORT) || 3000;
const host = process.env.HOST || '0.0.0.0';

app.use(express.json({ limit: '1mb' }));

// Public catalog & settings
app.get('/api/catalog', (_req, res) => {
  res.json(getCatalogState());
});

// Public customer submissions (persisted locally + optional Firestore mirror on client)
app.post('/api/orders', (req, res) => {
  try {
    const created = createOrderState(req.body);
    res.status(201).json(created);
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Invalid order payload.' });
  }
});

app.post('/api/appointments', (req, res) => {
  try {
    const created = createAppointmentState(req.body);
    res.status(201).json(created);
  } catch (err) {
    res.status(400).json({
      error: err instanceof Error ? err.message : 'Invalid appointment payload.',
    });
  }
});

// Passcode Authentication Endpoints
app.get('/api/admin/session', (req, res) => {
  res.json({ authenticated: isAdminRequest(req) });
});

app.post('/api/admin/login', (req, res) => {
  const clientIp = req.ip || 'unknown';
  const now = Date.now();
  const attempt = failedAttempts.get(clientIp);
  if (attempt && attempt.resetAt > now && attempt.count >= MAX_ATTEMPTS) {
    res.status(429).json({ error: 'Too many passcode attempts. Please wait a few minutes.' });
    return;
  }

  const submitted = typeof req.body?.passcode === 'string' ? req.body.passcode : '';
  const matches = crypto.timingSafeEqual(sha256(submitted), sha256(ADMIN_PASSCODE));

  if (!matches) {
    const nextCount = attempt && attempt.resetAt > now ? attempt.count + 1 : 1;
    failedAttempts.set(clientIp, { count: nextCount, resetAt: now + ATTEMPT_WINDOW_MS });
    res.status(401).json({ error: 'Incorrect showroom passcode. Please try again.' });
    return;
  }

  failedAttempts.delete(clientIp);
  const token = createSessionToken();
  res.setHeader(
    'Set-Cookie',
    `${COOKIE_NAME}=${encodeURIComponent(token)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${Math.floor(
      SESSION_TTL_MS / 1000,
    )}`,
  );
  res.json({ authenticated: true });
});

app.post('/api/admin/logout', (_req, res) => {
  res.setHeader('Set-Cookie', `${COOKIE_NAME}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0`);
  res.json({ authenticated: false });
});

// Protected Admin Operations
app.get('/api/admin/records', requireAdmin, (_req, res) => {
  res.json(getAdminRecordsState());
});

app.post('/api/admin/seed', requireAdmin, (_req, res) => {
  seedCatalogState();
  res.json({ ok: true });
});

app.post('/api/admin/products', requireAdmin, (req, res) => {
  try {
    const created = upsertProductState(req.body);
    res.status(201).json(created);
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Failed to create timepiece.' });
  }
});

app.put('/api/admin/products/:id', requireAdmin, (req, res) => {
  try {
    const updated = upsertProductState(req.body, req.params.id);
    res.json(updated);
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Failed to update timepiece.' });
  }
});

app.patch('/api/admin/products/:id/stock', requireAdmin, (req, res) => {
  try {
    toggleProductStockState(req.params.id, Number(req.body?.stockQuantity ?? 0));
    res.json({ ok: true });
  } catch (err) {
    res.status(404).json({ error: err instanceof Error ? err.message : 'Product not found.' });
  }
});

app.delete('/api/admin/products/:id', requireAdmin, (req, res) => {
  deleteProductState(req.params.id);
  res.json({ ok: true });
});

app.patch('/api/admin/orders/:id', requireAdmin, (req, res) => {
  try {
    updateOrderStatusState(req.params.id, req.body?.status);
    res.json({ ok: true });
  } catch (err) {
    res.status(404).json({ error: err instanceof Error ? err.message : 'Order not found.' });
  }
});

app.patch('/api/admin/appointments/:id', requireAdmin, (req, res) => {
  try {
    updateAppointmentState(req.params.id, req.body);
    res.json({ ok: true });
  } catch (err) {
    res.status(404).json({ error: err instanceof Error ? err.message : 'Appointment not found.' });
  }
});

app.put('/api/admin/settings', requireAdmin, (req, res) => {
  const saved = saveSettingsState(req.body);
  res.json(saved);
});

app.use('/src/assets', express.static(srcAssetsDir));
app.use(express.static(distDir));

// SPA fallback for client-side React Router routes.
app.use((req, res, next) => {
  if (req.method !== 'GET') {
    return next();
  }
  res.sendFile(path.join(distDir, 'index.html'));
});

app.listen(port, host, () => {
  console.log(`Server listening on http://${host}:${port}`);
});
