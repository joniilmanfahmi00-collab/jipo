import { fail, redirect } from '@sveltejs/kit';
import { PUBLIC_API_BASE_URL } from '$app/env/public';
import type { DiscussionSummary, OwnDiscussionSummary, SelfProfile } from '@jipo/contracts';
import { callApi } from '#lib/server/api';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ fetch, locals }) => {
  if (!locals.user || !locals.token) {
    throw redirect(303, '/login?next=%2Fme');
  }
  const [profile, discussions, bookmarks] = await Promise.all([
    callApi<SelfProfile>(fetch, PUBLIC_API_BASE_URL, '/v1/me', { token: locals.token }),
    callApi<OwnDiscussionSummary[]>(fetch, PUBLIC_API_BASE_URL, '/v1/me/discussions', {
      token: locals.token,
    }),
    callApi<DiscussionSummary[]>(fetch, PUBLIC_API_BASE_URL, '/v1/me/bookmarks', {
      token: locals.token,
    }),
  ]);
  if (!profile.ok || !profile.data) throw redirect(303, '/login?next=%2Fme');
  return {
    profile: profile.data,
    discussions: discussions.data ?? [],
    bookmarks: bookmarks.data ?? [],
    user: locals.user,
  };
};

export const actions: Actions = {
  updateProfile: async ({ fetch, request, locals }) => {
    if (!locals.token) throw redirect(303, '/login?next=%2Fme');
    const form = await request.formData();
    const toNull = (value: string) => {
      const trimmed = value.trim();
      return trimmed === '' ? null : trimmed;
    };
    const body = {
      displayName: String(form.get('displayName') ?? '').trim() || undefined,
      bio: toNull(String(form.get('bio') ?? '')),
      websiteUrl: toNull(String(form.get('websiteUrl') ?? '')),
      githubUrl: toNull(String(form.get('githubUrl') ?? '')),
    };

    const result = await callApi<SelfProfile>(fetch, PUBLIC_API_BASE_URL, '/v1/me', {
      method: 'PATCH',
      token: locals.token,
      body,
    });
    if (!result.ok) {
      return fail(400, { message: result.message ?? 'Gagal memperbarui profil.' });
    }
    return { saved: true };
  },

  changePassword: async ({ fetch, request, locals }) => {
    if (!locals.token) throw redirect(303, '/login?next=%2Fme');
    const form = await request.formData();
    const password = String(form.get('newPassword') ?? '');
    const confirm = String(form.get('newPasswordConfirm') ?? '');
    if (password.length < 8) {
      return fail(400, { passwordMessage: 'Password minimal 8 karakter.', passwordOk: false });
    }
    if (password !== confirm) {
      return fail(400, { passwordMessage: 'Konfirmasi password tidak sama.', passwordOk: false });
    }
    const result = await callApi<{ changed: boolean }>(
      fetch,
      PUBLIC_API_BASE_URL,
      '/v1/me/password',
      {
        method: 'PATCH',
        token: locals.token,
        body: { password },
      },
    );
    if (!result.ok) {
      return fail(400, {
        passwordMessage: result.message ?? 'Gagal mengganti password.',
        passwordOk: false,
      });
    }
    return { passwordMessage: 'Password berhasil diganti.', passwordOk: true };
  },

  uploadAvatar: async ({ fetch, request, locals }) => {
    if (!locals.token) throw redirect(303, '/login?next=%2Fme');
    const form = await request.formData();
    const file = form.get('avatar');
    if (!(file instanceof File) || file.size === 0) {
      return fail(400, { avatarMessage: 'Pilih file gambar terlebih dahulu.', avatarOk: false });
    }
    if (file.size > 2 * 1024 * 1024) {
      return fail(400, { avatarMessage: 'Ukuran gambar maksimal 2MB.', avatarOk: false });
    }
    const forward = new FormData();
    forward.set('avatar', file, file.name);
    const result = await callApi<{ avatarUrl: string | null }>(
      fetch,
      PUBLIC_API_BASE_URL,
      '/v1/me/avatar',
      { method: 'POST', token: locals.token, formData: forward },
    );
    if (!result.ok) {
      const unavailable =
        result.status === 503
          ? 'Upload avatar belum dikonfigurasi (R2 belum disetel).'
          : (result.message ?? 'Gagal mengunggah avatar.');
      return fail(result.status === 503 ? 503 : 400, {
        avatarMessage: unavailable,
        avatarOk: false,
      });
    }
    return { avatarMessage: 'Foto profil berhasil diperbarui.', avatarOk: true };
  },
};
