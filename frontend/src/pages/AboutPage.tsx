import React from 'react';

export const AboutPage: React.FC = () => {
  return (
    <div className="max-w-3xl space-y-8">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
          About CubeLib &amp; Standard Notation
        </h1>
        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 mt-2 leading-relaxed">
          CubeLib is a database-driven CFOP speedcubing algorithm library. Every algorithm is stored with exact
          move-order preservation, automatic move and rotation counts, and mathematically verified cube diagrams.
        </p>
      </div>

      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">Standard Rubik&apos;s Cube Notation</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div className="space-y-1.5">
            <h3 className="font-semibold text-slate-900 dark:text-slate-100">Outer Face Moves</h3>
            <p className="text-slate-600 dark:text-slate-400">
              <code className="font-mono font-bold">R, L, U, D, F, B</code> — 90° clockwise turn of Right, Left, Up,
              Down, Front, or Back face.
            </p>
          </div>
          <div className="space-y-1.5">
            <h3 className="font-semibold text-slate-900 dark:text-slate-100">Modifiers</h3>
            <p className="text-slate-600 dark:text-slate-400">
              <code className="font-mono font-bold">&apos;</code> (prime) = 90° counter-clockwise.{' '}
              <code className="font-mono font-bold">2</code> = 180° double turn.
            </p>
          </div>
          <div className="space-y-1.5">
            <h3 className="font-semibold text-indigo-600 dark:text-indigo-400">Wide Moves</h3>
            <p className="text-slate-600 dark:text-slate-400">
              <code className="font-mono font-bold">Rw, Lw, Uw, Dw, Fw, Bw</code> (or lowercase{' '}
              <code className="font-mono">r, l, u, d, f, b</code>) turn two layers together.
            </p>
          </div>
          <div className="space-y-1.5">
            <h3 className="font-semibold text-emerald-600 dark:text-emerald-400">Slice Moves &amp; Rotations</h3>
            <p className="text-slate-600 dark:text-slate-400">
              <code className="font-mono font-bold">M, E, S</code> turn middle slices.{' '}
              <code className="font-mono font-bold text-amber-600 dark:text-amber-400">x, y, z</code> rotate the entire
              cube.
            </p>
          </div>
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-3">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">Color Scheme Convention</h2>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Diagrams use standard Western color orientation with <strong>Yellow</strong> on top (U),{' '}
          <strong>White</strong> on bottom (D), <strong>Green</strong> in front (F), <strong>Blue</strong> in back
          (B), <strong>Red</strong> on right (R), and <strong>Orange</strong> on left (L).
        </p>
      </section>
    </div>
  );
};
