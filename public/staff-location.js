import { api } from './lib.js';

const SEND_EVERY_MS = 10_000;

/** Sends this phone's position for a job while it is driving, and keeps the screen on.
 * Returns a function that stops it.
 * @param {{ id: number, isDriving: () => boolean, onUpdate: (job: any) => void }} options */
export function startSharing({ id, isDriving, onUpdate }) {
  if (!window.isSecureContext) throw new Error('Location sharing needs an https address.');
  /** @type {GeolocationCoordinates | undefined} */
  let position;

  const watch = navigator.geolocation.watchPosition(
    ({ coords }) => (position = coords),
    (error) => {
      window.dispatchEvent(new CustomEvent('message-to-user', { detail: `Cannot read your location: ${error.message}` }));
    },
    { enableHighAccuracy: true },
  );
  const timer = setInterval(async () => {
    if (!position || !isDriving()) return;
    const { latitude: lat, longitude: lng } = position;
    position = undefined;
    onUpdate(await api('PUT', `/jobs/${id}/truck`, { lat, lng }));
  }, SEND_EVERY_MS);
  const releaseScreen = keepScreenOn();

  return () => {
    navigator.geolocation.clearWatch(watch);
    clearInterval(timer);
    releaseScreen();
  };
}

/** The browser drops the lock whenever the page is hidden, so it is taken again on return. */
function keepScreenOn() {
  /** @type {WakeLockSentinel | undefined} */
  let lock;
  let stopped = false;
  const acquire = async () => {
    if (document.visibilityState !== 'visible') return;
    lock = await navigator.wakeLock.request('screen');
    if (stopped) await lock.release();
  };
  document.addEventListener('visibilitychange', acquire);
  acquire();
  return () => {
    stopped = true;
    document.removeEventListener('visibilitychange', acquire);
    lock?.release();
  };
}
