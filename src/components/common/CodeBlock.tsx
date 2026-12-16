import React, { useState } from 'react';
import { Copy, Check } from 'lucide-react';

interface CodeBlockProps {
  code: string;
  language?: string;
  title?: string;
  maxHeight?: string;
}

export const CodeBlock: React.FC<CodeBlockProps> = ({
  code,
  language = 'rego',
  title,
  maxHeight = '280px',
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="bg-gray-950 border border-gray-800 rounded-lg overflow-hidden font-mono text-xs">
      <div className="bg-gray-900/90 px-3.5 py-1.5 border-b border-gray-800 flex items-center justify-between text-gray-400">
        <span className="font-semibold text-[11px] text-gray-300">
          {title || `${language.toUpperCase()} Policy / Spec`}
        </span>
        <button
          onClick={handleCopy}
          className="flex items-center gap-1 text-[10px] text-gray-400 hover:text-white transition-colors px-2 py-0.5 rounded bg-gray-800 border border-gray-700"
        >
          {copied ? <Check size={11} className="text-emerald-400" /> : <Copy size={11} />}
          <span>{copied ? 'Copied' : 'Copy'}</span>
        </button>
      </div>
      <div className="p-3.5 overflow-x-auto overflow-y-auto" style={{ maxHeight }}>
        <pre className="text-emerald-400/90 leading-relaxed font-mono">
          <code>{code}</code>
        </pre>
      </div>
    </div>
  );
};
