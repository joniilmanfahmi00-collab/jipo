import { redirect } from '@sveltejs/kit';
import { clearSessionCookie } from '#lib/server/session';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ cookies }) => {
  clearSessionCookie(cookies);
  throw redirect(303, '/');
};
