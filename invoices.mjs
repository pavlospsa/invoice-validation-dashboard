// All amounts are non-negative integer euro cents. A missing VAT is distinct from zero.
export function parseEuro(input) {
  const match = /^(\d+)(?:[.,](\d{1,2}))?$/.exec(String(input).trim());
  if (!match) throw new RangeError('Enter an amount like 12.50 or 12,50.');
  const cents = Number(match[1] + (match[2] ?? '').padEnd(2, '0'));
  if (!Number.isSafeInteger(cents)) throw new RangeError('Amount is too large.');
  return cents;
}

function checkCents(amount) {
  if (!Number.isSafeInteger(amount) || amount < 0) throw new RangeError('Invalid amount in cents.');
}

export function inspect({net, vat, total}) {
  checkCents(net);
  checkCents(total);
  if (vat === null) return 'missing';
  checkCents(vat);
  return total - net === vat ? 'balanced' : 'mismatch';
}

export function filterRows(rows, {month = '', supplier = '', status = ''} = {}) {
  return rows.filter(row => {
    // ISO dates are local calendar dates. The filing month never affects the report.
    if (month && row.issued.slice(0, 7) !== month) return false;
    if (supplier && row.supplier !== supplier) return false;
    if (!status) return true;
    const result = inspect(row);
    return status === 'flagged' ? result !== 'balanced' : result === status;
  });
}

export function summary(rows) {
  let total = 0, vat = 0, flagged = 0;
  for (const row of rows) {
    total += row.total;
    if (inspect(row) === 'balanced') vat += row.vat;
    else flagged++;
  }
  checkCents(total);
  checkCents(vat);
  return {total, vat, flagged};
}

function decimal(cents) {
  return Math.floor(cents / 100) + '.' + String(cents % 100).padStart(2, '0');
}

// Quote text and prevent spreadsheet apps from evaluating formula-like cell values.
function quote(text) {
  const value = String(text);
  const safe = /^[\s\u0000-\u001f]*[=+\-@＝＋－＠]|^[\t\r\n]/u.test(value) ? "'" + value : value;
  return '"' + safe.replaceAll('"', '""') + '"';
}

export function exportCSV(rows) {
  if (!rows.length) throw new RangeError('Select a balanced invoice first.');
  const lines = ['Invoice,Supplier,Issued,Filed,Net EUR,VAT EUR,Total EUR'];
  for (const row of rows) {
    if (inspect(row) !== 'balanced') throw new RangeError('Resolve flagged invoices before export.');
    lines.push([
      quote(row.id), quote(row.supplier), quote(row.issued), quote(row.filed),
      decimal(row.net), decimal(row.vat), decimal(row.total)
    ].join(','));
  }
  return lines.join('\r\n') + '\r\n';
}
