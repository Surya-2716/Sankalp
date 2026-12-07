import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const v1App = path.join(root, 'versions', 'v1', 'App.tsx');
const targetApp = path.join(root, 'src', 'App.tsx');
const backupV2 = path.join(root, 'versions', 'v2', 'App.tsx');

if (!fs.existsSync(v1App)) {
  console.error('Version 1 baseline not found at', v1App);
  process.exit(1);
}

fs.mkdirSync(path.dirname(backupV2), { recursive: true });
if (fs.existsSync(targetApp)) {
  fs.copyFileSync(targetApp, backupV2);
}
fs.copyFileSync(v1App, targetApp);
console.log('Reverted src/App.tsx to Version 1 baseline. User data in localStorage is untouched.');
