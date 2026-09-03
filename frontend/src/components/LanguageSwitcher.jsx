import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { Globe, Check } from 'lucide-react';

const LANGUAGES = [
  { code: 'en', label: 'English', flag: '🇬🇧', short: 'EN' },
  { code: 'hi', label: 'हिन्दी', flag: '🇮🇳', short: 'HI' },
  { code: 'te', label: 'తెలుగు', flag: '🇮🇳', short: 'TE' },
];

const LanguageSwitcher = () => {
  const { i18n } = useTranslation();
  const [open, setOpen] = useState(false);
  const btnRef = useRef(null);
  const dropRef = useRef(null);
  const [pos, setPos] = useState({ top: 0, right: 0 });
  const currentLang = i18n.language?.substring(0, 2) || 'en';
  const current = LANGUAGES.find(l => l.code === currentLang) || LANGUAGES[0];

  const updatePos = useCallback(() => {
    if (btnRef.current) {
      const rect = btnRef.current.getBoundingClientRect();
      setPos({
        top: rect.bottom + 6,
        right: window.innerWidth - rect.right,
      });
    }
  }, []);

  useEffect(() => {
    const handler = (e) => {
      if (
        btnRef.current && !btnRef.current.contains(e.target) &&
        dropRef.current && !dropRef.current.contains(e.target)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    document.addEventListener('touchstart', handler);
    return () => {
      document.removeEventListener('mousedown', handler);
      document.removeEventListener('touchstart', handler);
    };
  }, []);

  const handleToggle = () => {
    if (!open) updatePos();
    setOpen(prev => !prev);
  };

  const handleSelect = async (code) => {
    try {
      await i18n.changeLanguage(code);
    } catch (error) {
      console.error('Failed to change language:', error);
    }
    setOpen(false);
  };

  return (
    <>
      {/* Trigger Button */}
      <button
        ref={btnRef}
        onClick={handleToggle}
        className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-border/60 bg-card hover:bg-muted/60 text-foreground font-semibold text-sm transition-all duration-200 shadow-sm active:scale-95"
        aria-label="Select language"
      >
        <Globe className="h-4 w-4 text-primary" />
        <span className="text-xs font-bold tracking-wide">{current.short}</span>
        <svg className={`h-3 w-3 text-muted-foreground transition-transform duration-200 ${open ? 'rotate-180' : ''}`} viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M3 4.5l3 3 3-3"/></svg>
      </button>

      {/* Dropdown — uses fixed positioning to escape overflow:hidden parents */}
      {open && (
        <div
          ref={dropRef}
          style={{ position: 'fixed', top: pos.top, right: pos.right, zIndex: 9999 }}
          className="min-w-[160px] bg-card border border-border/60 rounded-2xl shadow-xl overflow-hidden"
        >
          {LANGUAGES.map((lang) => {
            const isActive = lang.code === currentLang;
            return (
              <button
                key={lang.code}
                onClick={() => handleSelect(lang.code)}
                className={`w-full flex items-center gap-3 px-4 py-3 text-left text-sm font-semibold transition-colors duration-150 ${
                  isActive
                    ? 'bg-primary/10 text-primary'
                    : 'text-foreground hover:bg-muted/50'
                }`}
              >
                <span className="text-lg leading-none">{lang.flag}</span>
                <span className="flex-1">{lang.label}</span>
                {isActive && <Check className="h-4 w-4 text-primary" />}
              </button>
            );
          })}
        </div>
      )}
    </>
  );
};

export default LanguageSwitcher;
