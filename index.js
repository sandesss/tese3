const { onDocumentCreated } = require('firebase-functions/v2/firestore');
const admin = require('firebase-admin');
const crypto = require('crypto');

admin.initializeApp();
const db = admin.firestore();

function tokenDocId(token) {
  return crypto.createHash('sha256').update(token).digest('hex').slice(0, 40);
}

async function getTokensForUser(uid) {
  if (!uid) return [];
  const snap = await db.collection('users').doc(uid).collection('fcmTokens').get();
  return snap.docs.map(d => d.data().token).filter(Boolean);
}

async function getAdminTokens(excludeUid) {
  const snap = await db.collection('users').where('role', '==', 'admin').get();
  const tokens = [];
  for (const doc of snap.docs) {
    if (doc.id === excludeUid) continue;
    const tokenSnap = await doc.ref.collection('fcmTokens').get();
    tokenSnap.forEach(t => { if (t.data().token) tokens.push(t.data().token); });
  }
  return [...new Set(tokens)];
}

async function sendInboxPush(tokens, title, body, link, messageId) {
  if (!tokens.length) return;
  const response = await admin.messaging().sendEachForMulticast({
    tokens,
    data: {
      title: String(title),
      body: String(body),
      link: link || '/',
      messageId: messageId || '',
      kind: 'omega-inbox'
    },
    webpush: {
      headers: { Urgency: 'high' },
      fcmOptions: { link: link || '/' }
    }
  });

  const invalid = [];
  response.responses.forEach((r, i) => {
    const code = r.error?.code || '';
    if (code.includes('registration-token-not-registered') || code.includes('invalid-registration-token')) {
      invalid.push(tokens[i]);
    }
  });

  if (invalid.length) {
    const users = await db.collection('users').get();
    const batch = db.batch();
    users.forEach(u => invalid.forEach(token => {
      batch.delete(u.ref.collection('fcmTokens').doc(tokenDocId(token)));
    }));
    try { await batch.commit(); } catch (e) { console.warn('FCM stale-token cleanup failed', e); }
  }
}

// User -> Admin: notify admins only for user-originated inbox chat messages.
exports.notifyAdminOnUserChat = onDocumentCreated('user_chats/{messageId}', async (event) => {
  const m = event.data?.data();
  if (!m || !m.senderUid) return;
  const role = String(m.role || '').toLowerCase();
  if (role === 'admin' || m.senderRole === 'admin') return;

  const tokens = await getAdminTokens(m.senderUid);
  await sendInboxPush(
    tokens,
    `${m.senderUsername || 'User'} sent a message`,
    String(m.message || 'New message').slice(0, 180),
    '/#admin-inbox',
    event.params.messageId
  );
});

// Admin -> User: notify only when the message was created by an admin.
exports.notifyUserOnAdminMessage = onDocumentCreated('messages/{messageId}', async (event) => {
  const m = event.data?.data();
  if (!m || !m.userId) return;

  const senderRole = String(m.senderRole || m.role || '').toLowerCase();
  const isAdminSender = senderRole === 'admin' || m.isAdmin === true;
  if (!isAdminSender) return;

  const tokens = await getTokensForUser(m.userId);
  await sendInboxPush(
    tokens,
    'OMEGA Admin sent you a message',
    String(m.message || 'New message').slice(0, 180),
    '/#user-inbox',
    event.params.messageId
  );
});
