import React from 'react';

type FaceColor = 'Y' | 'W' | 'G' | 'B' | 'R' | 'O';
interface CubeState {
  U: FaceColor[];
  D: FaceColor[];
  F: FaceColor[];
  B: FaceColor[];
  R: FaceColor[];
  L: FaceColor[];
}

const COLOR_HEX: Record<FaceColor, string> = {
  Y: '#FACC15', // Yellow
  W: '#F8FAFC', // White
  G: '#22C55E', // Green
  B: '#3B82F6', // Blue
  R: '#EF4444', // Red
  O: '#F97316', // Orange
};

const NEUTRAL_DARK = '#334155';

interface CubeDiagramProps {
  categorySlug: string;
  cubeState: string | null;
  imageUrl?: string | null;
  caseName: string;
  size?: number;
}

function parseCubeState(raw: string | null): CubeState | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as CubeState;
    if (parsed && Array.isArray(parsed.U) && parsed.U.length === 9) {
      return parsed;
    }
  } catch {
    // ignore invalid JSON
  }
  return null;
}

function rotateUOnce(s: CubeState): CubeState {
  const u = s.U;
  return {
    ...s,
    U: [u[6], u[3], u[0], u[7], u[4], u[1], u[8], u[5], u[2]],
    F: [s.R[0], s.R[1], s.R[2], ...s.F.slice(3)],
    L: [s.F[0], s.F[1], s.F[2], ...s.L.slice(3)],
    B: [s.L[0], s.L[1], s.L[2], ...s.B.slice(3)],
    R: [s.B[0], s.B[1], s.B[2], ...s.R.slice(3)],
  };
}

/**
 * Top-down 2D Last Layer diagram (for OLL and PLL).
 * Shows the 3x3 U-face and 12 adjacent side stickers.
 */
const TopLayerSVG: React.FC<{ state: CubeState; mode: 'oll' | 'pll'; size: number }> = ({
  state,
  mode,
  size,
}) => {
  const stickerColor = (c: FaceColor, isTopOrSide: 'u' | 'side') => {
    if (mode === 'oll') {
      return c === 'Y' ? COLOR_HEX.Y : isTopOrSide === 'u' ? NEUTRAL_DARK : '#475569';
    }
    return COLOR_HEX[c];
  };

  // Layout in 120x120 coordinate space
  // Side strips: 8px thick, U stickers: 26x26 with 2px gap
  const uStart = 18;
  const cell = 26;
  const gap = 2;
  const sideThick = 9;

  // For PLL, align the U-layer AUF to the canonical orientation (maximizing fixed pieces,
  // and preferring 3-corner + 3-edge cycles for G-perms) and compute arrows using actual center colors.
  const { displayState, pllArrows } = React.useMemo(() => {
    if (mode !== 'pll') {
      return { displayState: state, pllArrows: [] };
    }

    const posCenter = (row: number, col: number): [number, number] => [
      uStart + col * (cell + gap) + cell / 2,
      uStart + row * (cell + gap) + cell / 2,
    ];

    const cornerCoords: Record<string, [number, number]> = {
      UBL: posCenter(0, 0),
      UBR: posCenter(0, 2),
      UFR: posCenter(2, 2),
      UFL: posCenter(2, 0),
    };
    const edgeCoords: Record<string, [number, number]> = {
      UB: posCenter(0, 1),
      UR: posCenter(1, 2),
      UF: posCenter(2, 1),
      UL: posCenter(1, 0),
    };

    const analyze = (s: CubeState) => {
      const f = s.F[4];
      const r = s.R[4];
      const b = s.B[4];
      const l = s.L[4];

      const cornerTargetByStickers: Record<string, string> = {
        [`${l}${b}`]: 'UBL',
        [`${b}${r}`]: 'UBR',
        [`${r}${f}`]: 'UFR',
        [`${f}${l}`]: 'UFL',
      };
      const curCorners: Array<{ at: string; to: string }> = [
        { at: 'UBL', to: cornerTargetByStickers[`${s.L[0]}${s.B[2]}`] || 'UBL' },
        { at: 'UBR', to: cornerTargetByStickers[`${s.B[0]}${s.R[2]}`] || 'UBR' },
        { at: 'UFR', to: cornerTargetByStickers[`${s.R[0]}${s.F[2]}`] || 'UFR' },
        { at: 'UFL', to: cornerTargetByStickers[`${s.F[0]}${s.L[2]}`] || 'UFL' },
      ];

      const edgeTargetByColor: Record<string, string> = {
        [b]: 'UB',
        [r]: 'UR',
        [f]: 'UF',
        [l]: 'UL',
      };
      const curEdges: Array<{ at: string; to: string }> = [
        { at: 'UB', to: edgeTargetByColor[s.B[1]] || 'UB' },
        { at: 'UR', to: edgeTargetByColor[s.R[1]] || 'UR' },
        { at: 'UF', to: edgeTargetByColor[s.F[1]] || 'UF' },
        { at: 'UL', to: edgeTargetByColor[s.L[1]] || 'UL' },
      ];

      const movingC = curCorners.filter((x) => x.at !== x.to);
      const movingE = curEdges.filter((x) => x.at !== x.to);
      const fixedCount = 8 - movingC.length - movingE.length;
      const isG3x3 = movingC.length === 3 && movingE.length === 3 ? 1 : 0;
      return { curCorners, curEdges, score: fixedCount * 10 + isG3x3 };
    };

    let bestState = state;
    let bestAnalysis = analyze(state);
    let cand = state;
    for (let k = 1; k < 4; k++) {
      cand = rotateUOnce(cand);
      const res = analyze(cand);
      if (res.score > bestAnalysis.score) {
        bestAnalysis = res;
        bestState = cand;
      }
    }

    const arrows: Array<{
      key: string;
      x1: number;
      y1: number;
      x2: number;
      y2: number;
      bidirectional: boolean;
      kind: 'corner' | 'edge';
    }> = [];

    const buildArrows = (
      items: Array<{ at: string; to: string }>,
      coords: Record<string, [number, number]>,
      kind: 'corner' | 'edge'
    ) => {
      const destOf = new Map<string, string>();
      for (const item of items) {
        if (item.at !== item.to && coords[item.to]) {
          destOf.set(item.at, item.to);
        }
      }
      const handled = new Set<string>();
      for (const [from, to] of destOf.entries()) {
        if (handled.has(from)) continue;
        const p1 = coords[from];
        const p2 = coords[to];
        const isSwap = destOf.get(to) === from;
        if (isSwap) {
          handled.add(from);
          handled.add(to);
        }
        const dx = p2[0] - p1[0];
        const dy = p2[1] - p1[1];
        const len = Math.hypot(dx, dy) || 1;
        const trimStart = isSwap ? 7 : 5;
        const trimEnd = 7;
        arrows.push({
          key: `${kind}-${from}-${to}`,
          x1: p1[0] + (dx / len) * trimStart,
          y1: p1[1] + (dy / len) * trimStart,
          x2: p2[0] - (dx / len) * trimEnd,
          y2: p2[1] - (dy / len) * trimEnd,
          bidirectional: isSwap,
          kind,
        });
      }
    };

    buildArrows(bestAnalysis.curCorners, cornerCoords, 'corner');
    buildArrows(bestAnalysis.curEdges, edgeCoords, 'edge');
    return { displayState: bestState, pllArrows: arrows };
  }, [mode, state]);

  // Side sticker mappings (matching cubeSimulator.ts)
  const topSide = [displayState.B[2], displayState.B[1], displayState.B[0]];
  const bottomSide = [displayState.F[0], displayState.F[1], displayState.F[2]];
  const leftSide = [displayState.L[0], displayState.L[1], displayState.L[2]];
  const rightSide = [displayState.R[2], displayState.R[1], displayState.R[0]];

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 118 118"
      className="select-none shrink-0"
      role="img"
      aria-label={`${mode.toUpperCase()} cube diagram`}
    >
      {mode === 'pll' && (
        <defs>
          <marker
            id="pll-arrow-end"
            viewBox="0 0 10 10"
            refX="7.5"
            refY="5"
            markerWidth="5"
            markerHeight="5"
            orient="auto-start-reverse"
          >
            <path d="M 0 1.2 L 9 5 L 0 8.8 z" fill="#0F172A" />
          </marker>
          <marker
            id="pll-arrow-start"
            viewBox="0 0 10 10"
            refX="7.5"
            refY="5"
            markerWidth="5"
            markerHeight="5"
            orient="auto-start-reverse"
          >
            <path d="M 0 1.2 L 9 5 L 0 8.8 z" fill="#0F172A" />
          </marker>
        </defs>
      )}
      {/* Top (B) side stickers */}
      {topSide.map((c, col) => (
        <rect
          key={`b-${col}`}
          x={uStart + col * (cell + gap)}
          y={uStart - sideThick - 3}
          width={cell}
          height={sideThick}
          rx={2}
          fill={stickerColor(c, 'side')}
          stroke="#0F172A"
          strokeWidth={1.2}
        />
      ))}

      {/* Bottom (F) side stickers */}
      {bottomSide.map((c, col) => (
        <rect
          key={`f-${col}`}
          x={uStart + col * (cell + gap)}
          y={uStart + 3 * cell + 2 * gap + 3}
          width={cell}
          height={sideThick}
          rx={2}
          fill={stickerColor(c, 'side')}
          stroke="#0F172A"
          strokeWidth={1.2}
        />
      ))}

      {/* Left (L) side stickers */}
      {leftSide.map((c, row) => (
        <rect
          key={`l-${row}`}
          x={uStart - sideThick - 3}
          y={uStart + row * (cell + gap)}
          width={sideThick}
          height={cell}
          rx={2}
          fill={stickerColor(c, 'side')}
          stroke="#0F172A"
          strokeWidth={1.2}
        />
      ))}

      {/* Right (R) side stickers */}
      {rightSide.map((c, row) => (
        <rect
          key={`r-${row}`}
          x={uStart + 3 * cell + 2 * gap + 3}
          y={uStart + row * (cell + gap)}
          width={sideThick}
          height={cell}
          rx={2}
          fill={stickerColor(c, 'side')}
          stroke="#0F172A"
          strokeWidth={1.2}
        />
      ))}

      {/* 3x3 U Face */}
      {displayState.U.map((c, idx) => {
        const row = Math.floor(idx / 3);
        const col = idx % 3;
        return (
          <rect
            key={`u-${idx}`}
            x={uStart + col * (cell + gap)}
            y={uStart + row * (cell + gap)}
            width={cell}
            height={cell}
            rx={3}
            fill={stickerColor(c, 'u')}
            stroke="#0F172A"
            strokeWidth={1.5}
          />
        );
      })}

      {/* PLL Permutation Arrows */}
      {pllArrows.map((a) => (
        <g key={a.key}>
          {/* Subtle white halo for contrast over yellow stickers */}
          <line
            x1={a.x1}
            y1={a.y1}
            x2={a.x2}
            y2={a.y2}
            stroke="#FFFFFF"
            strokeOpacity={0.75}
            strokeWidth={3.6}
            strokeLinecap="round"
          />
          <line
            x1={a.x1}
            y1={a.y1}
            x2={a.x2}
            y2={a.y2}
            stroke="#0F172A"
            strokeWidth={2}
            strokeLinecap="round"
            markerEnd="url(#pll-arrow-end)"
            markerStart={a.bidirectional ? 'url(#pll-arrow-start)' : undefined}
          />
        </g>
      ))}
    </svg>
  );
};

/**
 * Isometric 3D Cube Diagram (for F2L and general cases).
 * Renders U (top), F (front-left), and R (front-right) faces.
 */
const IsometricCubeSVG: React.FC<{ state: CubeState; size: number }> = ({ state, size }) => {
  // Projection basis vectors from center-top vertex (cx, cy) of the cube
  // Let origin O = (60, 56) be the UFR-center shared corner where U, F, R meet!
  const ox = 60;
  const oy = 56;
  const dx = 14; // horizontal step per unit
  const dy = 8; // vertical isometric step per unit
  const h = 15; // vertical height per unit

  // Helper to build a polygon string from 4 2D points
  const poly = (pts: Array<[number, number]>) =>
    pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');

  // U face: u in [0..3] (F->B, i.e. row 2..0), v in [0..3] (R->L, i.e. col 2..0)
  // Actually let's parameterize cleanly:
  // row r (0=Back, 2=Front), col c (0=Left, 2=Right)
  // Corner (r, c) where r in [0..3] (0=Back, 3=Front), c in [0..3] (0=Left, 3=Right):
  // Relative to O (r=3, c=3):
  // Moving Back (r decreases) -> (+dx, -dy)
  // Moving Left (c decreases) -> (-dx, -dy)
  const uPoint = (r: number, c: number): [number, number] => {
    const db = 3 - r;
    const dl = 3 - c;
    return [ox + (db - dl) * dx, oy - (db + dl) * dy];
  };

  // F face: row r (0=Top, 3=Bottom), col c (0=Left, 3=Right)
  // Relative to O (r=0, c=3):
  // Moving Left (c decreases) -> (-dx, -dy)
  // Moving Down (r increases) -> (0, +h)
  const fPoint = (r: number, c: number): [number, number] => {
    const dl = 3 - c;
    return [ox - dl * dx, oy - dl * dy + r * h];
  };

  // R face: row r (0=Top, 3=Bottom), col c (0=Front, 3=Back)
  // Relative to O (r=0, c=0):
  // Moving Back (c increases) -> (+dx, -dy)
  // Moving Down (r increases) -> (0, +h)
  const rPoint = (r: number, c: number): [number, number] => {
    return [ox + c * dx, oy - c * dy + r * h];
  };

  const stickers: React.ReactNode[] = [];

  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      const idx = r * 3 + c;
      // U sticker
      stickers.push(
        <polygon
          key={`iso-u-${idx}`}
          points={poly([uPoint(r, c), uPoint(r, c + 1), uPoint(r + 1, c + 1), uPoint(r + 1, c)])}
          fill={COLOR_HEX[state.U[idx]]}
          stroke="#0F172A"
          strokeWidth={1.4}
          strokeLinejoin="round"
        />
      );
      // F sticker
      stickers.push(
        <polygon
          key={`iso-f-${idx}`}
          points={poly([fPoint(r, c), fPoint(r, c + 1), fPoint(r + 1, c + 1), fPoint(r + 1, c)])}
          fill={COLOR_HEX[state.F[idx]]}
          stroke="#0F172A"
          strokeWidth={1.4}
          strokeLinejoin="round"
        />
      );
      // R sticker
      stickers.push(
        <polygon
          key={`iso-r-${idx}`}
          points={poly([rPoint(r, c), rPoint(r, c + 1), rPoint(r + 1, c + 1), rPoint(r + 1, c)])}
          fill={COLOR_HEX[state.R[idx]]}
          stroke="#0F172A"
          strokeWidth={1.4}
          strokeLinejoin="round"
        />
      );
    }
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 112"
      className="select-none shrink-0"
      role="img"
      aria-label="3D Isometric Rubik's Cube diagram"
    >
      {stickers}
    </svg>
  );
};

export const CubeDiagram: React.FC<CubeDiagramProps> = ({
  categorySlug,
  cubeState,
  imageUrl,
  caseName,
  size = 112,
}) => {
  if (imageUrl) {
    return (
      <img
        src={imageUrl}
        alt={caseName}
        style={{ width: size, height: size }}
        className="object-contain rounded-lg bg-slate-100 dark:bg-slate-800/60 p-1 shrink-0"
      />
    );
  }

  const parsed = parseCubeState(cubeState);
  if (!parsed) {
    return (
      <div
        style={{ width: size, height: size }}
        className="rounded-lg border border-dashed border-slate-300 dark:border-slate-700 flex items-center justify-center text-xs text-slate-400 shrink-0"
      >
        No diagram
      </div>
    );
  }

  if (categorySlug === 'oll') {
    return <TopLayerSVG state={parsed} mode="oll" size={size} />;
  }
  if (categorySlug === 'pll') {
    return <TopLayerSVG state={parsed} mode="pll" size={size} />;
  }
  return <IsometricCubeSVG state={parsed} size={size} />;
};
