import fs from 'node:fs';
import path from 'node:path';

const SRC_DIR = path.resolve(process.cwd(), 'src');
const VIOLATIONS = [];

function walk(dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(fullPath);
    } else if (/\.(ts|tsx|js|jsx)$/.test(entry.name)) {
      const content = fs.readFileSync(fullPath, 'utf8');
      const lines = content.split('\n');
      lines.forEach((line, idx) => {
        const trimmed = line.trim();
        if (trimmed.startsWith('//') || trimmed.startsWith('/*') || trimmed.startsWith('*')) {
          return;
        }
        const withoutInlineComment = line.replace(/\/\/.*$/, '');
        if (/\bMath\s*\.\s*random\s*\(/.test(withoutInlineComment) || /\bMath\.random\b/.test(withoutInlineComment)) {
          VIOLATIONS.push({
            file: path.relative(process.cwd(), fullPath),
            line: idx + 1,
            snippet: trimmed,
          });
        }
      });
    }
  }
}

walk(SRC_DIR);

if (VIOLATIONS.length > 0) {
  console.error('FAIL [no-math-random]: Found non-deterministic Math.random usage in src/:');
  for (const v of VIOLATIONS) {
    console.error(`  ${v.file}:${v.line} -> ${v.snippet}`);
  }
  process.exit(1);
}

console.log('PASS [no-math-random]: Zero Math.random occurrences in src/.');
