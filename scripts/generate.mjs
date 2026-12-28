// Render only the marked regions. All inputs come from the archive checks in validate.mjs.
function replaceRegion(text, name, content) {
  const start = '<!-- BEGIN GENERATED '+name+' -->';
  const end = '<!-- END GENERATED '+name+' -->';
  if (text.split(start).length!==2 || text.split(end).length!==2 || text.indexOf(end)<text.indexOf(start))
    throw Error('Missing, duplicated or reversed Markdown markers for '+name);
  return text.slice(0,text.indexOf(start)+start.length)+'\n\n'+content+'\n\n'+text.slice(text.indexOf(end));
}

const completed = rows => rows.filter(r=>r.done).length;
function summary(heading, groups, rows) {
  const lines = ['| '+heading+' | Ever owned | Completed | Remaining |','| --- | ---: | ---: | ---: |'];
  for (const [name,items] of [...groups,['**Total**',rows]]) {
    const count = completed(items);
    lines.push('| '+name+' | '+items.length+' | '+count+' | '+(items.length-count)+' |');
  }
  return lines.join('\n');
}

const pathURL = path => path.split('/').map(encodeURIComponent).join('/');
const attribute = value => value.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');

function entry(r, ref) {
  const title = r.t || 'Title pending';
  const number = ref?.label || 'No.'+r.n;
  const fields = ['| Field | Value |','| --- | --- |','| Type | '+r.s+' |','| Number | '+r.n+' |',
    '| Title | '+r.t+' |','| Number of pieces | '+r.p+' |'];
  if (r.p==='2x1000' && ['Original','Christmas'].includes(r.s))
    fields.push('| Edition detail | One 1000-piece mystery puzzle and one 1000-piece box-image puzzle |');
  let status = r.done ? 'Completed' : 'Not completed';
  if (r.progress) status = r.partial ? 'Partial - '+r.progress+' complete' : 'Completed ('+r.progress+' puzzles)';
  fields.push('| Status | **'+status+'** |');
  const parts = ['##### '+number+' — '+title,fields.join('\n')];
  if (ref?.reference.startsWith('https://')) parts.push('<!-- Hint box image: '+ref.reference+' -->');
  const box = pathURL(r.box);
  parts.push('**Box photograph**','<a href="'+box+'"><img src="'+box+'" alt="'+attribute(title)+' box" width="50%"></a>');
  if (r.photos.length) {
    const links = r.photos.map(path=>{
      const suffix = path.match(/Puzzle(\d+)\.jpg$/)?.[1];
      const label = title+' completed puzzle'+(suffix?' '+suffix:'');
      const url = pathURL(path);
      return '[!['+label+']('+url+')]('+url+')';
    });
    parts.push('**Completed puzzle photograph'+(links.length>1?'s':'')+'**',...links);
  }
  if (r.notes) parts.push('**Notes:** '+r.notes);
  return parts.join('\n\n')+'\n\n---';
}

export function generate(readme, collection, owned, catalogue) {
  const known = new Map([...catalogue.values()].map(r=>[r.uid,r]));
  const n = owned.length, done = completed(owned);
  const unowned = known.size-owned.filter(r=>known.has(r.uid)).length;
  const stats = '**'+n+' ever owned** out of **'+known.size+' known editions**, with **'+unowned+
    ' never owned**. Of the archived boxes, **'+done+' count towards completion ('+(100*done/n).toFixed(1)+
    '%)** and **'+(n-done)+' have no standard completion photo**. Partial sets count once. The catalogue grows as editions are verified.';
  const partial = owned.filter(r=>r.partial).map(r=>r.display+' No.'+r.n+' '+r.t+' ('+r.progress+')');
  readme = replaceRegion(readme,'statistics',stats+(partial.length?'\n\n**Partially completed** — '+partial.join(', '):''));

  // Inventory is already validated in display-series and natural number order.
  const order = ['150','240','500','1000','54','24x54','500/500/1000'];
  const groups = [...new Set(owned.map(r=>r.group))].sort((a,b)=>
    (order.includes(a)?order.indexOf(a):order.length)-(order.includes(b)?order.indexOf(b):order.length) ||
    a.localeCompare(b,'en',{numeric:true}));
  const series = [...new Set(owned.map(r=>r.display))];
  const bySize = groups.map(g=>[g+' pieces',owned.filter(r=>r.group===g)]);
  const bySeries = series.map(s=>[s,owned.filter(r=>r.display===s)]);
  const tables = summary('Piece-count group',bySize,owned)+'\n\n'+summary('Type (display series)',bySeries,owned);
  collection = replaceRegion(collection,'overview',tables);
  const sections = [groups.map(g=>'['+g+' pieces](#'+g.replaceAll('/','')+'-piece-puzzles)').join(' · ')];
  for (const g of groups) {
    sections.push('### '+g+'-piece puzzles');
    for (const [s,rows] of bySeries) {
      const entries = rows.filter(r=>r.group===g);
      if (!entries.length) continue;
      sections.push('#### '+s);
      for (const r of entries) sections.push(entry(r,known.get(r.uid)));
    }
  }
  return {readme,collection:replaceRegion(collection,'puzzles',sections.join('\n\n'))};
}
