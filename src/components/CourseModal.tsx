import React, { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowUpRight, Check, ExternalLink, Pencil, X } from 'lucide-react';
import { CourseItem, MODERATOR_TELEGRAM_URL } from '../data/courses';
import { CourseIllustration } from './AtfalIllustrations';

interface CourseModalProps {
  course: CourseItem | null;
  onClose: () => void;
  moderatorTelegramUrl?: string;
  isModerator?: boolean;
  onEditCourse?: (course: CourseItem) => void;
}

export const CourseModal: React.FC<CourseModalProps> = ({
  course,
  onClose,
  moderatorTelegramUrl = MODERATOR_TELEGRAM_URL,
  isModerator = false,
  onEditCourse,
}) => {
  useEffect(() => {
    if (!course) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', handleKey);
      document.body.style.overflow = '';
    };
  }, [course, onClose]);

  return (
    <AnimatePresence>
      {course && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#1B2A22]/50 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="course-modal-title"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.98 }}
            transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
            className="relative w-full max-w-xl max-h-[88vh] overflow-y-auto rounded-[24px] bg-white dark:bg-[#15221B] border border-[#DCE7EC] dark:border-[#263B30] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="sticky top-0 z-10 flex items-start justify-between gap-3 bg-[#F1F9FE] dark:bg-[#182820] px-5 sm:px-6 py-4 border-b border-[#DCE7EC] dark:border-[#263B30]">
              <div className="flex items-center gap-3 min-w-0">
                <div className="hidden sm:block">
                  <CourseIllustration type={course.illustrationType} compact />
                </div>
                <div>
                  <div className="text-[11px] font-semibold text-[#477A18] dark:text-[#8FD14F]">
                    {course.categoryLabel} · {course.audienceText}
                  </div>
                  <h2
                    id="course-modal-title"
                    className="mt-0.5 font-display font-extrabold text-lg sm:text-xl text-[#1B2A22] dark:text-[#F1F7F3] [text-wrap:balance]"
                  >
                    {course.title}
                  </h2>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Закрыть окно"
                className="rounded-xl p-1.5 text-[#4B5E54] dark:text-[#B4C7BB] hover:text-[#1B2A22] dark:hover:text-white hover:bg-white/80 dark:hover:bg-white/10 transition-colors cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-[#477A18]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <div className="p-5 sm:p-6 space-y-4">
              {(course.statusBadge || course.seatsLeft || (course.status && course.status !== 'open')) && (
                <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
                  {course.status && course.status !== 'open' && (
                    <span
                      className={`px-2.5 py-1 rounded-lg border ${
                        course.status === 'closed'
                          ? 'bg-red-50 text-red-700 border-red-200 dark:bg-red-950/40 dark:text-red-300 dark:border-red-900/60'
                          : course.status === 'waitlist'
                            ? 'bg-[#E9F6FE] text-[#1D5475] border-[#BBDDF2] dark:bg-[#162C3B] dark:text-[#98D5FA] dark:border-[#2C546E]'
                            : 'bg-[#FEF8D8] text-[#785E0B] border-[#E7CE55] dark:bg-[#332B14] dark:text-[#F6E185] dark:border-[#63521E]'
                      }`}
                    >
                      {course.status === 'closed'
                        ? 'Набор закрыт'
                        : course.status === 'waitlist'
                          ? 'Лист ожидания'
                          : 'Мало мест'}
                    </span>
                  )}
                  {course.statusBadge && (
                    <span className="px-2.5 py-1 rounded-lg bg-[#EEF7E3] dark:bg-[#1D3122] text-[#3A6612] dark:text-[#9CE05A]">
                      {course.statusBadge}
                    </span>
                  )}
                  {course.seatsLeft && (
                    <span className="px-2.5 py-1 rounded-lg bg-[#FEF8D8] dark:bg-[#2B2616] text-[#6B5A12] dark:text-[#F5DE78]">
                      Свободно: {course.seatsLeft}
                    </span>
                  )}
                </div>
              )}

              <p className="text-sm leading-relaxed text-[#3E5047] dark:text-[#C0D1C6]">
                {course.shortDescription}
              </p>

              <div>
                <h3 className="font-display font-bold text-sm text-[#1B2A22] dark:text-[#F1F7F3] mb-2">
                  {course.highlightsTitle ?? 'Что входит в программу'}
                </h3>
                <ul className="space-y-1.5">
                  {course.highlights.map((point, idx) => (
                    <motion.li
                      key={`${idx}-${point}`}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.22, delay: 0.04 + idx * 0.03 }}
                      className="flex items-start gap-2 text-xs sm:text-[13px] text-[#3E5047] dark:text-[#C0D1C6]"
                    >
                      <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#EEF7E3] dark:bg-[#223B29] text-[#477A18] dark:text-[#8FD14F]">
                        <Check className="w-3 h-3" aria-hidden="true" />
                      </span>
                      <span>{point}</span>
                    </motion.li>
                  ))}
                </ul>
              </div>

              <div className="grid sm:grid-cols-2 gap-3 pt-3 border-t border-[#EBF2F5] dark:border-[#24382D]">
                <div className="rounded-xl bg-[#FAFDFC] dark:bg-[#101B15] border border-[#E6EFF3] dark:border-[#24382D] p-3.5">
                  <div className="text-[11px] font-semibold text-[#5A6E63] dark:text-[#8CA396]">
                    {course.teacher.includes('·') || course.teacher.startsWith('Устазы')
                      ? 'Преподаватели'
                      : 'Преподаватель'}
                  </div>
                  <div className="mt-0.5 font-bold text-xs sm:text-sm text-[#1B2A22] dark:text-[#F1F7F3]">{course.teacher}</div>
                  <p className="mt-1 text-xs leading-snug text-[#4B5E54] dark:text-[#ADC1B4]">{course.teacherBio}</p>
                </div>

                <div className="rounded-xl bg-[#FAFDFC] dark:bg-[#101B15] border border-[#E6EFF3] dark:border-[#24382D] p-3.5">
                  <div className="text-[11px] font-semibold text-[#5A6E63] dark:text-[#8CA396]">Расписание и стоимость</div>
                  <div className="mt-0.5 font-display font-extrabold text-base sm:text-lg text-[#1B2A22] dark:text-[#F1F7F3] tabular-nums">
                    {course.price}
                  </div>
                  {course.priceNote && (
                    <div className="text-[11px] text-[#477A18] dark:text-[#8FD14F] font-medium">{course.priceNote}</div>
                  )}
                  <div className="mt-1.5 space-y-0.5 text-xs text-[#4B5E54] dark:text-[#ADC1B4]">
                    {course.schedule.map((line, idx) => (
                      <div key={`${idx}-${line}`}>{line}</div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="rounded-xl bg-[#FEF9DB] dark:bg-[#2B2616] border border-[#F3E28A] dark:border-[#554B24] p-3.5 text-xs sm:text-[13px] text-[#3B3A24] dark:text-[#EAE0B5] space-y-1">
                <div className="font-bold text-[#1B2A22] dark:text-[#FFF7D1]">Условия обучения</div>
                {course.conditions.map((c, idx) => (
                  <div key={`${idx}-${c}`}>• {c}</div>
                ))}
              </div>

              {/* Actions */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 pt-1">
                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href={course.telegramPostUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 text-xs sm:text-sm font-semibold text-[#4B5E54] dark:text-[#B4C7BB] hover:text-[#1B2A22] dark:hover:text-white py-2 px-3 rounded-xl hover:bg-[#F1F9FE] dark:hover:bg-[#1E3128] transition-colors whitespace-nowrap"
                  >
                    <span>Пост в канале @atfal_school01</span>
                    <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  </a>

                  {isModerator && onEditCourse && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onEditCourse(course);
                      }}
                      className="inline-flex items-center justify-center gap-1.5 text-xs sm:text-sm font-semibold text-[#477A18] dark:text-[#8FD14F] py-2 px-3 rounded-xl bg-[#EEF7E3] dark:bg-[#1D3122] hover:bg-[#E1F1CE] dark:hover:bg-[#26412C] transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Pencil className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>Редактировать</span>
                    </button>
                  )}
                </div>

                <motion.a
                  href={moderatorTelegramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#477A18] hover:bg-[#3A6612] dark:bg-[#55911E] dark:hover:bg-[#66AA28] text-white font-semibold text-sm py-2.5 px-5 transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#477A18]"
                >
                  <span>Написать модератору</span>
                  <ArrowUpRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                </motion.a>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
