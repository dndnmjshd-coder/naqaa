import { build } from 'esbuild';
import { cpSync, mkdirSync, rmSync } from 'node:fs';
rmSync('dist', { recursive: true, force: true });
mkdirSync('dist', { recursive: true });
await build({
  entryPoints: { content: 'src/content.js', background: 'src/background.js' },
  bundle: true, format: 'iife', outdir: 'dist', minify: true, target: 'chrome110',
});
cpSync('manifest.json', 'dist/manifest.json');
cpSync('popup', 'dist/popup', { recursive: true });
console.log('تم البناء: حمّل مجلد dist كإضافة غير مضغوطة');
