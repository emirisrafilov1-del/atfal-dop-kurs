import React, { useEffect, useMemo, useState } from 'react';
import {
  AnimatePresence,
  MotionConfig,
  motion,
  useScroll,
  useSpring,
} from 'motion/react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  ChevronDown,
  Menu,
  MessageCircle,
  Moon,
  Search,
  Sun,
  X,
} from 'lucide-react';
import { AtfalLogo } from './components/AtfalLogo';
import { HeroIllustration } from './components/AtfalIllustrations';
import { CourseCard } from './components/CourseCard';
import { CourseModal } from './components/CourseModal';
import { WeeklySchedule } from './components/WeeklySchedule';
import {
  AUDIENCE_TABS,
  AudienceFilter,
  CATEGORY_TABS,
  CHANNEL_TELEGRAM_URL,
  COURSES,
  CourseCategory,
  CourseItem,
  MODERATOR_TELEGRAM_URL,
} from './data/courses';

const TEACHERS = [
  {
    name: 'Умм Саад',
    role: 'Бесплатный Таджвид для сестёр',
    bio: 'Выпускница Ибаны в Каире и Марказа в Медине, студентка факультета учителей Корана и Сунны, опыт около 5 лет.',
    tone: 'bg-[#EEF7E3] dark:bg-[#192C1E]',
  },
  {
    name: 'Умм Усман',
    role: 'ИИ в образовании',
    bio: 'Завуч начального звена Atfal School, 7 лет в онлайн-образовании, автор проектов ATFAL и ITQAN Kids.',
    tone: 'bg-[#E9F6FE] dark:bg-[#152734]',
  },
  {
    name: 'Умида Абдульбариевна',
    role: 'Таджвид, Нур-уль-Баян и Бейна ядейк',
    bio: 'Преподаватель таджвида для детей, программы «Нур-уль-Баян» и арабского языка «Бейна ядейк» для сестёр.',
    tone: 'bg-[#FEF8D8] dark:bg-[#2B2616]',
  },
  {
    name: 'Энаятуллах Роза',
    role: 'Английский язык (Phonics)',
    bio: 'Учитель английского и французского языков со стажем более 24 лет, ведущая курса чтения по системе фониксов.',
    tone: 'bg-[#E9F6FE] dark:bg-[#152734]',
  },
  {
    name: 'Азалия Умм Амина',
    role: 'Подготовка к школе «Школа России»',
    bio: 'Педагог начальной подготовки, сочетает проверенные светские методики (Жукова, «Школа России») через призму ислама.',
    tone: 'bg-[#EEF7E3] dark:bg-[#192C1E]',
  },
  {
    name: 'Умм Алия',
    role: 'Арабский язык (Мединский курс)',
    bio: 'Выпускница марказа «Аль-Ибана» (г. Каир, Египет), ведёт группы 1-го тома Мединского курса для детей.',
    tone: 'bg-[#FEF8D8] dark:bg-[#2B2616]',
  },
  {
    name: 'Юлия',
    role: 'Таджвид, «Фатху ар-Рахман» и Тасхих',
    bio: 'Преподаватель книги «Фатху ар-Рахман», углублённого таджвида, тасхиха 30-го джуза и групп хифза для девочек.',
    tone: 'bg-[#EEF7E3] dark:bg-[#192C1E]',
  },
  {
    name: 'Асия',
    role: 'Таджвид, Хифз и Бейна ядейк',
    bio: 'Наставница групп таджвида, тасхиха и хифза, а также курса арабского «Бейна ядейк» для мальчиков 9–12 лет.',
    tone: 'bg-[#E9F6FE] dark:bg-[#152734]',
  },
  {
    name: 'Исламия',
    role: 'Тасхих-Хифз суры Аль-Бакара',
    bio: 'Наставница по исправлению чтения (тасхих) и заучиванию Корана (хифз) в группе по суре Аль-Бакара.',
    tone: 'bg-[#FEF8D8] dark:bg-[#2B2616]',
  },
];

const FAQ_ITEMS = [
  {
    question: 'Как записать ребёнка или себя на дополнительный курс?',
    answer:
      'Нажмите кнопку «Открыть» на карточке выбранного курса, а затем «Написать модератору» — вы сразу попадёте в Telegram-чат к модератору дополнительных курсов Руфине (@ummNuriddin_dop_kurs), которая подскажет свободные места и оформит запись.',
  },
  {
    question: 'Нужна ли предварительная подготовка для курсов по ИИ и английскому?',
    answer:
      'Нет. На курс «Искусственный интеллект в образовании» принимаются ученики без опыта программирования — главное иметь компьютер или ноутбук, интернет, браузер и доступ к нейросети Qwen. Курс английского «Читаем с первого урока» подходит детям 6–7 лет с нуля и ученикам 2–3 классов.',
  },
  {
    question: 'Сколько человек занимается в одной группе?',
    answer:
      'Мы формируем небольшие мини-группы — обычно по 6–8 учеников (на курсе английского — до 6 детей). Благодаря этому устаза успевает уделить внимание каждому ребёнку, проверить чтение и дать бережную обратную связь.',
  },
  {
    question: 'Какие условия на бесплатном курсе по таджвиду для сестёр?',
    answer:
      'Курс полностью бесплатный для сестёр с нулевым или слабым знанием таджвида (старт потока — 15 декабря). Уроки в записи выходят каждые 2–3 дня, а 1–2 раза в неделю проходят живые созвоны с устазой в Zoom. Главные требования — вовремя выполнять домашние задания и отправлять конспект урока в группу.',
  },
  {
    question: 'Есть ли скидки при оплате и свободные места?',
    answer:
      'На курсе по искусственному интеллекту действует скидка 1 000 ₽ при оплате сразу за 2 месяца (4 000 ₽ вместо 5 000 ₽). Наличие мест в группах и даты новых наборов всегда можно уточнить у модератора или в канале @atfal_school01.',
  },
];

export default function App() {
  const [selectedCategory, setSelectedCategory] = useState<CourseCategory>('all');
  const [selectedAudience, setSelectedAudience] = useState<AudienceFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCourse, setActiveCourse] = useState<CourseItem | null>(null);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showBackToTop, setShowBackToTop] = useState(false);
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      return localStorage.getItem('atfal-theme') === 'dark';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    try {
      localStorage.setItem('atfal-theme', isDark ? 'dark' : 'light');
    } catch {
      // ignore storage errors
    }
  }, [isDark]);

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

  const categoryCounts = useMemo(() => {
    const counts: Record<CourseCategory, number> = {
      all: COURSES.length,
      quran: 0,
      arabic: 0,
      preschool: 0,
      english: 0,
      ai: 0,
    };
    for (const c of COURSES) {
      counts[c.category] += 1;
    }
    return counts;
  }, []);

  const filteredCourses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return COURSES.filter((course) => {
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
  }, [selectedCategory, selectedAudience, searchQuery]);

  const resetFilters = () => {
    setSelectedCategory('all');
    setSelectedAudience('all');
    setSearchQuery('');
  };

  return (
    <MotionConfig reducedMotion="user">
      <div id="top" className="min-h-screen bg-white dark:bg-[#0F1914] text-[#1B2A22] dark:text-[#EEF5F0] transition-colors duration-300">
        {/* Top Smooth Scroll Progress Bar */}
        <motion.div
          style={{ scaleX }}
          className="fixed top-0 left-0 right-0 h-[3px] bg-[#7EB83C] origin-left z-50 pointer-events-none"
          aria-hidden="true"
        />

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
              <a
                href="#schedule"
                className="hover:text-[#1B2A22] dark:hover:text-white hover:underline decoration-[#7EB83C] decoration-2 underline-offset-4 transition-colors whitespace-nowrap shrink-0"
              >
                Расписание
              </a>
              <a
                href="#teachers"
                className="hover:text-[#1B2A22] dark:hover:text-white hover:underline decoration-[#7EB83C] decoration-2 underline-offset-4 transition-colors whitespace-nowrap shrink-0"
              >
                Устазы
              </a>
              <a
                href="#faq"
                className="hover:text-[#1B2A22] dark:hover:text-white hover:underline decoration-[#7EB83C] decoration-2 underline-offset-4 transition-colors whitespace-nowrap shrink-0"
              >
                Вопросы
              </a>
            </nav>

            <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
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

              <motion.a
                href={MODERATOR_TELEGRAM_URL}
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
                  <a
                    href="#schedule"
                    onClick={() => setMobileMenuOpen(false)}
                    className="py-2 px-3 rounded-xl hover:bg-[#F1F9FE] dark:hover:bg-[#17261F]"
                  >
                    Расписание
                  </a>
                  <a
                    href="#teachers"
                    onClick={() => setMobileMenuOpen(false)}
                    className="py-2 px-3 rounded-xl hover:bg-[#F1F9FE] dark:hover:bg-[#17261F]"
                  >
                    Устазы
                  </a>
                  <a
                    href="#faq"
                    onClick={() => setMobileMenuOpen(false)}
                    className="py-2 px-3 rounded-xl hover:bg-[#F1F9FE] dark:hover:bg-[#17261F]"
                  >
                    Вопросы
                  </a>
                </nav>
                <a
                  href={MODERATOR_TELEGRAM_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-2 w-full rounded-xl bg-[#477A18] dark:bg-[#55911E] text-white font-semibold py-3 px-4"
                >
                  <span>Написать модератору</span>
                  <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>
        </header>

        <main>
          {/* Hero Section */}
          <section className="relative overflow-hidden bg-gradient-to-b from-[#F4FAFE] via-white to-white dark:from-[#122019] dark:via-[#0F1914] dark:to-[#0F1914] pt-6 pb-8 sm:pt-8 sm:pb-10 transition-colors duration-300">
            {/* Soft floating ambient shapes */}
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
                    Онлайн-школа Atfal School · Набор в мини-группы
                  </motion.p>

                  <motion.h1
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.45, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
                    className="mt-2 font-display font-extrabold text-[clamp(1.85rem,3.4vw,2.9rem)] leading-[1.12] tracking-tight text-[#1B2A22] dark:text-[#F1F7F3] [text-wrap:balance]"
                  >
                    Дополнительные курсы с заботой о{' '}
                    <span className="relative inline-block">
                      <span className="relative z-10">знаниях и сердце</span>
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
                    Таджвид, Нур-уль-Баян, тасхих и хифз Корана, арабский язык
                    (Мединский курс и «Бейна ядейк»), подготовка к школе,
                    английский и искусственный интеллект.
                  </motion.p>

                  <motion.div
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.45, delay: 0.18, ease: [0.16, 1, 0.3, 1] }}
                    className="mt-5 flex flex-wrap items-center gap-3"
                  >
                    <motion.a
                      href={MODERATOR_TELEGRAM_URL}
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
              <div className="mt-6 sm:mt-8 grid grid-cols-2 lg:grid-cols-4 gap-3 pt-5 border-t border-[#E5EEF2] dark:border-[#21352A]">
                {[
                  {
                    value: String(COURSES.length),
                    label: 'направлений и наборов',
                    tone: 'bg-[#F4FAFE] border-[#DCEBF5] dark:bg-[#15252D] dark:border-[#25404E]',
                  },
                  {
                    value: '6–8',
                    label: 'учеников в мини-группе',
                    tone: 'bg-[#EEF7E3] border-[#D8ECC2] dark:bg-[#192C1E] dark:border-[#2B4A32]',
                  },
                  {
                    value: 'от 0 ₽',
                    label: 'бесплатные и доступные курсы',
                    tone: 'bg-[#FEF8D8] border-[#F2E294] dark:bg-[#2B2616] dark:border-[#524822]',
                  },
                  {
                    value: '5–16 лет',
                    label: 'группы для детей и сестёр',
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
            </div>
          </section>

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
                    По материалам канала @atfal_school01
                  </p>
                  <h2 className="mt-1 font-display font-extrabold text-2xl sm:text-3xl text-[#1B2A22] dark:text-[#F1F7F3] [text-wrap:balance]">
                    Каталог дополнительных курсов
                  </h2>
                </div>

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
                  {CATEGORY_TABS.map((tab) => {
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
                  {AUDIENCE_TABS.map((aud) => {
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
                  key={`${selectedCategory}-${selectedAudience}-${searchQuery}`}
                  className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 items-stretch"
                >
                  {filteredCourses.map((course, idx) => (
                    <CourseCard
                      key={course.id}
                      course={course}
                      index={idx}
                      onOpenDetails={setActiveCourse}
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

          {/* Weekly Schedule Board (including 'Обсуждается в группе') */}
          <div className="border-t border-[#E5EEF2] dark:border-[#21352A]">
            <WeeklySchedule onOpenDetails={setActiveCourse} />
          </div>

          {/* Teachers Section */}
          <section id="teachers" className="py-9 sm:py-12 bg-[#F7FBFE] dark:bg-[#121F18] border-y border-[#E5EEF2] dark:border-[#21352A] transition-colors duration-300">
            <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                className="max-w-2xl"
              >
                <p className="text-xs font-semibold text-[#477A18] dark:text-[#8FD14F]">
                  Наставницы и преподаватели
                </p>
                <h2 className="mt-1 font-display font-extrabold text-2xl sm:text-3xl text-[#1B2A22] dark:text-[#F1F7F3] [text-wrap:balance]">
                  Устазы с профильным образованием и опытом
                </h2>
              </motion.div>

              <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {TEACHERS.map((teacher, idx) => (
                  <motion.div
                    key={teacher.name}
                    initial={{ opacity: 0, y: 16 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{
                      duration: 0.35,
                      delay: idx * 0.04,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    whileHover={{ y: -2 }}
                    className={`rounded-2xl ${teacher.tone} border border-[#DCE7EC] dark:border-[#294033] p-4 flex flex-col justify-between transition-shadow hover:shadow-md`}
                  >
                    <div>
                      <div className="text-[11px] font-semibold text-[#477A18] dark:text-[#8FD14F]">
                        {teacher.role}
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

          {/* FAQ Section with smooth roll-out */}
          <section id="faq" className="py-9 sm:py-12 bg-white dark:bg-[#0F1914] transition-colors duration-300">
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
                  Всё, что важно знать перед стартом
                </h2>
              </motion.div>

              <div className="mt-5 space-y-2">
                {FAQ_ITEMS.map((item, idx) => {
                  const isOpen = openFaqIndex === idx;
                  return (
                    <motion.div
                      key={item.question}
                      initial={{ opacity: 0, y: 12 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, amount: 0.15 }}
                      transition={{
                        duration: 0.3,
                        delay: idx * 0.04,
                        ease: [0.16, 1, 0.3, 1],
                      }}
                      className="rounded-xl bg-[#FAFDFC] dark:bg-[#15221B] border border-[#DCE7EC] dark:border-[#263B30] overflow-hidden"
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

          {/* Final Conversion CTA Section */}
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
                    Готовы подобрать курс и забронировать место в группе?
                  </h2>
                  <p className="mt-1.5 text-sm text-[#3E5047] dark:text-[#C0D1C6]">
                    Напишите модератору дополнительных курсов в Telegram — ответим на
                    все вопросы и подберём расписание.
                  </p>
                </div>

                <div className="relative z-10 flex flex-wrap items-center gap-3 shrink-0">
                  <motion.a
                    href={MODERATOR_TELEGRAM_URL}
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
                    href={CHANNEL_TELEGRAM_URL}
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
              <p className="text-sm text-[#4B5E54] dark:text-[#AFC2B6]">
                Официальный Telegram-канал школы:{' '}
                <a
                  href={CHANNEL_TELEGRAM_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-[#477A18] dark:text-[#8FD14F] underline decoration-[#B8DCA0] dark:decoration-[#4D772B] underline-offset-4 hover:text-[#335B0F] dark:hover:text-[#ACE572]"
                >
                  t.me/atfal_school01
                </a>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-6 text-sm font-medium text-[#4B5E54] dark:text-[#AFC2B6]">
              <a href="#courses" className="hover:text-[#1B2A22] dark:hover:text-white">
                Курсы
              </a>
              <a href="#schedule" className="hover:text-[#1B2A22] dark:hover:text-white">
                Расписание
              </a>
              <a href="#teachers" className="hover:text-[#1B2A22] dark:hover:text-white">
                Устазы
              </a>
              <a href="#faq" className="hover:text-[#1B2A22] dark:hover:text-white">
                Вопросы
              </a>
              <a
                href={CHANNEL_TELEGRAM_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#1B2A22] dark:hover:text-white"
              >
                Канал школы
              </a>
              <a
                href={MODERATOR_TELEGRAM_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#477A18] dark:text-[#8FD14F] font-semibold hover:underline"
              >
                @ummNuriddin_dop_kurs
              </a>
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
        <CourseModal course={activeCourse} onClose={() => setActiveCourse(null)} />
      </div>
    </MotionConfig>
  );
}
