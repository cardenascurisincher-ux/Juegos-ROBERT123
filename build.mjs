import { readFile, mkdir, writeFile, copyFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
const read = name => readFile(new URL(name, import.meta.url),'utf8');
export async function bundle() {
  const assets = {};
  const webFiles = ['index.html','styles.css','app.js','ui.js','game.js','icon.svg','boards.js','boards.css','duels.js','duels.css','illustrations.js','ads.txt','privacidad.html'];
  for (const name of webFiles) assets['/'+name] = await read('web/'+name);
  for (const name of ['dados','cruz','minas']) assets['/'+name+'.svg'] = await read('arte/'+name+'.svg');
  assets['/font-license.txt'] = await read('arte/LICENSE');
  assets['/type.woff2'] = (await readFile('arte/files/dm-sans-latin-wght-normal.woff2')).toString('base64');
  const modules = ['cruz.js','minas.js','ajedrez.js','barajas.js','duelos.js','shared.js'];
  for(const name of modules) assets['/'+name]=await read(name);
  const inline=source=>source.replace(/^import\s*\{[^}]*\}\s*from\s*['"]\.\/(?:shared|cruz|minas|ajedrez|barajas|duelos)\.js['"];?/gm,'').replace(/^export /gm,'');
  return [...modules.map(name=>inline(assets['/'+name])),inline(await read('api.mjs')),
    'const files = '+JSON.stringify(assets)+';',await read('worker.mjs')].join('\n');
}
await mkdir('dist/server',{recursive:true});
if (existsSync('.openai/hosting.json')) {
  await mkdir('dist/.openai',{recursive:true});
  await copyFile('.openai/hosting.json','dist/.openai/hosting.json');
}
await writeFile('dist/server/index.js',await bundle());
