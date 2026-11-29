/**
 * Service worker registration with update toast.
 * A new version installs in the background and waits. The toast asks the user to reload;
 * before the reload the app saves the open text (beforeReload), so no data is lost.
 */
export interface UpdateHooks {
  onUpdateReady(apply: () => void): void;
  onOfflineReady(): void;
  beforeReload(): Promise<void>;
}

export function registerServiceWorker(hooks: UpdateHooks): void {
  if (!('serviceWorker' in navigator) || import.meta.env.DEV) return;

  // Reload only after the user accepted an update. The very first install also changes the
  // controller (clients.claim), and that must not reload the page.
  let updateAccepted = false;
  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!updateAccepted || reloading) return;
    reloading = true;
    location.reload();
  });

  window.addEventListener('load', async () => {
    let registration: ServiceWorkerRegistration;
    try {
      registration = await navigator.serviceWorker.register('./sw.js', { scope: './', updateViaCache: 'none' });
    } catch {
      return; // e.g. plain http: the app still works online
    }
    const firstInstall = !navigator.serviceWorker.controller;

    const offer = (worker: ServiceWorker) => {
      hooks.onUpdateReady(async () => {
        await hooks.beforeReload();
        updateAccepted = true;
        worker.postMessage({ type: 'SKIP_WAITING' });
      });
    };

    if (registration.waiting && navigator.serviceWorker.controller) offer(registration.waiting);

    const watched = new WeakSet<ServiceWorker>();
    const watch = (worker: ServiceWorker | null) => {
      if (!worker || watched.has(worker)) return;
      watched.add(worker);
      worker.addEventListener('statechange', () => {
        if (worker.state !== 'installed') return;
        if (navigator.serviceWorker.controller) offer(worker);
        else if (firstInstall) hooks.onOfflineReady();
      });
    };
    // The first install may already be running when register() resolves.
    watch(registration.installing);
    registration.addEventListener('updatefound', () => watch(registration.installing));

    // Installed apps stay open for days: look for updates when they come back to the front.
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') registration.update().catch(() => undefined);
    });
  });
}
