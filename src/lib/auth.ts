import { cookies } from 'next/headers';
import crypto from 'node:crypto';
import { pool } from './db';
import { type CurrentUser } from '@/lib/types';

export const SESSION_COOKIE = 'linkin-park-store-se-cookie';

// Samma livslängd som cookien hade tidigare: 7 dagar
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7;

const sessionCookieOptions = {
  httpOnly: true,                                 // JS kan inte läsa cookien (XSS)
  secure: process.env.NODE_ENV === 'production',  // kräv HTTPS i produktion
  sameSite: 'lax' as const,                       // CSRF-skydd
  path: '/',
  maxAge: SESSION_MAX_AGE_SECONDS,
};

// Skapar en server-session och lägger bara det slumpade id:t i cookien.
// Användarens id står inte i cookien, så ett ändrat värde kan inte peka på en annan kund.
export async function createSession(userId: number): Promise<void> {
  const sessionId = crypto.randomBytes(32).toString('base64url');

  await pool.query(
    `INSERT INTO session (id, user_id, expires_at)
     VALUES ($1, $2, NOW() + ($3 * INTERVAL '1 second'))`,
    [sessionId, userId, SESSION_MAX_AGE_SECONDS],
  );

  (await cookies()).set(SESSION_COOKIE, sessionId, sessionCookieOptions);
}

export async function getCurrentUser(): Promise<CurrentUser | null> {
  const sessionId = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!sessionId) return null;

  // Cookien är ett session-id. Finns ingen giltig rad är kunden utloggad,
  // även om värdet råkar se ut som ett användar-id.
  const query = {
    name: 'fetch-current-user',
    text: `
      SELECT u.id, u.username, u.email, u.role_id, r.name AS role_name
      FROM session s
      JOIN "User" u ON u.id = s.user_id
      JOIN role r ON u.role_id = r.id
      WHERE s.id = $1 AND s.expires_at > NOW()
    `,
    values: [sessionId],
  };

  const res = await pool.query(query);
  return res.rows[0] ?? null;
}

// Utloggning tar bort raden, så samma cookie slutar gälla direkt. Att bara radera cookien
// skulle lämna sessionen giltig om någon sparat värdet.
export async function destroySession(): Promise<void> {
  const cookieStore = await cookies();
  const sessionId = cookieStore.get(SESSION_COOKIE)?.value;

  if (sessionId) {
    await pool.query(`DELETE FROM session WHERE id = $1`, [sessionId]);
  }

  cookieStore.delete(SESSION_COOKIE);
}
