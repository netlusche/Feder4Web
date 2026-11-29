import { isChromium, isIOS, isMac, isSafari, isStandalone } from '../app/platform';

/** Platform-specific installation hint (iOS/iPadOS, macOS Safari, Chromium). */
interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

let deferred: BeforeInstallPromptEvent | null = null;

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault(); // we show our own, calmer hint in the menu
  deferred = e as BeforeInstallPromptEvent;
});
window.addEventListener('appinstalled', () => {
  deferred = null;
});

export type InstallPlatform = 'installed' | 'ios' | 'mac' | 'chromium' | 'other';

export function installPlatform(): InstallPlatform {
  if (isStandalone()) return 'installed';
  if (isIOS) return 'ios';
  if (isMac && isSafari) return 'mac';
  if (isChromium) return 'chromium';
  return 'other';
}

export function canPrompt(): boolean {
  return deferred !== null;
}

export async function promptInstall(): Promise<boolean> {
  if (!deferred) return false;
  await deferred.prompt();
  const { outcome } = await deferred.userChoice;
  deferred = null;
  return outcome === 'accepted';
}
