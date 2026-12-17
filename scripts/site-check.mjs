import vm from 'node:vm';

// Run the site's own code against a minimal DOM and local data, without HTTP requests.
export async function checkSite(read, known, owned, check, files) {
  const html = read('index.html');
  const elements = new Map();
  const get = id => {
    if (!elements.has(id)) elements.set(id,{
      value:'', innerHTML:'', querySelectorAll:()=>[],
      addEventListener(event,fn) { this[event] = fn; }
    });
    return elements.get(id);
  };
  for (const id of ['ownership','status']) {
    const select = html.split('<select id="'+id+'"')[1].split('</select>')[0];
    get(id).value = (select.match(/<option value="([^"]+)" selected/) || select.match(/<option value="([^"]+)"/))[1];
  }
  let boxes;
  function options(selector) {
    if (selector==='#nav button') return [];
    boxes ??= [...get('piece-options').innerHTML.matchAll(/data-group value="([^"]+)"( checked)?/g)]
      .map(m=>({value:m[1],checked:Boolean(m[2])}));
    return selector.endsWith(':checked') ? boxes.filter(b=>b.checked) : boxes;
  }
  const context = vm.createContext({
    URL, document:{baseURI:'https://example.invalid/',getElementById:get,querySelectorAll:options},
    fetch:async path=>{
      if (!['inventory.csv','catalogue.csv'].includes(path)) throw Error('Unexpected site input '+path);
      return {ok:true,text:async()=>read(path)};
    }
  });
  const script = html.split('<script>')[1].split('</script>')[0];
  await vm.runInContext(script,context,{timeout:5000});
  const puzzles = vm.runInContext('puzzles',context);
  const collection = get('collection');
  if (collection.innerHTML?.includes('<p class="error">')) {
    check(false,'Website failed to load: '+collection.innerHTML.replace(/<[^>]+>/g,''));
    return;
  }
  const cards = () => (collection.innerHTML.match(/<article class="card">/g)||[]).length;
  const rows = [...known,...owned.filter(o=>!known.some(k=>k.id===o.id))];
  check(get('ownership').value==='owned' && cards()===owned.length,'Website default ownership');
  check(puzzles.length===rows.length && boxes?.every(b=>b.checked),'Website join or initial piece filters');
  for (const r of rows) {
    const o = owned.find(x=>x.id===r.id);
    const p = puzzles.find(x=>x.type===r.s && x.number===r.n && x.title===(r.t||'Title pending') && x.pieces===(r.canonical||'Unknown'));
    check(p?.id===r.uid && p?.artworkId===r.art,'Website ID mismatch '+r.uid);
    const reference = r.reference?.startsWith('images/') ? new URL(r.reference,'https://example.invalid/').href : r.reference||'';
    check(p?.hintBox===reference,'Website cover '+r.uid);
    check(p?.photos.join('|')===(o?[o.boxPath,o.photoPaths].filter(Boolean).join('|'):''),'Website photos '+r.uid);
    check(p && p.owned===Boolean(o) && p.done===Boolean(o?.done) && p.group===r.group &&
      p.series===r.display && (p.itemNumber||'')===r.item,'Website edition '+r.id);
  }
  function test(label,expected) {
    get('search').input();
    check(cards()===expected,'Website '+label+' expected '+expected+' cards, got '+cards());
  }
  // Compare displayed order with the full list after narrowing several filters.
  const headings = () => [...collection.innerHTML.matchAll(/<h4>(.*?)<\/h4>/g)].map(m=>m[1]);
  const defaults = headings();
  get('ownership').value='all';
  test('all editions',rows.length);
  const full = headings();
  const {card,recoverCover} = vm.runInContext('({card,recoverCover})',context);
  for (const p of puzzles) {
    const box = p.photos.find(path=>path.startsWith('images/box/'));
    const original = p.hintBox || (box && new URL(box,'https://example.invalid/').href);
    if (!original) continue;
    const markup = card(p);
    const link = markup.match(/class="cover" href="([^"]+)"/)?.[1]?.replaceAll('&amp;','&');
    const preview = markup.match(/<img [^>]*src="([^"]+)"/)?.[1]?.replaceAll('&amp;','&');
    check(link===original,'Full-size cover link '+p.id);
    if (p.owned && original.startsWith('https://example.invalid/images/')) {
      check(preview==='https://example.invalid/images/thumbnails/'+p.id+'.webp','Local preview '+p.id);
    } else if (original.startsWith('https://wasgij.com/cdn/shop/files/')) {
      const resized = new URL(original);
      resized.searchParams.set('width','768');
      check(preview===resized.href,'Publisher preview '+p.id);
    } else check(preview===original,'Unexpected artwork change '+p.id);
  }
  // Simulate a failed preview, a failed original and a missing archive box.
  const link = {href:'https://example.org/full.jpg',removeAttribute(){this.href=''}};
  const note = {remove(){}};
  const img = {src:'https://example.org/preview.webp',dataset:{fallback:'https://example.org/box.jpg'},
    closest:selector=>selector==='a'?link:{querySelector:()=>note}};
  recoverCover(img);
  check(img.src==='https://example.org/full.jpg' && img.src===link.href,'Retry original');
  recoverCover(img);
  check(img.src===img.dataset.fallback && link.href===img.src,'Archive image fallback');
  recoverCover(img);
  check(!link.href && link.textContent==='Box image unavailable','Stop after missing box');
  const subset = list => {
    let offset = 0;
    return list.every(h=>{
      const index = full.indexOf(h,offset);
      offset = index+1;
      return index>=0;
    });
  };
  check(subset(defaults),'Owned view changes the order of editions');
  for (const section of collection.innerHTML.split('<section class="series">').slice(1)) {
    let special = false, previous = -1, year = Infinity;
    for (const [,heading] of section.matchAll(/<h4>(.*?)<\/h4>/g)) {
      const number = heading.match(/^No\.(\d+) —/);
      const advent = heading.match(/^Advent Calendar (\d{4})/);
      if (number) {
        check(!special && Number(number[1])>=previous,'Website numeric order '+heading);
        previous = Number(number[1]);
      } else special=true;
      if (advent) {
        check(Number(advent[1])<year,'Advent calendar order '+heading);
        year=Number(advent[1]);
      }
    }
  }
  get('ownership').value='owned';
  const done = owned.filter(o=>o.done).length;
  for (const [status,n] of [['completed',done],['remaining',owned.length-done],['partial',owned.filter(o=>o.partial).length]]) {
    get('status').value=status;
    test(status,n);
  }
  get('ownership').value='unowned';
  get('ownership').change();
  test('unowned',rows.length-owned.length);
  get('ownership').value='all';
  test('all',rows.length);
  for (const m of collection.innerHTML.matchAll(/https:\/\/example\.invalid\/(images\/[^"]+)/g))
    check(files.has(decodeURIComponent(m[1])),'Website missing image '+m[1]);
  const all = get('all-pieces');
  all.checked=false;
  get('pieces').change({target:all});
  test('none selected',0);
  for (const box of boxes) {
    box.checked=true;
    get('pieces').change({target:box});
    test(box.value,rows.filter(r=>r.group===box.value).length);
    check(all.indeterminate===(boxes.length>1),'Select-all state '+box.value);
    box.checked=false;
  }
  all.checked=true;
  get('pieces').change({target:all});
  test('select all',rows.length);
  for (const s of new Set(rows.map(r=>r.display))) {
    get('nav').click({target:{tagName:'BUTTON',dataset:{series:s}}});
    test(s,rows.filter(r=>r.display===s).length);
  }
  get('nav').click({target:{tagName:'BUTTON',dataset:{series:'All'}}});
  // Use real catalogue data to check that series, size, ownership, status
  // and search remain active simultaneously.
  const sample = owned.find(r=>r.done && r.t);
  if (sample) {
    get('nav').click({target:{tagName:'BUTTON',dataset:{series:sample.display}}});
    get('ownership').value='owned';
    get('status').value='completed';
    for (const box of boxes) box.checked=box.value===sample.group;
    get('search').value=sample.t;
    test('combined filters',owned.filter(r=>r.done && r.display===sample.display &&
      r.group===sample.group && r.t.toLowerCase().includes(sample.t.toLowerCase())).length);
    check(subset(headings()),'Combined filters change website order');
    get('ownership').value='unowned';
    test('unowned and completed',0);
    get('ownership').value='all';
    get('status').value='all';
    get('nav').click({target:{tagName:'BUTTON',dataset:{series:'All'}}});
    get('pieces').change({target:all});
  }
  const shared = known.find(r=>known.some(other=>other!==r && other.art===r.art));
  if (shared) {
    get('search').value=shared.art;
    test('shared artwork search',known.filter(r=>r.art===shared.art).length);
    get('search').value=shared.uid;
    test('edition search',1);
  }
  for (const r of known.filter(r=>r.item)) {
    get('search').value=r.item;
    test('item '+r.item,1);
  }
}
