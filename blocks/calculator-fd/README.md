# calculator-fd

Custom **calculator** block. Purpose: Working fixed-deposit calculator (customer pill toggle with any labels, e.g. General / Senior Citizen or Callable FD / Non-Callable FD, payout options, rate slabs) that also covers the savings-account interest calculator; inputs and results are built and computed in the browser.

## Authoring (Document Authoring)

Model: `standalone`

Single block table. Content: all rows optional, any order: heading row (block title); calculator key row ('fixed-deposit' or 'savings-account'; anything containing 'saving' switches to the savings calculator); 'Customer | General | Senior Citizen' (any labels and any number, e.g. 'Customer | Callable FD | Non-Callable FD'; a label containing 'Senior' gets the senior rate / premium); 'Senior Citizen premium | 0.50'; 'Amount to be saved | default | min | max | step'; 'Amount presets | 1L | 3L | 5L | 10L' (K, L and Cr suffixes allowed); 'Interest Payout | On Maturity | Monthly | Quarterly'; 'Deposit Tenure | years | months | days' (defaults); 'Interest Rate | default | min | max | step'; rate slab rows 'Rate | <tenure slab> | <rate of customer 1 %> | <rate of customer 2 %> ... | Highest' (one rate column per customer; for General / Senior Citizen this is the general and senior rate) or customer-specific slabs 'Rate | <customer label> | <tenure slab> | <rate %> | Highest' (that customer then shows only its own slabs) (slab like '2Y 1D to 3Y' using Y/M/D; senior and Highest cells optional; 'Rate | all | 2.5' sets one rate for every tenure); results labels row (one cell, one paragraph per label: Maturity Amount, Principal Amount, Total Interest, Interest Rate, Effective yield, Maturity Date, Duration); related-features row (one cell, short paragraphs or list items that are not result labels); CTA row (links only, several allowed); disclaimer rows (remaining text); optional 'currency | INR' and 'locale | en-IN'; optional 'Maturity date | <field label>' (adds an FD maturity date picker after an OR next to Years / Months / Days); optional 'Amount in words | yes' (amount in words under the amount box, Indian system); optional 'Amount ticks | 10k | 25L | 50L | 75L | 1Cr (70%) | 500Cr' (tick labels under the amount slider; '(n%)' places a tick on the track and sets the slider scale) and 'Rate ticks | ...' (interest rate slider).

## Supported variations

No variations.

## Universal Editor fields

N/A (Document Authoring project)

## Interest Rate slider

The Interest Rate slider is shown only when no tenure rate slabs are authored (savings mode, a single `Rate | all | 2.5` row, or no Rate rows). With slabs, the rate comes from the selected slab or the tenure, as on the source, and the slider is omitted.

## Customer labels and per-customer rates

The Customer row accepts any labels and any number of them: `Customer | General | Senior Citizen` or `Customer | Callable FD | Non-Callable FD`. A label containing "Senior" gets the senior behaviour: that rate column, or the rate plus the `Senior Citizen premium`.

Rates per customer can be authored in two ways:

1. **One column per customer** (same tenure slabs): `Rate | 2Y 1D to 3Y | 6.55 | 7.05`. The first rate is for the first customer, the second rate for the second customer, and so on. A blank cell falls back to the first rate, or to rate plus premium for a Senior customer. For `General | Senior Citizen` this is the existing `general | senior` row, so existing pages behave exactly as before.
2. **Customer-specific slabs** (different tenures): `Rate | Non-Callable FD | 2Y 1D to 3Y | 7.05 | Highest`. That customer then shows only its own slab cards. Customers without tagged slabs use the untagged ones.

Switching customer re-selects the slab that matches the current tenure. If none matches, it uses the customer's Highest (or first) slab rate.

Example (business-banking):

| Calculator FD | | | | |
| --- | --- | --- | --- | --- |
| Fixed Deposit calculator (heading) | | | | |
| Customer | Callable FD | Non-Callable FD | | |
| Principal amount | 10,00,000 | 10,000 | 5000000000 | |
| Interest Payout | On Maturity | Monthly | Quarterly | |
| Rate | 2Y 1D to 3Y | 6.55 | 7.05 | |
| Rate | 3Y 1D to 5Y | 6.60 | 7.20 | Highest |
| Rate | 5Y 1D to 10Y | 6.60 | 7.10 | |
| [Open fixed deposit](...) [View interest rates](...) | | | | |

Not modelled: separate amount ranges or presets per customer (on the source, Non-Callable FD starts at 3 Cr). One Amount row applies to all customers.

## Optional rows: maturity date and amount in words

Both rows are optional. Without them the block renders exactly as before.

| Calculator FD | |
| --- | --- |
| Maturity date | FD maturity date |
| Amount in words | yes |

- **Maturity date | <label>**: adds a date field (native `input type="date"`, label from the second cell, default "FD maturity date") after an "OR" divider next to Years / Months / Days. Picking a date sets the tenure from today in years, months and days (the same calendar arithmetic as the Maturity Date result) and re-selects the matching rate slab. Changing the tenure or clicking a slab card updates the date. The date can be from tomorrow up to the maximum tenure (10 years for FD). The picker shows the date in the visitor's browser format.
- **Amount in words | yes**: shows the amount in words under the amount box, in the Indian system (Thousand, Lakh, Crore): 5,00,000 reads "Five Lakh", 1,23,45,678 reads "One Crore Twenty Three Lakh Forty Five Thousand Six Hundred and Seventy Eight", 500 Cr reads "Five Hundred Crore". Any other value (`no`) turns it off.

A two-cell row whose first cell is exactly "Maturity date" (or "FD maturity date") now adds the date field. To rename the Maturity Date result, use the results labels row (one cell, one paragraph per label) instead.

## Optional row: Amount ticks (uneven slider scale)

The source FD amount slider is not linear: its ticks `10k 25L 50L 75L 1Cr 500Cr` sit at 0%, 17.4%, 35%, 52.5%, 70% and 100%, so 10k to 1Cr fills the first 70% of the track and 1Cr to 500Cr the rest.

| Calculator FD | | | | | | |
| --- | --- | --- | --- | --- | --- | --- |
| Amount ticks | 10k | 25L | 50L | 75L | 1Cr (70%) | 500Cr |

- Each cell is a tick label (K, L and Cr allowed). A label may carry its position on the track in percent, `1Cr (70%)` or `1Cr @ 70%`.
- The slider scale is linear between the positioned ticks, with the minimum at 0% and the maximum at 100%; ticks without a position are placed by value. With the row above, 25L, 50L and 75L land at 17.4%, 35% and 52.5%, as on the source, and 5,00,000 sits at 3.4% of the track.
- Clicking a tick label sets the amount (and highlights the matching amount preset, e.g. 1Cr).
- Ticks outside the amount row's min / max are ignored.
- Without the row the slider keeps its previous scale: logarithmic for wide ranges (min / max labels under the track), linear otherwise (with tick labels derived from min / max, as in calculator-loan-emi).
- `Rate ticks | 0% | 5% | 10%` does the same for the interest-rate slider (savings mode). Without it the rate slider gets derived ticks; its value box shows `%`.

The import parser writes the row from the source tick buttons (`.line-container .point`: label, `data-x` value and `left` position), adding `(n%)` only to ticks the source places off the straight line (1Cr on the FD calculators; none on the savings calculator, which is linear).
