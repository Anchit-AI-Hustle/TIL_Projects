import { cp, mkdir, rm } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const output = join(root, '.cloudflare-dist');

await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });
await cp(join(root, 'hub'), output, { recursive: true });
await cp(join(root, 'et-markets-os', 'frontend'), join(output, 'et-markets-os'), { recursive: true });
console.log('Built Cloudflare assets in .cloudflare-dist');
