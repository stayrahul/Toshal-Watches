import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export const rootDir = path.resolve(__dirname, '..');
export const distDir = path.join(rootDir, 'dist');
export const assetsOutDir = path.join(distDir, 'assets');

export function resolveBin(name) {
  const binName = process.platform === 'win32' ? `${name}.cmd` : name;
  return path.join(rootDir, 'node_modules', '.bin', binName);
}

/**
 * Ensures dist/ has index.html and unbundled src/assets copied over.
 */
export function prepareDist() {
  fs.mkdirSync(assetsOutDir, { recursive: true });
  fs.copyFileSync(path.join(rootDir, 'index.html'), path.join(distDir, 'index.html'));

  const srcAssets = path.join(rootDir, 'src', 'assets');
  const distAssets = path.join(distDir, 'src', 'assets');
  if (fs.existsSync(srcAssets)) {
    fs.cpSync(srcAssets, distAssets, { recursive: true, force: true });
  }
}

/**
 * Shared esbuild configuration for dev and production builds.
 */
export function getEsbuildOptions({ isProd }) {
  return {
    entryPoints: [path.join(rootDir, 'src', 'main.tsx')],
    outfile: path.join(assetsOutDir, 'app.js'),
    bundle: true,
    format: 'esm',
    jsx: 'automatic',
    target: ['es2022'],
    sourcemap: !isProd,
    minify: isProd,
    alias: {
      '@': rootDir,
    },
    define: {
      'process.env.NODE_ENV': JSON.stringify(isProd ? 'production' : 'development'),
    },
  };
}
