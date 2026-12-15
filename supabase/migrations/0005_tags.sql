-- ---------------------------------------------------------------------------
-- JIPO Forum - tag bebas untuk anggota (M4 lanjutan).
--
-- Policy RLS `tags admin write` hanya mengizinkan admin menulis tag secara
-- langsung. Anggota boleh membuat tag baru saat menulis diskusi melalui RPC
-- SECURITY DEFINER yang menormalisasi input dan membatasi panjang.
-- ---------------------------------------------------------------------------

create or replace function public.ensure_tag(p_name text)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_name text;
  v_slug text;
begin
  v_name := btrim(regexp_replace(coalesce(p_name, ''), '^#+', ''));
  v_name := left(regexp_replace(v_name, '\s+', ' ', 'g'), 40);

  if v_name = '' then
    return null;
  end if;

  v_slug := lower(v_name);
  v_slug := regexp_replace(v_slug, '\s+', '-', 'g');
  v_slug := regexp_replace(v_slug, '[^a-z0-9-]', '', 'g');
  v_slug := regexp_replace(v_slug, '-+', '-', 'g');
  v_slug := btrim(v_slug, '-');

  if v_slug = '' or length(v_slug) > 40 then
    return null;
  end if;

  insert into public.tags (slug, name)
  values (v_slug, v_name)
  on conflict (slug) do nothing;

  return v_slug;
end;
$$;

grant execute on function public.ensure_tag(text) to authenticated;
