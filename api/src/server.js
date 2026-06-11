import cors from 'cors';
import express from 'express';
import { createServer } from 'node:http';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { WebSocketServer, WebSocket } from 'ws';

const PORT = process.env.PORT || 4000;
const DEV_CODE = '123456';
const DATA_DIR = path.resolve('data');
const DB_PATH = path.join(DATA_DIR, 'db.json');

const app = express();
const httpServer = createServer(app);
const wss = new WebSocketServer({ server: httpServer });

app.use(cors());
app.use(express.json());

const emptyDb = {
  users: [],
  authCodes: [],
  conversations: [],
  messages: [],
};

async function readDb() {
  try {
    const content = await readFile(DB_PATH, 'utf8');
    return JSON.parse(content);
  } catch {
    await mkdir(DATA_DIR, { recursive: true });
    await writeDb(emptyDb);
    return structuredClone(emptyDb);
  }
}

async function writeDb(db) {
  await mkdir(DATA_DIR, { recursive: true });
  await writeFile(DB_PATH, JSON.stringify(db, null, 2), 'utf8');
}

function normalizePhone(phone) {
  return String(phone ?? '').replace(/[^\d+]/g, '');
}

function createId(prefix) {
  return `${prefix}_${Date.now()}_${Math.random().toString(16).slice(2)}`;
}

function publicUser(user) {
  return {
    id: user.id,
    phone: user.phone,
    name: user.name,
    about: user.about,
  };
}

function broadcast(event, payload) {
  const message = JSON.stringify({ event, payload });

  wss.clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(message);
    }
  });
}

function requireAuth(req, res, next) {
  const token = req.headers.authorization?.replace('Bearer ', '');

  if (!token) {
    res.status(401).json({ error: 'Token gerekli.' });
    return;
  }

  const [, userId] = token.split(':');
  req.userId = userId;
  next();
}

app.get('/health', (_req, res) => {
  res.json({ ok: true });
});

app.post('/auth/request-code', async (req, res) => {
  const phone = normalizePhone(req.body.phone);

  if (phone.length < 10) {
    res.status(400).json({ error: 'Geçerli bir telefon numarası gir.' });
    return;
  }

  const db = await readDb();
  db.authCodes = db.authCodes.filter((item) => item.phone !== phone);
  db.authCodes.push({
    phone,
    code: DEV_CODE,
    createdAt: new Date().toISOString(),
  });
  await writeDb(db);

  res.json({
    ok: true,
    devCode: DEV_CODE,
    message: 'Geliştirme modunda doğrulama kodu 123456.',
  });
});

app.post('/auth/verify-code', async (req, res) => {
  const phone = normalizePhone(req.body.phone);
  const code = String(req.body.code ?? '');
  const name = String(req.body.name ?? 'Kullanıcı').trim() || 'Kullanıcı';
  const db = await readDb();
  const savedCode = db.authCodes.find((item) => item.phone === phone);

  if (!savedCode || savedCode.code !== code) {
    res.status(400).json({ error: 'Doğrulama kodu hatalı.' });
    return;
  }

  let user = db.users.find((item) => item.phone === phone);

  if (!user) {
    user = {
      id: createId('usr'),
      phone,
      name,
      about: 'Merhaba, ben bu uygulamayı kullanıyorum.',
      createdAt: new Date().toISOString(),
    };
    db.users.push(user);
  } else if (name && user.name === 'Kullanıcı') {
    user.name = name;
  }

  db.authCodes = db.authCodes.filter((item) => item.phone !== phone);
  await writeDb(db);

  res.json({
    token: `dev:${user.id}`,
    user: publicUser(user),
  });
});

app.get('/me', requireAuth, async (req, res) => {
  const db = await readDb();
  const user = db.users.find((item) => item.id === req.userId);

  if (!user) {
    res.status(404).json({ error: 'Kullanıcı bulunamadı.' });
    return;
  }

  res.json({ user: publicUser(user) });
});

app.patch('/me', requireAuth, async (req, res) => {
  const db = await readDb();
  const user = db.users.find((item) => item.id === req.userId);

  if (!user) {
    res.status(404).json({ error: 'Kullanıcı bulunamadı.' });
    return;
  }

  if (typeof req.body.name === 'string' && req.body.name.trim()) {
    user.name = req.body.name.trim();
  }

  if (typeof req.body.about === 'string') {
    user.about = req.body.about.trim();
  }

  await writeDb(db);
  res.json({ user: publicUser(user) });
});

app.post('/contacts/find', requireAuth, async (req, res) => {
  const phone = normalizePhone(req.body.phone);
  const db = await readDb();
  const user = db.users.find((item) => item.phone === phone);

  if (!user) {
    res.status(404).json({ error: 'Bu numara uygulamada kayıtlı değil.' });
    return;
  }

  res.json({ user: publicUser(user) });
});

app.get('/conversations', requireAuth, async (req, res) => {
  const db = await readDb();
  const conversations = db.conversations
    .filter((conversation) => conversation.memberIds.includes(req.userId))
    .map((conversation) => {
      const otherUserId = conversation.memberIds.find((id) => id !== req.userId);
      const otherUser = db.users.find((user) => user.id === otherUserId);
      const lastMessage = db.messages
        .filter((message) => message.conversationId === conversation.id)
        .at(-1);

      return {
        ...conversation,
        otherUser: otherUser ? publicUser(otherUser) : null,
        lastMessage: lastMessage ?? null,
      };
    });

  res.json({ conversations });
});

app.post('/conversations/direct', requireAuth, async (req, res) => {
  const otherUserId = req.body.otherUserId;
  const db = await readDb();
  const otherUser = db.users.find((user) => user.id === otherUserId);

  if (!otherUser) {
    res.status(404).json({ error: 'Kişi bulunamadı.' });
    return;
  }

  let conversation = db.conversations.find(
    (item) =>
      item.type === 'direct' &&
      item.memberIds.includes(req.userId) &&
      item.memberIds.includes(otherUserId),
  );

  if (!conversation) {
    conversation = {
      id: createId('con'),
      type: 'direct',
      memberIds: [req.userId, otherUserId],
      createdAt: new Date().toISOString(),
    };
    db.conversations.push(conversation);
    await writeDb(db);
  }

  res.json({ conversation, otherUser: publicUser(otherUser) });
});

app.get('/conversations/:conversationId/messages', requireAuth, async (req, res) => {
  const db = await readDb();
  const conversation = db.conversations.find(
    (item) =>
      item.id === req.params.conversationId &&
      item.memberIds.includes(req.userId),
  );

  if (!conversation) {
    res.status(404).json({ error: 'Sohbet bulunamadı.' });
    return;
  }

  const messages = db.messages.filter(
    (message) => message.conversationId === conversation.id,
  );

  res.json({ messages });
});

app.post('/conversations/:conversationId/messages', requireAuth, async (req, res) => {
  const text = String(req.body.text ?? '').trim();

  if (!text) {
    res.status(400).json({ error: 'Mesaj boş olamaz.' });
    return;
  }

  const db = await readDb();
  const conversation = db.conversations.find(
    (item) =>
      item.id === req.params.conversationId &&
      item.memberIds.includes(req.userId),
  );

  if (!conversation) {
    res.status(404).json({ error: 'Sohbet bulunamadı.' });
    return;
  }

  const message = {
    id: createId('msg'),
    conversationId: conversation.id,
    senderId: req.userId,
    text,
    createdAt: new Date().toISOString(),
  };

  db.messages.push(message);
  await writeDb(db);

  broadcast('message:new', { message });
  res.json({ message });
});

wss.on('connection', (socket) => {
  socket.send(JSON.stringify({ event: 'socket:ready', payload: { ok: true } }));
});

httpServer.listen(PORT, '0.0.0.0', () => {
  console.log(`Chat API http://localhost:${PORT} adresinde çalışıyor.`);
  console.log(`Geliştirme doğrulama kodu: ${DEV_CODE}`);
});
