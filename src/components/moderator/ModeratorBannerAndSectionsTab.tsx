import React, { useEffect, useState } from 'react';
import { Megaphone, PauseCircle, Save, Sliders } from 'lucide-react';
import type { AccentTone, AnnouncementBanner, CmsContent, SectionVisibility } from '../../types/cms';

interface ModeratorBannerAndSectionsTabProps {
  cms: CmsContent;
  onSave: (nextCms: CmsContent, successMsg: string) => Promise<void>;
  saving: boolean;
}

const BANNER_PREVIEW_TONES: Record<AccentTone, string> = {
  green: 'bg-[#EEF7E3] border-[#CBE4AE] text-[#284A0D] dark:bg-[#1B3020] dark:border-[#2D5035] dark:text-[#B9EC88]',
  blue: 'bg-[#E9F6FE] border-[#C8E4F5] text-[#18384D] dark:bg-[#152836] dark:border-[#26465C] dark:text-[#B5E1FC]',
  yellow: 'bg-[#FEF8D8] border-[#EEDB7E] text-[#3F350B] dark:bg-[#2E2814] dark:border-[#5D5020] dark:text-[#F6E595]',
};

export const ModeratorBannerAndSectionsTab: React.FC<ModeratorBannerAndSectionsTabProps> = ({
  cms,
  onSave,
  saving,
}) => {
  const [banner, setBanner] = useState<AnnouncementBanner>(cms.announcement);
  const [visibility, setVisibility] = useState<SectionVisibility>(cms.visibility);

  useEffect(() => {
    setBanner(cms.announcement);
    setVisibility(cms.visibility);
  }, [cms.announcement, cms.visibility]);

  const inputClass =
    'w-full rounded-xl bg-white dark:bg-[#0F1914] border border-[#DCE7EC] dark:border-[#263B30] px-3 py-2 text-xs sm:text-sm text-[#1B2A22] dark:text-[#F1F7F3] focus:outline-none focus:border-[#477A18] dark:focus:border-[#7EB83C]';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSave(
      { ...cms, announcement: banner, visibility },
      'Настройки объявления и разделов сохранены!',
    );
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Top Announcement Banner */}
      <div className="rounded-xl border border-[#DCE7EC] dark:border-[#263B30] bg-[#FAFDFC] dark:bg-[#111C16] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Megaphone className="w-4 h-4 text-[#477A18] dark:text-[#8FD14F]" />
            <h3 className="font-display font-extrabold text-sm text-[#1B2A22] dark:text-[#F1F7F3]">
              Верхняя строка объявления (баннер над сайтом)
            </h3>
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
            <input
              type="checkbox"
              checked={banner.enabled}
              onChange={(e) => setBanner({ ...banner, enabled: e.target.checked })}
            />
            <span>{banner.enabled ? 'Показывать всем' : 'Выключено'}</span>
          </label>
        </div>

        {/* Live Banner Preview */}
        <div className={`rounded-xl border px-3.5 py-2 text-xs flex flex-wrap items-center justify-between gap-2 ${BANNER_PREVIEW_TONES[banner.tone]}`}>
          <span className="font-medium">{banner.text || 'Текст объявления…'}</span>
          {banner.ctaLabel && (
            <span className="px-2.5 py-0.5 rounded-lg bg-white/75 dark:bg-black/25 font-bold">
              {banner.ctaLabel}
            </span>
          )}
        </div>

        <div className="grid sm:grid-cols-2 gap-3">
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold mb-1">Текст объявления</label>
            <input
              type="text"
              value={banner.text}
              onChange={(e) => setBanner({ ...banner, text: e.target.value })}
              placeholder="Например: Открыт дополнительный набор на январь!"
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Текст кнопки в баннере</label>
            <input
              type="text"
              value={banner.ctaLabel}
              onChange={(e) => setBanner({ ...banner, ctaLabel: e.target.value })}
              placeholder="Уточнить места"
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Цвет баннера</label>
            <select
              value={banner.tone}
              onChange={(e) => setBanner({ ...banner, tone: e.target.value as AccentTone })}
              className={inputClass}
            >
              <option value="yellow">Солнечный (внимание)</option>
              <option value="green">Зелёный (спокойный)</option>
              <option value="blue">Голубой (информационный)</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold mb-1">Ссылка кнопки (Telegram или якорь)</label>
            <input
              type="url"
              value={banner.ctaUrl}
              onChange={(e) => setBanner({ ...banner, ctaUrl: e.target.value })}
              className={inputClass}
            />
          </div>
        </div>
      </div>

      {/* Section Visibility Toggles */}
      <div className="rounded-xl border border-[#DCE7EC] dark:border-[#263B30] bg-[#FAFDFC] dark:bg-[#111C16] p-4 space-y-3">
        <div className="flex items-center gap-2">
          <Sliders className="w-4 h-4 text-[#477A18] dark:text-[#8FD14F]" />
          <h3 className="font-display font-extrabold text-sm text-[#1B2A22] dark:text-[#F1F7F3]">
            Включение и скрытие блоков на главной странице
          </h3>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {[
            { key: 'showStats' as const, label: 'Полоса статистики под шапкой' },
            { key: 'showSchedule' as const, label: 'Расписание по дням недели' },
            { key: 'showTeachers' as const, label: 'Раздел «Устазы»' },
            { key: 'showReviews' as const, label: 'Блок «Отзывы родителей»' },
            { key: 'showFaq' as const, label: 'Частые вопросы (FAQ)' },
            { key: 'showCta' as const, label: 'Нижний блок записи' },
          ].map((item) => (
            <label
              key={item.key}
              className="flex items-center justify-between gap-2 rounded-xl border border-[#DCE7EC] dark:border-[#263B30] bg-white dark:bg-[#0F1914] px-3 py-2.5 text-xs font-semibold cursor-pointer"
            >
              <span>{item.label}</span>
              <input
                type="checkbox"
                checked={visibility[item.key]}
                onChange={(e) =>
                  setVisibility({ ...visibility, [item.key]: e.target.checked })
                }
              />
            </label>
          ))}
        </div>
      </div>

      {/* Maintenance / Schedule Update Notice */}
      <div className="rounded-xl border border-amber-200 dark:border-amber-900/50 bg-amber-50/60 dark:bg-amber-950/20 p-4 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <PauseCircle className="w-4 h-4 text-amber-700 dark:text-amber-300" />
            <h3 className="font-display font-extrabold text-sm text-[#1B2A22] dark:text-[#F1F7F3]">
              Режим обновления расписания (пауза записи)
            </h3>
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
            <input
              type="checkbox"
              checked={visibility.maintenanceMode}
              onChange={(e) =>
                setVisibility({ ...visibility, maintenanceMode: e.target.checked })
              }
            />
            <span>{visibility.maintenanceMode ? 'Режим активен' : 'Обычный режим'}</span>
          </label>
        </div>

        <textarea
          rows={2}
          value={visibility.maintenanceMessage}
          onChange={(e) =>
            setVisibility({ ...visibility, maintenanceMessage: e.target.value })
          }
          className={inputClass}
          placeholder="Сообщение для гостей во время обновления расписания…"
        />
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#477A18] hover:bg-[#3A6612] dark:bg-[#55911E] text-white text-xs sm:text-sm font-semibold py-2 px-5 cursor-pointer"
        >
          <Save className="w-4 h-4" />
          <span>Сохранить оформление и разделы</span>
        </button>
      </div>
    </form>
  );
};
