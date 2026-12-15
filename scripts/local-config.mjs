// Creates src/app/local.config.ts (your license key and server address; ignored by git) the first time.
import { copyFileSync, existsSync } from 'node:fs';

const target = 'src/app/local.config.ts';
if (!existsSync(target)) {
  copyFileSync('src/app/local.config.example.ts', target);
  console.log(`Created ${target}: your license key and server address.`);
}
