import React from 'react';
import { Link } from 'react-router-dom';

export const Footer: React.FC = () => {
  return (
    <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 mt-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-slate-500 dark:text-slate-400">
        <div>
          <span className="font-semibold text-slate-900 dark:text-slate-100">CubeLib</span> — Database-driven CFOP
          Speedcubing Algorithm Library
        </div>
        <div className="flex items-center gap-5">
          <Link to="/algorithms/f2l" className="hover:text-slate-900 dark:hover:text-white">
            F2L
          </Link>
          <Link to="/algorithms/oll" className="hover:text-slate-900 dark:hover:text-white">
            OLL
          </Link>
          <Link to="/algorithms/pll" className="hover:text-slate-900 dark:hover:text-white">
            PLL
          </Link>
          <Link to="/about" className="hover:text-slate-900 dark:hover:text-white">
            About &amp; Notation
          </Link>
        </div>
      </div>
    </footer>
  );
};
