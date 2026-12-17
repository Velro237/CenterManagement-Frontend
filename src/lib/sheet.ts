import { strFromU8, unzipSync } from 'fflate';

/** A table read from a CSV or XLSX file: header row + data rows (all cells as text). */
export interface Table {
  headers: string[];
  rows: string[][];
}

/** CSV/TSV with auto-detected separator (, ; or tab), quotes, BOM and CRLF. */
export function parseCsv(text: string): Table {
  const src = text.replace(/^\ufeff/, '');
  const firstLine = src.split(/\r?\n/, 1)[0] ?? '';
  const counts = [',', ';', '\t'].map((d) => [d, firstLine.split(d).length] as const);
  const sep = counts.sort((a, b) => b[1] - a[1])[0][0];
  const out: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quoted) {
      if (c === '"') {
        if (src[i + 1] === '"') {
          cell += '"';
          i++;
        } else quoted = false;
      } else cell += c;
    } else if (c === '"' && cell === '') quoted = true;
    else if (c === sep) {
      row.push(cell);
      cell = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && src[i + 1] === '\n') i++;
      row.push(cell);
      out.push(row);
      row = [];
      cell = '';
    } else cell += c;
  }
  if (cell !== '' || row.length) {
    row.push(cell);
    out.push(row);
  }
  return toTable(out);
}

function toTable(all: string[][]): Table {
  const rows = all.map((r) => r.map((c) => c.trim())).filter((r) => r.some((c) => c !== ''));
  const headers = rows[0] ?? [];
  return { headers, rows: rows.slice(1).map((r) => headers.map((_, i) => r[i] ?? '')) };
}

const decode = (s: string) =>
  s
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&amp;/g, '&');

/** Text of all <t> elements inside a fragment (rich text runs are joined). */
const textOf = (xml: string) => [...xml.matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map((m) => decode(m[1])).join('');

/** "B12" → column index 1. */
export function colIndex(ref: string): number {
  const letters = ref.replace(/\d+$/, '').toUpperCase();
  let n = 0;
  for (const ch of letters) n = n * 26 + (ch.charCodeAt(0) - 64);
  return n - 1;
}

/** Date cells: Excel serial number → ISO date (1900 date system). */
export function excelSerialToIso(serial: number): string {
  const ms = Math.round((serial - 25569) * 86400000);
  return new Date(ms).toISOString().slice(0, 10);
}

/**
 * First worksheet of an XLSX file. Reads shared strings, inline strings, numbers and booleans.
 * Date-formatted numbers are returned as ISO dates when the cell style is a date format.
 */
export function readXlsx(bytes: Uint8Array): Table {
  const files = unzipSync(bytes, { filter: (f) => f.name.startsWith('xl/') });
  const str = (name: string) => (files[name] ? strFromU8(files[name]) : '');
  const shared = [...str('xl/sharedStrings.xml').matchAll(/<si>([\s\S]*?)<\/si>/g)].map((m) => textOf(m[1]));
  // first sheet in workbook order
  const wb = str('xl/workbook.xml');
  const rels = str('xl/_rels/workbook.xml.rels');
  const firstRid = /<sheet\b[^>]*r:id="([^"]+)"/.exec(wb)?.[1];
  const target = firstRid ? new RegExp(`<Relationship\\b[^>]*Id="${firstRid}"[^>]*Target="([^"]+)"`).exec(rels)?.[1] ?? new RegExp(`Target="([^"]+)"[^>]*Id="${firstRid}"`).exec(rels)?.[1] : undefined;
  const sheetPath = target ? (target.startsWith('/') ? target.slice(1) : `xl/${target.replace(/^\.?\//, '')}`) : 'xl/worksheets/sheet1.xml';
  const sheet = str(sheetPath) || str('xl/worksheets/sheet1.xml');
  // date styles: built-in date formats 14–22, 45–47 and custom formats with d/m/y
  const styles = str('xl/styles.xml');
  const custom = new Map([...styles.matchAll(/<numFmt\b[^>]*numFmtId="(\d+)"[^>]*formatCode="([^"]*)"/g)].map((m) => [Number(m[1]), decode(m[2])]));
  const xfs = /<cellXfs[^>]*>([\s\S]*?)<\/cellXfs>/.exec(styles)?.[1] ?? '';
  const dateStyle = [...xfs.matchAll(/<xf\b([^>]*)\/?>/g)].map((m) => {
    const id = Number(/numFmtId="(\d+)"/.exec(m[1])?.[1] ?? 0);
    if ((id >= 14 && id <= 22) || (id >= 45 && id <= 47)) return true;
    const code = custom.get(id);
    return !!code && /[dmy]/i.test(code.replace(/\[[^\]]*\]|"[^"]*"/g, '')) && !/^[#0.,% ]+$/.test(code);
  });
  const grid: string[][] = [];
  for (const rm of sheet.matchAll(/<row\b[^>]*>([\s\S]*?)<\/row>/g)) {
    const cells: string[] = [];
    for (const cm of rm[1].matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const attrs = cm[1];
      const body = cm[2] ?? '';
      const ref = /r="([A-Z]+\d+)"/.exec(attrs)?.[1];
      const t = /t="([^"]+)"/.exec(attrs)?.[1];
      const s = Number(/s="(\d+)"/.exec(attrs)?.[1] ?? 0);
      const v = /<v>([\s\S]*?)<\/v>/.exec(body)?.[1];
      let val = '';
      if (t === 's') val = shared[Number(v)] ?? '';
      else if (t === 'inlineStr') val = textOf(body);
      else if (t === 'b') val = v === '1' ? 'TRUE' : 'FALSE';
      else if (t === 'str' || t === 'e') val = v ? decode(v) : '';
      else if (v !== undefined) val = dateStyle[s] && !isNaN(Number(v)) ? excelSerialToIso(Number(v)) : v;
      const idx = ref ? colIndex(ref) : cells.length;
      while (cells.length < idx) cells.push('');
      cells[idx] = val;
    }
    grid.push(cells);
  }
  return toTable(grid);
}

/** Read a picked file as a table (by extension / content). */
export function readTable(name: string, bytes: Uint8Array): Table {
  const isZip = bytes[0] === 0x50 && bytes[1] === 0x4b;
  if (isZip || /\.xlsx$/i.test(name)) return readXlsx(bytes);
  // CSV: UTF-8 first, Windows-1252 if the bytes are not valid UTF-8 (old Excel exports)
  let text: string;
  try {
    text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    text = Array.from(bytes, (b) => String.fromCharCode(b)).join('');
  }
  return parseCsv(text);
}
