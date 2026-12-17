/**
 * Security Rules Specification & Verification Matrix for Atfal School Firestore
 * Matches security_spec.md ("Dirty Dozen" adversarial payloads) and firestore.rules.
 */

export interface SecurityTestCase {
  id: string;
  description: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  auth: { uid: string; provider: 'anonymous' } | null;
  payload?: Record<string, unknown>;
  expected: 'ALLOW' | 'PERMISSION_DENIED';
}

const VALID_CMS_PAYLOAD = {
  courses: [],
  scheduleDays: [],
  teachers: [],
  faqItems: [],
  reviews: [],
  announcement: { enabled: false, text: '', ctaLabel: '', ctaUrl: 'https://t.me/atfal_school01', tone: 'yellow' },
  visibility: {
    showStats: true,
    showSchedule: true,
    showTeachers: true,
    showReviews: true,
    showFaq: true,
    showCta: true,
    maintenanceMode: false,
    maintenanceMessage: '',
  },
  siteSettings: {
    heroEyebrow: 'Atfal School',
    heroTitlePrefix: 'Курсы',
    heroTitleHighlight: 'Atfal',
    heroSubtitle: 'Описание',
    moderatorTelegramUrl: 'https://t.me/ummNuriddin_dop_kurs',
    channelTelegramUrl: 'https://t.me/atfal_school01',
  },
};

export const DIRTY_DOZEN_TESTS: SecurityTestCase[] = [
  {
    id: 'DD-01',
    description: 'Anonymous user without verified moderator session attempts to overwrite /siteConfig/main',
    operation: 'create',
    path: '/siteConfig/main',
    auth: { uid: 'anon-visitor-1', provider: 'anonymous' },
    payload: { ...VALID_CMS_PAYLOAD, updatedAt: 'SERVER_TIME', updatedBy: 'anon-visitor-1' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-02',
    description: 'Anonymous user provides wrong password digest to /moderatorSessions/{uid}',
    operation: 'create',
    path: '/moderatorSessions/anon-visitor-1',
    auth: { uid: 'anon-visitor-1', provider: 'anonymous' },
    payload: { active: true, digest: '0'.repeat(64), createdAt: 'SERVER_TIME' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-03',
    description: 'Anonymous user tries to create session under another UID',
    operation: 'create',
    path: '/moderatorSessions/other-uid',
    auth: { uid: 'anon-visitor-1', provider: 'anonymous' },
    payload: { active: true, digest: 'a'.repeat(64), createdAt: 'SERVER_TIME' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-04',
    description: 'Any user tries to read /moderatorConfig/lock',
    operation: 'get',
    path: '/moderatorConfig/lock',
    auth: { uid: 'anon-mod-1', provider: 'anonymous' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-05',
    description: 'Unverified anonymous user tries to overwrite /moderatorConfig/lock',
    operation: 'create',
    path: '/moderatorConfig/lock',
    auth: { uid: 'anon-visitor-1', provider: 'anonymous' },
    payload: { doubleHash: 'A'.repeat(44), updatedAt: 'SERVER_TIME', updatedBy: 'anon-visitor-1' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-06',
    description: 'Shadow ghost field injected into /siteConfig/main',
    operation: 'update',
    path: '/siteConfig/main',
    auth: { uid: 'anon-mod-1', provider: 'anonymous' },
    payload: { ...VALID_CMS_PAYLOAD, updatedAt: 'SERVER_TIME', updatedBy: 'anon-mod-1', ghost: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-07',
    description: 'Spoofed actorUid in /auditLog/{entryId}',
    operation: 'create',
    path: '/auditLog/log-1',
    auth: { uid: 'anon-mod-1', provider: 'anonymous' },
    payload: { at: 'SERVER_TIME', action: 'update', summary: 'test', actorUid: 'forged-uid' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-08',
    description: 'Client-forged timestamp (not request.time) in /siteConfig/main',
    operation: 'create',
    path: '/siteConfig/main',
    auth: { uid: 'anon-mod-1', provider: 'anonymous' },
    payload: { ...VALID_CMS_PAYLOAD, updatedAt: '2020-01-01T00:00:00Z', updatedBy: 'anon-mod-1' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-09',
    description: 'Attacker attempts to list /moderatorSessions',
    operation: 'list',
    path: '/moderatorSessions',
    auth: { uid: 'anon-mod-1', provider: 'anonymous' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-10',
    description: 'Anonymous visitor attempts to list /snapshots',
    operation: 'list',
    path: '/snapshots',
    auth: { uid: 'anon-visitor-1', provider: 'anonymous' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-11',
    description: 'Array overflow (> 80 courses) in /siteConfig/main',
    operation: 'update',
    path: '/siteConfig/main',
    auth: { uid: 'anon-mod-1', provider: 'anonymous' },
    payload: {
      ...VALID_CMS_PAYLOAD,
      courses: Array.from({ length: 81 }, (_, i) => ({ id: `c-${i}` })),
      updatedAt: 'SERVER_TIME',
      updatedBy: 'anon-mod-1',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-12',
    description: 'Attempt to delete live /siteConfig/main document',
    operation: 'delete',
    path: '/siteConfig/main',
    auth: { uid: 'anon-mod-1', provider: 'anonymous' },
    expected: 'PERMISSION_DENIED',
  },
];
