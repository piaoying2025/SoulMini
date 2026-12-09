import { useEffect, useRef, useState } from 'react';
import { Lock, X } from 'lucide-react';
import { useI18n } from '../context/I18nContext';
import { verifyEditorialDateCode } from '../lib/editorial-auth';

interface EditorialAuthModalProps {
  open: boolean;
  onClose: () => void;
  onVerified: () => void;
}

export function EditorialAuthModal({
  open,
  onClose,
  onVerified,
}: EditorialAuthModalProps) {
  const { t } = useI18n();
  const [dateInput, setDateInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setDateInput('');
    setError(null);
    const timer = window.setTimeout(() => inputRef.current?.focus(), 40);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (verifyEditorialDateCode(dateInput)) {
      setError(null);
      onVerified();
    } else {
      setError(t('editorialAuthError'));
      inputRef.current?.select();
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="editorial-auth-title"
      className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-[2px] flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white border border-slate-200 rounded-lg max-w-md w-full shadow-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Lock className="w-4 h-4 text-[#0F172A]" aria-hidden="true" />
            <h2 id="editorial-auth-title" className="text-base font-bold text-[#0F172A]">
              {t('editorialAuthTitle')}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('editorialAuthCancel')}
            className="p-1.5 rounded-md text-slate-500 hover:bg-slate-100 hover:text-[#0F172A] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="editorial-date-code" className="sr-only">
              {t('editorialAuthTitle')}
            </label>
            <input
              ref={inputRef}
              id="editorial-date-code"
              type="text"
              inputMode="numeric"
              autoComplete="off"
              value={dateInput}
              onChange={(e) => {
                setDateInput(e.target.value);
                if (error) setError(null);
              }}
              className="w-full px-3.5 py-2.5 text-sm font-mono bg-slate-50 border border-slate-200 rounded-md focus:bg-white focus:border-[#1D4ED8] focus:outline-none"
            />
            {error && (
              <p role="alert" className="text-xs text-[#BE123C]">
                {error}
              </p>
            )}
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 text-xs font-medium text-slate-600 hover:text-[#0F172A] hover:bg-slate-100 rounded-md cursor-pointer"
            >
              {t('editorialAuthCancel')}
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-medium text-white bg-[#0F172A] hover:bg-[#1E293B] rounded-md cursor-pointer"
            >
              {t('editorialAuthSubmit')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
