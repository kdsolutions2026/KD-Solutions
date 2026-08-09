import { cp, mkdir, rm } from 'node:fs/promises';
import { dirname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const publicDir = resolve(projectRoot, 'public');

if (!publicDir.startsWith(`${projectRoot}${sep}`)) {
    throw new Error('Diretório público inválido.');
}

await rm(publicDir, { recursive: true, force: true });
await mkdir(publicDir, { recursive: true });

for (const file of ['index.html', 'favicon.ico', 'robots.txt', 'sitemap.xml']) {
    await cp(join(projectRoot, file), join(publicDir, file));
}

await cp(join(projectRoot, 'assets'), join(publicDir, 'assets'), {
    recursive: true,
});

console.log('Arquivos públicos preparados em public/.');
