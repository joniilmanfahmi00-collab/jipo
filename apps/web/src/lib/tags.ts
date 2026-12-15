/**
 * Parse input tag dipisah koma menjadi nama tag mentah:
 * "AskJIPO, svelte" -> ["AskJIPO", "svelte"]
 *
 * Normalisasi (slug) dilakukan server API; web menyimpan teks asli agar nama
 * tampilan tag baru tetap seperti yang diketik anggota.
 */
export function parseTagsInput(raw: string | null | undefined): string[] {
  if (!raw) return [];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const part of String(raw).split(',')) {
    const name = part.trim().replace(/^#+/, '').replace(/\s+/g, ' ').slice(0, 40);
    if (!name) continue;
    const key = name.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(name);
  }
  return result;
}
