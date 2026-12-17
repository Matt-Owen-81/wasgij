// Run from the repository root with Node 22+. No network or dependencies.
import fs from 'node:fs';
import {checkSite} from './site-check.mjs';

const read = path => fs.readFileSync(path, 'utf8').replaceAll('\r\n', '\n');
const errors = [];
function check(ok, message) {
  if (!ok) errors.push(message);
}
const series = ['Original','Back to…','Christmas','Destiny','Imagine…','Junior','Mystery','Pieces of Evidence','What if…'];
const sizes = ['150','240','500','1000','1500','2x1000','3x1000','24x54','500/500/1000',''];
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
  const rows = new Map(), items = new Set();
  let previous;
  for (const [index,line] of lines.entries()) {
    const where = path+':'+(index+2);
    const cells = [...line.matchAll(/"((?:[^"]|"")*)"(?:,|$)/g)];
    if (cells.length!==header.length || cells.map(m=>m[0]).join('')!==line || line.endsWith(',')) {
      check(false,where+' expected seven quoted CSV fields');
      continue;
    }
    const [s,n,t,p,a,b,c] = cells.map(m=>m[1].replaceAll('""','"'));
    const row = edition(s,n,t,p);
    row.item = path==='catalogue.csv' ? c : '';
    check(series.includes(row.display) && n && (!numeric(n)||n.length>=2) && sizes.includes(p),where+' invalid series, number or pieces');
    check(!rows.has(row.id),where+' duplicate edition '+row.id);
    check(!previous || compare(previous,row)<0,where+' incorrect order near '+row.id);
    previous = row;
    if (path==='catalogue.csv') {
      check(t && a && /^\d{4}-\d\d-\d\d$/.test(b) && !isNaN(Date.parse(b)) &&
        new Date(b).toISOString().startsWith(b),where+' missing title/source or invalid date');
      check(!c || !items.has(c),where+' duplicate item number '+c);
      items.add(c);
      check(!(s==='Christmas' && n==='10') || p==='2x1000',where+' incorrect Christmas 10 edition');
    } else {
      check(p && a==='Yes' && ['Yes','No'].includes(b),where+' invalid ownership/completion or missing pieces');
      row.done = b==='Yes';
      row.partial = /partial/i.test(c);
    }
    rows.set(row.id,row);
  }
  check(rows.size>0,path+' empty');
  return rows;
}
const catalogue = table('catalogue.csv',['Source','Date Added','Item Number']);
const inventory = table('inventory.csv',['Owned','Completed','Notes']);
const owned = [...inventory.values()];
const known = [...catalogue.values()];
for (const r of owned) {
  const ref = catalogue.get(r.id);
  check(ref ? ref.t===r.t : !r.t, 'Catalogue mismatch '+r.id+' '+r.t);
}
for (const r of known) check(r.p!=='150'||inventory.has(r.id),'Unowned mini '+r.id);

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
  r.photos.forEach(f=>photos.add(f));
  check(r.done===Boolean(r.photos.length),'Standard photo / completion mismatch '+r.id);
}
for (const f of files) {
  if (!/\.(jpe?g|png|heic|heif|webp)$/i.test(f)) continue;
  if (f.startsWith('images/box/')) check(boxes.has(f),'Unmatched box '+f);
  if (f.startsWith('images/puzzle/') && !/ - (Reference|Puzzle\d* \(Restore pieces\))\.jpg$/.test(f))
    check(photos.has(f),'Unmatched puzzle '+f);
}

const md = read('PUZZLE_COLLECTION.md'), hints = read('HINTS_COLLECTION.md');
const local = body => [...body.matchAll(/(?:src="|href="|\()(images\/[^"\n]*?\.jpg)(?="|\))/g)].map(m=>decodeURIComponent(m[1]));
for (const f of local(md+hints)) check(files.has(f),'Broken local link '+f);
const artwork = new Map();
let display, group;
for (const block of hints.split(/(?=^#{2,3} )/m)) {
  const line = block.split('\n')[0];
  if (line.startsWith('## ')) display = line.slice(3);
  if (!line.startsWith('### ')) continue;
  const [label,title] = line.slice(4).split(' — ');
  const mini = title?.endsWith(' (150 pieces)');
  const matches = known.filter(r=>r.display===display && r.t===title?.replace(/ \(150 pieces\)$/,'') &&
    (r.p==='150')===mini && (label==='Special' ? !numeric(r.n)||r.s==='15th Anniversary' : label.replace(/^No\./,'')===r.n));
  check(matches.length && block.includes('<img '),'Unmatched hint or missing artwork '+line);
  for (const r of matches) {
    check(!artwork.has(r.id),'Duplicate artwork entry '+line);
    artwork.set(r.id,block);
  }
  const count = (block.match(/<img /g)||[]).length;
  if (display==='Pieces of Evidence') check(count===7,'Expected box and six hints');
  if (display==='Junior') check(count===3 || /unavailable/i.test(block),'Check Junior hints '+line);
  if (label.startsWith('Advent Calendar')) check(count===1,'Advent artwork only '+line);
}
for (const r of known) check(artwork.has(r.id)||/^Volume\d+$/.test(r.n),'Missing hints entry '+r.id);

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
  check(r.p===entry.p && r.t===entry.t && r.display===display && group===r.group && line.endsWith(' — '+r.t),'Wrong grouping or metadata '+line);
  const status = field('Status').replaceAll('*','');
  check(r.partial ? r.done && /^Partial/i.test(status) : r.done ? /^Completed/.test(status) : status==='Not completed','Wrong status '+line);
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
const readme = read('README.md');
for (const phrase of [owned.length+' owned',known.length+' known editions',
  known.filter(r=>!inventory.has(r.id)).length+' not owned',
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
} else console.log('Archive checks passed.');
