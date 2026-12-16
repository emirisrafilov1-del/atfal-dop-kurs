import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express from 'express';
import { DEFAULT_CMS_CONTENT } from './src/data/defaultCmsData.ts';
import type {
  AccentTone,
  AnnouncementBanner,
  AudienceFilter,
  AuditLogEntry,
  CmsContent,
  CmsSnapshotMeta,
  CourseCategory,
  CourseItem,
  CourseStatus,
  FaqItem,
  IllustrationType,
  ReviewItem,
  ScheduleDay,
  ScheduleSlot,
  SectionVisibility,
  SiteSettings,
  TeacherItem,
} from './src/types/cms.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, 'data');
const STORE_PATH = path.resolve(DATA_DIR, 'site-cms.json');
const DIST_DIR = path.resolve(__dirname, 'dist');
const PORT = Number(process.env.PORT) || 3000;

interface ModeratorAuthRecord {
  salt: string;
  hash: string;
  updatedAt: string;
}

interface StoredSnapshot {
  id: string;
  createdAt: string;
  label: string;
  content: CmsContent;
}

interface StoredDatabase {
  content: CmsContent;
  moderatorAuth: ModeratorAuthRecord | null;
  sessionEpoch: number;
  snapshots: StoredSnapshot[];
  auditLog: AuditLogEntry[];
}

const SESSION_SECRET: Buffer = process.env.SESSION_SECRET
  ? crypto.createHash('sha256').update(process.env.SESSION_SECRET).digest()
  : crypto.randomBytes(32);

const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours
const MAX_SNAPSHOTS = 20;
const MAX_AUDIT_ENTRIES = 60;

const VALID_CATEGORIES = new Set<Exclude<CourseCategory, 'all'>>([
  'quran',
  'arabic',
  'preschool',
  'english',
  'ai',
]);
const VALID_AUDIENCES = new Set<Exclude<AudienceFilter, 'all'>>([
  'preschool',
  'primary',
  'teens',
  'sisters',
]);
const VALID_TONES = new Set<AccentTone>(['green', 'blue', 'yellow']);
const VALID_STATUSES = new Set<CourseStatus>(['open', 'few_left', 'waitlist', 'closed']);
const VALID_ILLUSTRATIONS = new Set<IllustrationType>([
  'ai',
  'english',
  'school',
  'arabic',
  'quran',
  'hifz',
  'sisters',
]);

// Simple in-memory brute-force protection per IP for login attempts
const loginAttempts = new Map<string, { count: number; resetAt: number }>();
const MAX_LOGIN_ATTEMPTS = 7;
const LOGIN_WINDOW_MS = 15 * 60 * 1000;

function checkRateLimit(ip: string): { allowed: boolean; retryAfterSec?: number } {
  const now = Date.now();
  const entry = loginAttempts.get(ip);
  if (!entry || now > entry.resetAt) {
    return { allowed: true };
  }
  if (entry.count >= MAX_LOGIN_ATTEMPTS) {
    return { allowed: false, retryAfterSec: Math.ceil((entry.resetAt - now) / 1000) };
  }
  return { allowed: true };
}

function recordFailedAttempt(ip: string): void {
  const now = Date.now();
  const entry = loginAttempts.get(ip);
  if (!entry || now > entry.resetAt) {
    loginAttempts.set(ip, { count: 1, resetAt: now + LOGIN_WINDOW_MS });
  } else {
    entry.count += 1;
  }
}

function clearFailedAttempts(ip: string): void {
  loginAttempts.delete(ip);
}

function cloneDefaults(): CmsContent {
  return JSON.parse(JSON.stringify(DEFAULT_CMS_CONTENT)) as CmsContent;
}

function readStore(): StoredDatabase {
  try {
    if (!fs.existsSync(STORE_PATH)) {
      const initial: StoredDatabase = {
        content: cloneDefaults(),
        moderatorAuth: null,
        sessionEpoch: 1,
        snapshots: [],
        auditLog: [],
      };
      writeStore(initial);
      return initial;
    }
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<StoredDatabase>;
    return {
      content: parsed.content ? sanitizeCmsContent(parsed.content) : cloneDefaults(),
      moderatorAuth: parsed.moderatorAuth ?? null,
      sessionEpoch:
        typeof parsed.sessionEpoch === 'number' && Number.isFinite(parsed.sessionEpoch)
          ? parsed.sessionEpoch
          : 1,
      snapshots: Array.isArray(parsed.snapshots) ? parsed.snapshots.slice(0, MAX_SNAPSHOTS) : [],
      auditLog: Array.isArray(parsed.auditLog) ? parsed.auditLog.slice(0, MAX_AUDIT_ENTRIES) : [],
    };
  } catch {
    return {
      content: cloneDefaults(),
      moderatorAuth: null,
      sessionEpoch: 1,
      snapshots: [],
      auditLog: [],
    };
  }
}

function writeStore(db: StoredDatabase): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpPath = `${STORE_PATH}.${process.pid}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tmpPath, STORE_PATH);
}

function countSlots(content: CmsContent): number {
  return content.scheduleDays.reduce((sum, day) => sum + day.slots.length, 0);
}

function appendAudit(db: StoredDatabase, action: string, summary: string): AuditLogEntry[] {
  const entry: AuditLogEntry = {
    id: `log-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
    at: new Date().toISOString(),
    action: action.slice(0, 60),
    summary: summary.slice(0, 200),
  };
  return [entry, ...db.auditLog].slice(0, MAX_AUDIT_ENTRIES);
}

function createSnapshotRecord(label: string, content: CmsContent): StoredSnapshot {
  return {
    id: `snap-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
    createdAt: new Date().toISOString(),
    label: label.trim().slice(0, 100) || 'Снимок сайта',
    content: JSON.parse(JSON.stringify(content)) as CmsContent,
  };
}

function toSnapshotMeta(snap: StoredSnapshot): CmsSnapshotMeta {
  return {
    id: snap.id,
    createdAt: snap.createdAt,
    label: snap.label,
    coursesCount: snap.content.courses.length,
    slotsCount: countSlots(snap.content),
  };
}

function getEnvPassword(): string {
  return (process.env.MODERATOR_PASSWORD || '').trim();
}

function isStrongPassword(pw: string): { ok: boolean; message?: string } {
  if (typeof pw !== 'string' || pw.length < 10 || pw.length > 128) {
    return {
      ok: false,
      message: 'Пароль должен содержать от 10 до 128 символов.',
    };
  }
  let classes = 0;
  if (/[a-z]/.test(pw)) classes += 1;
  if (/[A-Z]/.test(pw)) classes += 1;
  if (/[0-9]/.test(pw)) classes += 1;
  if (/[^a-zA-Z0-9\s]/.test(pw)) classes += 1;
  if (classes < 3) {
    return {
      ok: false,
      message:
        'Используйте минимум 3 категории символов: заглавные, строчные буквы, цифры и спецсимволы.',
    };
  }
  return { ok: true };
}

function hashPasswordScrypt(password: string): ModeratorAuthRecord {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return {
    salt,
    hash: derived,
    updatedAt: new Date().toISOString(),
  };
}

function verifyPassword(candidate: string, authRecord: ModeratorAuthRecord | null): boolean {
  const envPw = getEnvPassword();
  if (envPw) {
    const a = crypto.createHash('sha256').update(candidate).digest();
    const b = crypto.createHash('sha256').update(envPw).digest();
    return crypto.timingSafeEqual(a, b);
  }
  if (!authRecord) return false;
  const derived = crypto.scryptSync(candidate, authRecord.salt, 64);
  const stored = Buffer.from(authRecord.hash, 'hex');
  if (derived.length !== stored.length) return false;
  return crypto.timingSafeEqual(derived, stored);
}

function issueSessionToken(sessionEpoch: number): string {
  const payloadObj = {
    role: 'moderator',
    epoch: sessionEpoch,
    iat: Date.now(),
    exp: Date.now() + SESSION_TTL_MS,
    jti: crypto.randomBytes(12).toString('hex'),
  };
  const payload = Buffer.from(JSON.stringify(payloadObj)).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

function verifySessionToken(token: string, expectedEpoch: number): boolean {
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  if (!payload || !sig) return false;

  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length) return false;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return false;

  try {
    const decoded = JSON.parse(
      Buffer.from(payload, 'base64url').toString('utf8'),
    ) as { role?: string; exp?: number; epoch?: number };
    return (
      decoded.role === 'moderator' &&
      decoded.epoch === expectedEpoch &&
      typeof decoded.exp === 'number' &&
      Date.now() < decoded.exp
    );
  } catch {
    return false;
  }
}

function extractBearerToken(req: express.Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  return header.slice(7).trim() || null;
}

function requireModerator(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction,
): void {
  const token = extractBearerToken(req);
  const db = readStore();
  if (!token || !verifySessionToken(token, db.sessionEpoch)) {
    res.status(401).json({ error: 'Требуется вход в аккаунт модератора.' });
    return;
  }
  next();
}

function cleanText(value: unknown, maxLen: number, fallback = ''): string {
  if (typeof value !== 'string') return fallback;
  return value.trim().slice(0, maxLen);
}

function cleanBool(value: unknown, fallback = false): boolean {
  return typeof value === 'boolean' ? value : fallback;
}

function cleanSafeUrl(value: unknown, fallback: string): string {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim().slice(0, 300);
  if (!trimmed) return fallback;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return fallback;
  } catch {
    return fallback;
  }
}

function cleanStringArray(value: unknown, maxItems: number, maxLen: number): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is string => typeof item === 'string')
    .map((item) => item.trim().slice(0, maxLen))
    .filter(Boolean)
    .slice(0, maxItems);
}

function sanitizeCmsContent(input: unknown): CmsContent {
  const raw = (typeof input === 'object' && input !== null ? input : {}) as Partial<CmsContent>;
  const defaults = cloneDefaults();

  const courses: CourseItem[] = Array.isArray(raw.courses)
    ? raw.courses
        .slice(0, 80)
        .map((c, idx): CourseItem | null => {
          if (!c || typeof c !== 'object') return null;
          const cat = VALID_CATEGORIES.has(c.category) ? c.category : 'quran';
          const audiences = Array.isArray(c.audiences)
            ? c.audiences.filter((a): a is Exclude<AudienceFilter, 'all'> => VALID_AUDIENCES.has(a))
            : [];
          const title = cleanText(c.title, 180);
          if (!title) return null;
          return {
            id: cleanText(c.id, 80) || `course-${idx + 1}`,
            category: cat,
            categoryLabel: cleanText(c.categoryLabel, 80, 'Коран и Таджвид'),
            audiences: audiences.length > 0 ? audiences : ['primary'],
            title,
            audienceText: cleanText(c.audienceText, 140, 'Для учеников'),
            teacher: cleanText(c.teacher, 140, 'Устаза Atfal School'),
            teacherBio: cleanText(c.teacherBio, 400, ''),
            shortDescription: cleanText(c.shortDescription, 800, ''),
            highlightsTitle: cleanText(c.highlightsTitle, 120) || undefined,
            highlights: cleanStringArray(c.highlights, 20, 260),
            schedule: cleanStringArray(c.schedule, 15, 220),
            conditions: cleanStringArray(c.conditions, 15, 260),
            price: cleanText(c.price, 60, 'Уточняйте'),
            priceNote: cleanText(c.priceNote, 140) || undefined,
            accentTone: VALID_TONES.has(c.accentTone) ? c.accentTone : 'green',
            illustrationType: VALID_ILLUSTRATIONS.has(c.illustrationType)
              ? c.illustrationType
              : 'quran',
            telegramPostUrl: cleanSafeUrl(
              c.telegramPostUrl,
              defaults.siteSettings.channelTelegramUrl,
            ),
            hidden: cleanBool(c.hidden, false),
            pinned: cleanBool(c.pinned, false),
            status: VALID_STATUSES.has(c.status as CourseStatus) ? c.status : 'open',
            statusBadge: cleanText(c.statusBadge, 60) || undefined,
            seatsLeft: cleanText(c.seatsLeft, 40) || undefined,
          };
        })
        .filter((c): c is CourseItem => c !== null)
    : defaults.courses;

  const scheduleDays: ScheduleDay[] = Array.isArray(raw.scheduleDays)
    ? raw.scheduleDays.slice(0, 12).map((d, dIdx): ScheduleDay => {
        const fallbackDay = defaults.scheduleDays[dIdx] || {
          id: `day-${dIdx + 1}`,
          label: 'День',
          short: 'Дн',
          slots: [],
        };
        const slots: ScheduleSlot[] = Array.isArray(d?.slots)
          ? d.slots
              .slice(0, 50)
              .map((s, sIdx): ScheduleSlot | null => {
                if (!s || typeof s !== 'object') return null;
                const groupName = cleanText(s.groupName, 200);
                if (!groupName) return null;
                return {
                  id: cleanText(s.id, 80) || `${fallbackDay.id}-${sIdx + 1}`,
                  time: cleanText(s.time, 80, 'Уточняется'),
                  courseId: cleanText(s.courseId, 80, courses[0]?.id || ''),
                  groupName,
                  teacher: cleanText(s.teacher, 120, 'Устаза'),
                  audience: cleanText(s.audience, 100, ''),
                  tone: VALID_TONES.has(s.tone) ? s.tone : 'green',
                  hidden: cleanBool(s.hidden, false),
                };
              })
              .filter((s): s is ScheduleSlot => s !== null)
          : fallbackDay.slots;

        return {
          id: cleanText(d?.id, 40, fallbackDay.id),
          label: cleanText(d?.label, 60, fallbackDay.label),
          short: cleanText(d?.short, 20, fallbackDay.short),
          slots,
        };
      })
    : defaults.scheduleDays;

  const teachers: TeacherItem[] = Array.isArray(raw.teachers)
    ? raw.teachers
        .slice(0, 40)
        .map((t, idx): TeacherItem | null => {
          if (!t || typeof t !== 'object') return null;
          const name = cleanText(t.name, 120);
          if (!name) return null;
          return {
            id: cleanText(t.id, 80) || `teacher-${idx + 1}`,
            name,
            role: cleanText(t.role, 160, ''),
            bio: cleanText(t.bio, 500, ''),
            tone: VALID_TONES.has(t.tone) ? t.tone : 'green',
            hidden: cleanBool(t.hidden, false),
          };
        })
        .filter((t): t is TeacherItem => t !== null)
    : defaults.teachers;

  const faqItems: FaqItem[] = Array.isArray(raw.faqItems)
    ? raw.faqItems
        .slice(0, 30)
        .map((f, idx): FaqItem | null => {
          if (!f || typeof f !== 'object') return null;
          const question = cleanText(f.question, 240);
          const answer = cleanText(f.answer, 1200);
          if (!question || !answer) return null;
          return {
            id: cleanText(f.id, 80) || `faq-${idx + 1}`,
            question,
            answer,
            hidden: cleanBool(f.hidden, false),
          };
        })
        .filter((f): f is FaqItem => f !== null)
    : defaults.faqItems;

  const reviews: ReviewItem[] = Array.isArray(raw.reviews)
    ? raw.reviews
        .slice(0, 30)
        .map((r, idx): ReviewItem | null => {
          if (!r || typeof r !== 'object') return null;
          const author = cleanText(r.author, 100);
          const text = cleanText(r.text, 600);
          if (!author || !text) return null;
          return {
            id: cleanText(r.id, 80) || `rev-${idx + 1}`,
            author,
            courseLabel: cleanText(r.courseLabel, 120, ''),
            text,
            dateLabel: cleanText(r.dateLabel, 60) || undefined,
            tone: VALID_TONES.has(r.tone) ? r.tone : 'green',
            hidden: cleanBool(r.hidden, false),
          };
        })
        .filter((r): r is ReviewItem => r !== null)
    : defaults.reviews;

  const rawBanner = (raw.announcement || {}) as Partial<AnnouncementBanner>;
  const da = defaults.announcement;
  const announcement: AnnouncementBanner = {
    enabled: cleanBool(rawBanner.enabled, da.enabled),
    text: cleanText(rawBanner.text, 280, da.text),
    ctaLabel: cleanText(rawBanner.ctaLabel, 60, da.ctaLabel),
    ctaUrl: cleanSafeUrl(rawBanner.ctaUrl, da.ctaUrl),
    tone: VALID_TONES.has(rawBanner.tone as AccentTone) ? (rawBanner.tone as AccentTone) : da.tone,
  };

  const rawVis = (raw.visibility || {}) as Partial<SectionVisibility>;
  const dv = defaults.visibility;
  const visibility: SectionVisibility = {
    showStats: cleanBool(rawVis.showStats, dv.showStats),
    showSchedule: cleanBool(rawVis.showSchedule, dv.showSchedule),
    showTeachers: cleanBool(rawVis.showTeachers, dv.showTeachers),
    showReviews: cleanBool(rawVis.showReviews, dv.showReviews),
    showFaq: cleanBool(rawVis.showFaq, dv.showFaq),
    showCta: cleanBool(rawVis.showCta, dv.showCta),
    maintenanceMode: cleanBool(rawVis.maintenanceMode, dv.maintenanceMode),
    maintenanceMessage: cleanText(rawVis.maintenanceMessage, 320, dv.maintenanceMessage),
  };

  const s = (raw.siteSettings || {}) as Partial<SiteSettings>;
  const ds = defaults.siteSettings;
  const siteSettings: SiteSettings = {
    heroEyebrow: cleanText(s.heroEyebrow, 160, ds.heroEyebrow),
    heroTitlePrefix: cleanText(s.heroTitlePrefix, 180, ds.heroTitlePrefix),
    heroTitleHighlight: cleanText(s.heroTitleHighlight, 100, ds.heroTitleHighlight),
    heroSubtitle: cleanText(s.heroSubtitle, 450, ds.heroSubtitle),
    statGroupSize: cleanText(s.statGroupSize, 40, ds.statGroupSize),
    statGroupSizeLabel: cleanText(s.statGroupSizeLabel, 80, ds.statGroupSizeLabel),
    statMinPrice: cleanText(s.statMinPrice, 40, ds.statMinPrice),
    statMinPriceLabel: cleanText(s.statMinPriceLabel, 80, ds.statMinPriceLabel),
    statAges: cleanText(s.statAges, 40, ds.statAges),
    statAgesLabel: cleanText(s.statAgesLabel, 80, ds.statAgesLabel),
    moderatorTelegramUrl: cleanSafeUrl(s.moderatorTelegramUrl, ds.moderatorTelegramUrl),
    moderatorHandle: cleanText(s.moderatorHandle, 80, ds.moderatorHandle),
    channelTelegramUrl: cleanSafeUrl(s.channelTelegramUrl, ds.channelTelegramUrl),
    channelHandle: cleanText(s.channelHandle, 80, ds.channelHandle),
    catalogEyebrow: cleanText(s.catalogEyebrow, 140, ds.catalogEyebrow),
    catalogTitle: cleanText(s.catalogTitle, 160, ds.catalogTitle),
    scheduleTitle: cleanText(s.scheduleTitle, 160, ds.scheduleTitle),
    teachersTitle: cleanText(s.teachersTitle, 160, ds.teachersTitle),
    reviewsTitle: cleanText(s.reviewsTitle, 160, ds.reviewsTitle),
    faqTitle: cleanText(s.faqTitle, 160, ds.faqTitle),
    ctaTitle: cleanText(s.ctaTitle, 220, ds.ctaTitle),
    ctaSubtitle: cleanText(s.ctaSubtitle, 420, ds.ctaSubtitle),
    footerNote: cleanText(s.footerNote, 180, ds.footerNote),
  };

  return {
    courses,
    scheduleDays,
    teachers,
    faqItems,
    reviews,
    announcement,
    visibility,
    siteSettings,
  };
}

async function startServer(): Promise<void> {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '768kb' }));

  // Ensure initial store file exists on boot
  readStore();

  // Public CMS read (no-store so every visitor receives the latest moderator changes)
  app.get('/api/cms', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const db = readStore();
    res.json(db.content);
  });

  // Moderator auth status (never reveals secrets)
  app.get('/api/moderator/status', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const envPw = getEnvPassword();
    const db = readStore();
    res.json({
      configured: Boolean(envPw) || Boolean(db.moderatorAuth),
      usingEnvPassword: Boolean(envPw),
    });
  });

  // Check current session token
  app.get('/api/moderator/me', requireModerator, (_req, res) => {
    res.json({
      authenticated: true,
      usingEnvPassword: Boolean(getEnvPassword()),
    });
  });

  // First-run one-time moderator password setup (locks itself once configured)
  app.post('/api/moderator/setup', (req, res) => {
    const envPw = getEnvPassword();
    const db = readStore();
    if (envPw || db.moderatorAuth) {
      res.status(403).json({
        error: 'Пароль модератора уже установлен. Используйте форму входа.',
      });
      return;
    }

    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const check = isStrongPassword(password);
    if (!check.ok) {
      res.status(400).json({ error: check.message });
      return;
    }

    const authRecord = hashPasswordScrypt(password);
    writeStore({
      ...db,
      moderatorAuth: authRecord,
      auditLog: appendAudit(db, 'setup', 'Первичная установка пароля модератора'),
    });

    const token = issueSessionToken(db.sessionEpoch);
    res.json({
      token,
      usingEnvPassword: false,
    });
  });

  // Moderator password login
  app.post('/api/moderator/login', (req, res) => {
    const ip = req.ip || 'unknown';
    const limit = checkRateLimit(ip);
    if (!limit.allowed) {
      res.status(429).json({
        error: `Слишком много неверных попыток. Попробуйте через ${Math.ceil((limit.retryAfterSec || 60) / 60)} мин.`,
      });
      return;
    }

    const db = readStore();
    const envPw = getEnvPassword();
    if (!envPw && !db.moderatorAuth) {
      res.status(400).json({
        error: 'Пароль модератора ещё не задан. Задайте его на экране настройки.',
      });
      return;
    }

    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!password || !verifyPassword(password, db.moderatorAuth)) {
      recordFailedAttempt(ip);
      res.status(401).json({ error: 'Неверный пароль модератора.' });
      return;
    }

    clearFailedAttempts(ip);
    writeStore({
      ...db,
      auditLog: appendAudit(db, 'login', 'Успешный вход модератора'),
    });

    const token = issueSessionToken(db.sessionEpoch);
    res.json({
      token,
      usingEnvPassword: Boolean(envPw),
    });
  });

  // Change moderator password (authenticated only, when not overridden by env secret)
  app.post('/api/moderator/change-password', requireModerator, (req, res) => {
    if (getEnvPassword()) {
      res.status(400).json({
        error: 'Пароль задан через переменную окружения MODERATOR_PASSWORD.',
      });
      return;
    }

    const currentPassword =
      typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
    const newPassword =
      typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';

    const db = readStore();
    if (!verifyPassword(currentPassword, db.moderatorAuth)) {
      res.status(401).json({ error: 'Текущий пароль указан неверно.' });
      return;
    }

    const check = isStrongPassword(newPassword);
    if (!check.ok) {
      res.status(400).json({ error: check.message });
      return;
    }

    writeStore({
      ...db,
      moderatorAuth: hashPasswordScrypt(newPassword),
      auditLog: appendAudit(db, 'password', 'Пароль модератора изменён'),
    });

    res.json({ ok: true });
  });

  // Revoke all other sessions by rotating sessionEpoch (returns fresh token for current caller)
  app.post('/api/moderator/revoke-all', requireModerator, (_req, res) => {
    const db = readStore();
    const nextEpoch = db.sessionEpoch + 1;
    writeStore({
      ...db,
      sessionEpoch: nextEpoch,
      auditLog: appendAudit(db, 'sessions', 'Завершены все остальные активные сеансы'),
    });
    const freshToken = issueSessionToken(nextEpoch);
    res.json({ token: freshToken, ok: true });
  });

  // Protected dashboard summary (snapshots meta & audit log)
  app.get('/api/moderator/dashboard', requireModerator, (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const db = readStore();
    res.json({
      snapshotsCount: db.snapshots.length,
      auditLog: db.auditLog,
      snapshots: db.snapshots.map(toSnapshotMeta),
    });
  });

  // Create manual named snapshot
  app.post('/api/moderator/snapshots', requireModerator, (req, res) => {
    const db = readStore();
    const label = cleanText(req.body?.label, 90, 'Ручной снимок');
    const snap = createSnapshotRecord(label, db.content);
    const nextSnapshots = [snap, ...db.snapshots].slice(0, MAX_SNAPSHOTS);
    const nextAudit = appendAudit(db, 'snapshot', `Создан снимок: «${snap.label}»`);
    writeStore({
      ...db,
      snapshots: nextSnapshots,
      auditLog: nextAudit,
    });
    res.json({
      snapshots: nextSnapshots.map(toSnapshotMeta),
      auditLog: nextAudit,
    });
  });

  // Restore snapshot
  app.post('/api/moderator/snapshots/:id/restore', requireModerator, (req, res) => {
    const db = readStore();
    const targetId = String(req.params.id || '');
    const target = db.snapshots.find((s) => s.id === targetId);
    if (!target) {
      res.status(404).json({ error: 'Снимок не найден.' });
      return;
    }

    const safetySnap = createSnapshotRecord('Авто-копия перед откатом', db.content);
    const restoredContent = sanitizeCmsContent(target.content);
    const nextSnapshots = [safetySnap, ...db.snapshots].slice(0, MAX_SNAPSHOTS);
    const nextAudit = appendAudit(
      db,
      'restore',
      `Откат к снимку «${target.label}» (${restoredContent.courses.length} курсов)`,
    );

    writeStore({
      ...db,
      content: restoredContent,
      snapshots: nextSnapshots,
      auditLog: nextAudit,
    });
    res.json({
      content: restoredContent,
      snapshots: nextSnapshots.map(toSnapshotMeta),
      auditLog: nextAudit,
    });
  });

  // Delete snapshot
  app.delete('/api/moderator/snapshots/:id', requireModerator, (req, res) => {
    const db = readStore();
    const targetId = String(req.params.id || '');
    const nextSnapshots = db.snapshots.filter((s) => s.id !== targetId);
    writeStore({
      ...db,
      snapshots: nextSnapshots,
    });
    res.json({ snapshots: nextSnapshots.map(toSnapshotMeta) });
  });

  // Import full JSON backup safely
  app.post('/api/moderator/import', requireModerator, (req, res) => {
    if (!req.body || typeof req.body !== 'object' || !Array.isArray(req.body.courses)) {
      res.status(400).json({ error: 'Некорректный формат файла резервной копии.' });
      return;
    }
    const db = readStore();
    const safetySnap = createSnapshotRecord('Авто-копия перед импортом JSON', db.content);
    const importedContent = sanitizeCmsContent(req.body);
    const nextSnapshots = [safetySnap, ...db.snapshots].slice(0, MAX_SNAPSHOTS);
    const nextAudit = appendAudit(
      db,
      'import',
      `Импорт JSON (${importedContent.courses.length} курсов, ${countSlots(importedContent)} слотов)`,
    );

    writeStore({
      ...db,
      content: importedContent,
      snapshots: nextSnapshots,
      auditLog: nextAudit,
    });
    res.json({
      content: importedContent,
      snapshots: nextSnapshots.map(toSnapshotMeta),
      auditLog: nextAudit,
    });
  });

  // Protected CMS update (keeps rotating recent auto-snapshot cleanly)
  app.put('/api/cms', requireModerator, (req, res) => {
    const db = readStore();
    const nextContent = sanitizeCmsContent(req.body);
    const prevLatest = db.snapshots[0];
    const shouldAutoSnap =
      !prevLatest || Date.now() - new Date(prevLatest.createdAt).getTime() > 5 * 60 * 1000;
    const nextSnapshots = shouldAutoSnap
      ? [createSnapshotRecord('Авто-сохранение', db.content), ...db.snapshots].slice(
          0,
          MAX_SNAPSHOTS,
        )
      : db.snapshots;

    const nextAudit = appendAudit(
      db,
      'update',
      `Обновление сайта (курсов: ${nextContent.courses.length}, слотов: ${countSlots(nextContent)}, отзывов: ${nextContent.reviews.length})`,
    );

    writeStore({
      ...db,
      content: nextContent,
      snapshots: nextSnapshots,
      auditLog: nextAudit,
    });
    res.json(nextContent);
  });

  // Protected reset content to defaults (creates safety snapshot first, keeps moderator password intact)
  app.post('/api/cms/reset', requireModerator, (_req, res) => {
    const db = readStore();
    const resetContent = cloneDefaults();
    const safetySnap = createSnapshotRecord('Копия до сброса', db.content);
    const nextSnapshots = [safetySnap, ...db.snapshots].slice(0, MAX_SNAPSHOTS);
    const nextAudit = appendAudit(db, 'reset', 'Сброс контента сайта к исходным настройкам');
    writeStore({
      ...db,
      content: resetContent,
      snapshots: nextSnapshots,
      auditLog: nextAudit,
    });
    res.json(resetContent);
  });

  if (process.env.NODE_ENV === 'production' && fs.existsSync(DIST_DIR)) {
    app.use(express.static(DIST_DIR));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(DIST_DIR, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
      },
      appType: 'spa',
    });

    const NO_WS_VITE_CLIENT = `
const sheetsMap = new Map();
const linkSheetsMap = new Map();
if (typeof document !== 'undefined') {
  document.querySelectorAll('style[data-vite-dev-id]').forEach((el) => {
    sheetsMap.set(el.getAttribute('data-vite-dev-id'), el);
  });
  document.querySelectorAll('link[rel="stylesheet"][data-vite-dev-id]').forEach((el) => {
    linkSheetsMap.set(el.getAttribute('data-vite-dev-id'), el);
  });
}
let lastInsertedStyle;
export function updateStyle(id, content) {
  if (linkSheetsMap.has(id)) return;
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    if (!lastInsertedStyle) {
      document.head.appendChild(style);
      setTimeout(() => {
        lastInsertedStyle = undefined;
      }, 0);
    } else {
      lastInsertedStyle.insertAdjacentElement('afterend', style);
    }
    lastInsertedStyle = style;
  } else if (style.textContent !== content) {
    style.textContent = content;
  }
  sheetsMap.set(id, style);
}
export function removeStyle(id) {
  if (linkSheetsMap.has(id)) {
    document
      .querySelectorAll(\`link[rel="stylesheet"][data-vite-dev-id="\${CSS.escape(id)}"]\`)
      .forEach((el) => el.remove());
    linkSheetsMap.delete(id);
  }
  const style = sheetsMap.get(id);
  if (style && style.parentNode) {
    style.parentNode.removeChild(style);
    sheetsMap.delete(id);
  }
}
export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    invalidate() {},
    decline() {},
    on() {},
    off() {},
    send() {},
  };
}
export function injectQuery(url, queryToInject) {
  if (url[0] !== '.' && url[0] !== '/') return url;
  const pathname = url.replace(/[?#].*$/, '');
  const parsed = new URL(url, 'http://vite.dev');
  return \`\${pathname}?\${queryToInject}\${parsed.search ? '&' + parsed.search.slice(1) : ''}\${parsed.hash || ''}\`;
}
export class ErrorOverlay extends (typeof HTMLElement !== 'undefined' ? HTMLElement : Object) {}
`;

    app.get('/@vite/client', (_req, res) => {
      res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
      res.setHeader('Cache-Control', 'no-store');
      res.send(NO_WS_VITE_CLIENT);
    });

    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
