import { readFileSync } from 'node:fs';
import { brotliDecompressSync } from 'node:zlib';
import type {} from 'vite';

export interface FontFileFacts {
  readonly signature: string;
  readonly axes: readonly string[];
  readonly characters: ReadonlySet<number>;
}

interface TableEntry { readonly tag: string; readonly length: number; }

const HEADER_LENGTH = 48;
const KNOWN_TAGS = (
  'cmap head hhea hmtx maxp name OS/2 post cvt_ fpgm glyf loca prep CFF_ VORG EBDT EBLC gasp hdmx kern ' +
  'LTSH PCLT VDMX vhea vmtx BASE GDEF GPOS GSUB EBSC JSTF MATH CBDT CBLC COLR CPAL SVG_ sbix acnt avar ' +
  'bdat bloc bsln cvar fdsc feat fmtx fvar gvar hsty just lcar mort morx opbd prop trak Zapf Silf Glat ' +
  'Gloc Feat Sill'
).split(' ');

function readBase128(view: DataView, start: number): { readonly value: number; readonly next: number } {
  let value = 0;
  let offset = start;
  let byte = 0;
  do {
    byte = view.getUint8(offset++);
    value = value * 128 + (byte & 0x7f);
  } while (byte & 0x80);
  return { value, next: offset };
}

function tagAt(view: DataView, offset: number): string {
  return String.fromCharCode(...[0, 1, 2, 3].map(step => view.getUint8(offset + step)));
}

function readDirectory(view: DataView): { readonly entries: readonly TableEntry[]; readonly end: number } {
  const entries: TableEntry[] = [];
  let offset = HEADER_LENGTH;
  for (let table = 0; table < view.getUint16(12); table++) {
    const flags = view.getUint8(offset++);
    const known = flags & 0x3f;
    const tag = known === 63 ? tagAt(view, offset) : KNOWN_TAGS[known];
    offset += known === 63 ? 4 : 0;
    let length = readBase128(view, offset);
    const version = flags >> 6;
    const transformed = tag === 'glyf' || tag === 'loca' ? version !== 3 : version !== 0;
    if (transformed) length = readBase128(view, length.next);
    offset = length.next;
    entries.push({ tag, length: length.value });
  }
  return { entries, end: offset };
}

function readTables(bytes: Uint8Array): ReadonlyMap<string, DataView> {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const { entries, end } = readDirectory(view);
  const data = brotliDecompressSync(bytes.subarray(end, end + view.getUint32(20)));
  const tables = new Map<string, DataView>();
  let offset = 0;
  for (const { tag, length } of entries) {
    tables.set(tag, new DataView(data.buffer, data.byteOffset + offset, length));
    offset += length;
  }
  return tables;
}

function readSegmented(cmap: DataView, start: number, characters: Set<number>): void {
  const doubled = cmap.getUint16(start + 6);
  const ends = start + 14;
  const starts = ends + doubled + 2;
  const deltas = starts + doubled;
  const ranges = deltas + doubled;
  for (let step = 0; step < doubled; step += 2) {
    const rangeOffset = cmap.getUint16(ranges + step);
    for (let code = cmap.getUint16(starts + step); code <= cmap.getUint16(ends + step) && code < 0xffff; code++) {
      const glyphAt = ranges + step + rangeOffset + 2 * (code - cmap.getUint16(starts + step));
      const glyph = rangeOffset ? cmap.getUint16(glyphAt) : (code + cmap.getUint16(deltas + step)) & 0xffff;
      if (glyph !== 0) characters.add(code);
    }
  }
}

function readGrouped(cmap: DataView, start: number, characters: Set<number>): void {
  for (let group = 0; group < cmap.getUint32(start + 12); group++) {
    const record = start + 16 + group * 12;
    for (let code = cmap.getUint32(record); code <= cmap.getUint32(record + 4); code++) characters.add(code);
  }
}

function readCharacters(cmap: DataView): ReadonlySet<number> {
  const characters = new Set<number>();
  for (let table = 0; table < cmap.getUint16(2); table++) {
    const start = cmap.getUint32(8 + table * 8);
    if (cmap.getUint16(start) === 4) readSegmented(cmap, start, characters);
    if (cmap.getUint16(start) === 12) readGrouped(cmap, start, characters);
  }
  return characters;
}

function readAxes(fvar: DataView | undefined): readonly string[] {
  if (!fvar) return [];
  const [first, count, size] = [fvar.getUint16(4), fvar.getUint16(8), fvar.getUint16(10)];
  return Array.from({ length: count }, (_, axis) => tagAt(fvar, first + axis * size));
}

export function readFontFile(path: string): FontFileFacts {
  const bytes = new Uint8Array(readFileSync(path));
  const tables = readTables(bytes);
  const cmap = tables.get('cmap');
  if (!cmap) throw new Error(`${path} has no character map`);
  return {
    signature: String.fromCharCode(...bytes.subarray(0, 4)),
    axes: readAxes(tables.get('fvar')),
    characters: readCharacters(cmap)
  };
}
