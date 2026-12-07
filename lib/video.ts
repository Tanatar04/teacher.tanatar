/** Превращает ссылку YouTube / Kinescope / VK в адрес для встраивания. */
export function embedUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  const u = url.trim();
  const yt = u.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([\w-]{11})/);
  if (yt) return `https://www.youtube.com/embed/${yt[1]}?rel=0`;
  const kin = u.match(/kinescope\.io\/(?:embed\/)?([\w-]+)/);
  if (kin) return `https://kinescope.io/embed/${kin[1]}`;
  if (/^https:\/\//.test(u)) return u;
  return null;
}
