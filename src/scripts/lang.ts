import type { Lang } from '../i18n';

export const pageLang = (): Lang => (document.documentElement.lang === 'de' ? 'de' : 'en');
