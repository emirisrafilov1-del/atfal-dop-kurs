import React from 'react';
import { motion } from 'motion/react';
import { ArrowUpRight, Calendar, Eye, EyeOff, Pencil, Pin, UserCheck } from 'lucide-react';
import { CourseItem } from '../data/courses';
import { CourseIllustration } from './AtfalIllustrations';

interface CourseCardProps {
  course: CourseItem;
  index: number;
  onOpenDetails: (course: CourseItem) => void;
  isModerator?: boolean;
  onEditCourse?: (course: CourseItem) => void;
  onToggleHidden?: (course: CourseItem) => void;
}

const TONE_SURFACE: Record<CourseItem['accentTone'], string> = {
  green: 'bg-[#EEF7E3] dark:bg-[#1C3022]',
  blue: 'bg-[#E9F6FE] dark:bg-[#162936]',
  yellow: 'bg-[#FEF8D8] dark:bg-[#2B2616]',
};

const STATUS_DISPLAY: Record<NonNullable<CourseItem['status']>, { label: string; cls: string }> = {
  open: {
    label: '',
    cls: '',
  },
  few_left: {
    label: 'Мало мест',
    cls: 'bg-[#FEF8D8] text-[#785E0B] border-[#E7CE55] dark:bg-[#332B14] dark:text-[#F6E185] dark:border-[#63521E]',
  },
  waitlist: {
    label: 'Лист ожидания',
    cls: 'bg-[#E9F6FE] text-[#1D5475] border-[#BBDDF2] dark:bg-[#162C3B] dark:text-[#98D5FA] dark:border-[#2C546E]',
  },
  closed: {
    label: 'Набор закрыт',
    cls: 'bg-red-50 text-red-700 border-red-200 dark:bg-red-950/40 dark:text-red-300 dark:border-red-900/60',
  },
};

export const CourseCard: React.FC<CourseCardProps> = ({
  course,
  index,
  onOpenDetails,
  isModerator = false,
  onEditCourse,
  onToggleHidden,
}) => {
  const statusInfo = course.status ? STATUS_DISPLAY[course.status] : STATUS_DISPLAY.open;
  const badgeText = course.statusBadge || course.seatsLeft || statusInfo.label;

  return (
    <motion.article
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.05 }}
      transition={{
        duration: 0.42,
        delay: (index % 3) * 0.05,
        ease: [0.22, 1, 0.36, 1],
      }}
      whileHover={{ y: -3 }}
      className={`group flex flex-col justify-between rounded-2xl bg-white dark:bg-[#15221B] border shadow-[0_6px_20px_-12px_rgba(27,42,34,0.12)] dark:shadow-[0_10px_24px_-12px_rgba(0,0,0,0.45)] hover:shadow-[0_14px_28px_-12px_rgba(27,42,34,0.2)] transition-shadow duration-200 overflow-hidden ${
        course.hidden
          ? 'border-dashed border-amber-400 dark:border-amber-700 opacity-85'
          : 'border-[#DCE7EC] dark:border-[#263B30]'
      }`}
    >
      <div>
        {/* Compact colored top strip */}
        <div
          className={`${TONE_SURFACE[course.accentTone]} px-4 py-3 flex items-center justify-between gap-3 border-b border-[#E5EEF2] dark:border-[#263B30]`}
        >
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#477A18] dark:text-[#96D954] truncate">
              <span className="truncate">{course.categoryLabel}</span>
              <span aria-hidden="true" className="text-[#8AA196] dark:text-[#5F7869]">·</span>
              <span className="text-[#4B5E54] dark:text-[#B3C7BA] truncate">{course.audienceText}</span>
            </div>
            <h3 className="mt-1 font-display font-extrabold text-[17px] leading-snug text-[#1B2A22] dark:text-[#F1F7F3] line-clamp-2 [text-wrap:balance]">
              {course.title}
            </h3>
          </div>
          <CourseIllustration type={course.illustrationType} compact />
        </div>

        {/* Compact key facts */}
        <dl className="px-4 py-3 space-y-1.5 text-xs">
          <div className="flex items-center justify-between gap-2 min-w-0">
            <div className="flex items-center gap-2 min-w-0">
              <UserCheck className="w-3.5 h-3.5 text-[#477A18] dark:text-[#8FD14F] shrink-0" aria-hidden="true" />
              <dt className="sr-only">Преподаватель</dt>
              <dd className="font-semibold text-[#1B2A22] dark:text-[#F1F7F3] truncate">
                {course.teacher}
              </dd>
            </div>
            {(course.pinned || course.hidden || badgeText) && (
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10px] font-bold shrink-0 ${
                  course.hidden
                    ? 'bg-amber-50 text-amber-800 border-amber-300 dark:bg-amber-950/50 dark:text-amber-200 dark:border-amber-800'
                    : statusInfo.cls || 'bg-[#EEF7E3] text-[#3A6612] border-[#CBE4AE] dark:bg-[#1D3122] dark:text-[#9CE05A] dark:border-[#2F5337]'
                }`}
              >
                {course.pinned && !course.hidden && <Pin className="w-2.5 h-2.5" aria-hidden="true" />}
                <span>{course.hidden ? 'Скрыт' : badgeText || 'Рекомендуем'}</span>
              </span>
            )}
          </div>

          <div className="flex items-start gap-2 min-w-0">
            <Calendar className="w-3.5 h-3.5 text-[#477A18] dark:text-[#8FD14F] shrink-0 mt-0.5" aria-hidden="true" />
            <dt className="sr-only">Расписание</dt>
            <dd className="text-[#4B5E54] dark:text-[#ADC1B4] line-clamp-2 leading-snug">
              {course.schedule[0]}
              {course.schedule.length > 1 ? ` · ${course.schedule[1]}` : ''}
            </dd>
          </div>
        </dl>
      </div>

      {/* Compact footer with Price + Открыть button */}
      <div className="px-4 py-2.5 border-t border-[#EBF2F5] dark:border-[#24382D] bg-[#FAFDFC] dark:bg-[#111C16] flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="font-display font-extrabold text-lg leading-tight text-[#1B2A22] dark:text-[#F1F7F3] tabular-nums">
            {course.price}
          </div>
          {course.priceNote && (
            <div className="text-[11px] text-[#4B5E54] dark:text-[#96AC9E] truncate">
              {course.priceNote}
            </div>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {isModerator && onToggleHidden && (
            <button
              type="button"
              onClick={() => onToggleHidden(course)}
              aria-label={course.hidden ? 'Показать курс' : 'Скрыть курс'}
              title={course.hidden ? 'Показать курс' : 'Скрыть курс'}
              className="inline-flex items-center justify-center w-9 h-9 rounded-xl border border-[#DCE7EC] dark:border-[#294034] bg-white dark:bg-[#17261F] text-[#4B5E54] dark:text-[#AFC2B6] hover:bg-[#E9F6FE] dark:hover:bg-[#24382C] transition-colors cursor-pointer"
            >
              {course.hidden ? (
                <EyeOff className="w-3.5 h-3.5 text-amber-600" aria-hidden="true" />
              ) : (
                <Eye className="w-3.5 h-3.5" aria-hidden="true" />
              )}
            </button>
          )}

          {isModerator && onEditCourse && (
            <button
              type="button"
              onClick={() => onEditCourse(course)}
              aria-label={`Редактировать курс «${course.title}»`}
              title="Редактировать курс"
              className="inline-flex items-center justify-center w-9 h-9 rounded-xl border border-[#DCE7EC] dark:border-[#294034] bg-white dark:bg-[#17261F] text-[#477A18] dark:text-[#8FD14F] hover:bg-[#FEF8D8] dark:hover:bg-[#24382C] transition-colors cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}

          <motion.button
            type="button"
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.96 }}
            onClick={() => onOpenDetails(course)}
            className="group/btn inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#477A18] hover:bg-[#3A6612] dark:bg-[#55911E] dark:hover:bg-[#66AA28] text-white font-semibold text-xs sm:text-sm py-2 px-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#477A18]"
          >
            <span>Открыть</span>
            <ArrowUpRight
              className="w-3.5 h-3.5 shrink-0 transition-transform duration-200 group-hover/btn:translate-x-0.5 group-hover/btn:-translate-y-0.5"
              aria-hidden="true"
            />
          </motion.button>
        </div>
      </div>
    </motion.article>
  );
};
