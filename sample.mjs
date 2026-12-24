// Fictional supplier names, document references, dates and amounts.
// The total is a separate source field so missing or mistyped VAT stays visible.
export const sample = [
  ['MV-108', 'Mallow Vale', '2027-06-07', '2027-06-07', 43200, 8640, 51840],
  ['CR-047', 'Cove & Reed', '2027-06-03', '2027-06-06', 11000, null, 13200],
  ['PD-326', 'Pebble Drift', '2027-06-02', '2027-06-04', 28600, 5720, 34320],
  ['MV-107', 'Mallow Vale', '2027-05-31', '2027-06-02', 48000, null, 57600],
  ['CR-046', 'Cove & Reed', '2027-05-28', '2027-05-29', 13550, 2710, 16260],
  ['PD-325', 'Pebble Drift', '2027-05-25', '2027-05-26', 62000, 14200, 74400],
  ['SG-903', 'Sage Grove', '2027-05-21', '2027-05-22', 22400, 4480, 26880],
  ['MV-102', 'Mallow Vale', '2027-05-18', '2027-05-19', 16000, 3200, 19200],
  ['CR-041', 'Cove & Reed', '2027-05-14', '2027-05-15', 7130, 1426, 8556],
  ['PD-320', 'Pebble Drift', '2027-05-09', '2027-05-10', 79500, 15900, 95400],
  ['SG-900', 'Sage Grove', '2027-05-02', '2027-05-05', 9500, 0, 9500]
].map(([id, supplier, issued, filed, net, vat, total]) => ({id, supplier, issued, filed, net, vat, total}));
