import React, { useState } from 'react';
import { motion } from 'motion/react';
import { ArrowUpRight, CalendarDays, Clock, Pencil } from 'lucide-react';
import type { CourseItem, ScheduleDay, ScheduleSlot } from '../types/cms';

interface WeeklyScheduleProps {
  scheduleDays: ScheduleDay[];
  courses: CourseItem[];
  moderatorTelegramUrl: string;
  sectionTitle?: string;
  onOpenDetails: (course: CourseItem) => void;
  isModerator?: boolean;
  onOpenScheduleEditor?: () => void;
}

const TONE_BORDER: Record<ScheduleSlot['tone'], string> = {
  green: 'bg-[#EEF7E3] border-[#D4E9BC] dark:bg-[#192C1E] dark:border-[#2C4A33]',
  blue: 'bg-[#E9F6FE] border-[#CFE7F5] dark:bg-[#152734] dark:border-[#274457]',
  yellow: 'bg-[#FEF8D8] border-[#F0E190] dark:bg-[#2B2616] dark:border-[#524822]',
};

export const WeeklySchedule: React.FC<WeeklyScheduleProps> = ({
  scheduleDays,
  courses,
  moderatorTelegramUrl,
  sectionTitle = 'Расписание по дням недели',
  onOpenDetails,
  isModerator = false,
  onOpenScheduleEditor,
}) => {
  const [activeDayId, setActiveDayId] = useState<string>(scheduleDays[0]?.id ?? 'mon');

  if (scheduleDays.length === 0) {
    return null;
  }

  const getVisibleSlots = (day: ScheduleDay) =>
    isModerator ? day.slots : day.slots.filter((s) => !s.hidden);

  const activeDay = scheduleDays.find((d) => d.id === activeDayId) || scheduleDays[0];
  const visibleSlots = getVisibleSlots(activeDay);

  const handleOpen = (courseId: string) => {
    const found = courses.find((c) => c.id === courseId && (isModerator || !c.hidden));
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
              {sectionTitle}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <p className="text-xs sm:text-sm text-[#4B5E54] dark:text-[#A8BDB0] max-w-md">
              Выберите день, чтобы посмотреть занятия и открыть нужный курс.
            </p>
            {isModerator && onOpenScheduleEditor && (
              <button
                type="button"
                onClick={onOpenScheduleEditor}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#DCE7EC] dark:border-[#294034] bg-[#EEF7E3] dark:bg-[#1C3022] px-3 py-1.5 text-xs font-semibold text-[#3A6612] dark:text-[#96D954] hover:bg-[#E1F1CE] dark:hover:bg-[#243C2B] transition-colors cursor-pointer shrink-0"
              >
                <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Изменить расписание</span>
              </button>
            )}
          </div>
        </motion.div>

        {/* Day Tabs with gliding active pill */}
        <div
          className="mt-5 flex flex-wrap items-center gap-1.5"
          role="tablist"
          aria-label="Выбор дня недели"
        >
          {scheduleDays.map((day) => {
            const active = day.id === activeDay.id;
            const isFlex = day.id === 'flex';
            const dayCount = getVisibleSlots(day).length;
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
                    {dayCount}
                  </span>
                </span>
              </motion.button>
            );
          })}
        </div>

        {/* Slots Grid */}
        <div className="mt-4">
          {visibleSlots.length > 0 ? (
            <motion.div
              key={activeDay.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3"
            >
              {visibleSlots.map((slot, index) => {
                const hasLinkedCourse = courses.some(
                  (c) => c.id === slot.courseId && (isModerator || !c.hidden),
                );
                return (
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
                    className={`group rounded-2xl border p-3.5 flex flex-col justify-between gap-2.5 transition-shadow duration-200 hover:shadow-md ${
                      slot.hidden ? 'border-dashed opacity-75' : ''
                    } ${TONE_BORDER[slot.tone]}`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-[#1B2A22] dark:text-[#EEF5F0]">
                        <span className="inline-flex items-center gap-1 tabular-nums">
                          <Clock
                            className="w-3 h-3 text-[#477A18] dark:text-[#8FD14F] transition-transform duration-300 group-hover:rotate-12"
                            aria-hidden="true"
                          />
                          {slot.time}
                        </span>
                        <span className="text-[#477A18] dark:text-[#8FD14F] truncate">
                          {slot.hidden ? 'Скрыт' : slot.audience}
                        </span>
                      </div>

                      <h3 className="mt-1.5 font-display font-extrabold text-sm text-[#1B2A22] dark:text-[#F1F7F3] leading-snug">
                        {slot.groupName}
                      </h3>
                      <p className="mt-0.5 text-[11px] text-[#4B5E54] dark:text-[#AFC2B6] truncate">
                        {slot.teacher}
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-black/5 dark:border-white/10">
                      {hasLinkedCourse ? (
                        <button
                          type="button"
                          onClick={() => handleOpen(slot.courseId)}
                          className="text-xs font-semibold text-[#1B2A22] dark:text-[#E2EFE6] hover:text-[#477A18] dark:hover:text-[#8FD14F] underline underline-offset-4 cursor-pointer"
                        >
                          Открыть
                        </button>
                      ) : (
                        <span className="text-[11px] text-[#5A6E63] dark:text-[#8CA396]">По записи</span>
                      )}
                      <a
                        href={moderatorTelegramUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group/link inline-flex items-center gap-1 text-xs font-semibold text-[#477A18] dark:text-[#8FD14F] hover:text-[#2F550E] dark:hover:text-[#ACE572]"
                      >
                        <span>Записаться</span>
                        <ArrowUpRight
                          className="w-3.5 h-3.5 transition-transform duration-200 group-hover/link:translate-x-0.5 group-hover/link:-translate-y-0.5"
                          aria-hidden="true"
                        />
                      </a>
                    </div>
                  </motion.div>
                );
              })}
            </motion.div>
          ) : (
            <div className="rounded-2xl border border-[#DCE7EC] dark:border-[#263B30] bg-[#FAFDFC] dark:bg-[#15221B] p-6 text-center text-sm text-[#4B5E54] dark:text-[#AFC2B6]">
              В этот день пока нет добавленных занятий.
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
