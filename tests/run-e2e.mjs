import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const electronBinary = require('electron');
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const entryScript = path.join(__dirname, 'e2e-electron.cjs');

const env = { ...process.env };
delete env.ELECTRON_RUN_AS_NODE;

const child = spawn(electronBinary, [entryScript], {
  stdio: 'inherit',
  env,
});

child.on('exit', code => {
  process.exit(code ?? 1);
});
