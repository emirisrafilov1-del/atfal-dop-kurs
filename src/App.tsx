import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AnimatePresence,
  MotionConfig,
  motion,
  useScroll,
  useSpring,
} from 'motion/react';
import {
  Archive,
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  ChevronDown,
  Eye,
  LayoutDashboard,
  Lock,
  LogOut,
  Megaphone,
  Menu,
  MessageCircle,
  Moon,
  PauseCircle,
  Pencil,
  Plus,
  Quote,
  Search,
  ShieldCheck,
  Sun,
  X,
} from 'lucide-react';
import { AtfalLogo } from './components/AtfalLogo';
import { HeroIllustration } from './components/AtfalIllustrations';
import { CourseCard } from './components/CourseCard';
import { CourseModal } from './components/CourseModal';
import { WeeklySchedule } from './components/WeeklySchedule';
import { ModeratorAuthModal } from './components/ModeratorAuthModal';
import { ModeratorPanelModal, type PanelTab } from './components/ModeratorPanelModal';
import {
  AUDIENCE_TABS,
  AccentTone,
  AudienceFilter,
  CmsContent,
  CourseCategory,
  CourseItem,
  DEFAULT_CMS_CONTENT,
  TeacherItem,
} from './data/courses';

const ALL_CATEGORY_TABS: { id: CourseCategory; label: string }[] = [
  { id: 'all', label: 'Все курсы' },
  { id: 'quran', label: 'Коран и Таджвид' },
  { id: 'arabic', label: 'Арабский язык' },
  { id: 'english', label: 'Английский язык' },
  { id: 'ai', label: 'ИИ и технологии' },
  { id: 'preschool', label: 'Подготовка к школе' },
];

const CARD_TONE_CLASSES: Record<AccentTone, string> = {
  green: 'bg-[#EEF7E3] dark:bg-[#192C1E]',
  blue: 'bg-[#E9F6FE] dark:bg-[#152734]',
  yellow: 'bg-[#FEF8D8] dark:bg-[#2B2616]',
};

const BANNER_TONE_CLASSES: Record<AccentTone, string> = {
  green: 'bg-[#EEF7E3] border-[#CBE4AE] text-[#284A0D] dark:bg-[#1B3020] dark:border-[#2D5035] dark:text-[#B9EC88]',
  blue: 'bg-[#E9F6FE] border-[#C8E4F5] text-[#18384D] dark:bg-[#152836] dark:border-[#26465C] dark:text-[#B5E1FC]',
  yellow: 'bg-[#FEF8D8] border-[#EEDB7E] text-[#3F350B] dark:bg-[#2E2814] dark:border-[#5D5020] dark:text-[#F6E595]',
};

export default function App() {
  const [cms, setCms] = useState<CmsContent>(DEFAULT_CMS_CONTENT);
  const [selectedCategory, setSelectedCategory] = useState<CourseCategory>('all');
  const [selectedAudience, setSelectedAudience] = useState<AudienceFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCourse, setActiveCourse] = useState<CourseItem | null>(null);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showBackToTop, setShowBackToTop] = useState(false);

  // Single moderator session strictly in React memory (never persisted to localStorage)
  const [moderatorToken, setModeratorToken] = useState<string | null>(null);
  const [moderatorConfigured, setModeratorConfigured] = useState<boolean>(true);
  const [usingEnvPassword, setUsingEnvPassword] = useState<boolean>(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [panelModalOpen, setPanelModalOpen] = useState(false);
  const [panelInitialTab, setPanelInitialTab] = useState<PanelTab>('overview');
  const [panelEditCourseId, setPanelEditCourseId] = useState<string | null>(null);
  const [previewAsGuest, setPreviewAsGuest] = useState(false);

  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      return localStorage.getItem('atfal-theme') === 'dark';
    } catch {
      return false;
    }
  });

  const isModerator = Boolean(moderatorToken);
  const effectiveModerator = isModerator && !previewAsGuest;

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    try {
      localStorage.setItem('atfal-theme', isDark ? 'dark' : 'light');
    } catch {
      // ignore storage errors
    }
  }, [isDark]);

  const lastCmsRawRef = React.useRef<string>('');

  useEffect(() => {
    let active = true;
    const loadCms = async () => {
      try {
        const cmsRes = await fetch('/api/cms', { cache: 'no-store' });
        if (!active || !cmsRes.ok) return;
        const rawText = await cmsRes.text();
        if (rawText === lastCmsRawRef.current) return;
        const cmsJson = JSON.parse(rawText) as CmsContent;
        if (active && cmsJson && Array.isArray(cmsJson.courses)) {
          lastCmsRawRef.current = rawText;
          setCms(cmsJson);
        }
      } catch {
        // Fallback smoothly to bundled DEFAULT_CMS_CONTENT
      }
    };

    const loadStatus = async () => {
      try {
        const statusRes = await fetch('/api/moderator/status', { cache: 'no-store' });
        if (active && statusRes.ok) {
          const statusJson = (await statusRes.json()) as {
            configured?: boolean;
            usingEnvPassword?: boolean;
          };
          if (typeof statusJson.configured === 'boolean') {
            setModeratorConfigured(statusJson.configured);
          }
          if (typeof statusJson.usingEnvPassword === 'boolean') {
            setUsingEnvPassword(statusJson.usingEnvPassword);
          }
        }
      } catch {
        // Ignore transient status fetch issues
      }
    };

    void loadCms();
    void loadStatus();

    const pollInterval = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void loadCms();
      }
    }, 10000);

    const onVisibleOrFocus = () => {
      if (document.visibilityState === 'visible') {
        void loadCms();
      }
    };
    document.addEventListener('visibilitychange', onVisibleOrFocus);
    window.addEventListener('focus', onVisibleOrFocus);

    return () => {
      active = false;
      window.clearInterval(pollInterval);
      document.removeEventListener('visibilitychange', onVisibleOrFocus);
      window.removeEventListener('focus', onVisibleOrFocus);
    };
  }, []);

  useEffect(() => {
    setActiveCourse((prev) => {
      if (!prev) return null;
      return cms.courses.find((c) => c.id === prev.id) || null;
    });
  }, [cms.courses]);

  useEffect(() => {
    const onScroll = () => {
      setShowBackToTop(window.scrollY > 520);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 26,
    restDelta: 0.001,
  });

  const {
    courses: allCourses,
    scheduleDays,
    teachers: allTeachers,
    faqItems: allFaqItems,
    reviews: allReviews,
    announcement,
    visibility,
    siteSettings,
  } = cms;

  const displayedCoursesPool = useMemo(() => {
    const filtered = effectiveModerator
      ? allCourses
      : allCourses.filter((c) => !c.hidden);
    return [...filtered].sort(
      (a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)),
    );
  }, [allCourses, effectiveModerator]);

  const visibleTeachers = useMemo(
    () => (effectiveModerator ? allTeachers : allTeachers.filter((t) => !t.hidden)),
    [allTeachers, effectiveModerator],
  );

  const visibleFaqItems = useMemo(
    () => (effectiveModerator ? allFaqItems : allFaqItems.filter((f) => !f.hidden)),
    [allFaqItems, effectiveModerator],
  );

  const visibleReviews = useMemo(
    () => (effectiveModerator ? allReviews : allReviews.filter((r) => !r.hidden)),
    [allReviews, effectiveModerator],
  );

  const categoryCounts = useMemo(() => {
    const counts: Record<CourseCategory, number> = {
      all: displayedCoursesPool.length,
      quran: 0,
      arabic: 0,
      preschool: 0,
      english: 0,
      ai: 0,
    };
    for (const c of displayedCoursesPool) {
      if (counts[c.category] !== undefined) {
        counts[c.category] += 1;
      }
    }
    return counts;
  }, [displayedCoursesPool]);

  const visibleCategoryTabs = useMemo(
    () => ALL_CATEGORY_TABS.filter((tab) => tab.id === 'all' || categoryCounts[tab.id] > 0),
    [categoryCounts],
  );

  const visibleAudienceTabs = useMemo(
    () =>
      AUDIENCE_TABS.filter((aud) => {
        if (aud.id === 'all') return true;
        const audienceId = aud.id;
        return displayedCoursesPool.some((course) => course.audiences.includes(audienceId));
      }),
    [displayedCoursesPool],
  );

  useEffect(() => {
    if (selectedCategory !== 'all' && categoryCounts[selectedCategory] === 0) {
      setSelectedCategory('all');
    }
  }, [selectedCategory, categoryCounts]);

  useEffect(() => {
    if (selectedAudience === 'all') return;
    const audienceId = selectedAudience;
    if (!displayedCoursesPool.some((course) => course.audiences.includes(audienceId))) {
      setSelectedAudience('all');
    }
  }, [selectedAudience, displayedCoursesPool]);

  const filteredCourses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return displayedCoursesPool.filter((course) => {
      const matchCategory =
        selectedCategory === 'all' || course.category === selectedCategory;
      const matchAudience =
        selectedAudience === 'all' || course.audiences.includes(selectedAudience);
      const matchQuery =
        !q ||
        course.title.toLowerCase().includes(q) ||
        course.shortDescription.toLowerCase().includes(q) ||
        course.teacher.toLowerCase().includes(q) ||
        course.audienceText.toLowerCase().includes(q) ||
        course.categoryLabel.toLowerCase().includes(q);

      return matchCategory && matchAudience && matchQuery;
    });
  }, [displayedCoursesPool, selectedCategory, selectedAudience, searchQuery]);

  const resetFilters = () => {
    setSelectedCategory('all');
    setSelectedAudience('all');
    setSearchQuery('');
  };

  const openModeratorPanel = useCallback(
    (tab: PanelTab = 'overview', editCourseId: string | null = null) => {
      setPanelInitialTab(tab);
      setPanelEditCourseId(editCourseId);
      setPanelModalOpen(true);
    },
    [],
  );

  const handleModeratorButtonClick = () => {
    if (isModerator) {
      openModeratorPanel('overview', null);
    } else {
      setAuthModalOpen(true);
    }
  };

  const handleAuthenticated = (token: string, envPasswordUsed: boolean) => {
    setModeratorToken(token);
    setModeratorConfigured(true);
    setUsingEnvPassword(envPasswordUsed);
    setPreviewAsGuest(false);
    openModeratorPanel('overview', null);
  };

  const handleLogout = useCallback(() => {
    setModeratorToken(null);
    setPreviewAsGuest(false);
    setPanelModalOpen(false);
  }, []);

  const handleSaveCms = useCallback(
    async (nextCms: CmsContent) => {
      if (!moderatorToken) {
        setAuthModalOpen(true);
        throw new Error('Требуется вход модератора.');
      }

      const res = await fetch('/api/cms', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${moderatorToken}`,
        },
        body: JSON.stringify(nextCms),
      });

      const data = (await res.json()) as Partial<CmsContent> & { error?: string };
      if (res.status === 401) {
        setModeratorToken(null);
        setPanelModalOpen(false);
        setAuthModalOpen(true);
        throw new Error('Сессия модератора истекла — войдите снова.');
      }
      if (!res.ok || !Array.isArray(data.courses)) {
        throw new Error(data.error || 'Не удалось сохранить изменения.');
      }
      setCms(data as CmsContent);
    },
    [moderatorToken],
  );

  const handleQuickToggleCourseHidden = useCallback(
    async (course: CourseItem) => {
      const nextCourses = cms.courses.map((c) =>
        c.id === course.id ? { ...c, hidden: !c.hidden } : c,
      );
      await handleSaveCms({ ...cms, courses: nextCourses });
    },
    [cms, handleSaveCms],
  );

  const handleResetCms = useCallback(async () => {
    if (!moderatorToken) {
      setAuthModalOpen(true);
      throw new Error('Требуется вход модератора.');
    }

    const res = await fetch('/api/cms/reset', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${moderatorToken}`,
      },
    });
    const data = (await res.json()) as Partial<CmsContent> & { error?: string };
    if (res.status === 401) {
      setModeratorToken(null);
      setPanelModalOpen(false);
      setAuthModalOpen(true);
      throw new Error('Сессия модератора истекла — войдите снова.');
    }
    if (!res.ok || !Array.isArray(data.courses)) {
      throw new Error(data.error || 'Не удалось сбросить данные.');
    }
    setCms(data as CmsContent);
  }, [moderatorToken]);

  return (
    <MotionConfig reducedMotion="user">
      <div
        id="top"
        className="min-h-screen bg-white dark:bg-[#0F1914] text-[#1B2A22] dark:text-[#EEF5F0] transition-colors duration-300"
      >
        {/* Top Smooth Scroll Progress Bar */}
        <motion.div
          style={{ scaleX }}
          className="fixed top-0 left-0 right-0 h-[3px] bg-[#7EB83C] origin-left z-50 pointer-events-none"
          aria-hidden="true"
        />

        {/* Site-Wide Announcement Banner (Controlled by Moderator) */}
        <AnimatePresence>
          {announcement.enabled && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className={`border-b px-4 py-2 text-xs sm:text-[13px] ${BANNER_TONE_CLASSES[announcement.tone]}`}
            >
              <div className="max-w-[1200px] mx-auto flex flex-wrap items-center justify-center sm:justify-between gap-2 text-center sm:text-left">
                <div className="inline-flex items-center gap-2 font-semibold">
                  <Megaphone className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{announcement.text}</span>
                </div>
                {announcement.ctaLabel && (
                  <a
                    href={announcement.ctaUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg bg-white/80 dark:bg-black/25 px-2.5 py-1 text-xs font-bold hover:opacity-90 transition-opacity shrink-0"
                  >
                    <span>{announcement.ctaLabel}</span>
                    <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
                  </a>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Top Bar: Clean 3-zone contract */}
        <header className="sticky top-0 z-40 bg-white/95 dark:bg-[#0F1914]/92 backdrop-blur-sm border-b border-[#E5EEF2] dark:border-[#21352A] transition-colors duration-300">
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 h-[62px] flex items-center justify-between gap-4 sm:gap-8">
            <a
              href="#top"
              className="shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#477A18] rounded-lg"
              aria-label="Atfal School — на главную"
            >
              <AtfalLogo className="h-9 sm:h-10 w-auto" />
            </a>

            <nav
              className="hidden md:flex items-center gap-7 text-[15px] font-medium text-[#4B5E54] dark:text-[#AFC2B6]"
              aria-label="Основная навигация"
            >
              <a
                href="#courses"
                className="hover:text-[#1B2A22] dark:hover:text-white hover:underline decoration-[#7EB83C] decoration-2 underline-offset-4 transition-colors whitespace-nowrap shrink-0"
              >
                Курсы
              </a>
              {visibility.showSchedule && (
                <a
                  href="#schedule"
                  className="hover:text-[#1B2A22] dark:hover:text-white hover:underline decoration-[#7EB83C] decoration-2 underline-offset-4 transition-colors whitespace-nowrap shrink-0"
                >
                  Расписание
                </a>
              )}
              {visibility.showTeachers && (
                <a
                  href="#teachers"
                  className="hover:text-[#1B2A22] dark:hover:text-white hover:underline decoration-[#7EB83C] decoration-2 underline-offset-4 transition-colors whitespace-nowrap shrink-0"
                >
                  Устазы
                </a>
              )}
              {visibility.showFaq && (
                <a
                  href="#faq"
                  className="hover:text-[#1B2A22] dark:hover:text-white hover:underline decoration-[#7EB83C] decoration-2 underline-offset-4 transition-colors whitespace-nowrap shrink-0"
                >
                  Вопросы
                </a>
              )}
            </nav>

            <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
              {/* Icon-only animated light/dark theme toggle */}
              <motion.button
                type="button"
                onClick={() => setIsDark((prev) => !prev)}
                aria-label={isDark ? 'Включить светлую тему' : 'Включить тёмную тему'}
                title={isDark ? 'Светлая тема' : 'Тёмная тема'}
                whileHover={{ scale: 1.07 }}
                whileTap={{ scale: 0.9 }}
                className="relative flex items-center justify-center w-10 h-10 rounded-xl border border-[#DCE7EC] dark:border-[#294034] bg-[#F4FAFE] dark:bg-[#17261F] hover:bg-[#FEF8D8] dark:hover:bg-[#22362B] transition-colors cursor-pointer overflow-hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#477A18]"
              >
                <AnimatePresence mode="wait" initial={false}>
                  {isDark ? (
                    <motion.span
                      key="sun"
                      initial={{ rotate: -90, scale: 0.5, opacity: 0 }}
                      animate={{ rotate: 0, scale: 1, opacity: 1 }}
                      exit={{ rotate: 90, scale: 0.5, opacity: 0 }}
                      transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                      className="flex items-center justify-center"
                    >
                      <Sun className="w-[18px] h-[18px] text-[#F7DB53]" aria-hidden="true" />
                    </motion.span>
                  ) : (
                    <motion.span
                      key="moon"
                      initial={{ rotate: 90, scale: 0.5, opacity: 0 }}
                      animate={{ rotate: 0, scale: 1, opacity: 1 }}
                      exit={{ rotate: -90, scale: 0.5, opacity: 0 }}
                      transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                      className="flex items-center justify-center"
                    >
                      <Moon className="w-[18px] h-[18px] text-[#477A18]" aria-hidden="true" />
                    </motion.span>
                  )}
                </AnimatePresence>
              </motion.button>

              {/* Icon-only single Moderator Account trigger */}
              <motion.button
                type="button"
                onClick={handleModeratorButtonClick}
                aria-label={isModerator ? 'Открыть студию модератора' : 'Вход для модератора'}
                title={isModerator ? 'Студия модератора' : 'Вход для модератора'}
                whileHover={{ scale: 1.07 }}
                whileTap={{ scale: 0.9 }}
                className={`relative flex items-center justify-center w-10 h-10 rounded-xl border transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#477A18] ${
                  isModerator
                    ? 'border-[#7EB83C] bg-[#EEF7E3] dark:bg-[#1E3625] text-[#3A6612] dark:text-[#96D954]'
                    : 'border-[#DCE7EC] dark:border-[#294034] bg-[#F4FAFE] dark:bg-[#17261F] text-[#4B5E54] dark:text-[#ADC1B4] hover:bg-[#EEF7E3] dark:hover:bg-[#22362B] hover:text-[#477A18] dark:hover:text-[#8FD14F]'
                }`}
              >
                {isModerator ? (
                  <ShieldCheck className="w-[18px] h-[18px]" aria-hidden="true" />
                ) : (
                  <Lock className="w-[17px] h-[17px]" aria-hidden="true" />
                )}
              </motion.button>

              <motion.a
                href={siteSettings.moderatorTelegramUrl}
                target="_blank"
                rel="noopener noreferrer"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="hidden sm:inline-flex items-center gap-2 rounded-xl bg-[#477A18] hover:bg-[#3A6612] dark:bg-[#55911E] dark:hover:bg-[#66AA28] text-white text-sm font-semibold py-2.5 px-4 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#477A18]"
              >
                <span>Написать модератору</span>
                <ArrowUpRight className="w-4 h-4 shrink-0" aria-hidden="true" />
              </motion.a>

              <button
                type="button"
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                aria-label={mobileMenuOpen ? 'Закрыть меню' : 'Открыть меню'}
                aria-expanded={mobileMenuOpen}
                className="md:hidden p-2.5 rounded-xl border border-[#DCE7EC] dark:border-[#294034] text-[#1B2A22] dark:text-[#EEF5F0] hover:bg-[#F1F9FE] dark:hover:bg-[#17261F] transition-colors cursor-pointer"
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>

          {/* Mobile Drawer */}
          <div
            className={`md:hidden grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              mobileMenuOpen
                ? 'grid-rows-[1fr] opacity-100 border-t border-[#E5EEF2] dark:border-[#21352A]'
                : 'grid-rows-[0fr] opacity-0 pointer-events-none'
            } bg-white dark:bg-[#0F1914] px-4`}
            aria-hidden={!mobileMenuOpen}
          >
            <div className="overflow-hidden min-h-0">
              <div
                className={`py-4 space-y-3 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  mobileMenuOpen ? 'translate-y-0' : '-translate-y-2'
                }`}
              >
                <nav className="flex flex-col space-y-1.5 text-base font-medium text-[#1B2A22] dark:text-[#EEF5F0]">
                  <a
                    href="#courses"
                    onClick={() => setMobileMenuOpen(false)}
                    className="py-2 px-3 rounded-xl hover:bg-[#F1F9FE] dark:hover:bg-[#17261F]"
                  >
                    Курсы
                  </a>
                  {visibility.showSchedule && (
                    <a
                      href="#schedule"
                      onClick={() => setMobileMenuOpen(false)}
                      className="py-2 px-3 rounded-xl hover:bg-[#F1F9FE] dark:hover:bg-[#17261F]"
                    >
                      Расписание
                    </a>
                  )}
                  {visibility.showTeachers && (
                    <a
                      href="#teachers"
                      onClick={() => setMobileMenuOpen(false)}
                      className="py-2 px-3 rounded-xl hover:bg-[#F1F9FE] dark:hover:bg-[#17261F]"
                    >
                      Устазы
                    </a>
                  )}
                  {visibility.showFaq && (
                    <a
                      href="#faq"
                      onClick={() => setMobileMenuOpen(false)}
                      className="py-2 px-3 rounded-xl hover:bg-[#F1F9FE] dark:hover:bg-[#17261F]"
                    >
                      Вопросы
                    </a>
                  )}
                </nav>
                <div className="grid grid-cols-1 gap-2">
                  <a
                    href={siteSettings.moderatorTelegramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-center gap-2 w-full rounded-xl bg-[#477A18] dark:bg-[#55911E] text-white font-semibold py-3 px-4"
                  >
                    <span>Написать модератору</span>
                    <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      handleModeratorButtonClick();
                    }}
                    className="flex items-center justify-center gap-2 w-full rounded-xl border border-[#DCE7EC] dark:border-[#294034] bg-[#F4FAFE] dark:bg-[#17261F] text-[#1B2A22] dark:text-[#EEF5F0] font-semibold text-sm py-2.5 px-4 cursor-pointer"
                  >
                    {isModerator ? <ShieldCheck className="w-4 h-4 text-[#477A18]" /> : <Lock className="w-4 h-4 text-[#477A18]" />}
                    <span>{isModerator ? 'Студия модератора' : 'Войти как модератор'}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* Active Moderator Ribbon */}
        <AnimatePresence>
          {isModerator && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="bg-[#EEF7E3] dark:bg-[#182B1E] border-b border-[#CFE5B5] dark:border-[#2A4933]"
            >
              <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2 font-semibold text-[#2E540F] dark:text-[#9CE05A]">
                  <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>
                    {previewAsGuest
                      ? 'Предпросмотр сайта глазами гостя (скрытые курсы не показываются)'
                      : 'Студия модератора активна'}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => openModeratorPanel('overview', null)}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#477A18] hover:bg-[#3A6612] text-white font-semibold px-2.5 py-1.5 transition-colors cursor-pointer"
                  >
                    <LayoutDashboard className="w-3.5 h-3.5" />
                    <span>Студия</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openModeratorPanel('courses', '__NEW__')}
                    className="inline-flex items-center gap-1 rounded-lg bg-white dark:bg-[#142218] border border-[#C7DEB0] dark:border-[#2D4D36] text-[#1B2A22] dark:text-[#E2EFE6] font-semibold px-2.5 py-1.5 hover:bg-[#F7FCF2] cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5 text-[#477A18] dark:text-[#8FD14F]" />
                    <span>Курс</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openModeratorPanel('banner_sections', null)}
                    className="inline-flex items-center gap-1 rounded-lg bg-white dark:bg-[#142218] border border-[#C7DEB0] dark:border-[#2D4D36] text-[#1B2A22] dark:text-[#E2EFE6] font-semibold px-2.5 py-1.5 hover:bg-[#F7FCF2] cursor-pointer"
                  >
                    <Megaphone className="w-3.5 h-3.5 text-[#477A18] dark:text-[#8FD14F]" />
                    <span>Баннер</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openModeratorPanel('backups', null)}
                    className="inline-flex items-center gap-1 rounded-lg bg-white dark:bg-[#142218] border border-[#C7DEB0] dark:border-[#2D4D36] text-[#1B2A22] dark:text-[#E2EFE6] font-semibold px-2.5 py-1.5 hover:bg-[#F7FCF2] cursor-pointer"
                  >
                    <Archive className="w-3.5 h-3.5 text-[#477A18] dark:text-[#8FD14F]" />
                    <span>Бэкапы</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewAsGuest((p) => !p)}
                    className={`inline-flex items-center gap-1 rounded-lg border font-semibold px-2.5 py-1.5 cursor-pointer ${
                      previewAsGuest
                        ? 'bg-[#FEF8D8] border-[#E7CE55] text-[#6B5A12]'
                        : 'bg-white dark:bg-[#142218] border-[#C7DEB0] dark:border-[#2D4D36] text-[#1B2A22] dark:text-[#E2EFE6]'
                    }`}
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>{previewAsGuest ? 'Вернуть правки' : 'Как гость'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="inline-flex items-center gap-1 rounded-lg text-[#4B5E54] dark:text-[#AFC2B6] hover:text-red-700 dark:hover:text-red-300 font-semibold px-2 py-1.5 transition-colors cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Выйти</span>
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <main>
          {/* Hero Section */}
          <section className="relative overflow-hidden bg-gradient-to-b from-[#F4FAFE] via-white to-white dark:from-[#122019] dark:via-[#0F1914] dark:to-[#0F1914] pt-6 pb-8 sm:pt-8 sm:pb-10 transition-colors duration-300">
            <motion.div
              aria-hidden="true"
              animate={{ y: [0, -12, 0], x: [0, 8, 0] }}
              transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
              className="pointer-events-none absolute -top-16 -left-16 w-56 h-56 rounded-full bg-[#DCEFFC]/45 dark:bg-[#1B3340]/35 blur-2xl"
            />
            <motion.div
              aria-hidden="true"
              animate={{ y: [0, 10, 0], x: [0, -10, 0] }}
              transition={{ duration: 9.5, delay: 0.8, repeat: Infinity, ease: 'easeInOut' }}
              className="pointer-events-none absolute top-10 right-0 w-64 h-64 rounded-full bg-[#FEF4B8]/40 dark:bg-[#3A3316]/25 blur-2xl"
            />
            <div className="relative max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
              <div className="grid lg:grid-cols-12 gap-6 lg:gap-8 items-center">
                <div className="lg:col-span-6 flex flex-col justify-center">
                  <motion.p
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                    className="text-xs sm:text-sm font-semibold text-[#477A18] dark:text-[#8FD14F]"
                  >
                    {siteSettings.heroEyebrow}
                  </motion.p>

                  <motion.h1
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.45, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
                    className="mt-2 font-display font-extrabold text-[clamp(1.85rem,3.4vw,2.9rem)] leading-[1.12] tracking-tight text-[#1B2A22] dark:text-[#F1F7F3] [text-wrap:balance]"
                  >
                    {siteSettings.heroTitlePrefix}{' '}
                    <span className="relative inline-block">
                      <span className="relative z-10">{siteSettings.heroTitleHighlight}</span>
                      <motion.span
                        aria-hidden="true"
                        initial={{ scaleX: 0 }}
                        animate={{ scaleX: 1 }}
                        transition={{ duration: 0.6, delay: 0.28, ease: [0.16, 1, 0.3, 1] }}
                        className="absolute left-0 right-0 bottom-1 h-3 bg-[#FCEB8A] dark:bg-[#5E521C] rounded-full -z-0 origin-left"
                      />
                    </span>
                  </motion.h1>

                  <motion.p
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.45, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
                    className="mt-3 text-sm sm:text-[15px] leading-relaxed text-[#44564C] dark:text-[#B5C9BD] max-w-xl"
                  >
                    {siteSettings.heroSubtitle}
                  </motion.p>

                  <motion.div
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.45, delay: 0.18, ease: [0.16, 1, 0.3, 1] }}
                    className="mt-5 flex flex-wrap items-center gap-3"
                  >
                    <motion.a
                      href={siteSettings.moderatorTelegramUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#477A18] hover:bg-[#3A6612] dark:bg-[#55911E] dark:hover:bg-[#66AA28] text-white font-semibold text-sm py-2.5 px-5 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#477A18]"
                    >
                      <span>Написать модератору</span>
                      <ArrowUpRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                    </motion.a>

                    <motion.a
                      href="#courses"
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#E9F6FE] hover:bg-[#D4EEFC] dark:bg-[#172820] dark:hover:bg-[#20362B] dark:border dark:border-[#2A4235] text-[#1B2A22] dark:text-[#EEF5F0] font-semibold text-sm py-2.5 px-5 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#477A18]"
                    >
                      <span>Выбрать курс</span>
                      <ArrowDown className="w-4 h-4 shrink-0" aria-hidden="true" />
                    </motion.a>
                  </motion.div>
                </div>

                <div className="lg:col-span-6">
                  <HeroIllustration />
                </div>
              </div>

              {/* Compact 4-column summary strip */}
              {visibility.showStats && (
                <div className="mt-6 sm:mt-8 grid grid-cols-2 lg:grid-cols-4 gap-3 pt-5 border-t border-[#E5EEF2] dark:border-[#21352A]">
                  {[
                    {
                      value: String(allCourses.filter((c) => !c.hidden).length),
                      label: 'курсов и групп',
                      tone: 'bg-[#F4FAFE] border-[#DCEBF5] dark:bg-[#15252D] dark:border-[#25404E]',
                    },
                    {
                      value: siteSettings.statGroupSize,
                      label: siteSettings.statGroupSizeLabel,
                      tone: 'bg-[#EEF7E3] border-[#D8ECC2] dark:bg-[#192C1E] dark:border-[#2B4A32]',
                    },
                    {
                      value: siteSettings.statMinPrice,
                      label: siteSettings.statMinPriceLabel,
                      tone: 'bg-[#FEF8D8] border-[#F2E294] dark:bg-[#2B2616] dark:border-[#524822]',
                    },
                    {
                      value: siteSettings.statAges,
                      label: siteSettings.statAgesLabel,
                      tone: 'bg-[#F4FAFE] border-[#DCEBF5] dark:bg-[#15252D] dark:border-[#25404E]',
                    },
                  ].map((stat, idx) => (
                    <motion.div
                      key={stat.label}
                      initial={{ opacity: 0, y: 14, scale: 0.97 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      whileHover={{ y: -2, scale: 1.01 }}
                      transition={{
                        duration: 0.4,
                        delay: 0.2 + idx * 0.05,
                        ease: [0.16, 1, 0.3, 1],
                      }}
                      className={`rounded-xl border px-3.5 py-2.5 transition-shadow hover:shadow-sm ${stat.tone}`}
                    >
                      <div className="font-display font-extrabold text-lg sm:text-xl text-[#1B2A22] dark:text-[#F1F7F3] tabular-nums">
                        {stat.value}
                      </div>
                      <div className="text-xs text-[#4B5E54] dark:text-[#AFC2B6]">{stat.label}</div>
                    </motion.div>
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* Maintenance Notice Banner when enabled */}
          {visibility.maintenanceMode && (
            <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 pt-4">
              <div className="rounded-2xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 p-4 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm text-amber-900 dark:text-amber-200">
                <div className="flex items-start gap-2.5">
                  <PauseCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
                  <p className="font-medium">{visibility.maintenanceMessage}</p>
                </div>
                <a
                  href={siteSettings.moderatorTelegramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-amber-900 text-white px-3.5 py-1.5 text-xs font-semibold shrink-0"
                >
                  <span>Написать модератору</span>
                  <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              </div>
            </div>
          )}

          {/* Interactive Course Catalog Section */}
          <section id="courses" className="py-9 sm:py-12 bg-white dark:bg-[#0F1914] transition-colors duration-300">
            <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                className="flex flex-col lg:flex-row lg:items-end justify-between gap-4"
              >
                <div>
                  <p className="text-xs font-semibold text-[#477A18] dark:text-[#8FD14F]">
                    {siteSettings.catalogEyebrow}
                  </p>
                  <h2 className="mt-1 font-display font-extrabold text-2xl sm:text-3xl text-[#1B2A22] dark:text-[#F1F7F3] [text-wrap:balance]">
                    {siteSettings.catalogTitle}
                  </h2>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  {effectiveModerator && (
                    <button
                      type="button"
                      onClick={() => openModeratorPanel('courses', '__NEW__')}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#477A18] hover:bg-[#3A6612] dark:bg-[#55911E] dark:hover:bg-[#66AA28] text-white text-xs sm:text-sm font-semibold py-2 px-3.5 transition-colors cursor-pointer shrink-0"
                    >
                      <Plus className="w-4 h-4" aria-hidden="true" />
                      <span>Добавить курс</span>
                    </button>
                  )}

                  {/* Clean Search Input */}
                  <div className="relative w-full sm:w-72">
                    <Search
                      className="w-4 h-4 text-[#5A6E63] dark:text-[#8CA396] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Поиск по курсу или устазе…"
                      aria-label="Поиск по курсам"
                      className="w-full rounded-xl bg-[#FAFDFC] dark:bg-[#15221B] border border-[#DCE7EC] dark:border-[#263B30] pl-9 pr-8 py-2 text-sm text-[#1B2A22] dark:text-[#F1F7F3] placeholder:text-[#6C8075] dark:placeholder:text-[#7D9487] focus:outline-none focus:border-[#477A18] dark:focus:border-[#7EB83C] focus:bg-white dark:focus:bg-[#192820] transition-colors"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery('')}
                        aria-label="Очистить поиск"
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#5A6E63] dark:text-[#8CA396] hover:text-[#1B2A22] dark:hover:text-white cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </motion.div>

              {/* Clean Category & Audience Filters with gliding spring pills */}
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.35, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
                className="mt-5 space-y-2.5"
              >
                <div
                  className="flex flex-wrap items-center gap-1.5"
                  role="tablist"
                  aria-label="Фильтр по направлению"
                >
                  {visibleCategoryTabs.map((tab) => {
                    const active = selectedCategory === tab.id;
                    return (
                      <motion.button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        whileTap={{ scale: 0.96 }}
                        onClick={() => setSelectedCategory(tab.id)}
                        className={`relative px-3 py-1.5 rounded-xl border text-xs font-semibold transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#477A18] ${
                          active
                            ? 'border-[#477A18] dark:border-[#55911E] text-white'
                            : 'bg-[#F1F9FE] border-[#DCEBF5] text-[#3E5047] hover:bg-[#E4F3FC] hover:text-[#1B2A22] dark:bg-[#17261F] dark:border-[#273E32] dark:text-[#C4D6CB] dark:hover:bg-[#1E3128] dark:hover:text-white'
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="categoryActivePill"
                            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                            className="absolute inset-0 rounded-[11px] bg-[#477A18] dark:bg-[#55911E] shadow-sm -z-0"
                            aria-hidden="true"
                          />
                        )}
                        <span className="relative z-10 inline-flex items-center">
                          <span>{tab.label}</span>
                          <span
                            className={`ml-1.5 text-[11px] tabular-nums ${
                              active ? 'text-[#DCEFC8]' : 'text-[#6D8176] dark:text-[#8CA396]'
                            }`}
                          >
                            {categoryCounts[tab.id]}
                          </span>
                        </span>
                      </motion.button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-semibold text-[#5A6E63] dark:text-[#8CA396] mr-1">
                    Формат:
                  </span>
                  {visibleAudienceTabs.map((aud) => {
                    const active = selectedAudience === aud.id;
                    return (
                      <motion.button
                        key={aud.id}
                        type="button"
                        whileTap={{ scale: 0.96 }}
                        onClick={() => setSelectedAudience(aud.id)}
                        className={`relative px-3 py-1 rounded-xl text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#477A18] ${
                          active
                            ? 'border-[#E7CE55] dark:border-[#786826] text-[#1B2A22] dark:text-[#FFF2B2] font-semibold'
                            : 'bg-white dark:bg-[#15221B] border-[#DCE7EC] dark:border-[#263B30] text-[#4B5E54] dark:text-[#B5C9BD] hover:border-[#B6CEDB] dark:hover:border-[#3A5A49] hover:text-[#1B2A22] dark:hover:text-white'
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="audienceActivePill"
                            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                            className="absolute inset-0 rounded-[11px] bg-[#FEF8D8] dark:bg-[#322C18] -z-0"
                            aria-hidden="true"
                          />
                        )}
                        <span className="relative z-10">{aud.label}</span>
                      </motion.button>
                    );
                  })}
                </div>
              </motion.div>

              {/* Compact 3-Column Course Cards Grid */}
              {filteredCourses.length > 0 ? (
                <div
                  key={`${selectedCategory}-${selectedAudience}-${searchQuery}-${displayedCoursesPool.length}`}
                  className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 items-stretch"
                >
                  {filteredCourses.map((course, idx) => (
                    <CourseCard
                      key={course.id}
                      course={course}
                      index={idx}
                      onOpenDetails={setActiveCourse}
                      isModerator={effectiveModerator}
                      onEditCourse={(item) => openModeratorPanel('courses', item.id)}
                      onToggleHidden={(item) => void handleQuickToggleCourseHidden(item)}
                    />
                  ))}
                </div>
              ) : (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mt-6 rounded-2xl bg-[#F4FAFE] dark:bg-[#15221B] border border-[#DCEBF5] dark:border-[#263B30] p-7 text-center"
                >
                  <p className="font-display font-bold text-lg text-[#1B2A22] dark:text-[#F1F7F3]">
                    По выбранным фильтрам курсов не найдено
                  </p>
                  <p className="mt-1.5 text-sm text-[#4B5E54] dark:text-[#AFC2B6]">
                    Попробуйте сбросить фильтры или изменить поисковый запрос.
                  </p>
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="mt-4 inline-flex items-center justify-center rounded-xl bg-[#477A18] hover:bg-[#3A6612] dark:bg-[#55911E] dark:hover:bg-[#66AA28] text-white text-sm font-semibold py-2 px-4 transition-colors cursor-pointer"
                  >
                    Показать все курсы
                  </button>
                </motion.div>
              )}
            </div>
          </section>

          {/* Weekly Schedule Board */}
          {visibility.showSchedule && (
            <div className="border-t border-[#E5EEF2] dark:border-[#21352A]">
              <WeeklySchedule
                scheduleDays={scheduleDays}
                courses={allCourses}
                moderatorTelegramUrl={siteSettings.moderatorTelegramUrl}
                sectionTitle={siteSettings.scheduleTitle}
                onOpenDetails={setActiveCourse}
                isModerator={effectiveModerator}
                onOpenScheduleEditor={() => openModeratorPanel('schedule', null)}
              />
            </div>
          )}

          {/* Teachers Section */}
          {visibility.showTeachers && visibleTeachers.length > 0 && (
            <section
              id="teachers"
              className="py-9 sm:py-12 bg-[#F7FBFE] dark:bg-[#121F18] border-y border-[#E5EEF2] dark:border-[#21352A] transition-colors duration-300"
            >
              <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
                <motion.div
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                  className="flex flex-col sm:flex-row sm:items-end justify-between gap-3"
                >
                  <div className="max-w-2xl">
                    <p className="text-xs font-semibold text-[#477A18] dark:text-[#8FD14F]">
                      Наставницы и преподаватели
                    </p>
                    <h2 className="mt-1 font-display font-extrabold text-2xl sm:text-3xl text-[#1B2A22] dark:text-[#F1F7F3] [text-wrap:balance]">
                      {siteSettings.teachersTitle}
                    </h2>
                  </div>

                  {effectiveModerator && (
                    <button
                      type="button"
                      onClick={() => openModeratorPanel('teachers', null)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#DCE7EC] dark:border-[#294034] bg-[#EEF7E3] dark:bg-[#1C3022] px-3 py-1.5 text-xs font-semibold text-[#3A6612] dark:text-[#96D954] hover:bg-[#E1F1CE] dark:hover:bg-[#243C2B] transition-colors cursor-pointer self-start sm:self-auto"
                    >
                      <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Редактировать устаз</span>
                    </button>
                  )}
                </motion.div>

                <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  {visibleTeachers.map((teacher: TeacherItem, idx: number) => (
                    <motion.div
                      key={teacher.id}
                      initial={{ opacity: 0, y: 16 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, amount: 0.2 }}
                      transition={{
                        duration: 0.35,
                        delay: idx * 0.04,
                        ease: [0.16, 1, 0.3, 1],
                      }}
                      whileHover={{ y: -2 }}
                      className={`rounded-2xl ${CARD_TONE_CLASSES[teacher.tone]} border p-4 flex flex-col justify-between transition-shadow hover:shadow-md ${
                        teacher.hidden
                          ? 'border-dashed border-amber-400 opacity-75'
                          : 'border-[#DCE7EC] dark:border-[#294033]'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-[#477A18] dark:text-[#8FD14F]">
                          <span>{teacher.role}</span>
                          {teacher.hidden && (
                            <span className="text-amber-700 dark:text-amber-300">Скрыта</span>
                          )}
                        </div>
                        <h3 className="mt-1 font-display font-extrabold text-base sm:text-lg text-[#1B2A22] dark:text-[#F1F7F3]">
                          Устаза {teacher.name}
                        </h3>
                        <p className="mt-1.5 text-xs sm:text-[13px] leading-snug text-[#3E5047] dark:text-[#C0D1C6]">
                          {teacher.bio}
                        </p>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>
            </section>
          )}

          {/* Parents & Students Reviews Section */}
          {visibility.showReviews && visibleReviews.length > 0 && (
            <section
              id="reviews"
              className="py-9 sm:py-12 bg-white dark:bg-[#0F1914] transition-colors duration-300"
            >
              <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
                <motion.div
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                  className="flex flex-col sm:flex-row sm:items-end justify-between gap-3"
                >
                  <div>
                    <p className="text-xs font-semibold text-[#477A18] dark:text-[#8FD14F]">
                      Впечатления о занятиях
                    </p>
                    <h2 className="mt-1 font-display font-extrabold text-2xl sm:text-3xl text-[#1B2A22] dark:text-[#F1F7F3] [text-wrap:balance]">
                      {siteSettings.reviewsTitle}
                    </h2>
                  </div>

                  {effectiveModerator && (
                    <button
                      type="button"
                      onClick={() => openModeratorPanel('faq_reviews', null)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#DCE7EC] dark:border-[#294034] bg-[#EEF7E3] dark:bg-[#1C3022] px-3 py-1.5 text-xs font-semibold text-[#3A6612] dark:text-[#96D954] hover:bg-[#E1F1CE] dark:hover:bg-[#243C2B] transition-colors cursor-pointer self-start sm:self-auto"
                    >
                      <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Управлять отзывами</span>
                    </button>
                  )}
                </motion.div>

                <div className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-3.5">
                  {visibleReviews.map((review, idx) => (
                    <motion.div
                      key={review.id}
                      initial={{ opacity: 0, y: 14 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, amount: 0.15 }}
                      transition={{ duration: 0.32, delay: idx * 0.04 }}
                      className={`rounded-2xl ${CARD_TONE_CLASSES[review.tone]} border border-[#DCE7EC] dark:border-[#294033] p-4 flex flex-col justify-between gap-3 ${
                        review.hidden ? 'border-dashed opacity-75' : ''
                      }`}
                    >
                      <div>
                        <Quote className="w-4 h-4 text-[#477A18] dark:text-[#8FD14F] mb-2" aria-hidden="true" />
                        <p className="text-xs sm:text-[13px] leading-relaxed text-[#2C3C33] dark:text-[#D1E0D6]">
                          {review.text}
                        </p>
                      </div>
                      <div className="pt-2 border-t border-black/5 dark:border-white/10">
                        <div className="font-display font-bold text-sm text-[#1B2A22] dark:text-[#F1F7F3]">
                          {review.author}
                        </div>
                        <div className="text-[11px] text-[#477A18] dark:text-[#8FD14F] font-semibold">
                          {review.courseLabel}
                          {review.dateLabel ? ` · ${review.dateLabel}` : ''}
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>
            </section>
          )}

          {/* FAQ Section */}
          {visibility.showFaq && visibleFaqItems.length > 0 && (
            <section id="faq" className="py-9 sm:py-12 bg-white dark:bg-[#0F1914] border-t border-[#E5EEF2] dark:border-[#21352A] transition-colors duration-300">
              <div className="max-w-[900px] mx-auto px-4 sm:px-6 lg:px-8">
                <motion.div
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.25 }}
                  transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                  className="text-center"
                >
                  <p className="text-xs font-semibold text-[#477A18] dark:text-[#8FD14F]">
                    Частые вопросы родителей
                  </p>
                  <h2 className="mt-1 font-display font-extrabold text-2xl sm:text-3xl text-[#1B2A22] dark:text-[#F1F7F3]">
                    {siteSettings.faqTitle}
                  </h2>
                  {effectiveModerator && (
                    <button
                      type="button"
                      onClick={() => openModeratorPanel('faq_reviews', null)}
                      className="mt-3 inline-flex items-center gap-1.5 rounded-xl border border-[#DCE7EC] dark:border-[#294034] bg-[#EEF7E3] dark:bg-[#1C3022] px-3 py-1.5 text-xs font-semibold text-[#3A6612] dark:text-[#96D954] hover:bg-[#E1F1CE] dark:hover:bg-[#243C2B] transition-colors cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Редактировать вопросы</span>
                    </button>
                  )}
                </motion.div>

                <div className="mt-5 space-y-2">
                  {visibleFaqItems.map((item, idx) => {
                    const isOpen = openFaqIndex === idx;
                    return (
                      <motion.div
                        key={item.id}
                        initial={{ opacity: 0, y: 12 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true, amount: 0.15 }}
                        transition={{
                          duration: 0.3,
                          delay: idx * 0.04,
                          ease: [0.16, 1, 0.3, 1],
                        }}
                        className={`rounded-xl bg-[#FAFDFC] dark:bg-[#15221B] border overflow-hidden ${
                          item.hidden
                            ? 'border-dashed border-amber-400 opacity-75'
                            : 'border-[#DCE7EC] dark:border-[#263B30]'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                          aria-expanded={isOpen}
                          className="w-full flex items-center justify-between gap-3 px-4 py-3 text-left font-display font-bold text-sm sm:text-base text-[#1B2A22] dark:text-[#F1F7F3] hover:bg-[#F1F9FE] dark:hover:bg-[#1B2C23] transition-colors cursor-pointer"
                        >
                          <span>{item.question}</span>
                          <ChevronDown
                            className={`w-4 h-4 text-[#477A18] dark:text-[#8FD14F] shrink-0 transition-transform duration-300 ease-out ${
                              isOpen ? 'rotate-180' : ''
                            }`}
                            aria-hidden="true"
                          />
                        </button>

                        <div
                          className={`grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                            isOpen
                              ? 'grid-rows-[1fr] opacity-100'
                              : 'grid-rows-[0fr] opacity-0 pointer-events-none'
                          }`}
                          aria-hidden={!isOpen}
                        >
                          <div className="overflow-hidden min-h-0">
                            <div
                              className={`px-4 pb-3.5 pt-2.5 text-xs sm:text-sm leading-relaxed text-[#44564C] dark:text-[#C0D1C6] bg-white dark:bg-[#111C16] border-t border-[#EBF2F5] dark:border-[#24382D] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                                isOpen ? 'translate-y-0' : '-translate-y-2'
                              }`}
                            >
                              {item.answer}
                            </div>
                          </div>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              </div>
            </section>
          )}

          {/* Final Conversion CTA Section */}
          {visibility.showCta && (
            <section className="pb-9 sm:pb-12 bg-white dark:bg-[#0F1914] transition-colors duration-300">
              <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
                <motion.div
                  initial={{ opacity: 0, y: 18, scale: 0.985 }}
                  whileInView={{ opacity: 1, y: 0, scale: 1 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                  className="relative overflow-hidden rounded-3xl bg-[#E9F6FE] dark:bg-[#15252D] border border-[#CFE7F5] dark:border-[#26414F] px-5 py-7 sm:px-8 sm:py-9 flex flex-col lg:flex-row lg:items-center justify-between gap-6"
                >
                  <motion.div
                    aria-hidden="true"
                    animate={{ y: [0, -10, 0], scale: [1, 1.06, 1] }}
                    transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
                    className="pointer-events-none absolute -top-12 -right-12 w-44 h-44 rounded-full bg-[#FEF4B8]/65 dark:bg-[#49401A]/40 blur-xl"
                  />
                  <motion.div
                    aria-hidden="true"
                    animate={{ y: [0, 10, 0], scale: [1, 1.05, 1] }}
                    transition={{ duration: 8, delay: 1, repeat: Infinity, ease: 'easeInOut' }}
                    className="pointer-events-none absolute -bottom-14 left-1/3 w-56 h-56 rounded-full bg-[#D3EDFC]/75 dark:bg-[#1F3A47]/45 blur-xl"
                  />
                  <div className="relative z-10 max-w-2xl">
                    <h2 className="font-display font-extrabold text-xl sm:text-2xl text-[#1B2A22] dark:text-[#F1F7F3] [text-wrap:balance]">
                      {siteSettings.ctaTitle}
                    </h2>
                    <p className="mt-1.5 text-sm text-[#3E5047] dark:text-[#C0D1C6]">
                      {siteSettings.ctaSubtitle}
                    </p>
                  </div>

                  <div className="relative z-10 flex flex-wrap items-center gap-3 shrink-0">
                    <motion.a
                      href={siteSettings.moderatorTelegramUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      whileHover={{ scale: 1.03 }}
                      whileTap={{ scale: 0.97 }}
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#477A18] hover:bg-[#3A6612] dark:bg-[#55911E] dark:hover:bg-[#66AA28] text-white font-semibold text-sm py-2.5 px-5 transition-colors whitespace-nowrap"
                    >
                      <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>Написать модератору</span>
                    </motion.a>
                    <motion.a
                      href={siteSettings.channelTelegramUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      whileHover={{ scale: 1.03 }}
                      whileTap={{ scale: 0.97 }}
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-white hover:bg-[#FEF8D8] dark:bg-[#182B22] dark:hover:bg-[#223B2F] border border-[#DCE7EC] dark:border-[#2C4739] text-[#1B2A22] dark:text-[#EEF5F0] font-semibold text-sm py-2.5 px-4 transition-colors whitespace-nowrap"
                    >
                      <span>Канал школы</span>
                      <ArrowUpRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                    </motion.a>
                  </div>
                </motion.div>
              </div>
            </section>
          )}
        </main>

        {/* Quiet Footer */}
        <motion.footer
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
          className="border-t border-[#E5EEF2] dark:border-[#21352A] bg-[#FAFDFC] dark:bg-[#0B130F] py-6 transition-colors duration-300"
        >
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <AtfalLogo className="h-9 w-auto" />
              <p className="text-xs text-[#5A6E63] dark:text-[#8CA396]">
                {siteSettings.footerNote}
              </p>
              <p className="text-sm text-[#4B5E54] dark:text-[#AFC2B6]">
                Официальный Telegram-канал школы:{' '}
                <a
                  href={siteSettings.channelTelegramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-[#477A18] dark:text-[#8FD14F] underline decoration-[#B8DCA0] dark:decoration-[#4D772B] underline-offset-4 hover:text-[#335B0F] dark:hover:text-[#ACE572]"
                >
                  {siteSettings.channelHandle}
                </a>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-5 sm:gap-6 text-sm font-medium text-[#4B5E54] dark:text-[#AFC2B6]">
              <a href="#courses" className="hover:text-[#1B2A22] dark:hover:text-white">
                Курсы
              </a>
              {visibility.showSchedule && (
                <a href="#schedule" className="hover:text-[#1B2A22] dark:hover:text-white">
                  Расписание
                </a>
              )}
              {visibility.showTeachers && (
                <a href="#teachers" className="hover:text-[#1B2A22] dark:hover:text-white">
                  Устазы
                </a>
              )}
              {visibility.showFaq && (
                <a href="#faq" className="hover:text-[#1B2A22] dark:hover:text-white">
                  Вопросы
                </a>
              )}
              <a
                href={siteSettings.moderatorTelegramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#477A18] dark:text-[#8FD14F] font-semibold hover:underline"
              >
                {siteSettings.moderatorHandle}
              </a>
              <button
                type="button"
                onClick={handleModeratorButtonClick}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5A6E63] dark:text-[#8CA396] hover:text-[#477A18] dark:hover:text-[#8FD14F] transition-colors cursor-pointer"
              >
                {isModerator ? <ShieldCheck className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                <span>{isModerator ? 'Студия модератора' : 'Вход модератора'}</span>
              </button>
            </div>
          </div>
        </motion.footer>

        {/* Back to Top Floating Button */}
        <AnimatePresence>
          {showBackToTop && (
            <motion.button
              type="button"
              initial={{ opacity: 0, y: 20, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 16, scale: 0.9 }}
              transition={{ duration: 0.22 }}
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              aria-label="Вернуться наверх"
              className="fixed bottom-5 right-5 z-30 flex items-center justify-center w-11 h-11 rounded-2xl bg-white/95 dark:bg-[#17261F]/95 border border-[#DCE7EC] dark:border-[#294034] shadow-lg text-[#477A18] dark:text-[#8FD14F] hover:bg-[#EEF7E3] dark:hover:bg-[#22382B] transition-colors cursor-pointer"
            >
              <ArrowUp className="w-5 h-5" />
            </motion.button>
          )}
        </AnimatePresence>

        {/* Curriculum Details Roll-out Modal */}
        <CourseModal
          course={activeCourse}
          onClose={() => setActiveCourse(null)}
          moderatorTelegramUrl={siteSettings.moderatorTelegramUrl}
          isModerator={effectiveModerator}
          onEditCourse={(item) => openModeratorPanel('courses', item.id)}
        />

        {/* Single Moderator Password Modal */}
        <ModeratorAuthModal
          open={authModalOpen}
          onClose={() => setAuthModalOpen(false)}
          configured={moderatorConfigured}
          onAuthenticated={handleAuthenticated}
        />

        {/* Moderator Studio Panel */}
        {moderatorToken && (
          <ModeratorPanelModal
            open={panelModalOpen}
            onClose={() => setPanelModalOpen(false)}
            cms={cms}
            onSaveCms={handleSaveCms}
            onResetCms={handleResetCms}
            onCmsReplaced={(nextCms) => setCms(nextCms)}
            token={moderatorToken}
            usingEnvPassword={usingEnvPassword}
            onTokenRotated={(fresh) => setModeratorToken(fresh)}
            onLogout={handleLogout}
            initialTab={panelInitialTab}
            initialEditCourseId={panelEditCourseId}
          />
        )}
      </div>
    </MotionConfig>
  );
}
