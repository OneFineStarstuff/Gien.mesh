import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const ROOT = process.cwd();
const REQUIRED_FILES = [
  'GLOSSARY.md',
  'CONSTITUTION.md',
  'compliance/crosswalk.yaml',
  'src/utils/prng.ts',
  'src/utils/complianceMatrixEngine.ts',
  'src/utils/opaBundleDiff.ts',
  'src/utils/crosswalkValidator.ts',
];

const missing = REQUIRED_FILES.filter(rel => !fs.existsSync(path.join(ROOT, rel)));
if (missing.length > 0) {
  console.error(`FAIL [verify-repro]: Missing required trust-backbone artifacts: ${missing.join(', ')}`);
  process.exit(1);
}

// Compute reproducible SHA-256 manifest digest across trust-backbone files
const hash = crypto.createHash('sha256');
for (const rel of REQUIRED_FILES) {
  const bytes = fs.readFileSync(path.join(ROOT, rel));
  hash.update(rel);
  hash.update(bytes);
}
const digest = hash.digest('hex');

console.log(`PASS [verify-repro]: All ${REQUIRED_FILES.length} deterministic trust-backbone artifacts present.`);
console.log(`PASS [verify-repro]: Deterministic SHA-256 digest = sha256:${digest}`);
