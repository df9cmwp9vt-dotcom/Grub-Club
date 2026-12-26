// Offline packaging only. No deployment, network calls or credentials.
import { mkdtempSync, copyFileSync, mkdirSync, readFileSync, writeFileSync, lstatSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { generate } from './generate-recipe-pages.mjs';

const root = process.cwd();
const [base, imageManifest] = process.argv.slice(2);
if (!base || !imageManifest) throw Error('Usage: node tools/package-staging.mjs HTTPS_BASE/ REVIEWED_IMAGE_MANIFEST.json');
const shell = ['index.html','guide.html','styles.css','fonts/dosis-latin.woff2','app.js','recipes.js','kitchen.js','sw.js','icon.svg','manifest.webmanifest','app-192.png','app-512.png','quick-plates-share.png'];
const images = JSON.parse(readFileSync(imageManifest,'utf8'));
if (!Array.isArray(images) || images.some(p=>typeof p!=='string'||!/^images\/[a-zA-Z0-9_-]+\.(?:png|jpe?g|webp|avif)$/i.test(p))) throw Error('Manifest must list reviewed local image paths only');
const files = [...new Set([...shell,...images])];
for (const p of files) {
  const full = join(root,p);
  if (!lstatSync(full).isFile() || (p.includes('/') && !lstatSync(dirname(full)).isDirectory())) throw Error('Not a regular asset: '+p);
}
const pages = generate(readFileSync('recipes.js','utf8'),base);
const out = mkdtempSync(join(tmpdir(),'quick-plates-stage-'));
for (const p of files) {
  const dest=join(out,p); mkdirSync(dirname(dest),{recursive:true}); copyFileSync(join(root,p),dest);
}
for (const [p,html] of Object.entries(pages)) {
  const dest=join(out,p); mkdirSync(dirname(dest),{recursive:true}); writeFileSync(dest,html);
}
const index=join(out,'index.html');
let html=readFileSync(index,'utf8');
html=html.replace('https://df9cmwp9vt-dotcom.github.io/Grub-Club/quick-plates-share.png',base+'quick-plates-share.png');
html=html.replace('</footer>',' <a href="recipe/index.html">Browse all recipes</a></footer>');
writeFileSync(index,html);
console.log('Offline staging directory: '+out+'; '+files.length+' copied assets, '+Object.keys(pages).length+' generated files.');
console.log('NOT cleared for deployment: verify all image references and rights, notices, URLs, and browser tests.');
