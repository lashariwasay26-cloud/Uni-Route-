import React from 'react';
import { formatMathText } from '../../utils/mathFormatter';

export const SatMathText: React.FC<{ text?: string | null; className?: string }> = ({ text, className = '' }) => {
  if (!text) return null;
  return <span className={className}>{formatMathText(text)}</span>;
};

export const SatTableFigure: React.FC<{
  table: {
    title?: string;
    headers?: string[];
    rows: (string | number)[][];
    note?: string;
  };
}> = ({ table }) => {
  if (!table || !Array.isArray(table.rows) || table.rows.length === 0) return null;
  return (
    <div className="my-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/70 overflow-hidden">
      {table.title && (
        <div className="px-3.5 py-2 border-b border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-900 dark:text-slate-100">
          {formatMathText(table.title)}
        </div>
      )}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs font-mono-num">
          {table.headers && table.headers.length > 0 && (
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-100/80 dark:bg-slate-800/70">
                {table.headers.map((h, i) => (
                  <th key={i} className="px-3 py-2 font-bold text-slate-700 dark:text-slate-200">
                    {formatMathText(String(h))}
                  </th>
                ))}
              </tr>
            </thead>
          )}
          <tbody className="divide-y divide-slate-200/80 dark:divide-slate-800">
            {table.rows.map((row, rIdx) => (
              <tr key={rIdx} className="hover:bg-slate-100/50 dark:hover:bg-slate-800/40">
                {row.map((cell, cIdx) => (
                  <td key={cIdx} className="px-3 py-2 text-slate-700 dark:text-slate-300">
                    {formatMathText(String(cell))}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {table.note && (
        <div className="px-3.5 py-2 border-t border-slate-200 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400">
          {formatMathText(table.note)}
        </div>
      )}
    </div>
  );
};
