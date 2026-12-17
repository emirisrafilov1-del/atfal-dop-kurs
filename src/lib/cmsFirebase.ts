import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  type Unsubscribe,
} from 'firebase/firestore';
import { DEFAULT_CMS_CONTENT } from '../data/defaultCmsData';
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
  ModeratorDashboardData,
  ReviewItem,
  ScheduleDay,
  ScheduleSlot,
  SectionVisibility,
  SiteSettings,
  TeacherItem,
} from '../types/cms';
import {
  OperationType,
  auth,
  db,
  handleFirestoreError,
  isAuthorizedModeratorUser,
} from './firebase';

const SITE_CONFIG_COLLECTION = 'siteConfig';
const SITE_CONFIG_DOC_ID = 'main';
const SNAPSHOTS_COLLECTION = 'snapshots';
const AUDIT_LOG_COLLECTION = 'auditLog';

const MAX_SNAPSHOTS = 20;
const MAX_AUDIT_ENTRIES = 60;
const AUTO_SNAPSHOT_INTERVAL_MS = 5 * 60 * 1000;

let lastAutoSnapshotAt = 0;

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

function cloneDefaults(): CmsContent {
  return JSON.parse(JSON.stringify(DEFAULT_CMS_CONTENT)) as CmsContent;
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

function stripUndefinedDeep<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefinedDeep(item)) as unknown as T;
  }
  if (value !== null && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefinedDeep(v);
      }
    }
    return out as T;
  }
  return value;
}

export function countScheduleSlots(content: CmsContent): number {
  return content.scheduleDays.reduce((sum, day) => sum + day.slots.length, 0);
}

export function sanitizeCmsContent(input: unknown): CmsContent {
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

          const item: CourseItem = {
            id: cleanText(c.id, 80) || `course-${idx + 1}`,
            category: cat,
            categoryLabel: cleanText(c.categoryLabel, 80, 'Коран и Таджвид'),
            audiences: audiences.length > 0 ? audiences : ['primary'],
            title,
            audienceText: cleanText(c.audienceText, 140, 'Для учеников'),
            teacher: cleanText(c.teacher, 140, 'Устаза Atfal School'),
            teacherBio: cleanText(c.teacherBio, 400, ''),
            shortDescription: cleanText(c.shortDescription, 800, ''),
            highlights: cleanStringArray(c.highlights, 20, 260),
            schedule: cleanStringArray(c.schedule, 15, 220),
            conditions: cleanStringArray(c.conditions, 15, 260),
            price: cleanText(c.price, 60, 'Уточняйте'),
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
          };

          const highlightsTitle = cleanText(c.highlightsTitle, 120);
          if (highlightsTitle) item.highlightsTitle = highlightsTitle;
          const priceNote = cleanText(c.priceNote, 140);
          if (priceNote) item.priceNote = priceNote;
          const statusBadge = cleanText(c.statusBadge, 60);
          if (statusBadge) item.statusBadge = statusBadge;
          const seatsLeft = cleanText(c.seatsLeft, 40);
          if (seatsLeft) item.seatsLeft = seatsLeft;

          return item;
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
          const item: ReviewItem = {
            id: cleanText(r.id, 80) || `rev-${idx + 1}`,
            author,
            courseLabel: cleanText(r.courseLabel, 120, ''),
            text,
            tone: VALID_TONES.has(r.tone) ? r.tone : 'green',
            hidden: cleanBool(r.hidden, false),
          };
          const dateLabel = cleanText(r.dateLabel, 60);
          if (dateLabel) item.dateLabel = dateLabel;
          return item;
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

  return stripUndefinedDeep({
    courses,
    scheduleDays,
    teachers,
    faqItems,
    reviews,
    announcement,
    visibility,
    siteSettings,
  });
}

function makeDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now()}-${rand}`;
}

function timestampToIso(value: unknown): string {
  if (value && typeof value === 'object' && 'toDate' in value && typeof (value as { toDate: () => Date }).toDate === 'function') {
    return (value as { toDate: () => Date }).toDate().toISOString();
  }
  if (typeof value === 'string') return value;
  return new Date().toISOString();
}

async function requireVerifiedModeratorUid(): Promise<string> {
  const user = auth.currentUser;
  if (!user || !(await isAuthorizedModeratorUser(user))) {
    throw new Error('Требуется вход в авторизованный аккаунт модератора.');
  }
  return user.uid;
}

async function appendAuditLog(uid: string, action: string, summary: string): Promise<void> {
  const id = makeDocId('log');
  const path = `${AUDIT_LOG_COLLECTION}/${id}`;
  try {
    await setDoc(doc(db, AUDIT_LOG_COLLECTION, id), {
      at: serverTimestamp(),
      action: cleanText(action, 60, 'update') || 'update',
      summary: cleanText(summary, 200, 'Изменение контента') || 'Изменение контента',
      actorUid: uid,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

async function writeSnapshotRecord(
  uid: string,
  label: string,
  content: CmsContent,
): Promise<void> {
  const cleanContent = sanitizeCmsContent(content);
  const id = makeDocId('snap');
  const path = `${SNAPSHOTS_COLLECTION}/${id}`;
  try {
    await setDoc(doc(db, SNAPSHOTS_COLLECTION, id), {
      label: cleanText(label, 100, 'Снимок сайта') || 'Снимок сайта',
      createdAt: serverTimestamp(),
      createdBy: uid,
      coursesCount: cleanContent.courses.length,
      slotsCount: countScheduleSlots(cleanContent),
      content: cleanContent,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export function subscribeToSiteConfig(onData: (cms: CmsContent) => void): Unsubscribe {
  const ref = doc(db, SITE_CONFIG_COLLECTION, SITE_CONFIG_DOC_ID);
  return onSnapshot(
    ref,
    (snap) => {
      if (snap.exists()) {
        onData(sanitizeCmsContent(snap.data()));
      } else {
        onData(cloneDefaults());
      }
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, `${SITE_CONFIG_COLLECTION}/${SITE_CONFIG_DOC_ID}`);
    },
  );
}

export async function saveSiteConfigToFirestore(
  nextCms: CmsContent,
  previousCms?: CmsContent,
  auditSummary?: string,
): Promise<CmsContent> {
  const uid = await requireVerifiedModeratorUid();
  const sanitized = sanitizeCmsContent(nextCms);
  const configPath = `${SITE_CONFIG_COLLECTION}/${SITE_CONFIG_DOC_ID}`;

  try {
    await setDoc(doc(db, SITE_CONFIG_COLLECTION, SITE_CONFIG_DOC_ID), {
      ...sanitized,
      updatedAt: serverTimestamp(),
      updatedBy: uid,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, configPath);
  }

  const now = Date.now();
  if (previousCms && now - lastAutoSnapshotAt > AUTO_SNAPSHOT_INTERVAL_MS) {
    lastAutoSnapshotAt = now;
    await writeSnapshotRecord(uid, 'Авто-сохранение', previousCms);
  }

  await appendAuditLog(
    uid,
    'update',
    auditSummary ||
      `Обновление сайта (курсов: ${sanitized.courses.length}, слотов: ${countScheduleSlots(sanitized)}, отзывов: ${sanitized.reviews.length})`,
  );

  return sanitized;
}

export async function resetSiteConfigToDefaults(previousCms: CmsContent): Promise<CmsContent> {
  const uid = await requireVerifiedModeratorUid();
  await writeSnapshotRecord(uid, 'Копия до сброса', previousCms);

  const defaults = cloneDefaults();
  const configPath = `${SITE_CONFIG_COLLECTION}/${SITE_CONFIG_DOC_ID}`;
  try {
    await setDoc(doc(db, SITE_CONFIG_COLLECTION, SITE_CONFIG_DOC_ID), {
      ...defaults,
      updatedAt: serverTimestamp(),
      updatedBy: uid,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, configPath);
  }

  await appendAuditLog(uid, 'reset', 'Сброс контента сайта к исходным настройкам');
  return defaults;
}

export async function loadModeratorDashboard(): Promise<ModeratorDashboardData> {
  await requireVerifiedModeratorUid();

  let snapshots: CmsSnapshotMeta[] = [];
  let auditLog: AuditLogEntry[] = [];

  try {
    const snapQuery = query(
      collection(db, SNAPSHOTS_COLLECTION),
      orderBy('createdAt', 'desc'),
      limit(MAX_SNAPSHOTS),
    );
    const snapDocs = await getDocs(snapQuery);
    snapshots = snapDocs.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        createdAt: timestampToIso(data.createdAt),
        label: cleanText(data.label, 100, 'Снимок сайта'),
        coursesCount: typeof data.coursesCount === 'number' ? data.coursesCount : 0,
        slotsCount: typeof data.slotsCount === 'number' ? data.slotsCount : 0,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, SNAPSHOTS_COLLECTION);
  }

  try {
    const auditQuery = query(
      collection(db, AUDIT_LOG_COLLECTION),
      orderBy('at', 'desc'),
      limit(MAX_AUDIT_ENTRIES),
    );
    const auditDocs = await getDocs(auditQuery);
    auditLog = auditDocs.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        at: timestampToIso(data.at),
        action: cleanText(data.action, 60, 'update'),
        summary: cleanText(data.summary, 200, ''),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, AUDIT_LOG_COLLECTION);
  }

  return {
    snapshotsCount: snapshots.length,
    snapshots,
    auditLog,
  };
}

export async function createManualSnapshot(
  label: string,
  currentContent: CmsContent,
): Promise<ModeratorDashboardData> {
  const uid = await requireVerifiedModeratorUid();
  const cleanLabel = cleanText(label, 90, 'Ручной снимок') || 'Ручной снимок';
  await writeSnapshotRecord(uid, cleanLabel, currentContent);
  await appendAuditLog(uid, 'snapshot', `Создан снимок: «${cleanLabel}»`);
  return loadModeratorDashboard();
}

export async function restoreSnapshotById(
  snapshotId: string,
  currentContent: CmsContent,
): Promise<{ content: CmsContent; dashboard: ModeratorDashboardData }> {
  const uid = await requireVerifiedModeratorUid();
  const snapPath = `${SNAPSHOTS_COLLECTION}/${snapshotId}`;

  let snapData: Record<string, unknown> | undefined;
  try {
    const snapDoc = await getDoc(doc(db, SNAPSHOTS_COLLECTION, snapshotId));
    if (!snapDoc.exists()) {
      throw new Error('Снимок не найден.');
    }
    snapData = snapDoc.data();
  } catch (error) {
    if (error instanceof Error && error.message === 'Снимок не найден.') {
      throw error;
    }
    handleFirestoreError(error, OperationType.GET, snapPath);
  }

  const label = cleanText(snapData?.label, 100, 'Снимок');
  const restoredContent = sanitizeCmsContent(snapData?.content);

  await writeSnapshotRecord(uid, 'Авто-копия перед откатом', currentContent);

  const configPath = `${SITE_CONFIG_COLLECTION}/${SITE_CONFIG_DOC_ID}`;
  try {
    await setDoc(doc(db, SITE_CONFIG_COLLECTION, SITE_CONFIG_DOC_ID), {
      ...restoredContent,
      updatedAt: serverTimestamp(),
      updatedBy: uid,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, configPath);
  }

  await appendAuditLog(
    uid,
    'restore',
    `Откат к снимку «${label}» (${restoredContent.courses.length} курсов)`,
  );

  const dashboard = await loadModeratorDashboard();
  return { content: restoredContent, dashboard };
}

export async function deleteSnapshotById(snapshotId: string): Promise<ModeratorDashboardData> {
  await requireVerifiedModeratorUid();
  const snapPath = `${SNAPSHOTS_COLLECTION}/${snapshotId}`;
  try {
    await deleteDoc(doc(db, SNAPSHOTS_COLLECTION, snapshotId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, snapPath);
  }
  return loadModeratorDashboard();
}

export async function importBackupJsonToFirestore(
  parsed: unknown,
  currentContent: CmsContent,
): Promise<{ content: CmsContent; dashboard: ModeratorDashboardData }> {
  if (!parsed || typeof parsed !== 'object' || !Array.isArray((parsed as Partial<CmsContent>).courses)) {
    throw new Error('Некорректный формат файла резервной копии.');
  }
  const uid = await requireVerifiedModeratorUid();
  await writeSnapshotRecord(uid, 'Авто-копия перед импортом JSON', currentContent);

  const importedContent = sanitizeCmsContent(parsed);
  const configPath = `${SITE_CONFIG_COLLECTION}/${SITE_CONFIG_DOC_ID}`;
  try {
    await setDoc(doc(db, SITE_CONFIG_COLLECTION, SITE_CONFIG_DOC_ID), {
      ...importedContent,
      updatedAt: serverTimestamp(),
      updatedBy: uid,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, configPath);
  }

  await appendAuditLog(
    uid,
    'import',
    `Импорт JSON (${importedContent.courses.length} курсов, ${countScheduleSlots(importedContent)} слотов)`,
  );

  const dashboard = await loadModeratorDashboard();
  return { content: importedContent, dashboard };
}
