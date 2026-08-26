/* OMEGA Inbox Firebase Cloud Messaging service worker */
importScripts('https://www.gstatic.com/firebasejs/9.22.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/9.22.0/firebase-messaging-compat.js');

firebase.initializeApp({
  apiKey: "AIzaSyA54CwUNHCFkgn56qW7uIkjDmr-6_cYcfQ",
  authDomain: "omegavipcheats.firebaseapp.com",
  projectId: "omegavipcheats",
  storageBucket: "omegavipcheats.firebasestorage.app",
  messagingSenderId: "952179291599",
  appId: "1:952179291599:web:8c3611029eaaa6fcb54eba"
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  const data = payload.data || {};
  const title = data.title || payload.notification?.title || 'OMEGA Inbox';
  const body = data.body || payload.notification?.body || 'May bagong incoming message.';
  const link = data.link || '/';

  self.registration.showNotification(title, {
    body,
    icon: data.icon || '/favicon.ico',
    badge: data.badge || '/favicon.ico',
    tag: data.tag || 'omega-inbox-message',
    data: { link },
    renotify: true
  });
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const target = event.notification?.data?.link || '/';
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ('focus' in client) {
          try { client.navigate(target); } catch (_) {}
          return client.focus();
        }
      }
      return clients.openWindow(target);
    })
  );
});
