// Install-prompt plumbing.
let deferred = null;
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e; window.dispatchEvent(new Event('bb:installable')); });
window.addEventListener('appinstalled', () => { deferred = null; window.dispatchEvent(new Event('bb:installable')); });
export const canInstall = () => !!deferred;
export const isStandalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
export const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
export async function requestInstall() {
  if (!deferred) return false;
  deferred.prompt(); const r = await deferred.userChoice; deferred = null; return r.outcome === 'accepted';
}
