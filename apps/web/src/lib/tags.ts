/** Parse input tag koma-menjadi-array: "typescript, svelte" -> ["typescript","svelte"]. */
export function parseTagsInput(raw: string | null | undefined): string[] {
  if (!raw) return [];
  const seen = new Set<string>();
  for (const part of String(raw).split(',')) {
    const tag = part
      .trim()
      .toLowerCase()
      .replace(/^#+/, '')
      .replace(/\s+/g, '-')
      .replace(/[^a-z0-9-]/g, '');
    if (tag.length > 0 && !seen.has(tag)) seen.add(tag);
  }
  return [...seen];
}
