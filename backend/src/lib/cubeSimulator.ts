export type FaceColor = 'Y' | 'W' | 'G' | 'B' | 'R' | 'O';
export type FaceName = 'U' | 'D' | 'F' | 'B' | 'R' | 'L';

export interface CubeState {
  U: FaceColor[];
  D: FaceColor[];
  F: FaceColor[];
  B: FaceColor[];
  R: FaceColor[];
  L: FaceColor[];
}

export function createSolvedCube(): CubeState {
  return {
    U: Array(9).fill('Y'),
    D: Array(9).fill('W'),
    F: Array(9).fill('G'),
    B: Array(9).fill('B'),
    R: Array(9).fill('R'),
    L: Array(9).fill('O'),
  };
}

export function cloneCube(state: CubeState): CubeState {
  return {
    U: [...state.U],
    D: [...state.D],
    F: [...state.F],
    B: [...state.B],
    R: [...state.R],
    L: [...state.L],
  };
}

function rotateFaceCW(face: FaceColor[]): void {
  const c = [...face];
  face[0] = c[6];
  face[1] = c[3];
  face[2] = c[0];
  face[3] = c[7];
  face[4] = c[4];
  face[5] = c[1];
  face[6] = c[8];
  face[7] = c[5];
  face[8] = c[2];
}

function cycle4(
  s: CubeState,
  a: [FaceName, number[]],
  b: [FaceName, number[]],
  c: [FaceName, number[]],
  d: [FaceName, number[]]
): void {
  // a <- d <- c <- b <- a (so b gets a, c gets b, d gets c, a gets d)
  const temp = a[1].map((idx) => s[a[0]][idx]);
  for (let i = 0; i < 3; i++) s[a[0]][a[1][i]] = s[d[0]][d[1][i]];
  for (let i = 0; i < 3; i++) s[d[0]][d[1][i]] = s[c[0]][c[1][i]];
  for (let i = 0; i < 3; i++) s[c[0]][c[1][i]] = s[b[0]][b[1][i]];
  for (let i = 0; i < 3; i++) s[b[0]][b[1][i]] = temp[i];
}

function applyQuarterTurn(s: CubeState, base: string): void {
  switch (base) {
    case 'U':
      rotateFaceCW(s.U);
      // F <- R <- B <- L <- F (meaning F gets R, L gets F, B gets L, R gets B)
      cycle4(s, ['F', [0, 1, 2]], ['L', [0, 1, 2]], ['B', [0, 1, 2]], ['R', [0, 1, 2]]);
      break;
    case 'D':
      rotateFaceCW(s.D);
      // R <- F <- L <- B <- R
      cycle4(s, ['F', [6, 7, 8]], ['R', [6, 7, 8]], ['B', [6, 7, 8]], ['L', [6, 7, 8]]);
      break;
    case 'R':
      rotateFaceCW(s.R);
      // U <- F <- D <- B <- U
      cycle4(s, ['U', [2, 5, 8]], ['B', [6, 3, 0]], ['D', [2, 5, 8]], ['F', [2, 5, 8]]);
      break;
    case 'L':
      rotateFaceCW(s.L);
      // F <- U <- B <- D <- F
      cycle4(s, ['U', [0, 3, 6]], ['F', [0, 3, 6]], ['D', [0, 3, 6]], ['B', [8, 5, 2]]);
      break;
    case 'F':
      rotateFaceCW(s.F);
      // R <- U <- L <- D <- R
      cycle4(s, ['U', [6, 7, 8]], ['R', [0, 3, 6]], ['D', [2, 1, 0]], ['L', [8, 5, 2]]);
      break;
    case 'B':
      rotateFaceCW(s.B);
      // L <- U <- R <- D <- L
      cycle4(s, ['U', [2, 1, 0]], ['L', [0, 3, 6]], ['D', [6, 7, 8]], ['R', [8, 5, 2]]);
      break;
    case 'M':
      // Same direction as L
      cycle4(s, ['U', [1, 4, 7]], ['F', [1, 4, 7]], ['D', [1, 4, 7]], ['B', [7, 4, 1]]);
      break;
    case 'E':
      // Same direction as D
      cycle4(s, ['F', [3, 4, 5]], ['R', [3, 4, 5]], ['B', [3, 4, 5]], ['L', [3, 4, 5]]);
      break;
    case 'S':
      // Same direction as F
      cycle4(s, ['U', [3, 4, 5]], ['R', [1, 4, 7]], ['D', [5, 4, 3]], ['L', [7, 4, 1]]);
      break;
    case 'Rw':
    case 'r':
      applyQuarterTurn(s, 'R');
      applyQuarterTurn(s, 'M');
      applyQuarterTurn(s, 'M');
      applyQuarterTurn(s, 'M');
      break;
    case 'Lw':
    case 'l':
      applyQuarterTurn(s, 'L');
      applyQuarterTurn(s, 'M');
      break;
    case 'Uw':
    case 'u':
      applyQuarterTurn(s, 'U');
      applyQuarterTurn(s, 'E');
      applyQuarterTurn(s, 'E');
      applyQuarterTurn(s, 'E');
      break;
    case 'Dw':
    case 'd':
      applyQuarterTurn(s, 'D');
      applyQuarterTurn(s, 'E');
      break;
    case 'Fw':
    case 'f':
      applyQuarterTurn(s, 'F');
      applyQuarterTurn(s, 'S');
      break;
    case 'Bw':
    case 'b':
      applyQuarterTurn(s, 'B');
      applyQuarterTurn(s, 'S');
      applyQuarterTurn(s, 'S');
      applyQuarterTurn(s, 'S');
      break;
    case 'x':
      applyQuarterTurn(s, 'Rw');
      applyQuarterTurn(s, 'L');
      applyQuarterTurn(s, 'L');
      applyQuarterTurn(s, 'L');
      break;
    case 'y':
      applyQuarterTurn(s, 'Uw');
      applyQuarterTurn(s, 'D');
      applyQuarterTurn(s, 'D');
      applyQuarterTurn(s, 'D');
      break;
    case 'z':
      applyQuarterTurn(s, 'Fw');
      applyQuarterTurn(s, 'B');
      applyQuarterTurn(s, 'B');
      applyQuarterTurn(s, 'B');
      break;
  }
}

export function applyMove(state: CubeState, move: string): void {
  const clean = move.replace(/’/g, "'").trim();
  if (!clean) return;

  let base = clean;
  let turns = 1;
  if (clean.endsWith("2'") || clean.endsWith('2')) {
    base = clean.replace(/2'?$/, '');
    turns = 2;
  } else if (clean.endsWith("'")) {
    base = clean.slice(0, -1);
    turns = 3;
  }

  for (let i = 0; i < turns; i++) {
    applyQuarterTurn(state, base);
  }
}

export function tokenizeAlgorithm(notation: string): string[] {
  return notation
    .replace(/[()]/g, ' ')
    .replace(/’/g, "'")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

export function invertMove(move: string): string {
  const clean = move.replace(/’/g, "'").trim();
  if (clean.endsWith("2'") || clean.endsWith('2')) {
    return clean.replace(/2'?$/, '2');
  }
  if (clean.endsWith("'")) {
    return clean.slice(0, -1);
  }
  return `${clean}'`;
}

export function invertAlgorithm(notation: string): string[] {
  return tokenizeAlgorithm(notation).reverse().map(invertMove);
}

export function applyAlgorithm(state: CubeState, notation: string): CubeState {
  const next = cloneCube(state);
  for (const token of tokenizeAlgorithm(notation)) {
    applyMove(next, token);
  }
  return next;
}

/**
 * Generates the exact cube state that `notation` solves by applying its inverse to a solved cube.
 * For OLL/PLL/F2L, this guarantees the diagram matches the actual algorithm case.
 */
export function getCaseStateForAlgorithm(notation: string): CubeState {
  const state = createSolvedCube();
  for (const token of invertAlgorithm(notation)) {
    applyMove(state, token);
  }
  return state;
}

export function isSolved(state: CubeState): boolean {
  const faces: FaceName[] = ['U', 'D', 'F', 'B', 'R', 'L'];
  for (const f of faces) {
    const center = state[f][4];
    if (state[f].some((c) => c !== center)) return false;
  }
  return true;
}

export function isF2LSolved(state: CubeState): boolean {
  // D face all same as D center, and bottom two rows (3..8) of F, B, R, L match their centers
  const dCenter = state.D[4];
  if (state.D.some((c) => c !== dCenter)) return false;
  const sides: FaceName[] = ['F', 'B', 'R', 'L'];
  for (const f of sides) {
    const center = state[f][4];
    for (let i = 3; i < 9; i++) {
      if (state[f][i] !== center) return false;
    }
  }
  return true;
}

export function isUOriented(state: CubeState): boolean {
  const uCenter = state.U[4];
  return state.U.every((c) => c === uCenter);
}
