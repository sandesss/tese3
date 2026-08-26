OMEGA INBOX ANDROID PUSH NOTIFICATIONS

This project adds Android/browser push notifications ONLY for User Dashboard Inbox and Admin Dashboard Inbox.

WHAT IT DOES
- User receives a phone notification when Admin creates a new document in `messages` for that user.
- Admin receives a phone notification when a user creates a new document in `user_chats`.
- Sender does not receive their own message notification.
- Realtime in-page Firestore inbox behavior remains unchanged.
- Background notifications are handled by Firebase Cloud Messaging service worker.

REQUIRED ONE-TIME FIREBASE SETUP
1. Firebase Console -> Project settings -> Cloud Messaging -> Web Push certificates -> Generate Key Pair.
2. Put the PUBLIC VAPID key into push-config.js:
   window.OMEGA_PUSH_CONFIG.vapidKey = 'YOUR_PUBLIC_VAPID_KEY';
3. Replace the two placeholders in firebase-messaging-sw.js:
   REPLACE_WITH_FIREBASE_API_KEY
   REPLACE_WITH_FIREBASE_APP_ID
   (Use the same values already used by your web app.)
4. Enable Cloud Messaging / FCM Registration API if Firebase asks for it.
5. Install and deploy the Functions folder with Node 20.
6. Deploy Hosting over HTTPS. FCM Web requires HTTPS and a service worker.
7. Open the website on Android Chrome, sign in, allow notifications, and keep the site installed/available.

FRONTEND INTEGRATION
The HTML contains the existing Firebase app. Add these two files beside index.html, then insert:
<script src="https://www.gstatic.com/firebasejs/9.22.0/firebase-messaging-compat.js"></script>
<script src="push-config.js"></script>
Then initialize messaging after Firebase auth is ready. The complete integration snippet is in PUSH_INTEGRATION_SNIPPET.txt.

IMPORTANT
The VAPID public key is project-specific and cannot be safely invented. The server-side Functions use Firebase Admin credentials automatically when deployed with Firebase.
