import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Archive,
  BookOpen,
  CalendarDays,
  Check,
  CheckCircle2,
  Copy,
  Eye,
  EyeOff,
  Megaphone,
  MessageSquareQuote,
  Pin,
  Plus,
  Send,
  Users,
} from 'lucide-react';
import type { CmsContent, CourseCategory } from '../../types/cms';

export type StudioTab =
  | 'overview'
  | 'courses'
  | 'schedule'
  | 'teachers'
  | 'faq_reviews'
  | 'banner_sections'
  | 'settings'
  | 'backups';

interface ModeratorOverviewTabProps {
  cms: CmsContent;
  snapshotsCount: number;
  onNavigateTab: (tab: StudioTab, newCourse?: boolean) => void;
  onQuickSnapshot: () => Promise<void>;
  saving: boolean;
}

const CATEGORY_LABELS: Record<Exclude<CourseCategory, 'all'>, string> = {
  quran: 'Коран и Таджвид',
  arabic: 'Арабский язык',
  english: 'Английский язык',
  ai: 'ИИ и технологии',
  preschool: 'Подготовка к школе',
};

export const ModeratorOverviewTab: React.FC<ModeratorOverviewTabProps> = ({
  cms,
  snapshotsCount,
  onNavigateTab,
  onQuickSnapshot,
  saving,
}) => {
  const [tgMode, setTgMode] = useState<'courses' | 'schedule'>('courses');
  const [copiedTg, setCopiedTg] = useState(false);

  const stats = useMemo(() => {
    const visibleCourses = cms.courses.filter((c) => !c.hidden);
    const hiddenCourses = cms.courses.length - visibleCourses.length;
    const pinnedCourses = cms.courses.filter((c) => c.pinned).length;
    const closedCourses = cms.courses.filter((c) => c.status === 'closed').length;
    const totalSlots = cms.scheduleDays.reduce((acc, d) => acc + d.slots.length, 0);
    const visibleTeachers = cms.teachers.filter((t) => !t.hidden).length;
    const visibleReviews = cms.reviews.filter((r) => !r.hidden).length;

    const byCategory = (Object.keys(CATEGORY_LABELS) as Exclude<CourseCategory, 'all'>[])
      .map((cat) => ({
        id: cat,
        label: CATEGORY_LABELS[cat],
        count: cms.courses.filter((c) => c.category === cat).length,
      }))
      .filter((x) => x.count > 0);

    return {
      visibleCoursesCount: visibleCourses.length,
      hiddenCourses,
      pinnedCourses,
      closedCourses,
      totalSlots,
      visibleTeachers,
      visibleReviews,
      byCategory,
    };
  }, [cms]);

  const healthWarnings = useMemo(() => {
    const warnings: { text: string; tab: StudioTab }[] = [];
    const courseIds = new Set(cms.courses.map((c) => c.id));

    for (const day of cms.scheduleDays) {
      for (const slot of day.slots) {
        if (!slot.courseId || !courseIds.has(slot.courseId)) {
          warnings.push({
            text: `Слот «${slot.groupName}» (${day.short}) ссылается на удалённый курс.`,
            tab: 'schedule',
          });
        }
      }
    }

    const coursesWithoutSchedule = cms.courses.filter((c) => c.schedule.length === 0).length;
    if (coursesWithoutSchedule > 0) {
      warnings.push({
        text: `У ${coursesWithoutSchedule} курсов не заполнены строки расписания в карточке.`,
        tab: 'courses',
      });
    }

    if (cms.visibility.maintenanceMode) {
      warnings.push({
        text: 'Сейчас включён режим обновления сайта (показывается уведомление гостям).',
        tab: 'banner_sections',
      });
    }

    return warnings;
  }, [cms]);

  const telegramText = useMemo(() => {
    if (tgMode === 'courses') {
      const openCourses = cms.courses.filter((c) => !c.hidden && c.status !== 'closed');
      const lines = [
        `🌿 Актуальные дополнительные курсы Atfal School (${openCourses.length})`,
        '',
        ...openCourses.map((c, idx) => {
          const badge = c.statusBadge ? ` [${c.statusBadge}]` : '';
          return `${idx + 1}. ${c.title}${badge}\n   👩‍🏫 ${c.teacher} · 💰 ${c.price}${c.priceNote ? ` (${c.priceNote})` : ''}\n   🕒 ${c.schedule[0] || 'Время уточняется в группе'}`;
        }),
        '',
        `📩 Запись и вопросы: ${cms.siteSettings.moderatorHandle}`,
        `📢 Канал школы: ${cms.siteSettings.channelHandle}`,
      ];
      return lines.join('\n');
    }

    const dayLines = cms.scheduleDays
      .filter((d) => d.slots.some((s) => !s.hidden))
      .map((d) => {
        const items = d.slots
          .filter((s) => !s.hidden)
          .map((s) => `  • ${s.time} — ${s.groupName} (${s.teacher})`);
        return `📅 ${d.label}:\n${items.join('\n')}`;
      });
    return [
      '🗓 Расписание дополнительных курсов Atfal School (время МСК)',
      '',
      ...dayLines,
      '',
      `📩 Записаться: ${cms.siteSettings.moderatorHandle}`,
    ].join('\n');
  }, [cms, tgMode]);

  const handleCopyTg = async () => {
    try {
      await navigator.clipboard.writeText(telegramText);
      setCopiedTg(true);
      setTimeout(() => setCopiedTg(false), 1800);
    } catch {
      // ignore clipboard error
    }
  };

  return (
    <div className="space-y-4">
      {/* Live KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <div className="rounded-xl border border-[#CFE5B5] dark:border-[#2B4B33] bg-[#EEF7E3] dark:bg-[#182B1E] p-3">
          <div className="flex items-center justify-between text-[11px] font-semibold text-[#3A6612] dark:text-[#96D954]">
            <span>Общая публикация</span>
            <Activity className="w-3.5 h-3.5" />
          </div>
          <div className="mt-1 font-display font-extrabold text-xl text-[#1B2A22] dark:text-[#F1F7F3] tabular-nums">
            {snapshotsCount}
          </div>
          <div className="text-[11px] text-[#4B5E54] dark:text-[#9DB2A5]">
            снимков в архиве · для всех гостей
          </div>
        </div>

        <div className="rounded-xl border border-[#DCEBF5] dark:border-[#264152] bg-[#F1F9FE] dark:bg-[#142530] p-3">
          <div className="flex items-center justify-between text-[11px] font-semibold text-[#2E5D7B] dark:text-[#86C7ED]">
            <span>Курсы</span>
            <BookOpen className="w-3.5 h-3.5" />
          </div>
          <div className="mt-1 font-display font-extrabold text-xl text-[#1B2A22] dark:text-[#F1F7F3] tabular-nums">
            {stats.visibleCoursesCount}
            {stats.hiddenCourses > 0 && (
              <span className="text-xs font-semibold text-[#6D8176] dark:text-[#8CA396] ml-1.5">
                (+{stats.hiddenCourses} скрыто)
              </span>
            )}
          </div>
          <div className="text-[11px] text-[#4B5E54] dark:text-[#9DB2A5]">
            {stats.pinnedCourses} закреплено · {stats.closedCourses} закрыто
          </div>
        </div>

        <div className="rounded-xl border border-[#F2E294] dark:border-[#524822] bg-[#FEF8D8] dark:bg-[#2B2616] p-3">
          <div className="flex items-center justify-between text-[11px] font-semibold text-[#6B5A12] dark:text-[#F5DE78]">
            <span>Занятий в сетке</span>
            <CalendarDays className="w-3.5 h-3.5" />
          </div>
          <div className="mt-1 font-display font-extrabold text-xl text-[#1B2A22] dark:text-[#F1F7F3] tabular-nums">
            {stats.totalSlots}
          </div>
          <div className="text-[11px] text-[#4B5E54] dark:text-[#CFC393]">
            по {cms.scheduleDays.length} дням и группам
          </div>
        </div>

        <div className="rounded-xl border border-[#DCE7EC] dark:border-[#263B30] bg-[#FAFDFC] dark:bg-[#111C16] p-3">
          <div className="flex items-center justify-between text-[11px] font-semibold text-[#477A18] dark:text-[#8FD14F]">
            <span>Устазы и отзывы</span>
            <Users className="w-3.5 h-3.5" />
          </div>
          <div className="mt-1 font-display font-extrabold text-xl text-[#1B2A22] dark:text-[#F1F7F3] tabular-nums">
            {stats.visibleTeachers} / {stats.visibleReviews}
          </div>
          <div className="text-[11px] text-[#4B5E54] dark:text-[#9DB2A5]">
            {cms.faqItems.filter((f) => !f.hidden).length} вопросов в FAQ
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="rounded-xl border border-[#DCE7EC] dark:border-[#263B30] bg-[#FAFDFC] dark:bg-[#111C16] p-3.5">
        <div className="text-xs font-bold text-[#1B2A22] dark:text-[#F1F7F3] mb-2.5">
          Быстрые действия модератора
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onNavigateTab('courses', true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#477A18] hover:bg-[#3A6612] text-white text-xs font-semibold px-3 py-2 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Создать новый курс</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab('banner_sections')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#FEF8D8] dark:bg-[#2B2616] border border-[#E7CE55] dark:border-[#5E521C] text-[#1B2A22] dark:text-[#F5DE78] text-xs font-semibold px-3 py-2 cursor-pointer"
          >
            <Megaphone className="w-3.5 h-3.5" />
            <span>{cms.announcement.enabled ? 'Баннер включён' : 'Включить объявление'}</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab('faq_reviews')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#E9F6FE] dark:bg-[#172820] text-[#1B2A22] dark:text-[#D9ECE0] text-xs font-semibold px-3 py-2 cursor-pointer"
          >
            <MessageSquareQuote className="w-3.5 h-3.5 text-[#477A18] dark:text-[#8FD14F]" />
            <span>Добавить отзыв</span>
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => void onQuickSnapshot()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#DCE7EC] dark:border-[#294034] bg-white dark:bg-[#16251E] text-[#1B2A22] dark:text-[#E2EFE6] text-xs font-semibold px-3 py-2 hover:bg-[#F1F9FE] cursor-pointer"
          >
            <Archive className="w-3.5 h-3.5 text-[#477A18] dark:text-[#8FD14F]" />
            <span>Сделать резервную копию</span>
          </button>
        </div>
      </div>

      {/* Category Distribution + Health Check */}
      <div className="grid md:grid-cols-2 gap-3.5">
        <div className="rounded-xl border border-[#DCE7EC] dark:border-[#263B30] bg-[#FAFDFC] dark:bg-[#111C16] p-3.5 space-y-2.5">
          <div className="text-xs font-bold text-[#1B2A22] dark:text-[#F1F7F3]">
            Распределение по направлениям
          </div>
          <div className="space-y-2">
            {stats.byCategory.map((cat) => {
              const pct = Math.round((cat.count / Math.max(1, cms.courses.length)) * 100);
              return (
                <div key={cat.id} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#3E5047] dark:text-[#C0D1C6] font-medium">
                      {cat.label}
                    </span>
                    <span className="font-bold text-[#1B2A22] dark:text-[#F1F7F3] tabular-nums">
                      {cat.count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-[#E5EEF2] dark:bg-[#1F3127] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#477A18] dark:bg-[#7EB83C]"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
          <div className="pt-1 flex flex-wrap gap-3 text-[11px] text-[#5A6E63] dark:text-[#8CA396]">
            <span className="inline-flex items-center gap-1">
              <Eye className="w-3 h-3" /> Видимых: {stats.visibleCoursesCount}
            </span>
            <span className="inline-flex items-center gap-1">
              <EyeOff className="w-3 h-3" /> Скрытых: {stats.hiddenCourses}
            </span>
            <span className="inline-flex items-center gap-1">
              <Pin className="w-3 h-3" /> Закреплённых: {stats.pinnedCourses}
            </span>
          </div>
        </div>

        <div className="rounded-xl border border-[#DCE7EC] dark:border-[#263B30] bg-[#FAFDFC] dark:bg-[#111C16] p-3.5 space-y-2">
          <div className="text-xs font-bold text-[#1B2A22] dark:text-[#F1F7F3]">
            Проверка состояния сайта
          </div>
          {healthWarnings.length === 0 ? (
            <div className="flex items-center gap-2 rounded-xl bg-[#EEF7E3] dark:bg-[#1B3120] p-3 text-xs font-medium text-[#3A6612] dark:text-[#9CE05A]">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>Все ссылки на курсы в расписании и карточках в порядке.</span>
            </div>
          ) : (
            <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
              {healthWarnings.map((w, idx) => (
                <div
                  key={`${w.tab}-${idx}`}
                  className="flex items-start justify-between gap-2 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 p-2.5 text-xs text-amber-900 dark:text-amber-200"
                >
                  <div className="flex items-start gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    <span>{w.text}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigateTab(w.tab)}
                    className="font-bold underline shrink-0 cursor-pointer"
                  >
                    Открыть
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Ready-to-Post Telegram Generator */}
      <div className="rounded-xl border border-[#DCE7EC] dark:border-[#263B30] bg-[#FAFDFC] dark:bg-[#111C16] p-3.5 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#1B2A22] dark:text-[#F1F7F3]">
            <Send className="w-3.5 h-3.5 text-[#477A18] dark:text-[#8FD14F]" />
            <span>Готовый пост для Telegram-канала</span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setTgMode('courses')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer ${
                tgMode === 'courses'
                  ? 'bg-[#477A18] text-white'
                  : 'bg-white dark:bg-[#16251E] border border-[#DCE7EC] dark:border-[#263B30]'
              }`}
            >
              Список курсов
            </button>
            <button
              type="button"
              onClick={() => setTgMode('schedule')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer ${
                tgMode === 'schedule'
                  ? 'bg-[#477A18] text-white'
                  : 'bg-white dark:bg-[#16251E] border border-[#DCE7EC] dark:border-[#263B30]'
              }`}
            >
              Расписание на неделю
            </button>
            <button
              type="button"
              onClick={handleCopyTg}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#E9F6FE] dark:bg-[#172820] text-[11px] font-semibold text-[#1B2A22] dark:text-[#E2EFE6] cursor-pointer"
            >
              {copiedTg ? <Check className="w-3.5 h-3.5 text-[#477A18]" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedTg ? 'Скопировано!' : 'Копировать'}</span>
            </button>
          </div>
        </div>

        <textarea
          readOnly
          rows={6}
          value={telegramText}
          className="w-full rounded-xl bg-white dark:bg-[#0F1914] border border-[#DCE7EC] dark:border-[#263B30] p-2.5 text-[11px] leading-relaxed font-mono text-[#3E5047] dark:text-[#C0D1C6]"
        />
      </div>
    </div>
  );
};
