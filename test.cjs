const { readFileSync } = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const html = readFileSync('index.html', 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
const context = { module: { exports: {} }, TextDecoder, Blob, DecompressionStream };
vm.runInNewContext(script, context);
const { validDay, addDays, entries, metrics, weekdayCounts, dailyTimeValues, parseLoop, parseCsv, readLoopZip } = context.module.exports;
assert.equal(validDay('2024-02-29'), true);
assert.equal(validDay('2023-02-29'), false);
assert.equal(addDays('2024-02-28', 1), '2024-02-29');
assert.equal(addDays('2024-03-01', -1), '2024-02-29');
const input = { countOnDay: { '2024-02-27': 1, '2024-02-28': 2, '2024-02-29': 0, '2024-03-01': 4, '2024-03-03': 1, '2024-03-04': -1, 'bad': 5 } };
const rows = entries(input, '2024-02-27', '2024-03-03');
assert.equal(JSON.stringify(metrics(rows)), JSON.stringify({ active: 4, recorded: 5, total: 8, best: 2 }));
assert.equal(entries(input, '2024-03-01', '2024-03-04').length, 2);
assert.equal(metrics([]).best, 0);
assert.equal(JSON.stringify(weekdayCounts(rows)), JSON.stringify([0,1,1,0,1,0,1]));
assert.equal(JSON.stringify(dailyTimeValues([['2024-02-28',60000],['2024-03-01',0]],'2024-02-27','2024-03-01')), JSON.stringify([['2024-02-27',0,false],['2024-02-28',60000,true],['2024-02-29',0,false],['2024-03-01',0,true]]));
assert.equal(JSON.stringify(dailyTimeValues([],'2024-01-01','2024-01-01')), JSON.stringify([['2024-01-01',0,false]]));
const habitsCsv = 'Position,Name,Type,Unit,Target Type,Target Value,Archived?\n001,"Ler, livro",NUMERICAL,min,AT_LEAST,15,false\n002,Rotina,YES_NO,,,,false\n';
const marksCsv = 'Date,"Ler, livro",Rotina,\n2026-01-02,30000,YES_MANUAL,\n2026-01-01,NO,YES_AUTO,\n';
const imported = parseLoop(habitsCsv, marksCsv);
assert.equal(imported[0].type, 'StopWatch');
assert.equal(imported[0].target, 900000);
assert.equal(JSON.stringify(imported[0].entries), JSON.stringify([['2026-01-02',1800000],['2026-01-01',0]]));
assert.equal(JSON.stringify(imported[1].entries), JSON.stringify([['2026-01-02',1]]));
assert.throws(() => parseLoop(habitsCsv, marksCsv + '2026-01-02,1,NO,\n'), /duplicada/);
assert.throws(() => parseCsv('"não fechado'), /aspas/);
if (process.env.LOOP_SAMPLE_DIR) {
  const path = require('node:path');
  const dir = process.env.LOOP_SAMPLE_DIR;
  const sample = parseLoop(readFileSync(path.join(dir,'Habits.csv'),'utf8'), readFileSync(path.join(dir,'Checkmarks.csv'),'utf8'));
  assert.ok(sample.length > 0);
  assert.ok(sample.some(item => item.entries.length > 0));
}
assert.equal(JSON.parse(readFileSync('manifest.json')).iFrame, true);

async function testImportHost() {
  const stored = [{id:'existing',title:'Existente',type:'ClickCounter',countOnDay:{'2026-01-01':9}},{id:'timer',title:'Tempo',type:'StopWatch',countOnDay:{}}];
  let handler;
  const api = {
    onMessage(fn) { handler=fn; },
    async getAllSimpleCounters() { return stored; },
    async updateSimpleCounter(id,changes) { Object.assign(stored.find(c=>c.id===id),changes); },
  };
  vm.runInNewContext(readFileSync('plugin.js','utf8'), {PluginAPI:api});
  const result=await handler({kind:'habit-explorer:import-existing',habits:[{id:'existing',type:'ClickCounter',entries:[['2026-01-01',1],['2026-01-02',1]]},{id:'timer',type:'StopWatch',entries:[['2026-01-02',1800000]]}]});
  assert.equal(result.skipped,1); assert.equal(result.updated,2); assert.equal(result.added,2);
  assert.equal(stored[0].countOnDay['2026-01-01'],9);
  assert.equal(stored[0].countOnDay['2026-01-02'],1);
  assert.equal(stored[1].countOnDay['2026-01-02'],1800000);
  await assert.rejects(handler({kind:'habit-explorer:import-existing',habits:[{id:'existing',type:'ClickCounter',entries:[['2026-02-30',1]]}]}), /inválida/);
  await assert.rejects(handler({kind:'habit-explorer:import-existing',habits:[{id:'loop_legacy',type:'ClickCounter',entries:[]}]}), /inválidos/);
  await assert.rejects(handler({kind:'habit-explorer:import-existing',habits:[{id:'existing',type:'StopWatch',entries:[]}]}), /incompatível/);
  assert.equal(stored.length,2);
}

async function testZip() {
  const { deflateRawSync } = require('node:zlib');
  const local=[], central=[]; let offset=0;
  for (const [name,text] of [['Habits.csv',habitsCsv],['Checkmarks.csv',marksCsv],['001 Sample/Checkmarks.csv','Date,Value\n']]) {
    const filename=Buffer.from(name), data=Buffer.from(text), compressed=deflateRawSync(data);
    let crc=0xffffffff; for(const byte of data){crc^=byte;for(let i=0;i<8;i++)crc=(crc>>>1)^(0xedb88320 & -(crc&1));} crc=(crc^0xffffffff)>>>0;
    const lh=Buffer.alloc(30); lh.writeUInt32LE(0x04034b50,0); lh.writeUInt16LE(8,8); lh.writeUInt32LE(crc,14); lh.writeUInt32LE(compressed.length,18); lh.writeUInt32LE(data.length,22); lh.writeUInt16LE(filename.length,26);
    const ch=Buffer.alloc(46); ch.writeUInt32LE(0x02014b50,0); ch.writeUInt16LE(8,10); ch.writeUInt32LE(crc,16); ch.writeUInt32LE(compressed.length,20); ch.writeUInt32LE(data.length,24); ch.writeUInt16LE(filename.length,28); ch.writeUInt32LE(offset,42);
    local.push(lh,filename,compressed); central.push(ch,filename); offset+=lh.length+filename.length+compressed.length;
  }
  const directory=Buffer.concat(central), end=Buffer.alloc(22); end.writeUInt32LE(0x06054b50,0); end.writeUInt16LE(3,8); end.writeUInt16LE(3,10); end.writeUInt32LE(directory.length,12); end.writeUInt32LE(offset,16);
  const data=Buffer.concat([...local,directory,end]);
  const file={size:data.length,async arrayBuffer(){return data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength);}};
  const result=await readLoopZip(file);
  assert.equal(result['Habits.csv'],habitsCsv); assert.equal(result['Checkmarks.csv'],marksCsv);
  assert.equal(parseLoop(result['Habits.csv'],result['Checkmarks.csv']).length,2);
}
Promise.all([testImportHost(),testZip()]).then(()=>console.log('Testes de datas, CSV, ZIP e importação passaram.'),error=>{ console.error(error); process.exitCode=1; });
