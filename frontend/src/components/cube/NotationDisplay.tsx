import React from 'react';
import { Copy, Check } from 'lucide-react';
import { tokenizeForDisplay } from '../../lib/notation';

interface NotationDisplayProps {
  notation: string;
  moveCount?: number;
  rotationCount?: number;
  size?: 'sm' | 'md' | 'lg';
  showCopy?: boolean;
  showCounts?: boolean;
}

const TOKEN_CLASSES: Record<string, string> = {
  face: 'text-slate-900 dark:text-slate-100',
  wide: 'text-indigo-600 dark:text-indigo-400',
  slice: 'text-emerald-600 dark:text-emerald-400',
  rotation: 'text-amber-600 dark:text-amber-400',
  paren: 'text-slate-400 dark:text-slate-500',
};

export const NotationDisplay: React.FC<NotationDisplayProps> = ({
  notation,
  moveCount,
  rotationCount,
  size = 'md',
  showCopy = true,
  showCounts = true,
}) => {
  const [copied, setCopied] = React.useState(false);
  const tokens = React.useMemo(() => tokenizeForDisplay(notation), [notation]);

  const handleCopy = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(notation);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback
    }
  };

  const textSize =
    size === 'lg' ? 'text-lg sm:text-xl' : size === 'sm' ? 'text-xs sm:text-sm' : 'text-sm sm:text-base';

  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div
        className={`font-mono font-semibold tracking-tight leading-relaxed flex flex-wrap items-center gap-x-1.5 gap-y-0.5 ${textSize}`}
      >
        {tokens.map((t, idx) => (
          <span key={idx} className={TOKEN_CLASSES[t.type]}>
            {t.raw}
          </span>
        ))}
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {showCounts && moveCount !== undefined && (
          <span className="inline-flex items-center rounded-md bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-xs font-medium text-slate-600 dark:text-slate-300">
            {moveCount} {moveCount === 1 ? 'move' : 'moves'}
          </span>
        )}
        {showCounts && rotationCount !== undefined && rotationCount > 0 && (
          <span className="inline-flex items-center rounded-md bg-amber-50 dark:bg-amber-950/60 px-2 py-0.5 text-xs font-medium text-amber-700 dark:text-amber-300">
            {rotationCount} rot
          </span>
        )}
        {showCopy && (
          <button
            type="button"
            onClick={handleCopy}
            title="Copy algorithm"
            aria-label="Copy algorithm"
            className="inline-flex items-center gap-1 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-500" />
                <span className="text-emerald-600 dark:text-emerald-400">Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                <span>Copy</span>
              </>
            )}
          </button>
        )}
      </div>
    </div>
  );
};
