import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  CalendarDays,
  Copy,
  Eye,
  EyeOff,
  HelpCircle,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Pencil,
  Pin,
  Plus,
  Save,
  Search,
  Settings,
  ShieldCheck,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import type {
  AccentTone,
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
  ScheduleSlot,
  SiteSettings,
  TeacherItem,
} from '../types/cms';
import { AUDIENCE_TABS } from '../data/defaultCmsData';
import { ModeratorOverviewTab, type StudioTab } from './moderator/ModeratorOverviewTab';
import { ModeratorBannerAndSectionsTab } from './moderator/ModeratorBannerAndSectionsTab';
import { ModeratorBackupsTab } from './moderator/ModeratorBackupsTab';

export type PanelTab = StudioTab;

interface ModeratorPanelModalProps {
  open: boolean;
  onClose: () => void;
  cms: CmsContent;
  onSaveCms: (nextCms: CmsContent) => Promise<void>;
  onResetCms: () => Promise<void>;
  onCmsReplaced: (nextCms: CmsContent) => void;
  token: string;
  usingEnvPassword: boolean;
  onTokenRotated: (freshToken: string) => void;
  onLogout: () => void;
  initialTab?: PanelTab;
  initialEditCourseId?: string | null;
}

const COURSE_CATEGORY_OPTIONS: { id: Exclude<CourseCategory, 'all'>; label: string }[] = [
  { id: 'quran', label: 'Коран и Таджвид' },
  { id: 'arabic', label: 'Арабский язык' },
  { id: 'english', label: 'Английский язык' },
  { id: 'ai', label: 'ИИ и технологии' },
  { id: 'preschool', label: 'Подготовка к школе' },
];

const ILLUSTRATION_OPTIONS: { id: IllustrationType; label: string }[] = [
  { id: 'quran', label: 'Коран и Таджвид' },
  { id: 'hifz', label: 'Хифз / Тасхих' },
  { id: 'sisters', label: 'Для сестёр' },
  { id: 'arabic', label: 'Арабский язык' },
  { id: 'english', label: 'Английский язык' },
  { id: 'ai', label: 'ИИ и технологии' },
  { id: 'school', label: 'Книги и учёба' },
];

const TONE_OPTIONS: { id: AccentTone; label: string }[] = [
  { id: 'green', label: 'Зелёный' },
  { id: 'blue', label: 'Голубой' },
  { id: 'yellow', label: 'Солнечный' },
];

const STATUS_OPTIONS: { id: CourseStatus; label: string }[] = [
  { id: 'open', label: 'Набор открыт' },
  { id: 'few_left', label: 'Мало мест' },
  { id: 'waitlist', label: 'Лист ожидания' },
  { id: 'closed', label: 'Набор закрыт' },
];

const AUDIENCE_CHOICES = AUDIENCE_TABS.filter(
  (a): a is { id: Exclude<AudienceFilter, 'all'>; label: string } => a.id !== 'all',
);

const createEmptyCourse = (channelUrl: string): CourseItem => ({
  id: `course-${Date.now()}`,
  category: 'quran',
  categoryLabel: 'Коран и Таджвид',
  audiences: ['primary'],
  title: '',
  audienceText: 'Для учеников',
  teacher: 'Устаза ',
  teacherBio: '',
  shortDescription: '',
  highlightsTitle: 'Что входит в программу',
  highlights: [''],
  schedule: [''],
  conditions: [''],
  price: '1 400 ₽',
  priceNote: 'за 8 уроков',
  accentTone: 'green',
  illustrationType: 'quran',
  telegramPostUrl: channelUrl,
  hidden: false,
  pinned: false,
  status: 'open',
  statusBadge: '',
  seatsLeft: '',
});

export const ModeratorPanelModal: React.FC<ModeratorPanelModalProps> = ({
  open,
  onClose,
  cms,
  onSaveCms,
  onResetCms,
  onCmsReplaced,
  token,
  usingEnvPassword,
  onTokenRotated,
  onLogout,
  initialTab = 'overview',
  initialEditCourseId = null,
}) => {
  const [activeTab, setActiveTab] = useState<PanelTab>(initialTab);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Dashboard / Backups / Audit state from server
  const [snapshotsCount, setSnapshotsCount] = useState<number>(0);
  const [snapshots, setSnapshots] = useState<CmsSnapshotMeta[]>([]);
  const [auditLog, setAuditLog] = useState<AuditLogEntry[]>([]);

  // Course list filters & bulk selection
  const [courseSearch, setCourseSearch] = useState('');
  const [courseVisFilter, setCourseVisFilter] = useState<'all' | 'visible' | 'hidden' | 'pinned' | 'closed'>('all');
  const [courseCatFilter, setCourseCatFilter] = useState<CourseCategory>('all');
  const [selectedCourseIds, setSelectedCourseIds] = useState<string[]>([]);
  const [bulkPriceValue, setBulkPriceValue] = useState('');
  const [confirmBulkDelete, setConfirmBulkDelete] = useState(false);

  // Course editor state
  const [editingCourse, setEditingCourse] = useState<CourseItem | null>(null);
  const [isNewCourse, setIsNewCourse] = useState(false);
  const [highlightsDraft, setHighlightsDraft] = useState('');
  const [scheduleDraft, setScheduleDraft] = useState('');
  const [conditionsDraft, setConditionsDraft] = useState('');

  // Schedule editor state
  const [selectedDayId, setSelectedDayId] = useState<string>(cms.scheduleDays[0]?.id || 'mon');
  const [slotSearch, setSlotSearch] = useState('');
  const [editingSlot, setEditingSlot] = useState<ScheduleSlot | null>(null);
  const [isNewSlot, setIsNewSlot] = useState(false);
  const [copySlotTargetDay, setCopySlotTargetDay] = useState<Record<string, string>>({});
  const [renamingDay, setRenamingDay] = useState(false);
  const [dayLabelDraft, setDayLabelDraft] = useState('');
  const [dayShortDraft, setDayShortDraft] = useState('');
  const [confirmClearDay, setConfirmClearDay] = useState(false);

  // Teacher editor state
  const [editingTeacher, setEditingTeacher] = useState<TeacherItem | null>(null);
  const [isNewTeacher, setIsNewTeacher] = useState(false);
  const [originalTeacherName, setOriginalTeacherName] = useState('');
  const [propagateTeacherRename, setPropagateTeacherRename] = useState(true);

  // FAQ & Reviews sub-tab
  const [faqReviewSubTab, setFaqReviewSubTab] = useState<'faq' | 'reviews'>('faq');
  const [editingFaq, setEditingFaq] = useState<FaqItem | null>(null);
  const [isNewFaq, setIsNewFaq] = useState(false);
  const [editingReview, setEditingReview] = useState<ReviewItem | null>(null);
  const [isNewReview, setIsNewReview] = useState(false);

  // Settings editor state
  const [settingsDraft, setSettingsDraft] = useState<SiteSettings>(cms.siteSettings);

  const fetchDashboard = useCallback(async () => {
    try {
      const res = await fetch('/api/moderator/dashboard', {
        cache: 'no-store',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return;
      const data = (await res.json()) as ModeratorDashboardData;
      const list = Array.isArray(data.snapshots) ? data.snapshots : [];
      setSnapshotsCount(typeof data.snapshotsCount === 'number' ? data.snapshotsCount : list.length);
      setSnapshots(list);
      setAuditLog(Array.isArray(data.auditLog) ? data.auditLog : []);
    } catch {
      // ignore transient dashboard errors
    }
  }, [token]);

  const openCourseForm = useCallback((course: CourseItem, isNew: boolean) => {
    setIsNewCourse(isNew);
    setEditingCourse({ ...course });
    setHighlightsDraft(course.highlights.join('\n'));
    setScheduleDraft(course.schedule.join('\n'));
    setConditionsDraft(course.conditions.join('\n'));
  }, []);

  // Initialize modal state ONLY when opening or when opening explicitly via deep-link props
  const wasOpenRef = React.useRef(false);
  useEffect(() => {
    if (!open) {
      wasOpenRef.current = false;
      return;
    }

    const justOpened = !wasOpenRef.current;
    wasOpenRef.current = true;

    if (justOpened) {
      setActiveTab(initialTab);
      setNotice(null);
      setConfirmDeleteId(null);
      setConfirmBulkDelete(false);
      setConfirmClearDay(false);
      setSettingsDraft(cms.siteSettings);

      if (initialEditCourseId === '__NEW__') {
        setActiveTab('courses');
        openCourseForm(createEmptyCourse(cms.siteSettings.channelTelegramUrl), true);
      } else if (initialEditCourseId) {
        const target = cms.courses.find((c) => c.id === initialEditCourseId);
        if (target) {
          setActiveTab('courses');
          openCourseForm(target, false);
        } else {
          setEditingCourse(null);
        }
      } else {
        setEditingCourse(null);
      }
      setEditingSlot(null);
      setEditingTeacher(null);
      setEditingFaq(null);
      setEditingReview(null);

      void fetchDashboard();
    }
  }, [open, initialTab, initialEditCourseId, cms.siteSettings, cms.courses, fetchDashboard, openCourseForm]);

  useEffect(() => {
    if (open) {
      setSettingsDraft(cms.siteSettings);
    }
  }, [open, cms.siteSettings]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  const runSave = async (nextCms: CmsContent, successMsg: string) => {
    setSaving(true);
    setNotice(null);
    try {
      await onSaveCms(nextCms);
      setNotice({ type: 'ok', text: successMsg });
      void fetchDashboard();
    } catch (err) {
      setNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'Не удалось сохранить изменения.',
      });
    } finally {
      setSaving(false);
    }
  };

  // Course CRUD + Duplicate + Visibility + Pin + Bulk
  const handleSaveCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCourse || !editingCourse.title.trim()) {
      setNotice({ type: 'err', text: 'Укажите название курса.' });
      return;
    }

    const prepared: CourseItem = {
      ...editingCourse,
      title: editingCourse.title.trim(),
      highlightsTitle: editingCourse.highlightsTitle?.trim() || undefined,
      highlights: highlightsDraft
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      schedule: scheduleDraft
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      conditions: conditionsDraft
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      priceNote: editingCourse.priceNote?.trim() || undefined,
      statusBadge: editingCourse.statusBadge?.trim() || undefined,
      seatsLeft: editingCourse.seatsLeft?.trim() || undefined,
    };

    const nextCourses = isNewCourse
      ? [prepared, ...cms.courses]
      : cms.courses.map((c) => (c.id === prepared.id ? prepared : c));

    await runSave({ ...cms, courses: nextCourses }, isNewCourse ? 'Курс добавлен!' : 'Курс обновлён!');
    setEditingCourse(null);
  };

  const handleDuplicateCourse = async (course: CourseItem) => {
    const clone: CourseItem = {
      ...course,
      id: `course-${Date.now()}`,
      title: `${course.title} (копия)`,
      pinned: false,
    };
    const idx = cms.courses.findIndex((c) => c.id === course.id);
    const nextCourses = [...cms.courses];
    nextCourses.splice(idx >= 0 ? idx + 1 : 0, 0, clone);
    await runSave({ ...cms, courses: nextCourses }, `Создана копия курса «${course.title}».`);
  };

  const handleToggleCourseField = async (id: string, field: 'hidden' | 'pinned') => {
    const nextCourses = cms.courses.map((c) =>
      c.id === id ? { ...c, [field]: !c[field] } : c,
    );
    await runSave(
      { ...cms, courses: nextCourses },
      field === 'hidden' ? 'Видимость курса обновлена.' : 'Закрепление курса обновлено.',
    );
  };

  const handleMoveCourse = async (courseId: string, delta: -1 | 1) => {
    const index = cms.courses.findIndex((c) => c.id === courseId);
    const targetIdx = index + delta;
    if (index < 0 || targetIdx < 0 || targetIdx >= cms.courses.length) return;
    const copy = [...cms.courses];
    [copy[index], copy[targetIdx]] = [copy[targetIdx], copy[index]];
    await runSave({ ...cms, courses: copy }, 'Порядок курсов обновлён.');
  };

  const handleDeleteCourse = async (id: string) => {
    const nextCourses = cms.courses.filter((c) => c.id !== id);
    setConfirmDeleteId(null);
    setSelectedCourseIds((prev) => prev.filter((x) => x !== id));
    await runSave({ ...cms, courses: nextCourses }, 'Курс удалён.');
  };

  const handleBulkAction = async (
    action: 'show' | 'hide' | 'status_open' | 'status_few' | 'status_closed' | 'price' | 'delete',
  ) => {
    if (selectedCourseIds.length === 0) return;
    const selectedSet = new Set(selectedCourseIds);
    let nextCourses = cms.courses;
    let msg = 'Массовое действие применено.';

    if (action === 'show') {
      nextCourses = cms.courses.map((c) => (selectedSet.has(c.id) ? { ...c, hidden: false } : c));
      msg = `Показано курсов: ${selectedSet.size}.`;
    } else if (action === 'hide') {
      nextCourses = cms.courses.map((c) => (selectedSet.has(c.id) ? { ...c, hidden: true } : c));
      msg = `Скрыто курсов: ${selectedSet.size}.`;
    } else if (action === 'status_open') {
      nextCourses = cms.courses.map((c) => (selectedSet.has(c.id) ? { ...c, status: 'open' } : c));
      msg = 'Статус изменён на «Набор открыт».';
    } else if (action === 'status_few') {
      nextCourses = cms.courses.map((c) => (selectedSet.has(c.id) ? { ...c, status: 'few_left' } : c));
      msg = 'Статус изменён на «Мало мест».';
    } else if (action === 'status_closed') {
      nextCourses = cms.courses.map((c) => (selectedSet.has(c.id) ? { ...c, status: 'closed' } : c));
      msg = 'Статус изменён на «Набор закрыт».';
    } else if (action === 'price') {
      if (!bulkPriceValue.trim()) {
        setNotice({ type: 'err', text: 'Введите новую стоимость для выбранных курсов.' });
        return;
      }
      nextCourses = cms.courses.map((c) =>
        selectedSet.has(c.id) ? { ...c, price: bulkPriceValue.trim() } : c,
      );
      setBulkPriceValue('');
      msg = 'Стоимость обновлена для выбранных курсов.';
    } else if (action === 'delete') {
      nextCourses = cms.courses.filter((c) => !selectedSet.has(c.id));
      setSelectedCourseIds([]);
      setConfirmBulkDelete(false);
      msg = `Удалено курсов: ${selectedSet.size}.`;
    }

    await runSave({ ...cms, courses: nextCourses }, msg);
  };

  // Schedule CRUD + Reorder + Copy to Day + Rename Day + Clear Day
  const activeScheduleDay =
    cms.scheduleDays.find((d) => d.id === selectedDayId) || cms.scheduleDays[0];

  const handleSaveSlot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSlot || !editingSlot.groupName.trim()) {
      setNotice({ type: 'err', text: 'Укажите название группы.' });
      return;
    }

    const nextDays = cms.scheduleDays.map((day) => {
      if (day.id !== selectedDayId) return day;
      const nextSlots = isNewSlot
        ? [...day.slots, editingSlot]
        : day.slots.map((s) => (s.id === editingSlot.id ? editingSlot : s));
      return { ...day, slots: nextSlots };
    });

    await runSave(
      { ...cms, scheduleDays: nextDays },
      isNewSlot ? 'Занятие добавлено в расписание!' : 'Занятие обновлено!',
    );
    setEditingSlot(null);
  };

  const handleMoveSlot = async (dayId: string, slotId: string, delta: -1 | 1) => {
    const nextDays = cms.scheduleDays.map((day) => {
      if (day.id !== dayId) return day;
      const idx = day.slots.findIndex((s) => s.id === slotId);
      const target = idx + delta;
      if (idx < 0 || target < 0 || target >= day.slots.length) return day;
      const copy = [...day.slots];
      [copy[idx], copy[target]] = [copy[target], copy[idx]];
      return { ...day, slots: copy };
    });
    await runSave({ ...cms, scheduleDays: nextDays }, 'Порядок занятий обновлён.');
  };

  const handleToggleSlotHidden = async (dayId: string, slotId: string) => {
    const nextDays = cms.scheduleDays.map((day) => {
      if (day.id !== dayId) return day;
      return {
        ...day,
        slots: day.slots.map((s) => (s.id === slotId ? { ...s, hidden: !s.hidden } : s)),
      };
    });
    await runSave({ ...cms, scheduleDays: nextDays }, 'Видимость слота обновлена.');
  };

  const handleCopySlotToDay = async (slot: ScheduleSlot, targetDayId: string) => {
    const targetDay = cms.scheduleDays.find((d) => d.id === targetDayId);
    if (!targetDay) return;
    const copied: ScheduleSlot = {
      ...slot,
      id: `${targetDayId}-${Date.now()}`,
    };
    const nextDays = cms.scheduleDays.map((d) =>
      d.id === targetDayId ? { ...d, slots: [...d.slots, copied] } : d,
    );
    await runSave({ ...cms, scheduleDays: nextDays }, `Занятие скопировано в «${targetDay.label}».`);
  };

  const handleDeleteSlot = async (dayId: string, slotId: string) => {
    const nextDays = cms.scheduleDays.map((d) =>
      d.id === dayId ? { ...d, slots: d.slots.filter((s) => s.id !== slotId) } : d,
    );
    setConfirmDeleteId(null);
    await runSave({ ...cms, scheduleDays: nextDays }, 'Занятие удалено из расписания.');
  };

  const handleSaveDayRename = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeScheduleDay || !dayLabelDraft.trim()) return;
    const nextDays = cms.scheduleDays.map((d) =>
      d.id === activeScheduleDay.id
        ? {
            ...d,
            label: dayLabelDraft.trim(),
            short: dayShortDraft.trim() || d.short,
          }
        : d,
    );
    setRenamingDay(false);
    await runSave({ ...cms, scheduleDays: nextDays }, 'Название дня обновлено.');
  };

  const handleClearDay = async (dayId: string) => {
    const nextDays = cms.scheduleDays.map((d) => (d.id === dayId ? { ...d, slots: [] } : d));
    setConfirmClearDay(false);
    await runSave({ ...cms, scheduleDays: nextDays }, 'Список занятий этого дня очищен.');
  };

  // Teachers CRUD + Reorder + Hidden + Duplicate + Propagate rename
  const handleSaveTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTeacher || !editingTeacher.name.trim()) {
      setNotice({ type: 'err', text: 'Укажите имя устазы.' });
      return;
    }

    const trimmedName = editingTeacher.name.trim();
    const updatedTeacher: TeacherItem = { ...editingTeacher, name: trimmedName };
    const nextTeachers = isNewTeacher
      ? [...cms.teachers, updatedTeacher]
      : cms.teachers.map((t) => (t.id === updatedTeacher.id ? updatedTeacher : t));

    let nextCourses = cms.courses;
    let nextDays = cms.scheduleDays;

    if (!isNewTeacher && propagateTeacherRename && originalTeacherName && originalTeacherName !== trimmedName) {
      const oldFull = `Устаза ${originalTeacherName}`;
      const newFull = `Устаза ${trimmedName}`;
      nextCourses = cms.courses.map((c) =>
        c.teacher === oldFull || c.teacher === originalTeacherName ? { ...c, teacher: newFull } : c,
      );
      nextDays = cms.scheduleDays.map((d) => ({
        ...d,
        slots: d.slots.map((s) =>
          s.teacher === oldFull || s.teacher === originalTeacherName ? { ...s, teacher: newFull } : s,
        ),
      }));
    }

    await runSave(
      { ...cms, teachers: nextTeachers, courses: nextCourses, scheduleDays: nextDays },
      isNewTeacher ? 'Преподаватель добавлен!' : 'Информация об устазе обновлена!',
    );
    setEditingTeacher(null);
  };

  const handleMoveTeacher = async (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= cms.teachers.length) return;
    const copy = [...cms.teachers];
    [copy[index], copy[target]] = [copy[target], copy[index]];
    await runSave({ ...cms, teachers: copy }, 'Порядок устаз обновлён.');
  };

  const handleToggleTeacherHidden = async (id: string) => {
    const nextTeachers = cms.teachers.map((t) => (t.id === id ? { ...t, hidden: !t.hidden } : t));
    await runSave({ ...cms, teachers: nextTeachers }, 'Видимость карточки устазы обновлена.');
  };

  const handleDeleteTeacher = async (id: string) => {
    const nextTeachers = cms.teachers.filter((t) => t.id !== id);
    setConfirmDeleteId(null);
    await runSave({ ...cms, teachers: nextTeachers }, 'Карточка устазы удалена.');
  };

  // FAQ & Reviews CRUD
  const handleSaveFaq = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingFaq || !editingFaq.question.trim() || !editingFaq.answer.trim()) {
      setNotice({ type: 'err', text: 'Заполните вопрос и ответ.' });
      return;
    }

    const nextFaq = isNewFaq
      ? [...cms.faqItems, editingFaq]
      : cms.faqItems.map((f) => (f.id === editingFaq.id ? editingFaq : f));

    await runSave(
      { ...cms, faqItems: nextFaq },
      isNewFaq ? 'Вопрос добавлен!' : 'Вопрос обновлён!',
    );
    setEditingFaq(null);
  };

  const handleMoveFaq = async (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= cms.faqItems.length) return;
    const copy = [...cms.faqItems];
    [copy[index], copy[target]] = [copy[target], copy[index]];
    await runSave({ ...cms, faqItems: copy }, 'Порядок вопросов обновлён.');
  };

  const handleToggleFaqHidden = async (id: string) => {
    const nextFaq = cms.faqItems.map((f) => (f.id === id ? { ...f, hidden: !f.hidden } : f));
    await runSave({ ...cms, faqItems: nextFaq }, 'Видимость вопроса обновлена.');
  };

  const handleDeleteFaq = async (id: string) => {
    const nextFaq = cms.faqItems.filter((f) => f.id !== id);
    setConfirmDeleteId(null);
    await runSave({ ...cms, faqItems: nextFaq }, 'Вопрос удалён.');
  };

  const handleSaveReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingReview || !editingReview.author.trim() || !editingReview.text.trim()) {
      setNotice({ type: 'err', text: 'Укажите автора и текст отзыва.' });
      return;
    }

    const nextReviews = isNewReview
      ? [editingReview, ...cms.reviews]
      : cms.reviews.map((r) => (r.id === editingReview.id ? editingReview : r));

    await runSave(
      { ...cms, reviews: nextReviews },
      isNewReview ? 'Отзыв добавлен!' : 'Отзыв обновлён!',
    );
    setEditingReview(null);
  };

  const handleMoveReview = async (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= cms.reviews.length) return;
    const copy = [...cms.reviews];
    [copy[index], copy[target]] = [copy[target], copy[index]];
    await runSave({ ...cms, reviews: copy }, 'Порядок отзывов обновлён.');
  };

  const handleToggleReviewHidden = async (id: string) => {
    const nextReviews = cms.reviews.map((r) => (r.id === id ? { ...r, hidden: !r.hidden } : r));
    await runSave({ ...cms, reviews: nextReviews }, 'Видимость отзыва обновлена.');
  };

  const handleDeleteReview = async (id: string) => {
    const nextReviews = cms.reviews.filter((r) => r.id !== id);
    setConfirmDeleteId(null);
    await runSave({ ...cms, reviews: nextReviews }, 'Отзыв удалён.');
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    await runSave({ ...cms, siteSettings: settingsDraft }, 'Настройки и тексты сайта сохранены!');
  };

  // Backups / Snapshot / Import Handlers
  const handleCreateSnapshot = async (label: string) => {
    setSaving(true);
    try {
      const res = await fetch('/api/moderator/snapshots', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ label }),
      });
      const data = (await res.json()) as {
        snapshots?: CmsSnapshotMeta[];
        auditLog?: AuditLogEntry[];
        error?: string;
      };
      if (!res.ok) {
        setNotice({ type: 'err', text: data.error || 'Не удалось создать снимок.' });
        return;
      }
      if (data.snapshots) {
        setSnapshots(data.snapshots);
        setSnapshotsCount(data.snapshots.length);
      }
      if (data.auditLog) setAuditLog(data.auditLog);
      setNotice({ type: 'ok', text: `Снимок «${label}» сохранён!` });
    } catch {
      setNotice({ type: 'err', text: 'Ошибка сети при создании снимка.' });
    } finally {
      setSaving(false);
    }
  };

  const handleRestoreSnapshot = async (id: string) => {
    setSaving(true);
    try {
      const res = await fetch(`/api/moderator/snapshots/${encodeURIComponent(id)}/restore`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = (await res.json()) as {
        content?: CmsContent;
        snapshots?: CmsSnapshotMeta[];
        auditLog?: AuditLogEntry[];
        error?: string;
      };
      if (!res.ok || !data.content) {
        setNotice({ type: 'err', text: data.error || 'Не удалось откатить версию.' });
        return;
      }
      onCmsReplaced(data.content);
      if (data.snapshots) {
        setSnapshots(data.snapshots);
        setSnapshotsCount(data.snapshots.length);
      }
      if (data.auditLog) setAuditLog(data.auditLog);
      setNotice({ type: 'ok', text: 'Версия сайта восстановлена из снимка!' });
    } catch {
      setNotice({ type: 'err', text: 'Ошибка сети при восстановлении.' });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteSnapshot = async (id: string) => {
    try {
      const res = await fetch(`/api/moderator/snapshots/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = (await res.json()) as { snapshots?: CmsSnapshotMeta[]; error?: string };
      if (!res.ok) {
        setNotice({ type: 'err', text: data.error || 'Не удалось удалить снимок.' });
        return;
      }
      if (data.snapshots) {
        setSnapshots(data.snapshots);
        setSnapshotsCount(data.snapshots.length);
      }
    } catch {
      setNotice({ type: 'err', text: 'Ошибка сети при удалении снимка.' });
    }
  };

  const handleImportJson = async (parsed: unknown) => {
    setSaving(true);
    try {
      const res = await fetch('/api/moderator/import', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(parsed),
      });
      const data = (await res.json()) as {
        content?: CmsContent;
        snapshots?: CmsSnapshotMeta[];
        auditLog?: AuditLogEntry[];
        error?: string;
      };
      if (!res.ok || !data.content) {
        setNotice({ type: 'err', text: data.error || 'Ошибка импорта файла.' });
        return;
      }
      onCmsReplaced(data.content);
      if (data.snapshots) setSnapshots(data.snapshots);
      if (data.auditLog) setAuditLog(data.auditLog);
      setNotice({ type: 'ok', text: 'Резервная копия успешно импортирована и применена!' });
    } catch {
      setNotice({ type: 'err', text: 'Ошибка сети при импорте.' });
    } finally {
      setSaving(false);
    }
  };

  const handleResetConfirm = async () => {
    setSaving(true);
    setNotice(null);
    try {
      await onResetCms();
      setNotice({ type: 'ok', text: 'Контент сайта сброшен к исходному.' });
      void fetchDashboard();
    } catch (err) {
      setNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'Ошибка сброса.',
      });
    } finally {
      setSaving(false);
    }
  };

  const filteredModCourses = useMemo(() => {
    const q = courseSearch.trim().toLowerCase();
    return cms.courses.filter((c) => {
      if (courseCatFilter !== 'all' && c.category !== courseCatFilter) return false;
      if (courseVisFilter === 'visible' && c.hidden) return false;
      if (courseVisFilter === 'hidden' && !c.hidden) return false;
      if (courseVisFilter === 'pinned' && !c.pinned) return false;
      if (courseVisFilter === 'closed' && c.status !== 'closed') return false;
      if (
        q &&
        !c.title.toLowerCase().includes(q) &&
        !c.teacher.toLowerCase().includes(q) &&
        !c.audienceText.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [cms.courses, courseSearch, courseVisFilter, courseCatFilter]);

  const filteredSlots = useMemo(() => {
    const list = activeScheduleDay?.slots || [];
    const q = slotSearch.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (s) =>
        s.groupName.toLowerCase().includes(q) ||
        s.teacher.toLowerCase().includes(q) ||
        s.time.toLowerCase().includes(q),
    );
  }, [activeScheduleDay, slotSearch]);

  const teacherStatsMap = useMemo(() => {
    const map = new Map<string, { courses: number; slots: number }>();
    for (const t of cms.teachers) {
      const needle = t.name.toLowerCase();
      const coursesCount = cms.courses.filter((c) => c.teacher.toLowerCase().includes(needle)).length;
      const slotsCount = cms.scheduleDays.reduce(
        (acc, d) => acc + d.slots.filter((s) => s.teacher.toLowerCase().includes(needle)).length,
        0,
      );
      map.set(t.id, { courses: coursesCount, slots: slotsCount });
    }
    return map;
  }, [cms.teachers, cms.courses, cms.scheduleDays]);

  const inputClass =
    'w-full rounded-xl bg-[#FAFDFC] dark:bg-[#101B15] border border-[#DCE7EC] dark:border-[#263B30] px-3 py-2 text-xs sm:text-sm text-[#1B2A22] dark:text-[#F1F7F3] focus:outline-none focus:border-[#477A18] dark:focus:border-[#7EB83C]';

  const tabs: { id: PanelTab; label: string; Icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'overview', label: 'Обзор', Icon: LayoutDashboard },
    { id: 'courses', label: `Курсы (${cms.courses.length})`, Icon: BookOpen },
    { id: 'schedule', label: 'Расписание', Icon: CalendarDays },
    { id: 'teachers', label: `Устазы (${cms.teachers.length})`, Icon: Users },
    { id: 'faq_reviews', label: `Вопросы и отзывы`, Icon: HelpCircle },
    { id: 'banner_sections', label: 'Баннер и разделы', Icon: Megaphone },
    { id: 'settings', label: 'Тексты и ссылки', Icon: Settings },
    { id: 'backups', label: 'Бэкапы и защита', Icon: ShieldCheck },
  ];

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-[#1B2A22]/60 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="mod-panel-title"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 14, scale: 0.98 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-5xl max-h-[93vh] flex flex-col rounded-2xl bg-white dark:bg-[#15221B] border border-[#DCE7EC] dark:border-[#263B30] shadow-2xl overflow-hidden"
          >
            {/* Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-3.5 bg-[#F1F9FE] dark:bg-[#182820] border-b border-[#DCE7EC] dark:border-[#263B30]">
              <div>
                <h2
                  id="mod-panel-title"
                  className="font-display font-extrabold text-base sm:text-lg text-[#1B2A22] dark:text-[#F1F7F3]"
                >
                  Студия модератора Atfal School
                </h2>
                <p className="text-[11px] text-[#4B5E54] dark:text-[#9DB2A5]">
                  Все правки сохраняются на сервере и автоматически обновляются у всех посетителей
                </p>
              </div>

              <div className="flex items-center gap-2">
                {saving && (
                  <span className="text-xs font-semibold text-[#477A18] dark:text-[#8FD14F]">
                    Сохранение…
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => {
                    onLogout();
                    onClose();
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#DCE7EC] dark:border-[#2C4537] text-xs font-semibold text-[#4B5E54] dark:text-[#C0D1C6] hover:bg-white dark:hover:bg-[#203429] transition-colors cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Выйти</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Закрыть панель"
                  className="p-1.5 rounded-xl text-[#4B5E54] dark:text-[#B4C7BB] hover:text-[#1B2A22] dark:hover:text-white hover:bg-white/80 dark:hover:bg-white/10 transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Section Tabs */}
            <div className="flex flex-wrap items-center gap-1.5 px-4 sm:px-6 py-2.5 border-b border-[#E5EEF2] dark:border-[#21352A] bg-[#FAFDFC] dark:bg-[#111C16]">
              {tabs.map(({ id, label, Icon }) => {
                const active = activeTab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      setActiveTab(id);
                      setNotice(null);
                      setConfirmDeleteId(null);
                      setEditingCourse(null);
                      setEditingSlot(null);
                      setEditingTeacher(null);
                      setEditingFaq(null);
                      setEditingReview(null);
                      if (id === 'overview' || id === 'backups') {
                        void fetchDashboard();
                      }
                    }}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#477A18] dark:bg-[#55911E] text-white'
                        : 'bg-white dark:bg-[#16251E] border border-[#DCE7EC] dark:border-[#263B30] text-[#3E5047] dark:text-[#C0D1C6] hover:bg-[#E9F6FE] dark:hover:bg-[#1E3128]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>

            {/* Feedback Banner */}
            {notice && (
              <div
                className={`mx-4 sm:mx-6 mt-3 rounded-xl px-3.5 py-2 text-xs font-semibold flex items-center justify-between ${
                  notice.type === 'ok'
                    ? 'bg-[#EEF7E3] dark:bg-[#1B3120] text-[#3A6612] dark:text-[#9CE05A] border border-[#CBE4AE] dark:border-[#2E5236]'
                    : 'bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-900/60'
                }`}
              >
                <span>{notice.text}</span>
                <button
                  type="button"
                  onClick={() => setNotice(null)}
                  className="p-0.5 opacity-70 hover:opacity-100 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
              {/* TAB 1: OVERVIEW */}
              {activeTab === 'overview' && (
                <ModeratorOverviewTab
                  cms={cms}
                  snapshotsCount={snapshotsCount}
                  saving={saving}
                  onQuickSnapshot={() => handleCreateSnapshot('Быстрая копия из обзора')}
                  onNavigateTab={(tab, newCourse) => {
                    setActiveTab(tab);
                    if (tab === 'courses' && newCourse) {
                      openCourseForm(createEmptyCourse(cms.siteSettings.channelTelegramUrl), true);
                    }
                    if (tab === 'backups') void fetchDashboard();
                  }}
                />
              )}

              {/* TAB 2: COURSES LIST */}
              {activeTab === 'courses' && !editingCourse && (
                <div className="space-y-3">
                  {/* Search + Filter Bar + Add Button */}
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
                    <div className="flex flex-wrap items-center gap-2 flex-1">
                      <div className="relative flex-1 min-w-[180px] max-w-xs">
                        <Search className="w-3.5 h-3.5 text-[#5A6E63] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="search"
                          value={courseSearch}
                          onChange={(e) => setCourseSearch(e.target.value)}
                          placeholder="Поиск курса или устазы…"
                          className={`${inputClass} pl-8 py-1.5`}
                        />
                      </div>

                      <select
                        value={courseCatFilter}
                        onChange={(e) => setCourseCatFilter(e.target.value as CourseCategory)}
                        className="rounded-xl bg-[#FAFDFC] dark:bg-[#101B15] border border-[#DCE7EC] dark:border-[#263B30] px-2.5 py-1.5 text-xs font-semibold cursor-pointer"
                      >
                        <option value="all">Все разделы</option>
                        {COURSE_CATEGORY_OPTIONS.map((o) => (
                          <option key={o.id} value={o.id}>
                            {o.label}
                          </option>
                        ))}
                      </select>

                      <select
                        value={courseVisFilter}
                        onChange={(e) =>
                          setCourseVisFilter(
                            e.target.value as 'all' | 'visible' | 'hidden' | 'pinned' | 'closed',
                          )
                        }
                        className="rounded-xl bg-[#FAFDFC] dark:bg-[#101B15] border border-[#DCE7EC] dark:border-[#263B30] px-2.5 py-1.5 text-xs font-semibold cursor-pointer"
                      >
                        <option value="all">Все статусы ({cms.courses.length})</option>
                        <option value="visible">Только видимые</option>
                        <option value="hidden">Только скрытые</option>
                        <option value="pinned">Закреплённые</option>
                        <option value="closed">Набор закрыт</option>
                      </select>
                    </div>

                    <button
                      type="button"
                      onClick={() => openCourseForm(createEmptyCourse(cms.siteSettings.channelTelegramUrl), true)}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#477A18] hover:bg-[#3A6612] dark:bg-[#55911E] text-white text-xs sm:text-sm font-semibold py-2 px-3.5 transition-colors shrink-0 cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Добавить курс</span>
                    </button>
                  </div>

                  {/* Bulk Selection Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#DCE7EC] dark:border-[#263B30] bg-[#FAFDFC] dark:bg-[#111C16] px-3 py-2 text-xs">
                    <div className="flex items-center gap-2">
                      <label className="inline-flex items-center gap-1.5 font-semibold cursor-pointer">
                        <input
                          type="checkbox"
                          checked={
                            filteredModCourses.length > 0 &&
                            filteredModCourses.every((c) => selectedCourseIds.includes(c.id))
                          }
                          onChange={(e) => {
                            if (e.target.checked) {
                              setSelectedCourseIds(filteredModCourses.map((c) => c.id));
                            } else {
                              setSelectedCourseIds([]);
                            }
                          }}
                        />
                        <span>Выбрать показанные ({filteredModCourses.length})</span>
                      </label>
                      {selectedCourseIds.length > 0 && (
                        <span className="font-bold text-[#477A18] dark:text-[#8FD14F]">
                          Выбрано: {selectedCourseIds.length}
                        </span>
                      )}
                    </div>

                    {selectedCourseIds.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => void handleBulkAction('show')}
                          className="px-2 py-1 rounded-lg bg-[#EEF7E3] dark:bg-[#1D3122] font-semibold cursor-pointer"
                        >
                          Показать
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleBulkAction('hide')}
                          className="px-2 py-1 rounded-lg bg-[#E9F6FE] dark:bg-[#172820] font-semibold cursor-pointer"
                        >
                          Скрыть
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleBulkAction('status_open')}
                          className="px-2 py-1 rounded-lg border border-[#DCE7EC] dark:border-[#263B30] font-semibold cursor-pointer"
                        >
                          Набор открыт
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleBulkAction('status_few')}
                          className="px-2 py-1 rounded-lg border border-[#DCE7EC] dark:border-[#263B30] font-semibold cursor-pointer"
                        >
                          Мало мест
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleBulkAction('status_closed')}
                          className="px-2 py-1 rounded-lg border border-[#DCE7EC] dark:border-[#263B30] font-semibold cursor-pointer"
                        >
                          Закрыть набор
                        </button>
                        <div className="inline-flex items-center gap-1">
                          <input
                            type="text"
                            value={bulkPriceValue}
                            onChange={(e) => setBulkPriceValue(e.target.value)}
                            placeholder="Цена…"
                            className="w-24 rounded-lg border border-[#DCE7EC] dark:border-[#263B30] bg-white dark:bg-[#0F1914] px-2 py-1 text-xs"
                          />
                          <button
                            type="button"
                            onClick={() => void handleBulkAction('price')}
                            className="px-2 py-1 rounded-lg bg-[#FEF8D8] dark:bg-[#2B2616] font-semibold cursor-pointer"
                          >
                            Задать цену
                          </button>
                        </div>
                        {confirmBulkDelete ? (
                          <button
                            type="button"
                            onClick={() => void handleBulkAction('delete')}
                            className="px-2.5 py-1 rounded-lg bg-red-600 text-white font-semibold cursor-pointer"
                          >
                            Удалить {selectedCourseIds.length}?
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmBulkDelete(true)}
                            className="px-2 py-1 rounded-lg border border-red-200 dark:border-red-900/50 text-red-600 dark:text-red-400 font-semibold cursor-pointer"
                          >
                            Удалить
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Course Rows */}
                  <div className="space-y-2">
                    {filteredModCourses.map((course) => {
                      const checked = selectedCourseIds.includes(course.id);
                      const globalIdx = cms.courses.findIndex((c) => c.id === course.id);
                      return (
                        <div
                          key={course.id}
                          className={`rounded-xl border p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 ${
                            course.hidden
                              ? 'border-dashed border-amber-300 dark:border-amber-800 bg-amber-50/40 dark:bg-amber-950/10 opacity-80'
                              : 'border-[#DCE7EC] dark:border-[#263B30] bg-[#FAFDFC] dark:bg-[#111C16]'
                          }`}
                        >
                          <div className="flex items-start gap-2.5 min-w-0">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={(e) => {
                                setConfirmBulkDelete(false);
                                setSelectedCourseIds((prev) =>
                                  e.target.checked
                                    ? [...prev, course.id]
                                    : prev.filter((x) => x !== course.id),
                                );
                              }}
                              className="mt-1 cursor-pointer"
                            />
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold text-[#477A18] dark:text-[#8FD14F]">
                                <span>{course.categoryLabel}</span>
                                <span>·</span>
                                <span>{course.price}</span>
                                {course.pinned && (
                                  <span className="px-1.5 py-0.5 rounded bg-[#FEF8D8] dark:bg-[#2B2616] text-[#6B5A12] dark:text-[#F5DE78]">
                                    Закреплён
                                  </span>
                                )}
                                {course.hidden && (
                                  <span className="px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-300">
                                    Скрыт с сайта
                                  </span>
                                )}
                                {course.status === 'closed' && (
                                  <span className="px-1.5 py-0.5 rounded bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-300">
                                    Набор закрыт
                                  </span>
                                )}
                                {course.statusBadge && (
                                  <span className="px-1.5 py-0.5 rounded bg-[#EEF7E3] dark:bg-[#1D3122]">
                                    {course.statusBadge}
                                  </span>
                                )}
                              </div>
                              <div className="font-display font-bold text-sm text-[#1B2A22] dark:text-[#F1F7F3] truncate">
                                {course.title}
                              </div>
                              <div className="text-xs text-[#4B5E54] dark:text-[#9EB3A6] truncate">
                                {course.teacher} · {course.schedule[0] || 'Расписание не указано'}
                              </div>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => void handleToggleCourseField(course.id, 'pinned')}
                              title={course.pinned ? 'Открепить' : 'Закрепить в начале'}
                              className={`p-1.5 rounded-lg border cursor-pointer ${
                                course.pinned
                                  ? 'border-[#E7CE55] bg-[#FEF8D8] text-[#6B5A12]'
                                  : 'border-[#DCE7EC] dark:border-[#263B30] text-[#5A6E63]'
                              }`}
                            >
                              <Pin className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleToggleCourseField(course.id, 'hidden')}
                              title={course.hidden ? 'Показать на сайте' : 'Скрыть с сайта'}
                              className="p-1.5 rounded-lg border border-[#DCE7EC] dark:border-[#263B30] text-[#4B5E54] dark:text-[#AFC2B6] hover:bg-white dark:hover:bg-[#1B2C23] cursor-pointer"
                            >
                              {course.hidden ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDuplicateCourse(course)}
                              title="Создать копию курса"
                              className="p-1.5 rounded-lg border border-[#DCE7EC] dark:border-[#263B30] text-[#4B5E54] dark:text-[#AFC2B6] hover:bg-white dark:hover:bg-[#1B2C23] cursor-pointer"
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleMoveCourse(course.id, -1)}
                              disabled={globalIdx === 0 || saving}
                              title="Выше"
                              className="p-1.5 rounded-lg border border-[#DCE7EC] dark:border-[#263B30] text-[#4B5E54] dark:text-[#AFC2B6] disabled:opacity-35 cursor-pointer"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleMoveCourse(course.id, 1)}
                              disabled={globalIdx === cms.courses.length - 1 || saving}
                              title="Ниже"
                              className="p-1.5 rounded-lg border border-[#DCE7EC] dark:border-[#263B30] text-[#4B5E54] dark:text-[#AFC2B6] disabled:opacity-35 cursor-pointer"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => openCourseForm(course, false)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#E9F6FE] dark:bg-[#172820] text-[#1B2A22] dark:text-[#E2EFE6] text-xs font-semibold hover:bg-[#D4EEFC] cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                              <span>Изменить</span>
                            </button>
                            {confirmDeleteId === course.id ? (
                              <button
                                type="button"
                                onClick={() => void handleDeleteCourse(course.id)}
                                className="px-2.5 py-1.5 rounded-lg bg-red-600 text-white text-xs font-semibold cursor-pointer"
                              >
                                Удалить точно?
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(course.id)}
                                title="Удалить курс"
                                className="p-1.5 rounded-lg border border-red-200 dark:border-red-900/50 text-red-600 dark:text-red-400 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* COURSE EDIT FORM */}
              {activeTab === 'courses' && editingCourse && (
                <form onSubmit={handleSaveCourse} className="space-y-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-display font-extrabold text-base text-[#1B2A22] dark:text-[#F1F7F3]">
                      {isNewCourse ? 'Новый курс' : 'Редактирование курса'}
                    </h3>
                    <div className="flex items-center gap-3">
                      {!isNewCourse && (
                        <button
                          type="button"
                          onClick={() => {
                            const targetCourse = editingCourse;
                            setActiveTab('schedule');
                            setEditingCourse(null);
                            setIsNewSlot(true);
                            setEditingSlot({
                              id: `${selectedDayId}-${Date.now()}`,
                              time: '18:00',
                              courseId: targetCourse.id,
                              groupName: targetCourse.title,
                              teacher: targetCourse.teacher,
                              audience: targetCourse.audienceText,
                              tone: targetCourse.accentTone,
                            });
                          }}
                          className="text-xs font-semibold text-[#477A18] dark:text-[#8FD14F] hover:underline cursor-pointer"
                        >
                          + Добавить слот в расписание
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setEditingCourse(null)}
                        className="text-xs font-semibold text-[#4B5E54] dark:text-[#B4C7BB] hover:underline cursor-pointer"
                      >
                        Назад к списку
                      </button>
                    </div>
                  </div>

                  {/* Live Card Preview */}
                  <div className="rounded-xl border border-[#DCE7EC] dark:border-[#263B30] bg-[#FAFDFC] dark:bg-[#111C16] p-3 flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-[11px] font-semibold text-[#477A18] dark:text-[#8FD14F]">
                        Мини-предпросмотр: {editingCourse.categoryLabel} · {editingCourse.audienceText}
                      </div>
                      <div className="font-display font-extrabold text-sm text-[#1B2A22] dark:text-[#F1F7F3] truncate">
                        {editingCourse.title || 'Название нового курса'}
                      </div>
                      <div className="text-xs text-[#4B5E54] dark:text-[#ADC1B4]">
                        {editingCourse.teacher} · {editingCourse.price}
                        {editingCourse.statusBadge ? ` · ${editingCourse.statusBadge}` : ''}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 text-xs font-semibold">
                      <label className="inline-flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(editingCourse.pinned)}
                          onChange={(e) =>
                            setEditingCourse({ ...editingCourse, pinned: e.target.checked })
                          }
                        />
                        <span>Закрепить вверху</span>
                      </label>
                      <label className="inline-flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(editingCourse.hidden)}
                          onChange={(e) =>
                            setEditingCourse({ ...editingCourse, hidden: e.target.checked })
                          }
                        />
                        <span>Скрыть с сайта</span>
                      </label>
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-3">
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold mb-1">Название курса *</label>
                      <input
                        type="text"
                        required
                        value={editingCourse.title}
                        onChange={(e) => setEditingCourse({ ...editingCourse, title: e.target.value })}
                        className={inputClass}
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold mb-1">Раздел (фильтр)</label>
                      <select
                        value={editingCourse.category}
                        onChange={(e) => {
                          const cat = e.target.value as Exclude<CourseCategory, 'all'>;
                          const matched = COURSE_CATEGORY_OPTIONS.find((o) => o.id === cat);
                          setEditingCourse({
                            ...editingCourse,
                            category: cat,
                            categoryLabel: matched ? matched.label : editingCourse.categoryLabel,
                          });
                        }}
                        className={inputClass}
                      >
                        {COURSE_CATEGORY_OPTIONS.map((opt) => (
                          <option key={opt.id} value={opt.id}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold mb-1">Возраст и группа (подпись сверху)</label>
                      <input
                        type="text"
                        value={editingCourse.audienceText}
                        onChange={(e) =>
                          setEditingCourse({ ...editingCourse, audienceText: e.target.value })
                        }
                        className={inputClass}
                      />
                    </div>

                    {/* Status / Badge / Seats */}
                    <div>
                      <label className="block text-xs font-semibold mb-1">Статус набора</label>
                      <select
                        value={editingCourse.status || 'open'}
                        onChange={(e) =>
                          setEditingCourse({
                            ...editingCourse,
                            status: e.target.value as CourseStatus,
                          })
                        }
                        className={inputClass}
                      >
                        {STATUS_OPTIONS.map((opt) => (
                          <option key={opt.id} value={opt.id}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-xs font-semibold mb-1">Метка (по желанию)</label>
                        <input
                          type="text"
                          value={editingCourse.statusBadge || ''}
                          onChange={(e) =>
                            setEditingCourse({ ...editingCourse, statusBadge: e.target.value })
                          }
                          placeholder="Напр.: Старт 15 дек"
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold mb-1">Свободных мест</label>
                        <input
                          type="text"
                          value={editingCourse.seatsLeft || ''}
                          onChange={(e) =>
                            setEditingCourse({ ...editingCourse, seatsLeft: e.target.value })
                          }
                          placeholder="Напр.: 2 места"
                          className={inputClass}
                        />
                      </div>
                    </div>

                    <div className="sm:col-span-2">
                      <span className="block text-xs font-semibold mb-1">Фильтры аудитории</span>
                      <div className="flex flex-wrap gap-2">
                        {AUDIENCE_CHOICES.map((aud) => {
                          const checked = editingCourse.audiences.includes(aud.id);
                          return (
                            <label
                              key={aud.id}
                              className="inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-lg border border-[#DCE7EC] dark:border-[#263B30] cursor-pointer"
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={(e) => {
                                  const next = e.target.checked
                                    ? [...editingCourse.audiences, aud.id]
                                    : editingCourse.audiences.filter((x) => x !== aud.id);
                                  setEditingCourse({
                                    ...editingCourse,
                                    audiences: next.length > 0 ? next : ['primary'],
                                  });
                                }}
                              />
                              <span>{aud.label}</span>
                            </label>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold mb-1">Преподаватель</label>
                      <input
                        type="text"
                        value={editingCourse.teacher}
                        onChange={(e) => setEditingCourse({ ...editingCourse, teacher: e.target.value })}
                        className={inputClass}
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold mb-1">Об устазе (кратко)</label>
                      <input
                        type="text"
                        value={editingCourse.teacherBio}
                        onChange={(e) =>
                          setEditingCourse({ ...editingCourse, teacherBio: e.target.value })
                        }
                        className={inputClass}
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold mb-1">Стоимость</label>
                      <input
                        type="text"
                        value={editingCourse.price}
                        onChange={(e) => setEditingCourse({ ...editingCourse, price: e.target.value })}
                        className={inputClass}
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold mb-1">Примечание к цене</label>
                      <input
                        type="text"
                        value={editingCourse.priceNote || ''}
                        onChange={(e) =>
                          setEditingCourse({ ...editingCourse, priceNote: e.target.value })
                        }
                        className={inputClass}
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold mb-1">Цвет карточки</label>
                      <select
                        value={editingCourse.accentTone}
                        onChange={(e) =>
                          setEditingCourse({
                            ...editingCourse,
                            accentTone: e.target.value as AccentTone,
                          })
                        }
                        className={inputClass}
                      >
                        {TONE_OPTIONS.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold mb-1">Иллюстрация</label>
                      <select
                        value={editingCourse.illustrationType}
                        onChange={(e) =>
                          setEditingCourse({
                            ...editingCourse,
                            illustrationType: e.target.value as IllustrationType,
                          })
                        }
                        className={inputClass}
                      >
                        {ILLUSTRATION_OPTIONS.map((opt) => (
                          <option key={opt.id} value={opt.id}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold mb-1">Описание курса</label>
                      <textarea
                        rows={2}
                        value={editingCourse.shortDescription}
                        onChange={(e) =>
                          setEditingCourse({ ...editingCourse, shortDescription: e.target.value })
                        }
                        className={inputClass}
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Заголовок списка («Что входит в программу»)
                      </label>
                      <input
                        type="text"
                        value={editingCourse.highlightsTitle || ''}
                        onChange={(e) =>
                          setEditingCourse({ ...editingCourse, highlightsTitle: e.target.value })
                        }
                        placeholder="Что входит в программу"
                        className={`${inputClass} mb-2`}
                      />
                      <label className="block text-xs font-semibold mb-1">
                        Пункты программы (каждый с новой строки)
                      </label>
                      <textarea
                        rows={4}
                        value={highlightsDraft}
                        onChange={(e) => setHighlightsDraft(e.target.value)}
                        className={inputClass}
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Расписание (с новой строки)
                      </label>
                      <textarea
                        rows={3}
                        value={scheduleDraft}
                        onChange={(e) => setScheduleDraft(e.target.value)}
                        className={inputClass}
                      />
                      <label className="block text-xs font-semibold mt-2 mb-1">
                        Условия обучения (с новой строки)
                      </label>
                      <textarea
                        rows={3}
                        value={conditionsDraft}
                        onChange={(e) => setConditionsDraft(e.target.value)}
                        className={inputClass}
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold mb-1">Ссылка на пост в Telegram</label>
                      <input
                        type="url"
                        value={editingCourse.telegramPostUrl}
                        onChange={(e) =>
                          setEditingCourse({ ...editingCourse, telegramPostUrl: e.target.value })
                        }
                        className={inputClass}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setEditingCourse(null)}
                      className="px-4 py-2 rounded-xl text-xs font-semibold text-[#4B5E54] dark:text-[#B4C7BB] cursor-pointer"
                    >
                      Отмена
                    </button>
                    <button
                      type="submit"
                      disabled={saving}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#477A18] hover:bg-[#3A6612] dark:bg-[#55911E] text-white text-xs sm:text-sm font-semibold py-2 px-5 cursor-pointer"
                    >
                      <Save className="w-4 h-4" />
                      <span>Сохранить курс</span>
                    </button>
                  </div>
                </form>
              )}

              {/* TAB 3: SCHEDULE PRO */}
              {activeTab === 'schedule' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap gap-1.5">
                      {cms.scheduleDays.map((day) => (
                        <button
                          key={day.id}
                          type="button"
                          onClick={() => {
                            setSelectedDayId(day.id);
                            setEditingSlot(null);
                            setRenamingDay(false);
                            setConfirmClearDay(false);
                          }}
                          className={`px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
                            day.id === selectedDayId
                              ? 'bg-[#477A18] dark:bg-[#55911E] text-white'
                              : 'bg-[#F1F9FE] dark:bg-[#17261F] text-[#3E5047] dark:text-[#C0D1C6]'
                          }`}
                        >
                          {day.label} ({day.slots.length})
                        </button>
                      ))}
                    </div>

                    {!editingSlot && activeScheduleDay && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setDayLabelDraft(activeScheduleDay.label);
                            setDayShortDraft(activeScheduleDay.short);
                            setRenamingDay((p) => !p);
                          }}
                          className="px-2.5 py-1.5 rounded-xl border border-[#DCE7EC] dark:border-[#263B30] text-xs font-semibold cursor-pointer"
                        >
                          Переименовать день
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setIsNewSlot(true);
                            setEditingSlot({
                              id: `${activeScheduleDay.id}-${Date.now()}`,
                              time: '18:00',
                              courseId: cms.courses[0]?.id || '',
                              groupName: '',
                              teacher: 'Устаза ',
                              audience: '',
                              tone: 'green',
                              hidden: false,
                            });
                          }}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[#477A18] dark:bg-[#55911E] text-white text-xs font-semibold py-2 px-3.5 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Добавить занятие</span>
                        </button>
                      </div>
                    )}
                  </div>

                  {renamingDay && activeScheduleDay && (
                    <form
                      onSubmit={handleSaveDayRename}
                      className="flex flex-wrap items-end gap-2 rounded-xl border border-[#DCE7EC] dark:border-[#263B30] bg-[#FAFDFC] dark:bg-[#111C16] p-3"
                    >
                      <div className="flex-1 min-w-[160px]">
                        <label className="block text-[11px] font-semibold mb-1">Полное название дня</label>
                        <input
                          type="text"
                          value={dayLabelDraft}
                          onChange={(e) => setDayLabelDraft(e.target.value)}
                          className={inputClass}
                        />
                      </div>
                      <div className="w-28">
                        <label className="block text-[11px] font-semibold mb-1">Сокращение</label>
                        <input
                          type="text"
                          value={dayShortDraft}
                          onChange={(e) => setDayShortDraft(e.target.value)}
                          className={inputClass}
                        />
                      </div>
                      <button
                        type="submit"
                        className="px-3.5 py-2 rounded-xl bg-[#477A18] text-white text-xs font-semibold cursor-pointer"
                      >
                        Сохранить
                      </button>
                    </form>
                  )}

                  {!editingSlot && activeScheduleDay && activeScheduleDay.slots.length > 0 && (
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="relative w-full sm:w-64">
                        <Search className="w-3.5 h-3.5 text-[#5A6E63] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="search"
                          value={slotSearch}
                          onChange={(e) => setSlotSearch(e.target.value)}
                          placeholder="Фильтр по группе или устазе…"
                          className={`${inputClass} pl-8 py-1.5`}
                        />
                      </div>
                      {confirmClearDay ? (
                        <button
                          type="button"
                          onClick={() => void handleClearDay(activeScheduleDay.id)}
                          className="px-3 py-1.5 rounded-xl bg-red-600 text-white text-xs font-semibold cursor-pointer"
                        >
                          Очистить весь день?
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmClearDay(true)}
                          className="px-3 py-1.5 rounded-xl border border-red-200 dark:border-red-900/50 text-red-600 dark:text-red-400 text-xs font-semibold cursor-pointer"
                        >
                          Очистить день
                        </button>
                      )}
                    </div>
                  )}

                  {editingSlot ? (
                    <form
                      onSubmit={handleSaveSlot}
                      className="grid sm:grid-cols-2 gap-3 rounded-xl border border-[#DCE7EC] dark:border-[#263B30] p-4 bg-[#FAFDFC] dark:bg-[#111C16]"
                    >
                      <div>
                        <label className="block text-xs font-semibold mb-1">Время (МСК)</label>
                        <input
                          type="text"
                          value={editingSlot.time}
                          onChange={(e) => setEditingSlot({ ...editingSlot, time: e.target.value })}
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold mb-1">Связанный курс</label>
                        <select
                          value={editingSlot.courseId}
                          onChange={(e) => {
                            const nextId = e.target.value;
                            const chosen = cms.courses.find((c) => c.id === nextId);
                            setEditingSlot((prev) => {
                              if (!prev) return prev;
                              if (isNewSlot && chosen && !prev.groupName.trim()) {
                                return {
                                  ...prev,
                                  courseId: nextId,
                                  groupName: chosen.title,
                                  teacher: chosen.teacher,
                                  audience: chosen.audienceText,
                                  tone: chosen.accentTone,
                                };
                              }
                              return { ...prev, courseId: nextId };
                            });
                          }}
                          className={inputClass}
                        >
                          {cms.courses.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.title}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-semibold mb-1">Название группы *</label>
                        <input
                          type="text"
                          required
                          value={editingSlot.groupName}
                          onChange={(e) =>
                            setEditingSlot({ ...editingSlot, groupName: e.target.value })
                          }
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold mb-1">Устаза</label>
                        <input
                          type="text"
                          value={editingSlot.teacher}
                          onChange={(e) =>
                            setEditingSlot({ ...editingSlot, teacher: e.target.value })
                          }
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold mb-1">Аудитория</label>
                        <input
                          type="text"
                          value={editingSlot.audience}
                          onChange={(e) =>
                            setEditingSlot({ ...editingSlot, audience: e.target.value })
                          }
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold mb-1">Цвет карточки</label>
                        <select
                          value={editingSlot.tone}
                          onChange={(e) =>
                            setEditingSlot({
                              ...editingSlot,
                              tone: e.target.value as AccentTone,
                            })
                          }
                          className={inputClass}
                        >
                          {TONE_OPTIONS.map((t) => (
                            <option key={t.id} value={t.id}>
                              {t.label}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="flex items-end">
                        <label className="inline-flex items-center gap-2 text-xs font-semibold pb-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={Boolean(editingSlot.hidden)}
                            onChange={(e) =>
                              setEditingSlot({ ...editingSlot, hidden: e.target.checked })
                            }
                          />
                          <span>Скрыть слот от посетителей</span>
                        </label>
                      </div>
                      <div className="sm:col-span-2 flex justify-end gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => setEditingSlot(null)}
                          className="px-3.5 py-1.5 rounded-xl text-xs font-semibold text-[#4B5E54] dark:text-[#B4C7BB] cursor-pointer"
                        >
                          Отмена
                        </button>
                        <button
                          type="submit"
                          disabled={saving}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[#477A18] dark:bg-[#55911E] text-white text-xs font-semibold py-2 px-4 cursor-pointer"
                        >
                          <Save className="w-3.5 h-3.5" />
                          <span>Сохранить</span>
                        </button>
                      </div>
                    </form>
                  ) : (
                    <div className="space-y-2">
                      {filteredSlots.map((slot, idx) => (
                        <div
                          key={slot.id}
                          className={`rounded-xl border p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 ${
                            slot.hidden
                              ? 'border-dashed border-amber-300 dark:border-amber-800 bg-amber-50/40 dark:bg-amber-950/10 opacity-80'
                              : 'border-[#DCE7EC] dark:border-[#263B30] bg-[#FAFDFC] dark:bg-[#111C16]'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="text-[11px] font-bold text-[#477A18] dark:text-[#8FD14F]">
                              {slot.time} · {slot.audience}
                              {slot.hidden && (
                                <span className="ml-2 px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-300">
                                  Скрыт
                                </span>
                              )}
                            </div>
                            <div className="font-bold text-xs sm:text-sm text-[#1B2A22] dark:text-[#F1F7F3] truncate">
                              {slot.groupName}
                            </div>
                            <div className="text-xs text-[#4B5E54] dark:text-[#9EB3A6] truncate">
                              {slot.teacher}
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                            <select
                              value={copySlotTargetDay[slot.id] || ''}
                              onChange={(e) => {
                                const targetDay = e.target.value;
                                if (!targetDay) return;
                                void handleCopySlotToDay(slot, targetDay);
                                setCopySlotTargetDay((prev) => ({ ...prev, [slot.id]: '' }));
                              }}
                              className="rounded-lg border border-[#DCE7EC] dark:border-[#263B30] bg-white dark:bg-[#0F1914] px-2 py-1 text-[11px] font-semibold cursor-pointer"
                            >
                              <option value="">Копировать в день…</option>
                              {cms.scheduleDays
                                .filter((d) => d.id !== activeScheduleDay?.id)
                                .map((d) => (
                                  <option key={d.id} value={d.id}>
                                    {d.label}
                                  </option>
                                ))}
                            </select>

                            <button
                              type="button"
                              onClick={() => void handleToggleSlotHidden(activeScheduleDay.id, slot.id)}
                              title={slot.hidden ? 'Показать' : 'Скрыть'}
                              className="p-1.5 rounded-lg border border-[#DCE7EC] dark:border-[#263B30] cursor-pointer"
                            >
                              {slot.hidden ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleMoveSlot(activeScheduleDay.id, slot.id, -1)}
                              disabled={idx === 0 || saving}
                              className="p-1.5 rounded-lg border border-[#DCE7EC] dark:border-[#263B30] disabled:opacity-35 cursor-pointer"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleMoveSlot(activeScheduleDay.id, slot.id, 1)}
                              disabled={idx === filteredSlots.length - 1 || saving}
                              className="p-1.5 rounded-lg border border-[#DCE7EC] dark:border-[#263B30] disabled:opacity-35 cursor-pointer"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setIsNewSlot(false);
                                setEditingSlot({ ...slot });
                              }}
                              className="px-2.5 py-1.5 rounded-lg bg-[#E9F6FE] dark:bg-[#172820] text-xs font-semibold cursor-pointer"
                            >
                              Изменить
                            </button>
                            {confirmDeleteId === slot.id ? (
                              <button
                                type="button"
                                onClick={() => void handleDeleteSlot(activeScheduleDay.id, slot.id)}
                                className="px-2.5 py-1.5 rounded-lg bg-red-600 text-white text-xs font-semibold cursor-pointer"
                              >
                                Удалить?
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(slot.id)}
                                className="p-1.5 rounded-lg border border-red-200 dark:border-red-900/50 text-red-600 dark:text-red-400 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                      {filteredSlots.length === 0 && (
                        <p className="text-xs text-[#4B5E54] dark:text-[#9EB3A6] py-4 text-center">
                          Занятий в этом списке пока нет.
                        </p>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 4: TEACHERS PRO */}
              {activeTab === 'teachers' && (
                <div className="space-y-3">
                  {!editingTeacher && (
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => {
                          setIsNewTeacher(true);
                          setOriginalTeacherName('');
                          setEditingTeacher({
                            id: `teacher-${Date.now()}`,
                            name: '',
                            role: '',
                            bio: '',
                            tone: 'green',
                            hidden: false,
                          });
                        }}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#477A18] dark:bg-[#55911E] text-white text-xs font-semibold py-2 px-3.5 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Добавить устазу</span>
                      </button>
                    </div>
                  )}

                  {editingTeacher ? (
                    <form
                      onSubmit={handleSaveTeacher}
                      className="grid sm:grid-cols-2 gap-3 rounded-xl border border-[#DCE7EC] dark:border-[#263B30] p-4 bg-[#FAFDFC] dark:bg-[#111C16]"
                    >
                      <div>
                        <label className="block text-xs font-semibold mb-1">Имя (без слова «Устаза») *</label>
                        <input
                          type="text"
                          required
                          value={editingTeacher.name}
                          onChange={(e) =>
                            setEditingTeacher({ ...editingTeacher, name: e.target.value })
                          }
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold mb-1">Направления</label>
                        <input
                          type="text"
                          value={editingTeacher.role}
                          onChange={(e) =>
                            setEditingTeacher({ ...editingTeacher, role: e.target.value })
                          }
                          className={inputClass}
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-semibold mb-1">О преподавателе</label>
                        <textarea
                          rows={3}
                          value={editingTeacher.bio}
                          onChange={(e) =>
                            setEditingTeacher({ ...editingTeacher, bio: e.target.value })
                          }
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold mb-1">Цвет карточки</label>
                        <select
                          value={editingTeacher.tone}
                          onChange={(e) =>
                            setEditingTeacher({
                              ...editingTeacher,
                              tone: e.target.value as AccentTone,
                            })
                          }
                          className={inputClass}
                        >
                          {TONE_OPTIONS.map((t) => (
                            <option key={t.id} value={t.id}>
                              {t.label}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="flex flex-col justify-end gap-1.5 text-xs font-semibold">
                        <label className="inline-flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={Boolean(editingTeacher.hidden)}
                            onChange={(e) =>
                              setEditingTeacher({ ...editingTeacher, hidden: e.target.checked })
                            }
                          />
                          <span>Скрыть карточку на сайте</span>
                        </label>
                        {!isNewTeacher && (
                          <label className="inline-flex items-center gap-2 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={propagateTeacherRename}
                              onChange={(e) => setPropagateTeacherRename(e.target.checked)}
                            />
                            <span>Обновить имя во всех её курсах и расписании</span>
                          </label>
                        )}
                      </div>
                      <div className="sm:col-span-2 flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingTeacher(null)}
                          className="px-3.5 py-1.5 rounded-xl text-xs font-semibold text-[#4B5E54] dark:text-[#B4C7BB] cursor-pointer"
                        >
                          Отмена
                        </button>
                        <button
                          type="submit"
                          disabled={saving}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[#477A18] dark:bg-[#55911E] text-white text-xs font-semibold py-2 px-4 cursor-pointer"
                        >
                          <Save className="w-3.5 h-3.5" />
                          <span>Сохранить</span>
                        </button>
                      </div>
                    </form>
                  ) : (
                    <div className="space-y-2">
                      {cms.teachers.map((t, idx) => {
                        const counts = teacherStatsMap.get(t.id) || { courses: 0, slots: 0 };
                        return (
                          <div
                            key={t.id}
                            className={`rounded-xl border p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 ${
                              t.hidden
                                ? 'border-dashed border-amber-300 dark:border-amber-800 bg-amber-50/40 dark:bg-amber-950/10 opacity-80'
                                : 'border-[#DCE7EC] dark:border-[#263B30] bg-[#FAFDFC] dark:bg-[#111C16]'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold text-[#477A18] dark:text-[#8FD14F]">
                                <span>{t.role}</span>
                                <span className="text-[#5A6E63] dark:text-[#8CA396]">
                                  · Курсов: {counts.courses} · Слотов: {counts.slots}
                                </span>
                                {t.hidden && (
                                  <span className="px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-300">
                                    Скрыта
                                  </span>
                                )}
                              </div>
                              <div className="font-bold text-sm text-[#1B2A22] dark:text-[#F1F7F3]">
                                Устаза {t.name}
                              </div>
                              <div className="text-xs text-[#4B5E54] dark:text-[#9EB3A6] line-clamp-1">
                                {t.bio}
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => void handleToggleTeacherHidden(t.id)}
                                className="p-1.5 rounded-lg border border-[#DCE7EC] dark:border-[#263B30] cursor-pointer"
                              >
                                {t.hidden ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleMoveTeacher(idx, -1)}
                                disabled={idx === 0 || saving}
                                className="p-1.5 rounded-lg border border-[#DCE7EC] dark:border-[#263B30] disabled:opacity-35 cursor-pointer"
                              >
                                <ArrowUp className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleMoveTeacher(idx, 1)}
                                disabled={idx === cms.teachers.length - 1 || saving}
                                className="p-1.5 rounded-lg border border-[#DCE7EC] dark:border-[#263B30] disabled:opacity-35 cursor-pointer"
                              >
                                <ArrowDown className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setIsNewTeacher(false);
                                  setOriginalTeacherName(t.name);
                                  setPropagateTeacherRename(true);
                                  setEditingTeacher({ ...t });
                                }}
                                className="px-2.5 py-1.5 rounded-lg bg-[#E9F6FE] dark:bg-[#172820] text-xs font-semibold cursor-pointer"
                              >
                                Изменить
                              </button>
                              {confirmDeleteId === t.id ? (
                                <button
                                  type="button"
                                  onClick={() => void handleDeleteTeacher(t.id)}
                                  className="px-2.5 py-1.5 rounded-lg bg-red-600 text-white text-xs font-semibold cursor-pointer"
                                >
                                  Удалить?
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(t.id)}
                                  className="p-1.5 rounded-lg border border-red-200 dark:border-red-900/50 text-red-600 dark:text-red-400 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 5: FAQ & REVIEWS */}
              {activeTab === 'faq_reviews' && (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setFaqReviewSubTab('faq');
                          setEditingFaq(null);
                          setEditingReview(null);
                        }}
                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
                          faqReviewSubTab === 'faq'
                            ? 'bg-[#477A18] text-white'
                            : 'bg-[#F1F9FE] dark:bg-[#17261F] text-[#3E5047] dark:text-[#C0D1C6]'
                        }`}
                      >
                        Частые вопросы ({cms.faqItems.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setFaqReviewSubTab('reviews');
                          setEditingFaq(null);
                          setEditingReview(null);
                        }}
                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
                          faqReviewSubTab === 'reviews'
                            ? 'bg-[#477A18] text-white'
                            : 'bg-[#F1F9FE] dark:bg-[#17261F] text-[#3E5047] dark:text-[#C0D1C6]'
                        }`}
                      >
                        Отзывы родителей ({cms.reviews.length})
                      </button>
                    </div>

                    {faqReviewSubTab === 'faq' && !editingFaq && (
                      <button
                        type="button"
                        onClick={() => {
                          setIsNewFaq(true);
                          setEditingFaq({
                            id: `faq-${Date.now()}`,
                            question: '',
                            answer: '',
                            hidden: false,
                          });
                        }}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#477A18] dark:bg-[#55911E] text-white text-xs font-semibold py-2 px-3.5 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Добавить вопрос</span>
                      </button>
                    )}

                    {faqReviewSubTab === 'reviews' && !editingReview && (
                      <button
                        type="button"
                        onClick={() => {
                          setIsNewReview(true);
                          setEditingReview({
                            id: `rev-${Date.now()}`,
                            author: '',
                            courseLabel: '',
                            text: '',
                            dateLabel: 'Отзыв родителя',
                            tone: 'green',
                            hidden: false,
                          });
                        }}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#477A18] dark:bg-[#55911E] text-white text-xs font-semibold py-2 px-3.5 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Добавить отзыв</span>
                      </button>
                    )}
                  </div>

                  {/* SUB-TAB A: FAQ */}
                  {faqReviewSubTab === 'faq' &&
                    (editingFaq ? (
                      <form
                        onSubmit={handleSaveFaq}
                        className="space-y-3 rounded-xl border border-[#DCE7EC] dark:border-[#263B30] p-4 bg-[#FAFDFC] dark:bg-[#111C16]"
                      >
                        <div>
                          <label className="block text-xs font-semibold mb-1">Вопрос *</label>
                          <input
                            type="text"
                            required
                            value={editingFaq.question}
                            onChange={(e) =>
                              setEditingFaq({ ...editingFaq, question: e.target.value })
                            }
                            className={inputClass}
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold mb-1">Ответ *</label>
                          <textarea
                            rows={4}
                            required
                            value={editingFaq.answer}
                            onChange={(e) =>
                              setEditingFaq({ ...editingFaq, answer: e.target.value })
                            }
                            className={inputClass}
                          />
                        </div>
                        <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                          <input
                            type="checkbox"
                            checked={Boolean(editingFaq.hidden)}
                            onChange={(e) =>
                              setEditingFaq({ ...editingFaq, hidden: e.target.checked })
                            }
                          />
                          <span>Скрыть вопрос с сайта</span>
                        </label>
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingFaq(null)}
                            className="px-3.5 py-1.5 rounded-xl text-xs font-semibold text-[#4B5E54] dark:text-[#B4C7BB] cursor-pointer"
                          >
                            Отмена
                          </button>
                          <button
                            type="submit"
                            disabled={saving}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-[#477A18] dark:bg-[#55911E] text-white text-xs font-semibold py-2 px-4 cursor-pointer"
                          >
                            <Save className="w-3.5 h-3.5" />
                            <span>Сохранить</span>
                          </button>
                        </div>
                      </form>
                    ) : (
                      <div className="space-y-2">
                        {cms.faqItems.map((f, idx) => (
                          <div
                            key={f.id}
                            className={`rounded-xl border p-3 flex items-start justify-between gap-3 ${
                              f.hidden
                                ? 'border-dashed border-amber-300 dark:border-amber-800 bg-amber-50/40 opacity-80'
                                : 'border-[#DCE7EC] dark:border-[#263B30] bg-[#FAFDFC] dark:bg-[#111C16]'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="font-bold text-xs sm:text-sm text-[#1B2A22] dark:text-[#F1F7F3]">
                                {f.question}
                                {f.hidden && (
                                  <span className="ml-2 text-[11px] px-1.5 py-0.5 rounded bg-amber-100 text-amber-800">
                                    Скрыт
                                  </span>
                                )}
                              </div>
                              <div className="mt-0.5 text-xs text-[#4B5E54] dark:text-[#9EB3A6] line-clamp-2">
                                {f.answer}
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => void handleToggleFaqHidden(f.id)}
                                className="p-1.5 rounded-lg border border-[#DCE7EC] dark:border-[#263B30] cursor-pointer"
                              >
                                {f.hidden ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleMoveFaq(idx, -1)}
                                disabled={idx === 0 || saving}
                                className="p-1.5 rounded-lg border border-[#DCE7EC] dark:border-[#263B30] disabled:opacity-35 cursor-pointer"
                              >
                                <ArrowUp className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleMoveFaq(idx, 1)}
                                disabled={idx === cms.faqItems.length - 1 || saving}
                                className="p-1.5 rounded-lg border border-[#DCE7EC] dark:border-[#263B30] disabled:opacity-35 cursor-pointer"
                              >
                                <ArrowDown className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setIsNewFaq(false);
                                  setEditingFaq({ ...f });
                                }}
                                className="px-2.5 py-1.5 rounded-lg bg-[#E9F6FE] dark:bg-[#172820] text-xs font-semibold cursor-pointer"
                              >
                                Изменить
                              </button>
                              {confirmDeleteId === f.id ? (
                                <button
                                  type="button"
                                  onClick={() => void handleDeleteFaq(f.id)}
                                  className="px-2.5 py-1.5 rounded-lg bg-red-600 text-white text-xs font-semibold cursor-pointer"
                                >
                                  Удалить?
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(f.id)}
                                  className="p-1.5 rounded-lg border border-red-200 dark:border-red-900/50 text-red-600 dark:text-red-400 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    ))}

                  {/* SUB-TAB B: REVIEWS */}
                  {faqReviewSubTab === 'reviews' &&
                    (editingReview ? (
                      <form
                        onSubmit={handleSaveReview}
                        className="grid sm:grid-cols-2 gap-3 rounded-xl border border-[#DCE7EC] dark:border-[#263B30] p-4 bg-[#FAFDFC] dark:bg-[#111C16]"
                      >
                        <div>
                          <label className="block text-xs font-semibold mb-1">Автор (родитель/ученица) *</label>
                          <input
                            type="text"
                            required
                            value={editingReview.author}
                            onChange={(e) =>
                              setEditingReview({ ...editingReview, author: e.target.value })
                            }
                            placeholder="Напр.: Мама Амины (10 лет)"
                            className={inputClass}
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold mb-1">Курс или направление</label>
                          <input
                            type="text"
                            value={editingReview.courseLabel}
                            onChange={(e) =>
                              setEditingReview({ ...editingReview, courseLabel: e.target.value })
                            }
                            placeholder="Таджвид и Коран"
                            className={inputClass}
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className="block text-xs font-semibold mb-1">Текст отзыва *</label>
                          <textarea
                            rows={3}
                            required
                            value={editingReview.text}
                            onChange={(e) =>
                              setEditingReview({ ...editingReview, text: e.target.value })
                            }
                            className={inputClass}
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold mb-1">Подпись (дата/тип)</label>
                          <input
                            type="text"
                            value={editingReview.dateLabel || ''}
                            onChange={(e) =>
                              setEditingReview({ ...editingReview, dateLabel: e.target.value })
                            }
                            className={inputClass}
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold mb-1">Цвет карточки</label>
                          <select
                            value={editingReview.tone}
                            onChange={(e) =>
                              setEditingReview({
                                ...editingReview,
                                tone: e.target.value as AccentTone,
                              })
                            }
                            className={inputClass}
                          >
                            {TONE_OPTIONS.map((t) => (
                              <option key={t.id} value={t.id}>
                                {t.label}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="sm:col-span-2 flex items-center justify-between gap-2 pt-1">
                          <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                            <input
                              type="checkbox"
                              checked={Boolean(editingReview.hidden)}
                              onChange={(e) =>
                                setEditingReview({ ...editingReview, hidden: e.target.checked })
                              }
                            />
                            <span>Скрыть отзыв</span>
                          </label>
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => setEditingReview(null)}
                              className="px-3.5 py-1.5 rounded-xl text-xs font-semibold text-[#4B5E54] cursor-pointer"
                            >
                              Отмена
                            </button>
                            <button
                              type="submit"
                              disabled={saving}
                              className="inline-flex items-center gap-1.5 rounded-xl bg-[#477A18] text-white text-xs font-semibold py-2 px-4 cursor-pointer"
                            >
                              <Save className="w-3.5 h-3.5" />
                              <span>Сохранить</span>
                            </button>
                          </div>
                        </div>
                      </form>
                    ) : (
                      <div className="space-y-2">
                        {cms.reviews.map((r, idx) => (
                          <div
                            key={r.id}
                            className={`rounded-xl border p-3 flex items-start justify-between gap-3 ${
                              r.hidden
                                ? 'border-dashed border-amber-300 dark:border-amber-800 bg-amber-50/40 opacity-80'
                                : 'border-[#DCE7EC] dark:border-[#263B30] bg-[#FAFDFC] dark:bg-[#111C16]'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="text-[11px] font-semibold text-[#477A18] dark:text-[#8FD14F]">
                                {r.courseLabel || 'Отзыв'} {r.dateLabel ? `· ${r.dateLabel}` : ''}
                                {r.hidden && (
                                  <span className="ml-2 px-1.5 py-0.5 rounded bg-amber-100 text-amber-800">
                                    Скрыт
                                  </span>
                                )}
                              </div>
                              <div className="font-bold text-xs sm:text-sm text-[#1B2A22] dark:text-[#F1F7F3]">
                                {r.author}
                              </div>
                              <div className="mt-0.5 text-xs text-[#4B5E54] dark:text-[#9EB3A6] line-clamp-2">
                                {r.text}
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => void handleToggleReviewHidden(r.id)}
                                className="p-1.5 rounded-lg border border-[#DCE7EC] dark:border-[#263B30] cursor-pointer"
                              >
                                {r.hidden ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleMoveReview(idx, -1)}
                                disabled={idx === 0 || saving}
                                className="p-1.5 rounded-lg border border-[#DCE7EC] dark:border-[#263B30] disabled:opacity-35 cursor-pointer"
                              >
                                <ArrowUp className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleMoveReview(idx, 1)}
                                disabled={idx === cms.reviews.length - 1 || saving}
                                className="p-1.5 rounded-lg border border-[#DCE7EC] dark:border-[#263B30] disabled:opacity-35 cursor-pointer"
                              >
                                <ArrowDown className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setIsNewReview(false);
                                  setEditingReview({ ...r });
                                }}
                                className="px-2.5 py-1.5 rounded-lg bg-[#E9F6FE] dark:bg-[#172820] text-xs font-semibold cursor-pointer"
                              >
                                Изменить
                              </button>
                              {confirmDeleteId === r.id ? (
                                <button
                                  type="button"
                                  onClick={() => void handleDeleteReview(r.id)}
                                  className="px-2.5 py-1.5 rounded-lg bg-red-600 text-white text-xs font-semibold cursor-pointer"
                                >
                                  Удалить?
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(r.id)}
                                  className="p-1.5 rounded-lg border border-red-200 dark:border-red-900/50 text-red-600 dark:text-red-400 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    ))}
                </div>
              )}

              {/* TAB 6: BANNER & SECTIONS */}
              {activeTab === 'banner_sections' && (
                <ModeratorBannerAndSectionsTab
                  cms={cms}
                  saving={saving}
                  onSave={runSave}
                />
              )}

              {/* TAB 7: TEXTS, STATS & LINKS */}
              {activeTab === 'settings' && (
                <form
                  onSubmit={handleSaveSettings}
                  className="space-y-4 rounded-xl border border-[#DCE7EC] dark:border-[#263B30] p-4 bg-[#FAFDFC] dark:bg-[#111C16]"
                >
                  <h3 className="font-display font-extrabold text-sm text-[#1B2A22] dark:text-[#F1F7F3]">
                    Все тексты, статистика и Telegram-ссылки
                  </h3>

                  <div className="grid sm:grid-cols-2 gap-3">
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold mb-1">Надпись над заголовком (Hero)</label>
                      <input
                        type="text"
                        value={settingsDraft.heroEyebrow}
                        onChange={(e) =>
                          setSettingsDraft({ ...settingsDraft, heroEyebrow: e.target.value })
                        }
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">Заголовок (начало)</label>
                      <input
                        type="text"
                        value={settingsDraft.heroTitlePrefix}
                        onChange={(e) =>
                          setSettingsDraft({ ...settingsDraft, heroTitlePrefix: e.target.value })
                        }
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">Выделенная часть заголовка</label>
                      <input
                        type="text"
                        value={settingsDraft.heroTitleHighlight}
                        onChange={(e) =>
                          setSettingsDraft({
                            ...settingsDraft,
                            heroTitleHighlight: e.target.value,
                          })
                        }
                        className={inputClass}
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold mb-1">Подзаголовок первого экрана</label>
                      <textarea
                        rows={2}
                        value={settingsDraft.heroSubtitle}
                        onChange={(e) =>
                          setSettingsDraft({ ...settingsDraft, heroSubtitle: e.target.value })
                        }
                        className={inputClass}
                      />
                    </div>

                    {/* 3 customizable stat boxes (first box is live visible course count) */}
                    <div>
                      <label className="block text-xs font-semibold mb-1">Показатель: размер группы</label>
                      <input
                        type="text"
                        value={settingsDraft.statGroupSize}
                        onChange={(e) =>
                          setSettingsDraft({ ...settingsDraft, statGroupSize: e.target.value })
                        }
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">Подпись размера группы</label>
                      <input
                        type="text"
                        value={settingsDraft.statGroupSizeLabel}
                        onChange={(e) =>
                          setSettingsDraft({ ...settingsDraft, statGroupSizeLabel: e.target.value })
                        }
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">Показатель: мин. цена</label>
                      <input
                        type="text"
                        value={settingsDraft.statMinPrice}
                        onChange={(e) =>
                          setSettingsDraft({ ...settingsDraft, statMinPrice: e.target.value })
                        }
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">Подпись цены</label>
                      <input
                        type="text"
                        value={settingsDraft.statMinPriceLabel}
                        onChange={(e) =>
                          setSettingsDraft({ ...settingsDraft, statMinPriceLabel: e.target.value })
                        }
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">Показатель: возраст</label>
                      <input
                        type="text"
                        value={settingsDraft.statAges}
                        onChange={(e) =>
                          setSettingsDraft({ ...settingsDraft, statAges: e.target.value })
                        }
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">Подпись возраста</label>
                      <input
                        type="text"
                        value={settingsDraft.statAgesLabel}
                        onChange={(e) =>
                          setSettingsDraft({ ...settingsDraft, statAgesLabel: e.target.value })
                        }
                        className={inputClass}
                      />
                    </div>

                    {/* Section titles */}
                    <div>
                      <label className="block text-xs font-semibold mb-1">Надпись над каталогом</label>
                      <input
                        type="text"
                        value={settingsDraft.catalogEyebrow}
                        onChange={(e) =>
                          setSettingsDraft({ ...settingsDraft, catalogEyebrow: e.target.value })
                        }
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">Заголовок каталога</label>
                      <input
                        type="text"
                        value={settingsDraft.catalogTitle}
                        onChange={(e) =>
                          setSettingsDraft({ ...settingsDraft, catalogTitle: e.target.value })
                        }
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">Заголовок расписания</label>
                      <input
                        type="text"
                        value={settingsDraft.scheduleTitle}
                        onChange={(e) =>
                          setSettingsDraft({ ...settingsDraft, scheduleTitle: e.target.value })
                        }
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">Заголовок блока устаз</label>
                      <input
                        type="text"
                        value={settingsDraft.teachersTitle}
                        onChange={(e) =>
                          setSettingsDraft({ ...settingsDraft, teachersTitle: e.target.value })
                        }
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">Заголовок блока отзывов</label>
                      <input
                        type="text"
                        value={settingsDraft.reviewsTitle}
                        onChange={(e) =>
                          setSettingsDraft({ ...settingsDraft, reviewsTitle: e.target.value })
                        }
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">Заголовок FAQ</label>
                      <input
                        type="text"
                        value={settingsDraft.faqTitle}
                        onChange={(e) =>
                          setSettingsDraft({ ...settingsDraft, faqTitle: e.target.value })
                        }
                        className={inputClass}
                      />
                    </div>

                    {/* Telegram links */}
                    <div>
                      <label className="block text-xs font-semibold mb-1">Ссылка на модератора (Telegram)</label>
                      <input
                        type="url"
                        value={settingsDraft.moderatorTelegramUrl}
                        onChange={(e) =>
                          setSettingsDraft({
                            ...settingsDraft,
                            moderatorTelegramUrl: e.target.value,
                          })
                        }
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">Ник модератора в подвале</label>
                      <input
                        type="text"
                        value={settingsDraft.moderatorHandle}
                        onChange={(e) =>
                          setSettingsDraft({ ...settingsDraft, moderatorHandle: e.target.value })
                        }
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">Ссылка на канал школы</label>
                      <input
                        type="url"
                        value={settingsDraft.channelTelegramUrl}
                        onChange={(e) =>
                          setSettingsDraft({
                            ...settingsDraft,
                            channelTelegramUrl: e.target.value,
                          })
                        }
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">Текст ссылки на канал</label>
                      <input
                        type="text"
                        value={settingsDraft.channelHandle}
                        onChange={(e) =>
                          setSettingsDraft({ ...settingsDraft, channelHandle: e.target.value })
                        }
                        className={inputClass}
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold mb-1">Заголовок нижнего блока записи</label>
                      <input
                        type="text"
                        value={settingsDraft.ctaTitle}
                        onChange={(e) =>
                          setSettingsDraft({ ...settingsDraft, ctaTitle: e.target.value })
                        }
                        className={inputClass}
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold mb-1">Текст нижнего блока записи</label>
                      <textarea
                        rows={2}
                        value={settingsDraft.ctaSubtitle}
                        onChange={(e) =>
                          setSettingsDraft({ ...settingsDraft, ctaSubtitle: e.target.value })
                        }
                        className={inputClass}
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold mb-1">Подпись в подвале (Footer)</label>
                      <input
                        type="text"
                        value={settingsDraft.footerNote}
                        onChange={(e) =>
                          setSettingsDraft({ ...settingsDraft, footerNote: e.target.value })
                        }
                        className={inputClass}
                      />
                    </div>
                  </div>

                  <div className="flex justify-end pt-1">
                    <button
                      type="submit"
                      disabled={saving}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#477A18] dark:bg-[#55911E] text-white text-xs sm:text-sm font-semibold py-2 px-5 cursor-pointer"
                    >
                      <Save className="w-4 h-4" />
                      <span>Сохранить тексты и ссылки</span>
                    </button>
                  </div>
                </form>
              )}

              {/* TAB 8: BACKUPS, AUDIT & SECURITY */}
              {activeTab === 'backups' && (
                <ModeratorBackupsTab
                  cms={cms}
                  token={token}
                  usingEnvPassword={usingEnvPassword}
                  snapshots={snapshots}
                  auditLog={auditLog}
                  saving={saving}
                  onCreateSnapshot={handleCreateSnapshot}
                  onRestoreSnapshot={handleRestoreSnapshot}
                  onDeleteSnapshot={handleDeleteSnapshot}
                  onImportJson={handleImportJson}
                  onResetCms={handleResetConfirm}
                  onTokenRotated={onTokenRotated}
                  onNotice={(type, text) => setNotice({ type, text })}
                />
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
