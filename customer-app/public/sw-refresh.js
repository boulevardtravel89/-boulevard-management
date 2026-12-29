// Loaded by the generated service worker. When a new version replaces an older one, reload every open
// window so nobody stays on the old site, including installed apps whose old code never reloads itself.
let replacing = false;

self.addEventListener('install', () => {
  replacing = Boolean(self.registration.active);
});

self.addEventListener('activate', (event) => {
  if (!replacing) return;
  event.waitUntil(
    self.clients.claim()
      .then(() => self.clients.matchAll({ type: 'window' }))
      // Not awaited: the reloads wait for this worker to finish activating
      .then((windows) => { windows.forEach((w) => { w.navigate(w.url).catch(() => {}); }); })
  );
});
