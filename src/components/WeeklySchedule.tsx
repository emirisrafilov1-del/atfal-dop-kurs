import React, { useState } from 'react';
import { motion } from 'motion/react';
import { ArrowUpRight, CalendarDays, Clock } from 'lucide-react';
import { COURSES, CourseItem, MODERATOR_TELEGRAM_URL } from '../data/courses';

interface WeeklyScheduleProps {
  onOpenDetails: (course: CourseItem) => void;
}

interface ScheduleSlot {
  id: string;
  time: string;
  courseId: string;
  groupName: string;
  teacher: string;
  audience: string;
  tone: 'green' | 'blue' | 'yellow';
}

const DAYS: { id: string; label: string; short: string; slots: ScheduleSlot[] }[] = [
  {
    id: 'mon',
    label: 'Понедельник',
    short: 'Пн',
    slots: [
      {
        id: 'mon-1',
        time: '10:00–11:30',
        courseId: 'school-prep-russia',
        groupName: 'Подготовка к школе «Школа России» (письмо + математика)',
        teacher: 'Устаза Азалия Умм Амина',
        audience: 'Дошкольники 5–7 лет',
        tone: 'blue',
      },
      {
        id: 'mon-2',
        time: '13:00',
        courseId: 'arabic-medina',
        groupName: 'Арабский язык (Мединский 1 том) — новая группа',
        teacher: 'Устаза Умм Алия',
        audience: 'Дети',
        tone: 'yellow',
      },
      {
        id: 'mon-3',
        time: '13:50 / 14:40',
        courseId: 'tajweed-girls-current',
        groupName: 'Углублённый Таджвид для девочек 2–6 класс',
        teacher: 'Устаза Умида Абдульбариевна',
        audience: 'Девочки 2–6 класс',
        tone: 'green',
      },
      {
        id: 'mon-4',
        time: '14:30 / 16:20',
        courseId: 'arabic-medina',
        groupName: 'Арабский язык (с 5-го урока): 14:30 мальчики, 16:20 девочки',
        teacher: 'Устаза Умм Алия',
        audience: '7–12 лет',
        tone: 'yellow',
      },
      {
        id: 'mon-5',
        time: '15:30',
        courseId: 'tajweed-boys-current',
        groupName: '«Нур-уль-Баян» для мальчиков 2–4 класс',
        teacher: 'Устаза Умида Абдульбариевна',
        audience: 'Мальчики 2–4 класс',
        tone: 'blue',
      },
      {
        id: 'mon-6',
        time: '16:00',
        courseId: 'tajweed-girls-current',
        groupName: 'Набор по книге «Фатху ар-Рахман»',
        teacher: 'Устаза Юлия',
        audience: 'Девочки 11–14 лет',
        tone: 'green',
      },
      {
        id: 'mon-7',
        time: '19:00',
        courseId: 'ai-education',
        groupName: 'Искусственный интеллект в образовании',
        teacher: 'Устаза Умм Усман',
        audience: 'Девочки 10–15 лет',
        tone: 'blue',
      },
    ],
  },
  {
    id: 'tue',
    label: 'Вторник',
    short: 'Вт',
    slots: [
      {
        id: 'tue-1',
        time: '09:40',
        courseId: 'bayna-yadayk-sisters',
        groupName: 'Арабский язык «Бейна ядейк»',
        teacher: 'Устаза Умида Абдульбариевна',
        audience: 'Для сестёр',
        tone: 'yellow',
      },
      {
        id: 'tue-2',
        time: '13:00',
        courseId: 'tajweed-boys-current',
        groupName: '«Нур-уль-Баян» для мальчиков 2–4 класс',
        teacher: 'Устаза Умида Абдульбариевна',
        audience: 'Мальчики 2–4 класс',
        tone: 'blue',
      },
      {
        id: 'tue-3',
        time: '13:50',
        courseId: 'tajweed-girls-current',
        groupName: 'Таджвид с нуля для девочек 2–4 класс',
        teacher: 'Устаза Умида Абдульбариевна',
        audience: 'Девочки 2–4 класс',
        tone: 'green',
      },
      {
        id: 'tue-4',
        time: '17:00',
        courseId: 'tajweed-girls-current',
        groupName: 'Таджвид углублённый для девочек',
        teacher: 'Устаза Юлия',
        audience: 'Девочки 11–15 лет',
        tone: 'green',
      },
      {
        id: 'tue-5',
        time: '18:00',
        courseId: 'tashih-hifz-current',
        groupName: 'Тасхих-Хифз суры Аль-Бакара',
        teacher: 'Устаза Исламия',
        audience: 'Девочки',
        tone: 'yellow',
      },
    ],
  },
  {
    id: 'wed',
    label: 'Среда',
    short: 'Ср',
    slots: [
      {
        id: 'wed-1',
        time: '10:00–11:30',
        courseId: 'school-prep-russia',
        groupName: 'Подготовка к школе «Школа России» (письмо + математика)',
        teacher: 'Устаза Азалия Умм Амина',
        audience: 'Дошкольники 5–7 лет',
        tone: 'blue',
      },
      {
        id: 'wed-2',
        time: '13:50 / 14:40',
        courseId: 'tajweed-girls-current',
        groupName: 'Углублённый Таджвид для девочек 2–6 класс',
        teacher: 'Устаза Умида Абдульбариевна',
        audience: 'Девочки 2–6 класс',
        tone: 'green',
      },
      {
        id: 'wed-3',
        time: '14:00',
        courseId: 'tashih-hifz-current',
        groupName: 'Тасхих 30-го джуза',
        teacher: 'Устаза Юлия',
        audience: 'Девочки 11–13 лет',
        tone: 'yellow',
      },
      {
        id: 'wed-4',
        time: '14:30 / 16:20',
        courseId: 'arabic-medina',
        groupName: 'Арабский язык (с 5-го урока): 14:30 мальчики, 16:20 девочки',
        teacher: 'Устаза Умм Алия',
        audience: '7–12 лет',
        tone: 'yellow',
      },
      {
        id: 'wed-5',
        time: '19:00',
        courseId: 'english-phonics',
        groupName: 'Английский «Читаем с первого урока» (Phonics)',
        teacher: 'Устаза Энаятуллах Роза',
        audience: '6–7 лет и 2–3 классы',
        tone: 'green',
      },
      {
        id: 'wed-6',
        time: '19:00',
        courseId: 'tashih-hifz-current',
        groupName: 'Тасхих-Хифз Священного Корана',
        teacher: 'Устаза Юлия',
        audience: 'Девочки 7–10 лет',
        tone: 'yellow',
      },
      {
        id: 'wed-7',
        time: '19:00',
        courseId: 'ai-education',
        groupName: 'Искусственный интеллект в образовании',
        teacher: 'Устаза Умм Усман',
        audience: 'Мальчики 10–12 лет',
        tone: 'blue',
      },
    ],
  },
  {
    id: 'thu',
    label: 'Четверг',
    short: 'Чт',
    slots: [
      {
        id: 'thu-1',
        time: '09:40',
        courseId: 'bayna-yadayk-sisters',
        groupName: 'Арабский язык «Бейна ядейк»',
        teacher: 'Устаза Умида Абдульбариевна',
        audience: 'Для сестёр',
        tone: 'yellow',
      },
      {
        id: 'thu-2',
        time: '13:00',
        courseId: 'arabic-medina',
        groupName: 'Арабский язык (Мединский 1 том) — новая группа',
        teacher: 'Устаза Умм Алия',
        audience: 'Дети',
        tone: 'yellow',
      },
      {
        id: 'thu-3',
        time: '13:00 / 15:30',
        courseId: 'tajweed-boys-current',
        groupName: '«Нур-уль-Баян» для мальчиков 2–4 класс',
        teacher: 'Устаза Умида Абдульбариевна',
        audience: 'Мальчики 2–4 класс',
        tone: 'blue',
      },
      {
        id: 'thu-4',
        time: '13:50',
        courseId: 'tajweed-girls-current',
        groupName: 'Таджвид с нуля для девочек 2–4 класс',
        teacher: 'Устаза Умида Абдульбариевна',
        audience: 'Девочки 2–4 класс',
        tone: 'green',
      },
      {
        id: 'thu-5',
        time: '16:00',
        courseId: 'tajweed-girls-current',
        groupName: 'Набор по книге «Фатху ар-Рахман»',
        teacher: 'Устаза Юлия',
        audience: 'Девочки 11–14 лет',
        tone: 'green',
      },
      {
        id: 'thu-6',
        time: '17:00',
        courseId: 'arabic-medina',
        groupName: 'Арабский язык (Мединский 1 том)',
        teacher: 'Устаза Умм Алия',
        audience: 'Девочки 9–12 лет',
        tone: 'yellow',
      },
      {
        id: 'thu-7',
        time: '19:00',
        courseId: 'ai-education',
        groupName: 'Искусственный интеллект в образовании',
        teacher: 'Устаза Умм Усман',
        audience: 'Девочки 10–15 лет',
        tone: 'blue',
      },
    ],
  },
  {
    id: 'fri',
    label: 'Пятница',
    short: 'Пт',
    slots: [
      {
        id: 'fri-1',
        time: '18:00',
        courseId: 'english-phonics',
        groupName: 'Английский «Читаем с первого урока» (Phonics)',
        teacher: 'Устаза Энаятуллах Роза',
        audience: '6–7 лет и 2–3 классы',
        tone: 'green',
      },
    ],
  },
  {
    id: 'sat',
    label: 'Суббота',
    short: 'Сб',
    slots: [
      {
        id: 'sat-1',
        time: '10:00–10:40',
        courseId: 'school-prep-russia',
        groupName: 'Окружающий мир (1 раз в месяц)',
        teacher: 'Устаза Азалия Умм Амина',
        audience: 'Дошкольники 5–7 лет',
        tone: 'blue',
      },
      {
        id: 'sat-2',
        time: '14:00',
        courseId: 'tashih-hifz-current',
        groupName: 'Тасхих 30-го джуза',
        teacher: 'Устаза Юлия',
        audience: 'Девочки 11–13 лет',
        tone: 'yellow',
      },
      {
        id: 'sat-3',
        time: '17:00',
        courseId: 'tajweed-girls-current',
        groupName: 'Таджвид углублённый для девочек',
        teacher: 'Устаза Юлия',
        audience: 'Девочки 11–15 лет',
        tone: 'green',
      },
      {
        id: 'sat-4',
        time: '18:00',
        courseId: 'tashih-hifz-current',
        groupName: 'Тасхих-Хифз суры Аль-Бакара',
        teacher: 'Устаза Исламия',
        audience: 'Девочки',
        tone: 'yellow',
      },
      {
        id: 'sat-5',
        time: '19:00',
        courseId: 'tashih-hifz-current',
        groupName: 'Тасхих-Хифз Священного Корана',
        teacher: 'Устаза Юлия',
        audience: 'Девочки 7–10 лет',
        tone: 'yellow',
      },
    ],
  },
  {
    id: 'sun',
    label: 'Воскресенье',
    short: 'Вс',
    slots: [
      {
        id: 'sun-1',
        time: '17:00',
        courseId: 'arabic-medina',
        groupName: 'Арабский язык (Мединский 1 том)',
        teacher: 'Устаза Умм Алия',
        audience: 'Девочки 9–12 лет',
        tone: 'yellow',
      },
      {
        id: 'sun-2',
        time: '19:00',
        courseId: 'ai-education',
        groupName: 'Искусственный интеллект в образовании',
        teacher: 'Устаза Умм Усман',
        audience: 'Мальчики 10–12 лет',
        tone: 'blue',
      },
    ],
  },
  {
    id: 'flex',
    label: 'Обсуждается в группе',
    short: 'В группе',
    slots: [
      {
        id: 'flex-1',
        time: 'Уточняется в группе (записи + Zoom)',
        courseId: 'free-tajweed-sisters',
        groupName: 'Бесплатный курс Таджвида для сестёр',
        teacher: 'Устаза Умм Саад',
        audience: 'Для сестёр',
        tone: 'green',
      },
      {
        id: 'flex-2',
        time: 'Обсуждается в группе',
        courseId: 'tajweed-boys-current',
        groupName: 'Таджвид с нуля (мальчики 9–10 лет)',
        teacher: 'Устаза Асия',
        audience: 'Мальчики 9–10 лет',
        tone: 'blue',
      },
      {
        id: 'flex-3',
        time: 'Обсуждается в группе',
        courseId: 'tajweed-boys-current',
        groupName: 'Таджвид с нуля (11–15 лет) и углублённый (11–14 лет)',
        teacher: 'Педагоги Atfal School',
        audience: 'Мальчики 11–15 лет',
        tone: 'blue',
      },
      {
        id: 'flex-4',
        time: 'Обсуждается в группе',
        courseId: 'tashih-hifz-current',
        groupName: 'Тасхих-Хифз для мальчиков 7–10 лет (осталось 1 место)',
        teacher: 'Устаза Асия',
        audience: 'Мальчики 7–10 лет',
        tone: 'yellow',
      },
      {
        id: 'flex-5',
        time: 'Обсуждается в группе',
        courseId: 'tashih-hifz-current',
        groupName: 'Тасхих-Хифз для мальчиков 11–16 лет',
        teacher: 'Педагоги Atfal School',
        audience: 'Мальчики 11–16 лет',
        tone: 'yellow',
      },
      {
        id: 'flex-6',
        time: 'Обговаривается в группе',
        courseId: 'bayna-yadayk-boys',
        groupName: 'Арабский язык «Бейна ядейк» для мальчиков',
        teacher: 'Устаза Асия',
        audience: 'Мальчики 9–12 лет',
        tone: 'green',
      },
    ],
  },
];

const TONE_BORDER: Record<ScheduleSlot['tone'], string> = {
  green: 'bg-[#EEF7E3] border-[#D4E9BC] dark:bg-[#192C1E] dark:border-[#2C4A33]',
  blue: 'bg-[#E9F6FE] border-[#CFE7F5] dark:bg-[#152734] dark:border-[#274457]',
  yellow: 'bg-[#FEF8D8] border-[#F0E190] dark:bg-[#2B2616] dark:border-[#524822]',
};

export const WeeklySchedule: React.FC<WeeklyScheduleProps> = ({ onOpenDetails }) => {
  const [activeDayId, setActiveDayId] = useState<string>('mon');
  const activeDay = DAYS.find((d) => d.id === activeDayId) || DAYS[0];

  const handleOpen = (courseId: string) => {
    const found = COURSES.find((c) => c.id === courseId);
    if (found) onOpenDetails(found);
  };

  return (
    <section id="schedule" className="py-9 sm:py-12 bg-white dark:bg-[#0F1914] transition-colors duration-300">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
          className="flex flex-col lg:flex-row lg:items-end justify-between gap-3"
        >
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#477A18] dark:text-[#8FD14F]">
              <CalendarDays className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Время по МСК</span>
            </p>
            <h2 className="mt-1 font-display font-extrabold text-2xl sm:text-3xl text-[#1B2A22] dark:text-[#F1F7F3] [text-wrap:balance]">
              Расписание по дням недели
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-[#4B5E54] dark:text-[#A8BDB0] max-w-md">
            Выберите день, чтобы посмотреть занятия и открыть нужный курс.
          </p>
        </motion.div>

        {/* Day Tabs with gliding active pill */}
        <div
          className="mt-5 flex flex-wrap items-center gap-1.5"
          role="tablist"
          aria-label="Выбор дня недели"
        >
          {DAYS.map((day) => {
            const active = day.id === activeDayId;
            const isFlex = day.id === 'flex';
            return (
              <motion.button
                key={day.id}
                type="button"
                role="tab"
                aria-selected={active}
                whileTap={{ scale: 0.96 }}
                onClick={() => setActiveDayId(day.id)}
                className={`relative px-3 py-1.5 rounded-xl border text-xs font-semibold transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#477A18] ${
                  active
                    ? 'border-[#477A18] dark:border-[#55911E] text-white'
                    : isFlex
                      ? 'bg-[#FEF8D8] border-[#E7CE55] text-[#1B2A22] hover:bg-[#FCEB8A] dark:bg-[#2B2616] dark:border-[#6A5C24] dark:text-[#F7E79B] dark:hover:bg-[#38311B]'
                      : 'bg-[#F1F9FE] border-[#DCEBF5] text-[#3E5047] hover:bg-[#E4F3FC] hover:text-[#1B2A22] dark:bg-[#17261F] dark:border-[#273E32] dark:text-[#C4D6CB] dark:hover:bg-[#1E3128] dark:hover:text-white'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="scheduleDayPill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-[11px] bg-[#477A18] dark:bg-[#55911E] shadow-sm -z-0"
                    aria-hidden="true"
                  />
                )}
                <span className="relative z-10 inline-flex items-center">
                  {isFlex ? (
                    <span>{day.label}</span>
                  ) : (
                    <>
                      <span className="lg:hidden">{day.short}</span>
                      <span className="hidden lg:inline">{day.label}</span>
                    </>
                  )}
                  <span
                    className={`ml-1.5 text-[11px] tabular-nums ${
                      active ? 'text-[#DCEFC8]' : 'text-[#6D8176] dark:text-[#8CA396]'
                    }`}
                  >
                    {day.slots.length}
                  </span>
                </span>
              </motion.button>
            );
          })}
        </div>

        {/* Slots Grid with immediate silky roll-in reveal */}
        <div className="mt-4">
          <motion.div
            key={activeDay.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3"
          >
            {activeDay.slots.map((slot, index) => (
              <motion.div
                key={slot.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.28,
                  delay: index * 0.03,
                  ease: [0.22, 1, 0.36, 1],
                }}
                whileHover={{ y: -2 }}
                className={`group rounded-2xl border p-3.5 flex flex-col justify-between gap-2.5 transition-shadow duration-200 hover:shadow-md ${TONE_BORDER[slot.tone]}`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-[#1B2A22] dark:text-[#EEF5F0]">
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Clock className="w-3 h-3 text-[#477A18] dark:text-[#8FD14F] transition-transform duration-300 group-hover:rotate-12" aria-hidden="true" />
                      {slot.time}
                    </span>
                    <span className="text-[#477A18] dark:text-[#8FD14F] truncate">{slot.audience}</span>
                  </div>

                  <h3 className="mt-1.5 font-display font-extrabold text-sm text-[#1B2A22] dark:text-[#F1F7F3] leading-snug">
                    {slot.groupName}
                  </h3>
                  <p className="mt-0.5 text-[11px] text-[#4B5E54] dark:text-[#AFC2B6] truncate">{slot.teacher}</p>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-black/5 dark:border-white/10">
                  <button
                    type="button"
                    onClick={() => handleOpen(slot.courseId)}
                    className="text-xs font-semibold text-[#1B2A22] dark:text-[#E2EFE6] hover:text-[#477A18] dark:hover:text-[#8FD14F] underline underline-offset-4 cursor-pointer"
                  >
                    Открыть
                  </button>
                  <a
                    href={MODERATOR_TELEGRAM_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group/link inline-flex items-center gap-1 text-xs font-semibold text-[#477A18] dark:text-[#8FD14F] hover:text-[#2F550E] dark:hover:text-[#ACE572]"
                  >
                    <span>Записаться</span>
                    <ArrowUpRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover/link:translate-x-0.5 group-hover/link:-translate-y-0.5" aria-hidden="true" />
                  </a>
                </div>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </div>
    </section>
  );
};
