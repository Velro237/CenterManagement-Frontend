import { strToU8, zipSync } from 'fflate';

import { autoMap, buildRows, FIELDS, type ImportKind, importErrorKey, normaliseDate, normaliseRole, parseSchedule, templateCsv } from '@/api/importData';
import i18n from '@/i18n';
import { colIndex, excelSerialToIso, parseCsv, readTable, readXlsx } from '@/lib/sheet';

jest.mock('@/lib/supabase', () => ({ supabase: { rpc: jest.fn() } }));

describe('CSV reader', () => {
  it('detects ; separators, quotes, BOM and CRLF, drops empty lines', () => {
    const t = parseCsv('\ufeffNom;Téléphone;Note\r\n"Mbarga ""Junior""";690 00 00 01;"a;b"\r\n\r\nNgo;;x\r\n');
    expect(t.headers).toEqual(['Nom', 'Téléphone', 'Note']);
    expect(t.rows).toEqual([
      ['Mbarga "Junior"', '690 00 00 01', 'a;b'],
      ['Ngo', '', 'x'],
    ]);
  });
  it('reads Windows-1252 files', () => {
    const bytes = new Uint8Array([...Buffer.from('Nom,Ville\n'), ...Buffer.from('Ngo,Yaound'), 0xe9]);
    expect(readTable('x.csv', bytes).rows[0]).toEqual(['Ngo', 'Yaoundé']);
  });
});

describe('XLSX reader', () => {
  const xlsx = () =>
    zipSync({
      'xl/workbook.xml': strToU8('<workbook xmlns:r="r"><sheets><sheet name="Élèves" sheetId="1" r:id="rId1"/></sheets></workbook>'),
      'xl/_rels/workbook.xml.rels': strToU8('<Relationships><Relationship Id="rId1" Type="ws" Target="worksheets/sheet1.xml"/></Relationships>'),
      'xl/sharedStrings.xml': strToU8('<sst><si><t>Nom</t></si><si><t>Naissance</t></si><si><r><t>Ngo </t></r><r><t>Marie &amp; Co</t></r></si></sst>'),
      'xl/styles.xml': strToU8('<styleSheet><cellXfs count="2"><xf numFmtId="0"/><xf numFmtId="14"/></cellXfs></styleSheet>'),
      'xl/worksheets/sheet1.xml': strToU8(
        '<worksheet><sheetData><row r="1"><c r="A1" t="s"><v>0</v></c><c r="B1" t="s"><v>1</v></c><c r="D1" t="inlineStr"><is><t>Solde</t></is></c></row>' +
          '<row r="2"><c r="A2" t="s"><v>2</v></c><c r="B2" s="1"><v>36984</v></c><c r="D2"><v>25000</v></c></row></sheetData></worksheet>',
      ),
    });
  it('reads shared strings, rich text, inline strings, date cells and gaps', () => {
    const t = readXlsx(xlsx());
    expect(t.headers).toEqual(['Nom', 'Naissance', '', 'Solde']);
    expect(t.rows).toEqual([['Ngo Marie & Co', '2001-04-03', '', '25000']]);
    expect(readTable('liste.xlsx', xlsx()).rows.length).toBe(1);
  });
  it('helpers', () => {
    expect([colIndex('A1'), colIndex('Z9'), colIndex('AA10')]).toEqual([0, 25, 26]);
    expect(excelSerialToIso(45658)).toBe('2025-01-01');
  });
});

describe('value normalisation', () => {
  it('dates: day first, ISO, Excel serial; invalid dates rejected', () => {
    expect(normaliseDate('03/04/2001')).toBe('2001-04-03');
    expect(normaliseDate('3.4.01')).toBe('2001-04-03');
    expect(normaliseDate('2001-04-03')).toBe('2001-04-03');
    expect(normaliseDate('36984')).toBe('2001-04-03');
    expect(normaliseDate('31/02/2001')).toBeNull();
    expect(normaliseDate('demain')).toBeNull();
  });
  it('roles in three languages', () => {
    expect(['Enseignant', 'Prof.', 'Lehrkraft', 'teacher', 'Accueil', 'Réception', 'Empfang', 'Front desk', 'Directeur'].map(normaliseRole)).toEqual([
      'teacher', 'teacher', 'teacher', 'teacher', 'front_desk', 'front_desk', 'front_desk', 'front_desk', null,
    ]);
  });
  it('schedules', () => {
    expect(parseSchedule('Lu 08:00-10:00; Me 8h-10h')).toEqual([
      { weekday: 1, start: '08:00', end: '10:00' },
      { weekday: 3, start: '08:00', end: '10:00' },
    ]);
    expect(parseSchedule('Mittwoch 18:00 - 20:30')).toEqual([{ weekday: 3, start: '18:00', end: '20:30' }]);
    expect(parseSchedule('Lu 10:00-08:00')).toBeNull();
    expect(parseSchedule('le matin')).toBeNull();
    expect(parseSchedule('')).toEqual([]);
  });
});

describe('column mapping', () => {
  it.each(['fr', 'en', 'de'] as const)('the %s template maps back to every field', async (lng) => {
    await i18n.changeLanguage(lng);
    for (const kind of ['students', 'staff', 'classes'] as ImportKind[]) {
      const t = parseCsv(templateCsv(kind, (k) => i18n.t(`data.field.${k}`)));
      const map = autoMap(t.headers, kind);
      FIELDS[kind].forEach((f, i) => expect([kind, f.key, map[f.key]]).toEqual([kind, f.key, i]));
      expect(buildRows(t, map, kind)[0].problems).toEqual([]);
    }
  });
  it('maps typical real headers and flags problems per row', () => {
    const t = parseCsv('N°;NOM ET PRÉNOM;Tél.;Né le;Reste à payer\n1;Ngo Marie;690000001;03/04/2001;25 000\n2;;690000002;99/99/2001;\n');
    const map = autoMap(t.headers, 'students');
    expect(map).toMatchObject({ student_number: 0, full_name: 1, phone: 2, date_of_birth: 3, balance: 4 });
    const rows = buildRows(t, map, 'students');
    expect(rows[0]).toEqual({ line: 2, problems: [], data: { student_number: '1', full_name: 'Ngo Marie', phone: '690000001', date_of_birth: '2001-04-03', balance: '25000' } });
    expect(rows[1].problems).toEqual(['full_name', 'date_of_birth']);
  });
  it('staff need a phone or an email', () => {
    const t = parseCsv('Nom,Rôle\nKamga,Enseignant\n');
    expect(buildRows(t, autoMap(t.headers, 'staff'), 'staff')[0].problems).toEqual(['phone']);
  });
  it('translates server messages', () => {
    expect(importErrorKey('class not found: Z9')).toEqual({ key: 'data.err.class', value: 'Z9' });
    expect(importErrorKey('level ambiguous: A1 (add a language column)')).toEqual({ key: 'data.err.level_ambiguous', value: 'A1' });
    expect(importErrorKey('something else')).toBeNull();
  });
});
