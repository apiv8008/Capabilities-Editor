import { cookies } from 'next/headers';
import { prisma } from './prisma';
import type { UserRole } from './authorization';

const AUTH_COOKIE = 'cap_auth';
const USER_COOKIE = 'cap_user_id';

export interface AuthenticatedUser {
  id: string;
  role: UserRole;
  name: string;
}

/**
 * Reads the auth cookie, looks up the user, and returns an AuthenticatedUser.
 *
 * Throws plain Error for authentication failures (not logged in, user not found).
 * Authorization failures (wrong role, not owner) use AuthorizationError from ./authorization.
 */
export async function requireAuth(): Promise<AuthenticatedUser> {
  const cookieStore = cookies();
  const userId = cookieStore.get(USER_COOKIE)?.value;

  if (!userId) {
    throw new Error('Not authenticated');
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, role: true, name: true },
  });

  if (!user) {
    throw new Error('User not found');
  }

  return user as AuthenticatedUser;
}

export async function isAuthenticated(): Promise<boolean> {
  const cookieStore = cookies();
  const token = cookieStore.get(AUTH_COOKIE)?.value;
  return token === 'authenticated';
}

export async function getCurrentUserId(): Promise<string | null> {
  const cookieStore = cookies();
  return cookieStore.get(USER_COOKIE)?.value || null;
}

export async function getCurrentUser() {
  const userId = await getCurrentUserId();
  if (!userId) return null;
  return prisma.user.findUnique({ where: { id: userId } });
}

export function setAuthCookies(userId: string) {
  const cookieStore = cookies();
  cookieStore.set(AUTH_COOKIE, 'authenticated', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 60 * 60 * 24 * 7, // 7 days
    path: '/',
  });
  cookieStore.set(USER_COOKIE, userId, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 60 * 60 * 24 * 7,
    path: '/',
  });
}

export function clearAuthCookies() {
  const cookieStore = cookies();
  cookieStore.delete(AUTH_COOKIE);
  cookieStore.delete(USER_COOKIE);
}
