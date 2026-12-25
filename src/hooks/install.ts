import { useEffect, useState } from 'react';

/**
 * Установка сайта как приложения (значок на телефоне).
 * Android/Chrome присылает событие beforeinstallprompt — по нему показываем системное окно.
 * На iPhone такого события нет: показываем инструкцию «Поделиться → На экран „Домой“».
 */
interface InstallEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

let deferred: InstallEvent | null = null;
const listeners = new Set<() => void>();

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferred = e as InstallEvent;
    listeners.forEach((l) => l());
  });
  window.addEventListener('appinstalled', () => {
    deferred = null;
    listeners.forEach((l) => l());
  });
}

export function isStandalone() {
  return (
    window.matchMedia?.('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

export function isIOS() {
  const ua = navigator.userAgent;
  return /iphone|ipad|ipod/i.test(ua) || (ua.includes('Macintosh') && navigator.maxTouchPoints > 1);
}

/** Какую инструкцию открыть первой: по телефону и браузеру. */
export function detectDevice(): 'ios' | 'android' | 'samsung' | 'other' | 'desktop' {
  const ua = navigator.userAgent;
  if (isIOS()) return 'ios';
  if (/SamsungBrowser/i.test(ua)) return 'samsung';
  if (/Android/i.test(ua)) {
    // Chrome на Android, но не браузеры производителей (MIUI, Huawei, Opera и т.д.)
    if (/Chrome\//.test(ua) && !/MiuiBrowser|HuaweiBrowser|HeyTapBrowser|OPR\/|YaBrowser|EdgA|Firefox/i.test(ua)) return 'android';
    return 'other';
  }
  return 'desktop';
}

export function useInstall() {
  const [, force] = useState(0);
  useEffect(() => {
    const l = () => force((n) => n + 1);
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  }, []);
  return {
    installed: isStandalone(),
    /** можно показать системное окно установки (Android, Chrome на компьютере) */
    canPrompt: Boolean(deferred),
    ios: isIOS(),
    prompt: async () => {
      if (!deferred) return false;
      await deferred.prompt();
      const { outcome } = await deferred.userChoice;
      deferred = null;
      force((n) => n + 1);
      return outcome === 'accepted';
    },
  };
}
