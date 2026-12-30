const MOVE_REGEX = /^(?:[RLUDFB]w?|[rludfb]|[MES]|[xyz])(?:2'?|')?$/;
const ROTATION_REGEX = /^[xyz](?:2'?|')?$/;

export interface NotationAnalysis {
  valid: boolean;
  error?: string;
  moveCount: number;
  rotationCount: number;
  tokens: string[];
}

/**
 * Validates standard Rubik's Cube notation and counts moves and cube rotations.
 * Preserves the original notation string without simplifying or reordering moves.
 */
export function validateAndAnalyzeNotation(rawNotation: string): NotationAnalysis {
  const trimmed = rawNotation.trim();
  if (!trimmed) {
    return {
      valid: false,
      error: 'Algorithm notation cannot be empty.',
      moveCount: 0,
      rotationCount: 0,
      tokens: [],
    };
  }

  // Check balanced parentheses if grouping is used
  let depth = 0;
  for (const ch of trimmed) {
    if (ch === '(') depth++;
    if (ch === ')') depth--;
    if (depth < 0) {
      return {
        valid: false,
        error: 'Unmatched closing parenthesis in notation.',
        moveCount: 0,
        rotationCount: 0,
        tokens: [],
      };
    }
  }
  if (depth !== 0) {
    return {
      valid: false,
      error: 'Unclosed parenthesis in notation.',
      moveCount: 0,
      rotationCount: 0,
      tokens: [],
    };
  }

  // Normalize curly apostrophe if pasted from rich text, only for token checking
  const cleaned = trimmed.replace(/[()]/g, ' ').replace(/’/g, "'").trim();
  const rawTokens = cleaned.split(/\s+/).filter(Boolean);

  if (rawTokens.length === 0) {
    return {
      valid: false,
      error: 'No valid moves found in notation.',
      moveCount: 0,
      rotationCount: 0,
      tokens: [],
    };
  }

  let moveCount = 0;
  let rotationCount = 0;

  for (const token of rawTokens) {
    if (!MOVE_REGEX.test(token)) {
      return {
        valid: false,
        error: `Invalid move token "${token}". Supported: R L U D F B, wide (Rw/r), slices (M E S), rotations (x y z), with optional ', 2, 2'.`,
        moveCount: 0,
        rotationCount: 0,
        tokens: [],
      };
    }
    if (ROTATION_REGEX.test(token)) {
      rotationCount++;
    } else {
      moveCount++;
    }
  }

  return {
    valid: true,
    moveCount,
    rotationCount,
    tokens: rawTokens,
  };
}
