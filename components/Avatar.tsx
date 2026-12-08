/** Аватар: фото, персонаж (emoji:🦊) или инициалы. */
const BG: Record<string, string> = {
  '🦊': '#FDE68A,#F59E0B', '🐼': '#E5E7EB,#9CA3AF', '🦉': '#DDD6FE,#8B5CF6', '🐯': '#FED7AA,#F97316', '🚀': '#BFDBFE,#3B82F6', '🌟': '#FEF08A,#EAB308',
  '🐱': '#FBCFE8,#EC4899', '🐶': '#FDE68A,#D97706', '🐨': '#E0E7FF,#6366F1', '🦁': '#FDE68A,#EA580C', '🐸': '#BBF7D0,#22C55E', '🐧': '#BAE6FD,#0EA5E9',
  '🦄': '#F5D0FE,#C026D3', '🐻': '#FED7AA,#B45309', '🐬': '#A5F3FC,#06B6D4', '🤖': '#E2E8F0,#64748B', '👑': '#FEF08A,#CA8A04', '⚽': '#D9F99D,#65A30D',
};
export const PRESETS = Object.keys(BG);
export const isPhoto = (a?: string | null) => !!a && /^https:\/\/[^/]+\/storage\/v1\/object\/public\/avatars\//.test(a);
export const emojiOf = (a?: string | null) => (a && a.startsWith('emoji:') ? a.slice(6) : null);
export const initialsOf = (name?: string | null) => (name || '?').split(' ').map((w) => w[0]).filter(Boolean).slice(0, 2).join('').toUpperCase();

export default function Avatar({ avatar, name, size = 40, ring = false, className = '' }: { avatar?: string | null; name?: string | null; size?: number; ring?: boolean; className?: string }) {
  const e = emojiOf(avatar);
  const style: React.CSSProperties = { width: size, height: size, borderRadius: '50%', flex: 'none', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden',
    ...(ring ? { border: `${Math.max(2, Math.round(size / 22))}px solid #fff`, boxShadow: '0 8px 22px rgba(30,35,90,.18)' } : {}) };
  if (isPhoto(avatar)) return <span className={'avatar-x ' + className} style={style}><img src={avatar!} alt="" width={size} height={size} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /></span>;
  if (e) {
    const [a, b] = (BG[e] ?? '#E0E7FF,#818CF8').split(',');
    return <span className={'avatar-x ' + className} style={{ ...style, background: `linear-gradient(135deg, ${a}, ${b})`, fontSize: Math.round(size * 0.55), lineHeight: 1 }}>{e}</span>;
  }
  return <span className={'avatar-x ' + className} style={{ ...style, background: 'linear-gradient(135deg, #818CF8, #4F46E5)', color: '#fff', fontWeight: 700, fontSize: Math.round(size * 0.36), fontFamily: 'Manrope, sans-serif' }}>{initialsOf(name)}</span>;
}
