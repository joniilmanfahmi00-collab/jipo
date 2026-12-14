import { PUBLIC_SITE_URL } from '$app/env/public';
import type { Cookies } from '@sveltejs/kit';

export const SESSION_COOKIE = 'jipo_session';
const SEVEN_DAYS_SECONDS = 7 * 24 * 60 * 60;

export function setSessionCookie(cookies: Cookies, token: string): void {
  cookies.set(SESSION_COOKIE, token, {
    path: '/',
    httpOnly: true,
    sameSite: 'lax',
    // Berbasis URL situs (bukan process.env.NODE_ENV yang tidak tersedia di
    // runtime Workers).
    secure: PUBLIC_SITE_URL.startsWith('https://'),
    maxAge: SEVEN_DAYS_SECONDS,
  });
}

export function clearSessionCookie(cookies: Cookies): void {
  cookies.delete(SESSION_COOKIE, { path: '/' });
}
