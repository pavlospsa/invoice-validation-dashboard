import {sample} from './sample.mjs';
import {parseEuro, inspect, filterRows, summary, exportCSV} from './invoices.mjs';

const $ = id => document.getElementById(id);
const labels = {missing: 'Missing VAT', mismatch: 'Mismatch', balanced: 'Balanced'};
const euro = new Intl.NumberFormat('en-IE', {style:'currency', currency:'EUR'});
const money = cents => euro.format(cents / 100);
const date = new Intl.DateTimeFormat('en-GB', {dateStyle:'medium',timeZone:'UTC'});
const displayDate = iso => date.format(new Date(iso + 'T00:00:00Z'));
const plural = n => n === 1 ? 'invoice' : 'invoices';
const suppliers = [...new Set(sample.map(row => row.supplier))].sort();
for (const name of suppliers) $('supplier').add(new Option(name,name));

let rows, visible, editing;
const selected = new Set();

function updateSelection() {
  const count = selected.size;
  const eligible = visible.filter(row => inspect(row) === 'balanced').length;
  $('all').checked = count > 0 && count === eligible;
  $('all').indeterminate = count > 0 && count < eligible;
  $('all').disabled = !eligible;
  $('export').disabled = !count;
  $('exportLabel').textContent = count ? 'Export CSV (' + count + ')' : 'Export CSV';
  $('selection').textContent = count + ' of ' + eligible + ' eligible selected';
}

function renderRow(row) {
  const tr = $('row').content.firstElementChild.cloneNode(true);
  const el = selector => tr.querySelector(selector);
  const result = inspect(row);
  tr.dataset.state = result;
  el('.supplier').textContent = row.supplier;
  el('.id').textContent = row.id;
  el('.logo').textContent = row.id.slice(0,2);
  el('.logo').dataset.color = suppliers.indexOf(row.supplier);
  el('.issued').textContent = displayDate(row.issued);
  el('.net').textContent = money(row.net);
  el('.tax').textContent = row.vat === null ? '—' : money(row.vat);
  el('.total').textContent = money(row.total);
  el('.pill').textContent = labels[result];
  const check = el('input');
  check.setAttribute('aria-label', 'Select ' + row.id);
  check.disabled = result !== 'balanced';
  check.checked = selected.has(row.id);
  check.onchange = () => {
    if (check.checked) selected.add(row.id);
    else selected.delete(row.id);
    updateSelection();
  };
  const button = el('button');
  button.textContent = result === 'balanced' ? 'Details' : 'Review';
  button.setAttribute('aria-label', button.textContent + ' for ' + row.id);
  button.onclick = () => openReview(row);
  return tr;
}

function render() {
  visible = filterRows(rows, {
    month:$('month').value, supplier:$('supplier').value, status:$('status').value
  });
  const {total, vat, flagged} = summary(visible);
  const missing = visible.filter(row => inspect(row) === 'missing').length;
  $('gross').textContent = money(total);
  $('vat').textContent = money(vat);
  $('count').textContent = visible.length + ' ' + plural(visible.length) + ' by issue date';
  $('flagged').textContent = flagged;
  $('coverage').textContent = 'Across ' + (visible.length-flagged) + ' balanced ' + plural(visible.length-flagged);
  $('breakdown').textContent = flagged
    ? missing + ' missing VAT · ' + (flagged-missing) + ' mismatched'
    : visible.length ? 'All totals match' : 'No invoices in view';
  $('rows').replaceChildren(...visible.map(renderRow));
  $('empty').hidden = visible.length !== 0;
  updateSelection();
}

function reset() {
  rows = sample.map(row => ({...row}));
  $('filters').reset();
  selected.clear();
  selected.add('CR-046');
  selected.add('SG-903');
  render();
}

function openReview(row) {
  editing = row;
  $('ref').textContent = row.id + ' · ' + labels[inspect(row)];
  $('heading').textContent = row.supplier;
  $('issuedDate').textContent = displayDate(row.issued);
  $('filedDate').textContent = displayDate(row.filed);
  $('netAmount').textContent = money(row.net);
  $('invoiceTotal').textContent = money(row.total);
  $('difference').textContent = money(row.total - row.net);
  $('amount').value = row.vat === null ? '' : (row.vat / 100).toFixed(2);
  validateChange();
  $('detail').showModal();
  $('amount').focus();
}

function validateChange() {
  const value = $('amount').value;
  let message = '';
  try {
    const vat = parseEuro(value);
    if (inspect({...editing,vat}) !== 'balanced') message = 'Net plus VAT must match the invoice total.';
    else if (vat === editing.vat) message = 'This invoice already balances.';
  } catch (error) {
    message = value.trim() ? error.message : 'Use the difference above to correct this sample.';
  }
  $('save').disabled = Boolean(message);
  $('hint').textContent = message || 'The amounts match. You can save this correction.';
  return !message;
}

$('cancel').onclick = () => $('detail').close();
$('amount').oninput = validateChange;
$('review').onsubmit = event => {
  event.preventDefault();
  if (!validateChange()) return;
  editing.vat = parseEuro($('amount').value);
  $('detail').close();
  render();
  const index = visible.indexOf(editing);
  const target = index < 0 ? $('status') : $('rows').rows[index].querySelector('input');
  target.focus();
  $('notice').textContent = editing.id + ' now balances.' + (index < 0 ? ' Hidden by the status filter.' : '');
};

$('filters').onchange = () => {
  selected.clear(); // Never export hidden rows after a filter change.
  render();
};
$('all').onchange = () => {
  selected.clear();
  if ($('all').checked) {
    for (const row of visible) if (inspect(row) === 'balanced') selected.add(row.id);
  }
  $('rows').replaceChildren(...visible.map(renderRow));
  updateSelection();
};
$('export').onclick = () => {
  const data = exportCSV(visible.filter(row => selected.has(row.id)));
  const url = URL.createObjectURL(new Blob(['\uFEFF', data], {type:'text/csv;charset=utf-8'}));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'invoices-' + ($('month').value || 'all') + '.csv';
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  $('notice').textContent = 'CSV prepared for ' + selected.size + ' ' + plural(selected.size) + '.';
};
$('reset').onclick = reset;
reset();
