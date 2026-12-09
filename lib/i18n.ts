// Язык интерфейса: ученики 6 класса видят сайт на казахском, ЕНТ и учитель — на русском.

export type Lang = 'ru' | 'kk';

export const langOf = (p?: { role?: string | null; track?: string | null } | null): Lang =>
  p && p.role !== 'teacher' && p.track === 'g6' ? 'kk' : 'ru';

/** t('по-русски', 'қазақша') */
export const tr = (lang: Lang) => (ru: string, kk: string) => (lang === 'kk' ? kk : ru);

export const locale = (lang: Lang) => (lang === 'kk' ? 'kk-KZ' : 'ru-RU');

/** «3 дня» / «3 күн» */
export const daysL = (lang: Lang, n: number) =>
  lang === 'kk' ? n + ' күн' : n + ' ' + (n % 10 === 1 && n % 100 !== 11 ? 'день' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? 'дня' : 'дней');

/** «3 дня подряд» / «3 күн қатарынан» */
export const inARow = (lang: Lang, n: number) => (lang === 'kk' ? `${n} күн қатарынан` : `${daysL(lang, n)} подряд`);

export const fmtDateL = (lang: Lang, iso?: string | null, withTime = false) =>
  iso ? new Date(iso).toLocaleString(locale(lang), { day: 'numeric', month: 'long', ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}), timeZone: 'Asia/Almaty' }) : '';

// Сообщения сервера (из базы и server actions) → казахский
const ERR_KK: [string, string][] = [
  ['Задание не найдено', 'Тапсырма табылмады'],
  ['Тест не найден', 'Тест табылмады'],
  ['Нет доступа', 'Рұқсат жоқ'],
  ['Сначала решите тест', 'Алдымен тестті шеш'],
  ['Срок сдачи', 'Тапсыру мерзімі өтіп кетті'],
  ['уже сдан', 'Бұл тест тапсырылып қойған'],
  ['Неверный аватар', 'Аватар қате'],
  ['Файл не выбран', 'Файл таңдалмады'],
  ['слишком большое', 'Фото тым үлкен'],
  ['Нужна картинка', 'Сурет керек (jpg, png немесе webp)'],
  ['учителю нужно выполнить', 'Бұл мүмкіндік әлі қосылмаған — мұғалімге айт'],
  ['Не удалось загрузить', 'Фотоны жүктеу мүмкін болмады'],
];
export const errL = (lang: Lang, msg: string) =>
  lang === 'kk' ? ERR_KK.find(([ru]) => msg.includes(ru))?.[1] ?? 'Қате шықты. Қайта байқап көр.' : msg;
