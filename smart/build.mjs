// Bundles smart/src -> ../smart-marathon.js (served as a plain static file by Vercel).
import { build } from 'esbuild';
await build({ entryPoints: ['src/app.js'], bundle: true, format: 'iife', minify: true, target: 'es2020',
  loader: { '.css': 'text' }, outfile: '../smart-marathon.js', legalComments: 'none' });
console.log('built ../smart-marathon.js');
