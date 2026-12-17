import type { CatalogueItem } from '@/api/learning';

const ICONS: Record<string, string> = { lesson: 'book-open-variant', horen: 'headphones', lesen: 'book-open-page-variant', schreiben: 'pencil', sprechen: 'microphone', grammar: 'puzzle', vocab: 'translate', game: 'gamepad-variant', mixed: 'clipboard-check-outline' };

export function itemIcon(i: Pick<CatalogueItem, 'kind' | 'skill'>) {
  return i.kind === 'lesson' ? ICONS.lesson : (ICONS[i.skill] ?? 'file-document-outline');
}
