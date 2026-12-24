# Invoice validation dashboard

A supplier invoice arrives on May 31 and gets filed on June 2. Which month should it appear in? This small browser app uses the issue date, flags arithmetic discrepancies and exports only the balanced invoices you select.

[Open the live demo](https://pavlospsa.github.io/invoice-validation-dashboard/)

![Invoice review showing eight sample invoices in May, one missing VAT amount and one mismatch](preview.png)

## Try a month-end review

1. Open **MV-107** in May. Its filing date is in June. Enter **96.00** as VAT to balance €480.00 net against €576.00 total.
2. Filter by **Needs review**. Invoice **PD-325** has €142.00 recorded instead of €124.00. Correct the amount and the row leaves the filtered view.
3. Switch back to **All statuses**, select the rows you want and choose **Export CSV**. Changing filters clears the selection to avoid exporting hidden rows.
4. Choose **Reset demo** to restore the fictional data and the two example selections.

## How it works

- [invoices.mjs](invoices.mjs) compares integer cents and treats missing VAT separately from zero. Gross totals cover every visible row. VAT totals include only balanced rows.
- [dashboard.mjs](dashboard.mjs) connects the filters, editable invoice details, selection and local download. The layout switches from a table to stacked records on smaller screens.
- CSV output quotes text, escapes embedded quotes and prefixes formula-like text with an apostrophe. Amounts use a decimal point and two digits.
- [sample.mjs](sample.mjs) contains eleven fictional records. Changes exist only in the current page. No invoices are uploaded or saved to a server.

The check is limited to whether net plus VAT equals the invoice total. It does not determine the correct tax rate or validate legal compliance.

## Run locally

Serve the repository directory with a static server that supports JavaScript modules. For example, with Python 3 installed, run `python -m http.server 8000 --bind 127.0.0.1` and open [the local dashboard](http://127.0.0.1:8000/).

Run `node --test` from the repository directory with Node.js 20 or newer. No packages or build step are needed. Tests cover issue dates, combined filters, decimal parsing, VAT flags, totals, corrections and CSV safety.
