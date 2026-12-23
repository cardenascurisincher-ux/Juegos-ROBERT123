import { createHash } from 'node:crypto';
import { readFile, mkdir, writeFile, copyFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
const read = name => readFile(new URL(name, import.meta.url),'utf8');
export async function bundle() {
  const assets = {};
  const webFiles = ['index.html','styles.css','app.js','rooms.js','ui.js','game.js','icon.svg','boards.js','boards.css','duels.js','duels.css','illustrations.js','ads.txt','privacidad.html'];
  for (const name of webFiles) assets['/'+name] = await read('web/'+name);
  for (const name of ['dados','cruz','minas']) assets['/'+name+'.svg'] = await read('arte/'+name+'.svg');
  assets['/font-license.txt'] = await read('arte/LICENSE');
  assets['/type.woff2'] = (await readFile('arte/files/dm-sans-latin-wght-normal.woff2')).toString('base64');
  const modules = ['cruz.js','minas.js','ajedrez.js','barajas.js','duelos.js','shared.js'];
  for(const name of modules) assets['/'+name]=await read(name);
  const inline=source=>source.replace(/^import\s*\{[^}]*\}\s*from\s*['"]\.\/(?:shared|cruz|minas|ajedrez|barajas|duelos)\.js['"];?/gm,'').replace(/^export /gm,'');
  const logic = [...modules.map(name=>inline(assets['/'+name])),inline(await read('api.mjs'))];
  // Cada publicación da una única versión al grafo completo de módulos y estilos.
  const revision=createHash('sha256').update(JSON.stringify(assets)).digest('hex').slice(0,16);
  for (const path of Object.keys(assets)) {
    if (path.endsWith('.js')) assets[path]=assets[path].replace(/(from\s+['"][./][^'"]+\.js)(?=['"])/g, '$1?v='+revision);
  }
  assets['/index.html']=assets['/index.html'].replace(/((?:href|src)="\/[^"]+\.(?:css|js))"/g,'$1?v='+revision+'"');
  return [...logic,'const assetRevision = '+JSON.stringify(revision)+';',
    'const files = '+JSON.stringify(assets)+';',await read('worker.mjs')].join('\n');
}
await mkdir('dist/server',{recursive:true});
if (existsSync('.openai/hosting.json')) {
  await mkdir('dist/.openai',{recursive:true});
  await copyFile('.openai/hosting.json','dist/.openai/hosting.json');
}
await writeFile('dist/server/index.js',await bundle());
