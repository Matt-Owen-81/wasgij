// Run from the repository root with Node 22+. No network or dependencies.
import {generate} from './generate.mjs';
import fs from 'node:fs';
import {checkSite} from './site-check.mjs';

const write = process.argv.includes('--write');
if (process.argv.slice(2).some(arg=>arg!=='--write')) throw Error('Usage: node scripts/validate.mjs [--write]');
const read = path => fs.readFileSync(path, 'utf8').replaceAll('\r\n', '\n');
const errors = [];
function check(ok, message) {
  if (!ok) errors.push(message);
}
const series = ['Original','Back to…','Christmas','Destiny','Imagine…','Junior','Mystery','Pieces of Evidence','What if…'];
const sizes = ['54','150','240','500','1000','1500','2x1000','3x1000','24x54','500/500/1000',''];
const natural = (a,b) => a.localeCompare(b,'en',{numeric:true});
const numeric = n => /^\d+$/.test(n);
function compare(a,b) {
  const number = x => x.s === '15th Anniversary' ? 'Special Jubilee' : x.n;
  const x = number(a), y = number(b);
  return series.indexOf(a.display)-series.indexOf(b.display) ||
    Number(numeric(y))-Number(numeric(x)) ||
    natural(x,y)*(x.startsWith('Advent Calendar ') && y.startsWith('Advent Calendar ') ? -1 : 1) ||
    sizes.indexOf(a.canonical)-sizes.indexOf(b.canonical) ||
    natural(a.t,b.t) || natural(a.item,b.item);
}
function edition(s,n,t,p) {
  const canonical = s==='Christmas' && n==='10' && p==='1000' ? '2x1000' : p;
  const display = s==='15th Anniversary' ? 'Destiny' : s;
  const group = /^(?:[23]x)?1000$/.test(p) || (s==='Original' && n==='22' && p==='1500') ? '1000' : p || 'Unknown';
  const variant = s==='Imagine…' && n==='01' ? t.toLowerCase() : '';
  return {s,n,t,p,canonical,display,group,id:[s,n,canonical,variant].join('|')};
}
function table(path, columns) {
  const lines = read(path).trimEnd().split('\n');
  const header = ['Series','Number','Title','Piece Count',...columns];
  check(lines.shift()===header.map(x=>'"'+x+'"').join(','),path+' wrong column names/order or encoding');
  const rows = new Map(), items = new Set(), ids = new Set();
  let previous;
  for (const [index,line] of lines.entries()) {
    const where = path+':'+(index+2);
    const cells = [...line.matchAll(/"((?:[^"]|"")*)"(?:,|$)/g)];
    if (cells.length!==header.length || cells.map(m=>m[0]).join('')!==line || line.endsWith(',')) {
      check(false,where+' expected '+header.length+' quoted CSV fields');
      continue;
    }
    const [s,n,t,p,a,b,c,uid,...extra] = cells.map(m=>m[1].replaceAll('""','"'));
    const row = edition(s,n,t,p);
    row.uid = uid;
    check(/^W\d{4,}$/.test(uid) && !ids.has(uid),where+' invalid or duplicate Puzzle ID '+uid);
    ids.add(uid);
    row.item = path==='catalogue.csv' ? c : '';
    check(series.includes(row.display) && n && (!numeric(n)||n.length>=2) && sizes.includes(p),where+' invalid series, number or pieces');
    check(!rows.has(row.id),where+' duplicate edition '+row.id);
    check(!previous || compare(previous,row)<0,where+' incorrect order near '+row.id);
    previous = row;
    if (path==='catalogue.csv') {
      [row.art,row.reference,row.seriesOverride,row.label] = extra;
      check(/^A\d{4,}$/.test(row.art),where+' invalid Artwork ID');
      check((row.seriesOverride||s)===row.display,where+' incorrect display series');
      check(t && a && /^\d{4}-\d\d-\d\d$/.test(b) && !isNaN(Date.parse(b)) &&
        new Date(b).toISOString().startsWith(b),where+' missing title/source or invalid date');
      check(!c || !items.has(c),where+' duplicate item number '+c);
      items.add(c);
      check(!(s==='Christmas' && n==='10') || p==='2x1000',where+' incorrect Christmas 10 edition');
    } else {
      check(p && a==='Yes' && ['Yes','No'].includes(b),where+' invalid ownership/completion or missing pieces');
      row.notes = c;
      row.done = b==='Yes';
      [row.boxPath,row.photoPaths,row.progress] = extra;
      const [count,total] = row.progress.split(' of ').map(Number);
      check(!row.progress || (row.done && /^\d+ of \d+$/.test(row.progress) &&
        count>0 && count<=total && row.canonical.startsWith(total+'x')),where+' invalid set progress');
      row.partial = Boolean(row.progress && count<total);
      check(row.partial===/partial/i.test(c),where+' inconsistent partial set notes');
    }
    rows.set(row.id,row);
  }
  check(rows.size>0,path+' empty');
  return rows;
}
const catalogue = table('catalogue.csv',['Source','Date Added','Item Number','Puzzle ID','Artwork ID','Reference Image','Display Series','Display Label']);
const inventory = table('inventory.csv',['Owned','Completed','Notes','Puzzle ID','Box Photo','Puzzle Photos','Progress']);
const owned = [...inventory.values()];
const known = [...catalogue.values()];
for (const r of owned) {
  const ref = catalogue.get(r.id);
  check(ref ? ref.t===r.t && ref.uid===r.uid : !r.t && !known.some(k=>k.uid===r.uid), 'Catalogue mismatch '+r.id+' '+r.t);
}
for (const r of known) check(!['54','150'].includes(r.p)||inventory.has(r.id),'Unowned mini '+r.id);

// Use the exact on-disk spelling even on case-insensitive filesystems.
const files = new Set(fs.readdirSync('images',{recursive:true,withFileTypes:true})
  .filter(f=>f.isFile()).map(f=>f.parentPath.replaceAll('\\','/')+'/'+f.name));
const boxes = new Set(), photos = new Set();
for (const r of owned) {
  const legacy = r.canonical==='2x1000' &&
    ({Original:['21','27'],Christmas:['10','12','13','14','15','16','17'],Destiny:['01']})[r.s]?.includes(r.n);
  const prefix = 'Wasgij - '+r.s+' - No.'+r.n+' ('+(legacy?'1000':r.p)+') - ';
  r.box = 'images/box/'+prefix+'Box.jpg';
  check(!boxes.has(r.box),'Ambiguous variant filename '+r.box);
  boxes.add(r.box);
  check(files.has(r.box),'Missing box '+r.box);
  const stem = 'images/puzzle/'+prefix;
  r.photos = [...files].filter(f=>f.startsWith(stem) && /^Puzzle\d*\.jpg$/.test(f.slice(stem.length)));
  check(r.boxPath===r.box && r.photoPaths.split('|').filter(Boolean).sort(natural).join('|')===
    [...r.photos].sort(natural).join('|'),'Wrong inventory photo paths '+r.id);
  r.photos.sort(natural);
  r.photos.forEach(f=>photos.add(f));
  check(r.done===Boolean(r.photos.length),'Standard photo / completion mismatch '+r.id);
}
for (const f of files) {
  if (!/\.(jpe?g|png|heic|heif|webp)$/i.test(f)) continue;
  if (f.startsWith('images/box/')) check(boxes.has(f),'Unmatched box '+f);
  if (f.startsWith('images/puzzle/') && !/ - (Reference|Puzzle\d* \(Restore pieces\))\.jpg$/.test(f))
    check(photos.has(f),'Unmatched puzzle '+f);
}

// Check the proposed documents in memory before writing either of them.
const original = {readme:read('README.md'),collection:read('PUZZLE_COLLECTION.md')};
const generated = generate(original.readme,original.collection,owned,catalogue);
const paths = {readme:'README.md',collection:'PUZZLE_COLLECTION.md'};
const changed = Object.keys(paths).filter(k=>generated[k]!==original[k]);
if (!write) for (const k of changed)
  check(false,paths[k]+' is stale. Run node scripts/validate.mjs --write and review the diff.');
const {readme,collection:md} = write ? generated : original;
const hints = read('HINTS_COLLECTION.md');
const local = body => [...body.matchAll(/(?:src="|href="|\()(images\/[^"\n]*?\.jpg)(?="|\))/g)].map(m=>decodeURIComponent(m[1]));
for (const f of local(md+hints)) check(files.has(f),'Broken local link '+f);
const artwork = new Map(), artworkIds = new Set();
let display, group;
for (const block of hints.split(/(?=^#{2,3} )/m)) {
  const line = block.split('\n')[0];
  if (line.startsWith('## ')) display = line.slice(3);
  if (!line.startsWith('### ')) continue;
  const [label,title] = line.slice(4).split(' — ');
  const mini = title?.match(/ \((54|150) pieces\)$/)?.[1];
  const matches = known.filter(r=>r.display===display && r.t===title?.replace(/ \((54|150) pieces\)$/,'') &&
    (mini ? r.p===mini : !['54','150'].includes(r.p)) && (label==='Special' ? !numeric(r.n)||r.s==='15th Anniversary' : label.replace(/^No\./,'')===r.n));
  check(matches.length && block.includes('<img '),'Unmatched hint or missing artwork '+line);
  const art = matches[0]?.art;
  check(!artworkIds.has(art),'Different artwork shares ID '+art+' '+line);
  artworkIds.add(art);
  const image = block.match(/<img src="([^"]+)"/)?.[1] || '';
  const reference = image.startsWith('images/box/') ? '' :
    image.replace(/^http:\/\/www\.wasgij\.co\.uk\//,'https://web.archive.org/web/2017/http://www.wasgij.co.uk/');
  for (const r of matches) {
    check(r.art===art && r.reference===reference,'Wrong artwork ID or cover '+r.uid+' '+line);
    check(!artwork.has(r.id),'Duplicate artwork entry '+line);
    artwork.set(r.id,block);
  }
  const count = (block.match(/<img /g)||[]).length;
  if (display==='Pieces of Evidence') check(count===7,'Expected box and six hints');
  if (display==='Junior') check(count===3 || /unavailable/i.test(block),'Check Junior hints '+line);
  if (label.startsWith('Advent Calendar')) check(count===1,'Advent artwork only '+line);
}
for (const r of known) check(artwork.has(r.id)||/^Volume\d+$/.test(r.n),'Missing hints entry '+r.id);

for (const r of known.filter(r=>!artwork.has(r.id))) {
  check(!artworkIds.has(r.art) && !r.reference,'Collector artwork conflict '+r.uid);
  artworkIds.add(r.art);
}
const seen = new Set();
for (const block of md.split(/(?=^#{3,5} )/m)) {
  const line = block.split('\n')[0];
  if (line.startsWith('### ')) group = line.slice(4).split('-')[0];
  if (line.startsWith('#### ')) display = line.slice(5);
  if (!line.startsWith('##### ')) continue;
  const field = k => block.split('| '+k+' | ')[1]?.split(' |')[0] || '';
  const entry = edition(field('Type'),field('Number'),field('Title'),field('Number of pieces'));
  const r = inventory.get(entry.id);
  check(r && !seen.has(entry.id),'Unexpected or duplicate collection entry '+line);
  if (!r) continue;
  seen.add(r.id);
  check(r.p===entry.p && r.t===entry.t && r.display===display && group===r.group && line.endsWith(' — '+(r.t||'Title pending')),'Wrong grouping or metadata '+line);
  const status = field('Status').replaceAll('*','');
  check(r.partial ? r.done && /^Partial/i.test(status) : r.done ? /^Completed/.test(status) : status==='Not completed','Wrong status '+line);
  if (r.progress) check(status.includes(r.progress),'Wrong set progress '+line);
  const links = local(block);
  const expected = [r.box,...r.photos];
  const embedded = [...block.matchAll(/(?:<img [^>]*src="|!\[[^\]]*\]\()(images\/[^\n"]*?\.jpg)(?="|\))/g)]
    .map(m=>decodeURIComponent(m[1]));
  check(expected.every(f=>embedded.includes(f)),'Missing embedded image '+line);
  check(block.includes('width="50%"') && links.length===expected.length*2 &&
    expected.every(f=>links.filter(l=>l===f).length===2),'Check embedded and clickable photographs '+line);
  const url = block.match(/<!-- Hint box image: (\S+) -->/)?.[1];
  if (url) check(artwork.get(r.id)?.includes(url),'Wrong reference artwork '+line);
}
for (const r of owned) check(seen.has(r.id),'Missing collection entry '+r.id);
const done = owned.filter(r=>r.done).length;
for (const phrase of [owned.length+' ever owned',known.length+' known editions',
  known.filter(r=>!inventory.has(r.id)).length+' never owned',
  done+' count towards completion ('+(done*100/owned.length).toFixed(1)+'%)',
  (owned.length-done)+' have no standard completion photo']) {
  check(readme.includes('**'+phrase+'**'),'README expected '+phrase);
}
const summary = md.split('## 2.')[0].split('\n').filter(l=>/^\| .* \| \d+ \|/.test(l));
function totals(label, rows) {
  const n = rows.filter(r=>r.done).length;
  const line = '| '+label+' | '+rows.length+' | '+n+' | '+(rows.length-n)+' |';
  const i = summary.indexOf(line);
  check(i>=0,'Expected overview '+line);
  if (i>=0) summary.splice(i,1);
}
for (const field of ['group','display']) {
  for (const k of new Set(owned.map(r=>r[field]))) totals(k+(field==='group'?' pieces':''),owned.filter(r=>r[field]===k));
  totals('**Total**',owned);
}
check(!summary.length,'Unexpected overview rows '+summary.join(', '));
await checkSite(read,known,owned,check,files);
console.log(known.length+' editions, '+owned.length+' owned, '+done+' completed, '+photos.size+' standard photos');
if (errors.length) {
  for (const error of errors) console.error('Error: '+error);
  process.exitCode = 1;
} else {
  if (write) for (const k of changed) {
    fs.writeFileSync(paths[k],generated[k],'utf8');
    console.log('Updated '+paths[k]);
  }
  console.log('Archive checks passed.');
}
