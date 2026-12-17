import {test} from 'node:test';
import assert from 'node:assert/strict';
import {generate} from './generate.mjs';

const region = name => '<!-- BEGIN GENERATED '+name+' -->\nold\n<!-- END GENERATED '+name+' -->';
const readme = 'Manual introduction\n'+region('statistics')+'\nManual footer';
const collection = region('overview')+'\nManual commentary\n'+region('puzzles');
const box = {uid:'W0001',s:'Original',display:'Original',n:'21',p:'2x1000',group:'1000',
  t:'Football Fever!',box:'images/box/Football Fever! (1000) - Box.jpg',
  notes:'Keep this note.',done:true,partial:true,progress:'1 of 2',
  photos:['images/puzzle/Football Fever! (1000) - Puzzle2.jpg']};
const catalogue = new Map([
  ['first',{uid:'W0001',reference:'https://example.org/cover.jpg'}],
  ['second',{uid:'W0002',reference:''}]
]);

test('preserves prose, records numbered photos and counts partial sets once',()=>{
  const result = generate(readme,collection,[box],catalogue);
  assert.match(result.readme,/^Manual introduction/);
  assert.match(result.readme,/Manual footer$/);
  assert.match(result.readme,/1 ever owned.*2 known editions.*1 never owned/);
  assert.match(result.collection,/Manual commentary/);
  assert.match(result.collection,/Partial - 1 of 2 complete/);
  assert.match(result.collection,/Keep this note/);
  assert.match(result.collection,/Hint box image: https:\/\/example.org\/cover.jpg/);
  assert.match(result.collection,/Football%20Fever!%20\(1000\)%20-%20Puzzle2.jpg/);
  assert.doesNotMatch(result.collection,/Puzzle1\.jpg/);
  assert.deepEqual(generate(result.readme,result.collection,[box],catalogue),result);
});

test('completion updates totals, links and partial status without adding a box',()=>{
  const photos = [box.photos[0].replace('Puzzle2','Puzzle1'),...box.photos];
  const complete = {...box,photos,partial:false,progress:'2 of 2'};
  const initial = generate(readme,collection,[box],catalogue);
  const result = generate(initial.readme,initial.collection,[complete],catalogue);
  assert.doesNotMatch(result.readme,/Partially completed/);
  assert.match(result.collection,/Completed \(2 of 2 puzzles\)/);
  assert.match(result.collection,/Puzzle1\.jpg[^]*Puzzle2\.jpg/);
  assert.match(result.collection,/\| 1000 pieces \| 1 \| 1 \| 0 \|/);
  const unfinished = {...box,photos:[],partial:false,progress:'',done:false};
  const reset = generate(readme,collection,[unfinished],catalogue);
  assert.match(reset.readme,/0 count towards completion \(0\.0%\)/);
  assert.doesNotMatch(reset.collection,/images\/puzzle/);
});

test('rejects missing, duplicate and reversed boundaries',()=>{
  for (const invalid of ['',readme+readme,readme.split('\n').reverse().join('\n')])
    assert.throws(()=>generate(invalid,collection,[box],catalogue),/markers/);
  assert.throws(()=>generate(readme,region('overview'),[box],catalogue),/markers/);
});
