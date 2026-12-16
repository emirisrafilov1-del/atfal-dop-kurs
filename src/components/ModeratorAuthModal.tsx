import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, Copy, Eye, EyeOff, KeyRound, Lock, RefreshCw, ShieldCheck, X } from 'lucide-react';

interface ModeratorAuthModalProps {
  open: boolean;
  onClose: () => void;
  configured: boolean;
  onAuthenticated: (token: string, usingEnvPassword: boolean) => void;
}

export function generateStrongPassword(length = 20): string {
  const lower = 'abcdefghijkmnopqrstuvwxyz';
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const digits = '23456789';
  const symbols = '!@#$%^&*-_=+?';
  const all = lower + upper + digits + symbols;

  const pick = (pool: string) => {
    const arr = new Uint32Array(1);
    window.crypto.getRandomValues(arr);
    return pool[arr[0] % pool.length];
  };

  const chars: string[] = [pick(lower), pick(upper), pick(digits), pick(symbols)];
  while (chars.length < length) {
    chars.push(pick(all));
  }

  for (let i = chars.length - 1; i > 0; i--) {
    const arr = new Uint32Array(1);
    window.crypto.getRandomValues(arr);
    const j = arr[0] % (i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join('');
}

export const ModeratorAuthModal: React.FC<ModeratorAuthModalProps> = ({
  open,
  onClose,
  configured,
  onAuthenticated,
}) => {
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setPassword('');
    setShowPassword(!configured);
    setCopied(false);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, configured, onClose]);

  const handleGenerate = () => {
    const next = generateStrongPassword(20);
    setPassword(next);
    setShowPassword(true);
    setError(null);
    setCopied(false);
  };

  const handleCopy = async () => {
    if (!password) return;
    try {
      await navigator.clipboard.writeText(password);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password.trim()) {
      setError('Введите пароль.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const endpoint = configured ? '/api/moderator/login' : '/api/moderator/setup';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = (await res.json()) as {
        token?: string;
        usingEnvPassword?: boolean;
        error?: string;
      };
      if (!res.ok || !data.token) {
        setError(data.error || 'Не удалось войти.');
        return;
      }
      onAuthenticated(data.token, Boolean(data.usingEnvPassword));
      setPassword('');
      onClose();
    } catch {
      setError('Ошибка соединения с сервером.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1B2A22]/55 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="mod-auth-title"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 14, scale: 0.97 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl bg-white dark:bg-[#15221B] border border-[#DCE7EC] dark:border-[#263B30] shadow-2xl overflow-hidden"
          >
            <div className="flex items-center justify-between gap-3 px-5 py-4 bg-[#F1F9FE] dark:bg-[#182820] border-b border-[#DCE7EC] dark:border-[#263B30]">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#477A18] dark:bg-[#55911E] text-white">
                  {configured ? <Lock className="w-4 h-4" /> : <KeyRound className="w-4 h-4" />}
                </span>
                <div>
                  <h2
                    id="mod-auth-title"
                    className="font-display font-extrabold text-base sm:text-lg text-[#1B2A22] dark:text-[#F1F7F3]"
                  >
                    {configured ? 'Аккаунт модератора' : 'Установка пароля модератора'}
                  </h2>
                  <p className="text-[11px] text-[#4B5E54] dark:text-[#9DB2A5]">
                    {configured
                      ? 'Вход по паролю только для модератора'
                      : 'Первичная защита панели управления'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Закрыть окно"
                className="p-1.5 rounded-xl text-[#4B5E54] dark:text-[#B4C7BB] hover:text-[#1B2A22] dark:hover:text-white hover:bg-white/80 dark:hover:bg-white/10 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-4">
              <p className="text-xs sm:text-sm leading-relaxed text-[#3E5047] dark:text-[#C0D1C6]">
                {configured
                  ? 'Введите пароль модератора, чтобы добавлять новые курсы, изменять расписание, список устаз и тексты на сайте.'
                  : 'На сайте предусмотрен только один аккаунт — для модератора. Задайте или сгенерируйте тяжёлый пароль и обязательно сохраните его.'}
              </p>

              <div className="space-y-2">
                <label
                  htmlFor="moderator-password-input"
                  className="block text-xs font-semibold text-[#1B2A22] dark:text-[#E2EFE6]"
                >
                  {configured ? 'Пароль модератора' : 'Тяжёлый пароль (минимум 10 символов)'}
                </label>

                <div className="relative">
                  <input
                    id="moderator-password-input"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (error) setError(null);
                    }}
                    placeholder={configured ? 'Введите пароль…' : 'Введите или сгенерируйте пароль…'}
                    autoComplete={configured ? 'current-password' : 'new-password'}
                    autoFocus
                    className="w-full rounded-xl bg-[#FAFDFC] dark:bg-[#101B15] border border-[#DCE7EC] dark:border-[#263B30] pl-3.5 pr-10 py-2.5 text-sm text-[#1B2A22] dark:text-[#F1F7F3] font-mono focus:outline-none focus:border-[#477A18] dark:focus:border-[#7EB83C]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Скрыть пароль' : 'Показать пароль'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#5A6E63] dark:text-[#8CA396] hover:text-[#1B2A22] dark:hover:text-white cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                {!configured && (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={handleGenerate}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-[#E9F6FE] dark:bg-[#172820] text-[#1B2A22] dark:text-[#D9ECE0] hover:bg-[#D4EEFC] dark:hover:bg-[#20362B] transition-colors cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5 text-[#477A18] dark:text-[#8FD14F]" />
                      <span>Сгенерировать тяжёлый пароль</span>
                    </button>

                    {password && (
                      <button
                        type="button"
                        onClick={handleCopy}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-[#EEF7E3] dark:bg-[#1D3122] text-[#3A6612] dark:text-[#96D954] hover:bg-[#DFF1C9] transition-colors cursor-pointer"
                      >
                        {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copied ? 'Скопировано' : 'Скопировать'}</span>
                      </button>
                    )}
                  </div>
                )}
              </div>

              {error && (
                <div
                  role="alert"
                  className="rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 px-3.5 py-2.5 text-xs font-medium text-red-700 dark:text-red-300"
                >
                  {error}
                </div>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold text-[#4B5E54] dark:text-[#B4C7BB] hover:bg-[#F1F9FE] dark:hover:bg-[#1E3128] transition-colors cursor-pointer"
                >
                  Отмена
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#477A18] hover:bg-[#3A6612] dark:bg-[#55911E] dark:hover:bg-[#66AA28] disabled:opacity-60 text-white font-semibold text-xs sm:text-sm py-2.5 px-5 transition-colors cursor-pointer"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>
                    {loading
                      ? 'Проверка…'
                      : configured
                        ? 'Войти модератором'
                        : 'Установить пароль и войти'}
                  </span>
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
