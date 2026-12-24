import test from 'node:test';
import assert from 'node:assert/strict';
import {parseEuro, inspect, filterRows, summary, exportCSV} from './invoices.mjs';
import {sample} from './sample.mjs';

const may = filterRows(sample, {month:'2027-05'});
const ok = may.find(row => row.id === 'CR-046');

test('May closes on the issue date even if the invoice was filed in June', () => {
  const late = sample.find(row => row.id === 'MV-107');
  assert.equal(late.filed, '2027-06-02');
  assert.ok(may.includes(late));
  assert.ok(!filterRows(sample, {month:'2027-06'}).includes(late));
  assert.equal(may.length, 8);
});

test('month, supplier and review filters compose', () => {
  assert.deepEqual(filterRows(sample, {month:'2027-05',supplier:'Mallow Vale',status:'flagged'}).map(x => x.id), ['MV-107']);
  assert.deepEqual(filterRows(may, {supplier:'Sage Grove',status:'missing'}), []);
  assert.equal(filterRows(may, {status:'mismatch'})[0].id, 'PD-325');
});

test('missing VAT is different from zero VAT', () => {
  assert.equal(inspect({net:1200,vat:null,total:1200}), 'missing');
  assert.equal(inspect({net:1200,vat:0,total:1200}), 'balanced');
});

test('a one-cent discrepancy is flagged', () => {
  assert.equal(inspect(ok), 'balanced');
  assert.equal(inspect({...ok,vat:ok.vat-1}), 'mismatch');
  assert.equal(inspect({...ok,vat:ok.vat+1}), 'mismatch');
});

test('decimal inputs become exact cents with no implicit rounding', () => {
  for (const [text,cents] of [['1.05',105],['1,05',105],['1.5',150],['0',0],[' 0.01 ',1]]) {
    assert.equal(parseEuro(text), cents);
  }
  for (const text of ['', '1,200.3','1.005','-5','1e3','1.', '90071992547409.92']) {
    assert.throws(() => parseEuro(text), RangeError);
  }
});

test('invalid amounts do not become plausible totals', () => {
  for (const bad of [NaN, -1, 0.01, undefined, Infinity, Number.MAX_SAFE_INTEGER+1]) {
    assert.throws(() => inspect({...ok, vat:bad}), RangeError);
  }
  assert.throws(() => summary([ok,{...ok, total:Number.MAX_SAFE_INTEGER}]), RangeError);
});

test('VAT total excludes unresolved rows while gross total includes them', () => {
  assert.deepEqual(summary([ok,may[0],may[2]]), {total:148260,vat:2710,flagged:2});
  assert.deepEqual(summary([]), {total:0,vat:0,flagged:0});
  assert.equal(summary(may).flagged, 2);
});

test('correction makes a previously flagged row eligible', () => {
  const fixed = {...may[0], vat:parseEuro('96.00')};
  assert.equal(inspect(fixed), 'balanced');
  assert.match(exportCSV([fixed]), /480\.00,96\.00,576\.00\r\n$/);
});

test('CSV rejects unresolved and empty selections', () => {
  assert.throws(() => exportCSV([ok,may[0]]), RangeError);
  assert.throws(() => exportCSV([may[2]]), RangeError);
  assert.throws(() => exportCSV([]), RangeError);
});

test('CSV quotes separators, line breaks and double quotes, and protects text fields', () => {
  const csv = exportCSV([{...ok, id:'=1+1', supplier:'Cafe, "Blue"\nStore'}]);
  assert.ok(csv.includes('"\'=1+1","Cafe, ""Blue""\nStore"'));
  for (const prefix of ['=','-','+','@',' \t=','\n','＝']) {
    assert.ok(exportCSV([{...ok,supplier:prefix+'example'}]).includes('"\'' + prefix + 'example"'));
  }
  assert.ok(csv.endsWith('135.50,27.10,162.60\r\n'));
});
