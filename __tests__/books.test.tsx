import { blankQuestion, type EditableQuestion, keyCompleteness } from '@/api/assignments';
import { blocksToText, bookAssignmentTitle, pagePlainText, parseImport, textToBlocks } from '@/api/books';
import i18n from '@/i18n';

jest.mock('@/lib/supabase', () => ({ supabase: { rpc: jest.fn() } }));

const q = (over: Partial<EditableQuestion>): EditableQuestion => ({ ...blankQuestion(1), ...over });

describe('book page text format', () => {
  const src = '# Lektion 1\n\nAnna: Hallo!\nBen: Guten Tag.\n\nder Tisch = la table = the table\ndie Lampe = la lampe\n\nEin ganz normaler\nAbsatz.';

  it('parses headings, dialogues, vocab and text', () => {
    expect(textToBlocks(src)).toEqual([
      { type: 'heading', text: 'Lektion 1' },
      { type: 'dialogue', lines: [{ speaker: 'Anna', text: 'Hallo!' }, { speaker: 'Ben', text: 'Guten Tag.' }] },
      { type: 'vocab', items: [{ de: 'der Tisch', fr: 'la table', en: 'the table' }, { de: 'die Lampe', fr: 'la lampe' }] },
      { type: 'text', text: 'Ein ganz normaler\nAbsatz.' },
    ]);
  });

  it('round-trips through blocksToText', () => {
    expect(textToBlocks(blocksToText(textToBlocks(src)))).toEqual(textToBlocks(src));
    expect(blocksToText(undefined)).toBe('');
  });

  it('builds plain text for the AI source', () => {
    const plain = pagePlainText(textToBlocks(src));
    expect(plain).toContain('Lektion 1');
    expect(plain).toContain('Hallo!');
    expect(plain).toContain('der Tisch');
  });
});

describe('book import', () => {
  it('rejects invalid input', () => {
    expect(parseImport('{')).toEqual({ ok: false, error: 'json' });
    expect(parseImport('{"x":1}')).toEqual({ ok: false, error: 'pages' });
    expect(parseImport('{"pages":[{"page_no":0}]}')).toEqual({ ok: false, error: 'page_no' });
  });

  it('counts pages and exercises', () => {
    const r = parseImport(JSON.stringify({ pages: [{ page_no: 10, exercises: [{ exercise_no: '1' }, { exercise_no: '2' }] }, { page_no: 11 }] }));
    expect(r).toMatchObject({ ok: true, pages: 2, exercises: 2 });
  });
});

describe('answer key completeness', () => {
  it('distinguishes complete, none and partial (open text questions ignored)', () => {
    const solved = q({ type: 'mcq', options: ['a', 'b'], correct: [0] });
    const open = q({ type: 'mcq', options: ['a', 'b'], correct: [] });
    const text = q({ type: 'text' });
    expect(keyCompleteness([solved, text])).toBe('complete');
    expect(keyCompleteness([open, text])).toBe('none');
    expect(keyCompleteness([solved, open])).toBe('partial');
    expect(keyCompleteness([q({ type: 'gap', accepted: ' , ' })])).toBe('none');
    expect(keyCompleteness([q({ type: 'gap', accepted: 'bin, ist' })])).toBe('complete');
  });
});

describe('book assignment title', () => {
  it('names book, page and exercises', async () => {
    await i18n.changeLanguage('de');
    const t = i18n.t.bind(i18n);
    expect(bookAssignmentTitle('Willkommen A1', 10, [], t)).toBe('Willkommen A1 S. 10');
    expect(bookAssignmentTitle('Willkommen A1', 10, ['1'], t)).toBe('Willkommen A1 S. 10 Üb. 1');
    expect(bookAssignmentTitle('Willkommen A1', 10, ['1', null, '2'], t)).toBe('Willkommen A1 S. 10 Üb. 1, 2');
  });
});
