import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const srcDir = path.join(root, 'src');
const distDir = path.join(root, 'dist');
const shouldZip = process.argv.includes('--zip');

// Ensure icons exist
if (!fs.existsSync(path.join(srcDir, 'icons/icon128.png'))) {
  execFileSync(process.execPath, [path.join(root, 'scripts/generate-icons.mjs')], {
    stdio: 'inherit'
  });
}

// Clean & copy src -> dist
fs.rmSync(distDir, { recursive: true, force: true });
fs.cpSync(srcDir, distDir, { recursive: true });

// Validate manifest
const manifestPath = path.join(distDir, 'manifest.json');
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));
if (manifest.manifest_version !== 3) {
  throw new Error('Expected manifest_version 3');
}

console.log(`Built ${manifest.name} v${manifest.version} -> dist/`);

if (shouldZip) {
  const zipName = `transmint-v${manifest.version}.zip`;
  const zipPath = path.join(root, zipName);
  fs.rmSync(zipPath, { force: true });
  try {
    execFileSync('zip', ['-r', '-q', zipPath, '.'], { cwd: distDir, stdio: 'inherit' });
    console.log(`Packed Chrome Web Store archive -> ${zipName}`);
  } catch {
    console.warn('zip command not found; dist/ is still ready to load unpacked in Chrome/Edge.');
  }
}
