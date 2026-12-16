import React, { useRef, useState } from 'react';
import {
  Archive,
  Check,
  Copy,
  Download,
  History,
  KeyRound,
  RefreshCw,
  RotateCcw,
  Save,
  ShieldAlert,
  Trash2,
  Upload,
} from 'lucide-react';
import type { AuditLogEntry, CmsContent, CmsSnapshotMeta } from '../../types/cms';
import { generateStrongPassword } from '../ModeratorAuthModal';

interface ModeratorBackupsTabProps {
  cms: CmsContent;
  token: string;
  usingEnvPassword: boolean;
  snapshots: CmsSnapshotMeta[];
  auditLog: AuditLogEntry[];
  saving: boolean;
  onCreateSnapshot: (label: string) => Promise<void>;
  onRestoreSnapshot: (id: string) => Promise<void>;
  onDeleteSnapshot: (id: string) => Promise<void>;
  onImportJson: (parsed: unknown) => Promise<void>;
  onResetCms: () => Promise<void>;
  onTokenRotated: (freshToken: string) => void;
  onNotice: (type: 'ok' | 'err', text: string) => void;
}

function getPasswordStrengthLabel(pw: string): { label: string; color: string; pct: number } {
  if (!pw) return { label: 'Не задан', color: 'bg-gray-300', pct: 0 };
  let score = 0;
  if (pw.length >= 10) score += 25;
  if (pw.length >= 16) score += 20;
  if (/[a-z]/.test(pw)) score += 15;
  if (/[A-Z]/.test(pw)) score += 15;
  if (/[0-9]/.test(pw)) score += 12;
  if (/[^a-zA-Z0-9\s]/.test(pw)) score += 13;
  if (score >= 85) return { label: 'Очень надёжный', color: 'bg-[#477A18]', pct: 100 };
  if (score >= 60) return { label: 'Хороший', color: 'bg-emerald-500', pct: 70 };
  return { label: 'Слабый', color: 'bg-amber-500', pct: 38 };
}

function formatDateRu(iso: string): string {
  try {
    return new Date(iso).toLocaleString('ru-RU', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

export const ModeratorBackupsTab: React.FC<ModeratorBackupsTabProps> = ({
  cms,
  token,
  usingEnvPassword,
  snapshots,
  auditLog,
  saving,
  onCreateSnapshot,
  onRestoreSnapshot,
  onDeleteSnapshot,
  onImportJson,
  onResetCms,
  onTokenRotated,
  onNotice,
}) => {
  const [snapLabel, setSnapLabel] = useState('');
  const [confirmRestoreId, setConfirmRestoreId] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [confirmRevoke, setConfirmRevoke] = useState(false);
  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [pwCopied, setPwCopied] = useState(false);
  const [busyLocal, setBusyLocal] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const inputClass =
    'w-full rounded-xl bg-white dark:bg-[#0F1914] border border-[#DCE7EC] dark:border-[#263B30] px-3 py-2 text-xs sm:text-sm text-[#1B2A22] dark:text-[#F1F7F3] focus:outline-none focus:border-[#477A18] dark:focus:border-[#7EB83C]';

  const pwStrength = getPasswordStrengthLabel(newPw);

  const handleDownloadBackup = () => {
    const blob = new Blob([JSON.stringify(cms, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `atfal-school-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    onNotice('ok', 'Файл резервной копии скачан.');
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed: unknown = JSON.parse(text);
      await onImportJson(parsed);
    } catch {
      onNotice('err', 'Не удалось прочитать JSON-файл резервной копии.');
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPw || !newPw) {
      onNotice('err', 'Введите текущий и новый пароль.');
      return;
    }
    setBusyLocal(true);
    try {
      const res = await fetch('/api/moderator/change-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ currentPassword: currentPw, newPassword: newPw }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        onNotice('err', data.error || 'Не удалось сменить пароль.');
        return;
      }
      setCurrentPw('');
      setNewPw('');
      onNotice('ok', 'Пароль модератора успешно обновлён!');
    } catch {
      onNotice('err', 'Ошибка сети при смене пароля.');
    } finally {
      setBusyLocal(false);
    }
  };

  const handleRevokeAll = async () => {
    setBusyLocal(true);
    try {
      const res = await fetch('/api/moderator/revoke-all', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = (await res.json()) as { token?: string; error?: string };
      if (!res.ok || !data.token) {
        onNotice('err', data.error || 'Не удалось завершить другие сеансы.');
        return;
      }
      onTokenRotated(data.token);
      setConfirmRevoke(false);
      onNotice('ok', 'Все остальные устройства и вкладки модератора разлогинены.');
    } catch {
      onNotice('err', 'Ошибка сети при сбросе сеансов.');
    } finally {
      setBusyLocal(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Export / Import JSON + Named Snapshot */}
      <div className="rounded-xl border border-[#DCE7EC] dark:border-[#263B30] bg-[#FAFDFC] dark:bg-[#111C16] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Archive className="w-4 h-4 text-[#477A18] dark:text-[#8FD14F]" />
            <h3 className="font-display font-extrabold text-sm text-[#1B2A22] dark:text-[#F1F7F3]">
              Резервные копии и история версий ({snapshots.length})
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadBackup}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#E9F6FE] dark:bg-[#172820] text-xs font-semibold text-[#1B2A22] dark:text-[#E2EFE6] cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-[#477A18] dark:text-[#8FD14F]" />
              <span>Скачать JSON</span>
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#EEF7E3] dark:bg-[#1D3122] text-xs font-semibold text-[#3A6612] dark:text-[#96D954] cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Загрузить JSON</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={handleFileChange}
            />
          </div>
        </div>

        {/* Create Snapshot Form */}
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={snapLabel}
            onChange={(e) => setSnapLabel(e.target.value)}
            placeholder="Название копии (например: Перед весенним набором)"
            className={inputClass}
          />
          <button
            type="button"
            disabled={saving}
            onClick={async () => {
              await onCreateSnapshot(snapLabel.trim() || 'Снимок модератора');
              setSnapLabel('');
            }}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#477A18] dark:bg-[#55911E] text-white text-xs font-semibold px-4 py-2 shrink-0 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Сохранить снимок</span>
          </button>
        </div>

        {/* Snapshot List */}
        {snapshots.length > 0 ? (
          <div className="space-y-1.5 max-h-52 overflow-y-auto pr-1">
            {snapshots.map((snap) => (
              <div
                key={snap.id}
                className="rounded-xl border border-[#DCE7EC] dark:border-[#263B30] bg-white dark:bg-[#0F1914] px-3 py-2 flex flex-wrap items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="font-bold text-xs text-[#1B2A22] dark:text-[#F1F7F3] truncate">
                    {snap.label}
                  </div>
                  <div className="text-[11px] text-[#5A6E63] dark:text-[#8CA396]">
                    {formatDateRu(snap.createdAt)} · {snap.coursesCount} курсов · {snap.slotsCount} слотов
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {confirmRestoreId === snap.id ? (
                    <button
                      type="button"
                      onClick={async () => {
                        await onRestoreSnapshot(snap.id);
                        setConfirmRestoreId(null);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-[#477A18] text-white text-[11px] font-semibold cursor-pointer"
                    >
                      Восстановить точно?
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmRestoreId(snap.id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#E9F6FE] dark:bg-[#172820] text-[11px] font-semibold cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Откатить</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => void onDeleteSnapshot(snap.id)}
                    aria-label="Удалить снимок"
                    className="p-1.5 rounded-lg border border-red-200 dark:border-red-900/50 text-red-600 dark:text-red-400 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-[#5A6E63] dark:text-[#8CA396]">
            Снимки появляются автоматически при правках или по кнопке выше.
          </p>
        )}
      </div>

      {/* Audit Log */}
      <div className="rounded-xl border border-[#DCE7EC] dark:border-[#263B30] bg-[#FAFDFC] dark:bg-[#111C16] p-4 space-y-2.5">
        <div className="flex items-center gap-2">
          <History className="w-4 h-4 text-[#477A18] dark:text-[#8FD14F]" />
          <h3 className="font-display font-extrabold text-sm text-[#1B2A22] dark:text-[#F1F7F3]">
            Журнал действий модератора ({auditLog.length})
          </h3>
        </div>

        <div className="space-y-1 max-h-44 overflow-y-auto pr-1">
          {auditLog.length > 0 ? (
            auditLog.map((entry) => (
              <div
                key={entry.id}
                className="flex items-center justify-between gap-2 text-xs py-1.5 px-2.5 rounded-lg bg-white dark:bg-[#0F1914] border border-[#EBF2F5] dark:border-[#21352A]"
              >
                <span className="text-[#1B2A22] dark:text-[#E2EFE6] truncate">
                  {entry.summary}
                </span>
                <span className="text-[11px] text-[#6D8176] dark:text-[#8CA396] shrink-0 tabular-nums">
                  {formatDateRu(entry.at)}
                </span>
              </div>
            ))
          ) : (
            <p className="text-xs text-[#5A6E63] dark:text-[#8CA396]">Записей пока нет.</p>
          )}
        </div>
      </div>

      {/* Password Management */}
      <div className="rounded-xl border border-[#DCE7EC] dark:border-[#263B30] p-4 bg-[#FAFDFC] dark:bg-[#111C16] space-y-3">
        <div className="flex items-center gap-2">
          <KeyRound className="w-4 h-4 text-[#477A18] dark:text-[#8FD14F]" />
          <h3 className="font-display font-extrabold text-sm text-[#1B2A22] dark:text-[#F1F7F3]">
            Смена пароля и защита доступа
          </h3>
        </div>

        {usingEnvPassword ? (
          <p className="text-xs text-[#4B5E54] dark:text-[#AFC2B6]">
            Пароль задан через секрет окружения <code className="font-mono">MODERATOR_PASSWORD</code>. Изменить его можно в настройках секретов проекта.
          </p>
        ) : (
          <form onSubmit={handleChangePassword} className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Текущий пароль</label>
              <input
                type="password"
                value={currentPw}
                onChange={(e) => setCurrentPw(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Новый тяжёлый пароль</label>
              <input
                type="text"
                value={newPw}
                onChange={(e) => setNewPw(e.target.value)}
                className={`${inputClass} font-mono`}
              />
              {newPw && (
                <div className="mt-1.5 space-y-1">
                  <div className="h-1.5 rounded-full bg-[#E5EEF2] dark:bg-[#1F3127] overflow-hidden">
                    <div
                      className={`h-full transition-all ${pwStrength.color}`}
                      style={{ width: `${pwStrength.pct}%` }}
                    />
                  </div>
                  <div className="text-[11px] text-[#4B5E54] dark:text-[#9DB2A5]">
                    Сложность: {pwStrength.label}
                  </div>
                </div>
              )}
            </div>
            <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setNewPw(generateStrongPassword(20));
                    setPwCopied(false);
                  }}
                  className="inline-flex items-center gap-1 text-xs font-semibold px-3 py-1.5 rounded-lg bg-[#E9F6FE] dark:bg-[#172820] cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Сгенерировать</span>
                </button>
                {newPw && (
                  <button
                    type="button"
                    onClick={async () => {
                      await navigator.clipboard.writeText(newPw);
                      setPwCopied(true);
                      setTimeout(() => setPwCopied(false), 1800);
                    }}
                    className="inline-flex items-center gap-1 text-xs font-semibold px-3 py-1.5 rounded-lg bg-[#EEF7E3] dark:bg-[#1D3122] cursor-pointer"
                  >
                    {pwCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{pwCopied ? 'Скопировано' : 'Скопировать'}</span>
                  </button>
                )}
              </div>
              <button
                type="submit"
                disabled={saving || busyLocal}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#477A18] dark:bg-[#55911E] text-white text-xs font-semibold py-2 px-4 cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Обновить пароль</span>
              </button>
            </div>
          </form>
        )}

        {/* Revoke other sessions */}
        <div className="pt-2 border-t border-[#E5EEF2] dark:border-[#21352A] flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs text-[#4B5E54] dark:text-[#AFC2B6]">
            Если вы заходили с другого телефона или компьютера — можно сбросить все чужие сеансы.
          </div>
          {confirmRevoke ? (
            <button
              type="button"
              disabled={busyLocal}
              onClick={() => void handleRevokeAll()}
              className="px-3 py-1.5 rounded-xl bg-red-600 text-white text-xs font-semibold cursor-pointer"
            >
              Подтвердить сброс сеансов
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmRevoke(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#DCE7EC] dark:border-[#294034] bg-white dark:bg-[#16251E] text-xs font-semibold cursor-pointer"
            >
              <ShieldAlert className="w-3.5 h-3.5 text-amber-600" />
              <span>Выйти на других устройствах</span>
            </button>
          )}
        </div>
      </div>

      {/* Reset to Defaults */}
      <div className="rounded-xl border border-amber-200 dark:border-amber-900/50 p-4 bg-amber-50/70 dark:bg-amber-950/20 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="font-bold text-xs sm:text-sm text-[#1B2A22] dark:text-[#F1F7F3]">
            Сбросить контент сайта по умолчанию
          </div>
          <div className="text-xs text-[#4B5E54] dark:text-[#AFC2B6]">
            Перед сбросом автоматически сохранится резервная копия (пароль сохранится).
          </div>
        </div>

        {confirmReset ? (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold text-[#4B5E54] dark:text-[#AFC2B6] cursor-pointer"
            >
              Отмена
            </button>
            <button
              type="button"
              onClick={async () => {
                await onResetCms();
                setConfirmReset(false);
              }}
              className="px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-semibold cursor-pointer"
            >
              Подтвердить сброс
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-amber-300 dark:border-amber-800 text-xs font-semibold text-amber-900 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-900/30 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Сбросить контент</span>
          </button>
        )}
      </div>
    </div>
  );
};
