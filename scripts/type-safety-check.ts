import { readFileSync, readdirSync, statSync } from 'fs';
import { join, extname } from 'path';

interface Violation {
  file: string;
  line: number;
  rule: string;
  message: string;
}

const violations: Violation[] = [];

const FORBIDDEN_PATTERNS: Array<{ pattern: RegExp; rule: string; message: string }> = [
  {
    pattern: /:\s*any\b/,
    rule: 'no-any-type',
    message: 'Explicit "any" type detected',
  },
  {
    pattern: /as\s+any\b/,
    rule: 'no-any-cast',
    message: 'Cast to "any" detected',
  },
  {
    pattern: /<any>/,
    rule: 'no-any-generic',
    message: 'Generic "any" detected',
  },
  {
    pattern: /Record<string,\s*any>/,
    rule: 'no-any-record',
    message: 'Record with "any" value detected',
  },
  {
    pattern: /Object\.assign\(/,
    rule: 'no-object-assign',
    message: 'Object.assign detected - use spread with proper types',
  },
  {
    pattern: /\/\/\s*@ts-ignore/,
    rule: 'no-ts-ignore',
    message: '@ts-ignore detected - fix the type error instead',
  },
  {
    pattern: /\/\/\s*@ts-expect-error/,
    rule: 'no-ts-expect-error',
    message: '@ts-expect-error detected - fix the type error instead',
  },
  {
    pattern: /\/\/\s*@ts-nocheck/,
    rule: 'no-ts-nocheck',
    message: '@ts-nocheck detected - type check your code',
  },
  {
    pattern: /\bFunction\b(?!\s*\()/,
    rule: 'no-function-type',
    message: 'Function type detected - use specific function signature',
  },
  {
    pattern: /\bobject\b(?!\s*\))/,
    rule: 'no-object-type',
    message: 'object type detected - use specific interface or Record',
  },
];

function getAllTsFiles(dir: string): string[] {
  const files: string[] = [];
  
  try {
    const entries = readdirSync(dir);
    for (const entry of entries) {
      const fullPath = join(dir, entry);
      const stat = statSync(fullPath);
      
      if (stat.isDirectory()) {
        if (!['node_modules', 'dist', '.git', 'coverage'].includes(entry)) {
          files.push(...getAllTsFiles(fullPath));
        }
      } else if (extname(entry) === '.ts' && !entry.endsWith('.d.ts')) {
        files.push(fullPath);
      }
    }
  } catch {
    return files;
  }
  
  return files;
}

function checkFile(filePath: string): void {
  const content = readFileSync(filePath, 'utf-8');
  const lines = content.split('\n');
  
  lines.forEach((line, index) => {
    if (line.trim().startsWith('//') || line.trim().startsWith('*')) {
      if (!line.includes('@ts-')) return;
    }
    
    for (const { pattern, rule, message } of FORBIDDEN_PATTERNS) {
      if (pattern.test(line)) {
        if (rule === 'no-function-type' && line.includes('Function.prototype')) continue;
        if (rule === 'no-object-type' && line.includes('typeof')) continue;
        
        violations.push({
          file: filePath.replace(process.cwd() + '/', ''),
          line: index + 1,
          rule,
          message,
        });
      }
    }
  });
}

function main(): void {
  console.log('\n🔍 Type Safety Enforcement Check\n');
  console.log('═'.repeat(50));
  
  const packagesDir = join(process.cwd(), 'packages');
  const files = getAllTsFiles(packagesDir);
  
  console.log(`\nScanning ${files.length} TypeScript files...\n`);
  
  for (const file of files) {
    checkFile(file);
  }
  
  if (violations.length === 0) {
    console.log('✅ PASSED - No type safety violations found!\n');
    console.log('All code follows strict typing rules.\n');
    process.exit(0);
  }
  
  console.log(`❌ FAILED - Found ${violations.length} violation(s):\n`);
  
  const groupedByFile = violations.reduce<Record<string, Violation[]>>((acc, v) => {
    acc[v.file] = acc[v.file] ?? [];
    acc[v.file].push(v);
    return acc;
  }, {});
  
  for (const [file, fileViolations] of Object.entries(groupedByFile)) {
    console.log(`📄 ${file}`);
    for (const v of fileViolations) {
      console.log(`   Line ${v.line}: [${v.rule}] ${v.message}`);
    }
    console.log('');
  }
  
  process.exit(1);
}

main();
