export type CourseCategory =
  | 'all'
  | 'quran'
  | 'arabic'
  | 'preschool'
  | 'english'
  | 'ai';

export type AudienceFilter =
  | 'all'
  | 'preschool'
  | 'primary'
  | 'teens'
  | 'sisters';

export type AccentTone = 'green' | 'blue' | 'yellow';

export type IllustrationType =
  | 'ai'
  | 'english'
  | 'school'
  | 'arabic'
  | 'quran'
  | 'hifz'
  | 'sisters';

export type CourseStatus = 'open' | 'few_left' | 'waitlist' | 'closed';

export interface CourseItem {
  id: string;
  category: Exclude<CourseCategory, 'all'>;
  categoryLabel: string;
  audiences: Exclude<AudienceFilter, 'all'>[];
  title: string;
  audienceText: string;
  teacher: string;
  teacherBio: string;
  shortDescription: string;
  highlightsTitle?: string;
  highlights: string[];
  schedule: string[];
  conditions: string[];
  price: string;
  priceNote?: string;
  accentTone: AccentTone;
  illustrationType: IllustrationType;
  telegramPostUrl: string;
  // Extended moderator controls
  hidden?: boolean;
  pinned?: boolean;
  status?: CourseStatus;
  statusBadge?: string;
  seatsLeft?: string;
}

export interface ScheduleSlot {
  id: string;
  time: string;
  courseId: string;
  groupName: string;
  teacher: string;
  audience: string;
  tone: AccentTone;
  hidden?: boolean;
}

export interface ScheduleDay {
  id: string;
  label: string;
  short: string;
  slots: ScheduleSlot[];
}

export interface TeacherItem {
  id: string;
  name: string;
  role: string;
  bio: string;
  tone: AccentTone;
  hidden?: boolean;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
  hidden?: boolean;
}

export interface ReviewItem {
  id: string;
  author: string;
  courseLabel: string;
  text: string;
  dateLabel?: string;
  tone: AccentTone;
  hidden?: boolean;
}

export interface AnnouncementBanner {
  enabled: boolean;
  text: string;
  ctaLabel: string;
  ctaUrl: string;
  tone: AccentTone;
}

export interface SectionVisibility {
  showStats: boolean;
  showSchedule: boolean;
  showTeachers: boolean;
  showReviews: boolean;
  showFaq: boolean;
  showCta: boolean;
  maintenanceMode: boolean;
  maintenanceMessage: string;
}

export interface SiteSettings {
  heroEyebrow: string;
  heroTitlePrefix: string;
  heroTitleHighlight: string;
  heroSubtitle: string;
  statGroupSize: string;
  statGroupSizeLabel: string;
  statMinPrice: string;
  statMinPriceLabel: string;
  statAges: string;
  statAgesLabel: string;
  moderatorTelegramUrl: string;
  moderatorHandle: string;
  channelTelegramUrl: string;
  channelHandle: string;
  catalogEyebrow: string;
  catalogTitle: string;
  scheduleTitle: string;
  teachersTitle: string;
  reviewsTitle: string;
  faqTitle: string;
  ctaTitle: string;
  ctaSubtitle: string;
  footerNote: string;
}

export interface CmsContent {
  courses: CourseItem[];
  scheduleDays: ScheduleDay[];
  teachers: TeacherItem[];
  faqItems: FaqItem[];
  reviews: ReviewItem[];
  announcement: AnnouncementBanner;
  visibility: SectionVisibility;
  siteSettings: SiteSettings;
}

export interface AuditLogEntry {
  id: string;
  at: string;
  action: string;
  summary: string;
}

export interface CmsSnapshotMeta {
  id: string;
  createdAt: string;
  label: string;
  coursesCount: number;
  slotsCount: number;
}

export interface ModeratorDashboardData {
  snapshotsCount: number;
  auditLog: AuditLogEntry[];
  snapshots: CmsSnapshotMeta[];
}
