/**
 * PreferencesContext — Préférences d'accessibilité stockées en LocalStorage.
 * - Thème (clair / sombre)
 * - Taille du texte
 * - Mode anti-surcharge cognitive
 * - Mode lecture simplifiée
 * - Synthèse vocale (texte -> parole)
 */
import { createContext, useContext, useEffect, useMemo, useState, useCallback, useRef } from 'react';

const PreferencesContext = createContext(null);

const DEFAULTS = {
  theme: 'light',
  fontScale: 1,
  lineSpacing: 1.55,
  letterSpacing: 0,
  antiOverload: false,
  simpleMode: false,
  speechEnabled: false,
  speechRate: 1,
  dyslexiaFont: false,
  colorVision: 'standard',
  focusMode: false,
  oceanSound: false,
  // Rappels de session — STRICTEMENT opt-in (désactivés par défaut).
  remindersEnabled: false,
  sunscreenReminder: true,
  hydrationReminder: true
};

function readStored() {
  try {
    const raw = localStorage.getItem('dss_prefs');
    if (!raw) return DEFAULTS;
    const stored = JSON.parse(raw);
    return {
      ...DEFAULTS,
      ...stored,
      fontScale: Math.min(1.6, Math.max(0.85, Number(stored.fontScale) || DEFAULTS.fontScale)),
      lineSpacing: Math.min(2, Math.max(1.3, Number(stored.lineSpacing) || DEFAULTS.lineSpacing)),
      letterSpacing: Math.min(0.12, Math.max(0, Number(stored.letterSpacing) || 0)),
      speechRate: Math.min(1.5, Math.max(0.7, Number(stored.speechRate) || DEFAULTS.speechRate)),
      colorVision: ['standard', 'protanopia', 'deuteranopia', 'tritanopia'].includes(stored.colorVision)
        ? stored.colorVision
        : DEFAULTS.colorVision
    };
  } catch {
    return DEFAULTS;
  }
}

export function PreferencesProvider({ children }) {
  const [prefs, setPrefs] = useState(readStored);
  const [speechHighlight, setSpeechHighlight] = useState('');
  const [speechStatus, setSpeechStatus] = useState('idle');
  const oceanAudioRef = useRef(null);
  const utteranceRef = useRef(null);

  const startOceanSound = useCallback(() => {
    if (oceanAudioRef.current) return;
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;

    try {
      const context = new AudioContextClass();
      const buffer = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
      const channel = buffer.getChannelData(0);
      for (let i = 0; i < channel.length; i += 1) channel[i] = (Math.random() * 2 - 1) * 0.35;

      const source = context.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      const filter = context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 480;
      const gain = context.createGain();
      gain.gain.value = 0.014;
      const swell = context.createOscillator();
      swell.frequency.value = 0.12;
      const swellGain = context.createGain();
      swellGain.gain.value = 0.009;

      source.connect(filter);
      filter.connect(gain);
      gain.connect(context.destination);
      swell.connect(swellGain);
      swellGain.connect(gain.gain);
      source.start();
      swell.start();
      context.resume().catch(() => {});
      oceanAudioRef.current = { context, source, swell };
    } catch {
      oceanAudioRef.current = null;
    }
  }, []);

  const stopOceanSound = useCallback(() => {
    const audio = oceanAudioRef.current;
    oceanAudioRef.current = null;
    if (!audio) return;
    try { audio.source.stop(); } catch { /* déjà arrêté */ }
    try { audio.swell.stop(); } catch { /* déjà arrêté */ }
    audio.context.close().catch(() => {});
  }, []);

  // Applique les préférences visuelles sur <html>.
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', prefs.theme === 'dark');
    root.style.setProperty('--font-scale', String(prefs.fontScale));
    root.style.setProperty('--line-height-body', String(prefs.lineSpacing));
    root.style.setProperty('--letter-spacing-body', `${prefs.letterSpacing}em`);
    root.dataset.colorVision = prefs.colorVision;
    root.classList.toggle('dyslexia-font', prefs.dyslexiaFont);
    root.classList.toggle('focus-mode', prefs.focusMode);
    root.classList.toggle('anti-overload', prefs.antiOverload);
    root.classList.toggle('simple-mode', prefs.simpleMode);
    root.classList.toggle('ocean-sound-enabled', prefs.oceanSound);
    try { localStorage.setItem('dss_prefs', JSON.stringify(prefs)); } catch { /* ignore */ }
  }, [prefs]);

  const update = useCallback((patch) => setPrefs((p) => ({ ...p, ...patch })), []);
  const toggleTheme = useCallback(() => setPrefs((p) => ({ ...p, theme: p.theme === 'dark' ? 'light' : 'dark' })), []);
  const toggleOceanSound = useCallback(() => {
    const enabled = !prefs.oceanSound;
    setPrefs((p) => ({ ...p, oceanSound: enabled }));
    if (enabled) startOceanSound();
    else stopOceanSound();
  }, [prefs.oceanSound, startOceanSound, stopOceanSound]);

  useEffect(() => {
    if (!prefs.oceanSound || oceanAudioRef.current) return undefined;
    const resumeAfterGesture = () => startOceanSound();
    window.addEventListener('pointerdown', resumeAfterGesture, { once: true });
    window.addEventListener('keydown', resumeAfterGesture, { once: true });
    return () => {
      window.removeEventListener('pointerdown', resumeAfterGesture);
      window.removeEventListener('keydown', resumeAfterGesture);
    };
  }, [prefs.oceanSound, startOceanSound]);

  useEffect(() => () => stopOceanSound(), [stopOceanSound]);

  // Synthèse vocale (Web Speech API), avec suivi de la phrase prononcée.
  const speak = useCallback((text) => {
    if (!prefs.speechEnabled || !text) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      utteranceRef.current = null;
      window.speechSynthesis.cancel();
      const content = String(text).replace(/\s+/g, ' ').trim().slice(0, 2400);
      const u = new SpeechSynthesisUtterance(content);
      u.lang = 'fr-FR';
      u.rate = prefs.speechRate;
      u.onstart = () => { if (utteranceRef.current === u) setSpeechStatus('playing'); };
      u.onboundary = (event) => {
        if (utteranceRef.current !== u || event.charIndex == null) return;
        const before = content.slice(0, event.charIndex);
        const start = Math.max(before.lastIndexOf('.'), before.lastIndexOf('!'), before.lastIndexOf('?')) + 1;
        const endings = ['.', '!', '?'].map((mark) => {
          const index = content.indexOf(mark, event.charIndex);
          return index < 0 ? content.length : index;
        });
        const end = Math.min(...endings);
        setSpeechHighlight(content.slice(start, Math.min(content.length, end + 1)).trim());
      };
      u.onend = () => { if (utteranceRef.current === u) setSpeechStatus('done'); };
      u.onerror = () => { if (utteranceRef.current === u) setSpeechStatus('idle'); };
      utteranceRef.current = u;
      setSpeechHighlight('');
      setSpeechStatus('playing');
      window.speechSynthesis.speak(u);
    } catch { /* ignore */ }
  }, [prefs.speechEnabled, prefs.speechRate]);

  const stopSpeak = useCallback(() => {
    utteranceRef.current = null;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) window.speechSynthesis.cancel();
    setSpeechStatus('idle');
    setSpeechHighlight('');
  }, []);

  const value = useMemo(() => ({
    ...prefs,
    update,
    toggleTheme,
    toggleOceanSound,
    speak,
    stopSpeak,
    speechHighlight,
    speechStatus,
    speechSupported: typeof window !== 'undefined' && 'speechSynthesis' in window
  }), [prefs, update, toggleTheme, toggleOceanSound, speak, stopSpeak, speechHighlight, speechStatus]);

  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}

export function usePreferences() {
  const ctx = useContext(PreferencesContext);
  if (!ctx) throw new Error('usePreferences doit être utilisé dans PreferencesProvider');
  return ctx;
}
