// Generate plain HTML recipe pages into a staging directory, not the live site.
import {readFileSync, mkdirSync, writeFileSync} from 'node:fs';
import {resolve, join} from 'node:path';
import {pathToFileURL} from 'node:url';
export function generate(source, base) {
  const match = source.match(/^\s*const recipes\s*=\s*(\[[\s\S]*\])\s*;\s*$/);
  if (!match) throw Error('Unexpected recipe source');
  const recipes = JSON.parse(match[1]);
  if (recipes.length !== 200 || new Set(recipes.map(r=>r.id)).size !== 200) throw Error('Recipe count or IDs changed');
  const e = v => String(v ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  if (!/^https:\/\/[a-z0-9.-]+(?::\d+)?(?:\/[a-z0-9._~/-]*)?\/$/i.test(base)) throw Error('Use an HTTPS base ending in /');
  const files = {};
  const head = (title,desc,url) => '<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+e(title)+'</title><meta name="description" content="'+e(desc)+'"><link rel="canonical" href="'+e(url)+'"><link rel="stylesheet" href="../styles.css"></head><body><main class="wrap">';
  for (const r of recipes) {
    if (!Number.isInteger(r.id)||!r.name||!r.steps?.length||!Object.keys(r.ings||{}).length) throw Error('Invalid recipe');
    const url=base+'recipe/'+r.id+'.html';
    const list=Object.entries(r.ings).map(([k,v])=>'<li>'+e(v)+' '+e(k)+'</li>').join('');
    files['recipe/'+r.id+'.html']=head(r.name+' | Quick Plates',r.name+' — ingredients and cooking instructions.',url)+'<p><a href="./index.html">All recipes</a> · <a href="../?recipe='+r.id+'">Open in Quick Plates</a></p><h1>'+e(r.name)+'</h1><p>Estimated '+e(r.time)+' minutes · £'+e(r.cost.toFixed(2))+' per serving</p><h2>Ingredients (one serving)</h2><ul>'+list+(r.basics||[]).map(b=>'<li>'+e(b)+' — as needed</li>').join('')+'</ul><h2>Method</h2><ol>'+r.steps.map(s=>'<li>'+e(s)+'</li>').join('')+'</ol>'+(r.note?'<p>'+e(r.note)+'</p>':'')+(r.seasoning?'<h2>Optional seasoning</h2><ul>'+Object.entries(r.seasoning.ingredients||{}).map(([k,v])=>'<li>'+e(v)+' '+e(k)+'</li>').join('')+'</ul><p>'+e(r.seasoning.method)+'</p>':'')+'<p>Check all ingredient labels for allergens, including sauces, stock cubes and optional seasonings. Substitutions and brands can change allergens; dietary tags do not guarantee allergy safety. Avoid cross-contamination and follow safe cooking instructions.</p><p>For vegetarian meals, choose vegetarian-labelled cheese without animal rennet, stock and sauces. For vegan meals, choose vegan-labelled stock, sauces, bread, pasta and noodles, and check optional toppings too.</p><p><a href="../?recipe='+r.id+'">Adjust servings, plan meals or share shopping lists in Quick Plates</a></p></main></body></html>';
  }
  files['recipe/index.html']=head('All recipes | Quick Plates','Browse all Quick Plates recipes.',base+'recipe/index.html')+'<h1>All recipes</h1><p><a href="../">Quick Plates home</a></p><ul>'+recipes.map(r=>'<li><a href="'+r.id+'.html">'+e(r.name)+'</a></li>').join('')+'</ul></main></body></html>';
  files['sitemap.xml']='<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+[base,...Object.keys(files).map(p=>base+p)].map(u=>'<url><loc>'+e(u)+'</loc></url>').join('')+'</urlset>';
  return files;
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const [base,out]=process.argv.slice(2);
  if (!base||!out||resolve(out)===process.cwd()) throw Error('Usage: node tools/generate-recipe-pages.mjs HTTPS_BASE/ STAGING_DIRECTORY');
  const files=generate(readFileSync('recipes.js','utf8'),base);
  mkdirSync(join(out,'recipe'),{recursive:true});
  for(const [p,html] of Object.entries(files)) writeFileSync(join(out,p),html);
  console.log('Generated '+Object.keys(files).length+' files');
}
