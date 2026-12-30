export interface MoveToken {
  raw: string;
  type: 'face' | 'wide' | 'slice' | 'rotation' | 'paren';
}

const ROTATION_REGEX = /^[xyz](?:2'?|')?$/;
const SLICE_REGEX = /^[MES](?:2'?|')?$/;
const WIDE_REGEX = /^(?:[RLUDFB]w|[rludfb])(?:2'?|')?$/;

export function tokenizeForDisplay(notation: string): MoveToken[] {
  const tokens: MoveToken[] = [];
  // Split preserving parentheses and move groups
  const parts = notation.trim().split(/(\(|\)|\s+)/).filter((p) => p && !/^\s+$/.test(p));

  for (const part of parts) {
    if (part === '(' || part === ')') {
      tokens.push({ raw: part, type: 'paren' });
    } else if (ROTATION_REGEX.test(part)) {
      tokens.push({ raw: part, type: 'rotation' });
    } else if (SLICE_REGEX.test(part)) {
      tokens.push({ raw: part, type: 'slice' });
    } else if (WIDE_REGEX.test(part)) {
      tokens.push({ raw: part, type: 'wide' });
    } else {
      tokens.push({ raw: part, type: 'face' });
    }
  }
  return tokens;
}
