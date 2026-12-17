import { randomBytes } from 'node:crypto';

const SESSION_COOKIE = 'biblioteca_session';
const SESSION_TTL_MS = 8 * 60 * 60 * 1000;
const MAX_ACTIVE_SESSIONS = 10000;
const sessions = new Map();

function pruneExpiredSessions(now = Date.now()) {
  for (const [token, session] of sessions.entries()) {
    if (session.expiresAt <= now) {
      sessions.delete(token);
    }
  }
  if (sessions.size >= MAX_ACTIVE_SESSIONS) {
    const oldestToken = sessions.keys().next().value;
    if (oldestToken) {
      sessions.delete(oldestToken);
    }
  }
}

function readCookie(req, name) {
  const cookies = req?.headers?.cookie || '';
  const entry = cookies
    .split(';')
    .map((cookie) => cookie.trim())
    .find((cookie) => cookie.startsWith(`${name}=`));

  return entry ? entry.slice(name.length + 1) : null;
}

function sessionCookie(value, maxAge) {
  return [
    `${SESSION_COOKIE}=${value}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAge}`,
    ...(process.env.NODE_ENV === 'production' ? ['Secure'] : [])
  ].join('; ');
}

export function createSession(res, user, req = null) {
  pruneExpiredSessions();
  if (req) {
    const previousToken = readCookie(req, SESSION_COOKIE);
    if (previousToken) {
      sessions.delete(previousToken);
    }
  }
  const token = randomBytes(32).toString('hex');
  sessions.set(token, {
    user,
    expiresAt: Date.now() + SESSION_TTL_MS
  });
  res.setHeader('Set-Cookie', sessionCookie(token, Math.floor(SESSION_TTL_MS / 1000)));
}

export function getSession(req) {
  const token = readCookie(req, SESSION_COOKIE);
  if (!token) {
    return null;
  }

  const session = sessions.get(token);
  if (!session) {
    return null;
  }
  if (session.expiresAt <= Date.now()) {
    sessions.delete(token);
    return null;
  }

  return { token, user: session.user };
}

export function destroySession(req, res) {
  const session = getSession(req);
  if (session) {
    sessions.delete(session.token);
  }
  res.setHeader('Set-Cookie', sessionCookie('', 0));
}

export function requireAuth(req, res, next) {
  const session = getSession(req);
  if (!session) {
    res.status(401).json({
      status: 'error',
      statusCode: 401,
      message: 'Debes iniciar sesión para acceder a este recurso.'
    });
    return;
  }

  req.authenticatedUser = session.user;
  next();
}
