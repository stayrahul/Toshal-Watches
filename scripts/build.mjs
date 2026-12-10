import { execFileSync } from 'node:child_process';
import path from 'node:path';
import esbuild from 'esbuild';
import {
  assetsOutDir,
  getEsbuildOptions,
  prepareDist,
  resolveBin,
  rootDir,
} from './shared.mjs';

prepareDist();

await esbuild.build(getEsbuildOptions({ isProd: true }));

execFileSync(
  resolveBin('tailwindcss'),
  [
    '-i',
    path.join(rootDir, 'src', 'index.css'),
    '-o',
    path.join(assetsOutDir, 'app.css'),
    '--minify',
  ],
  { stdio: 'inherit' },
);

console.log('Build complete: dist/');
