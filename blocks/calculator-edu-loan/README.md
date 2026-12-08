# calculator-edu-loan

Custom **calculator** block. Purpose: Working education loan EMI and Section 80E tax-benefit calculator; inputs and results are built and computed in the browser.

## Authoring (Document Authoring)

Model: `standalone`

Single block table. Content: all rows optional, any order: heading row (calculator title); calculator key row (e.g. "education-loan"); input rows "Loan Amount | default | min | max | step", "Interest Rate | ...", "Loan Tenure | ...", "Tax Slab | ..." (values are numbers, commas allowed); optional group label rows "Loan Details" / "Tax Benefit"; results labels row (one cell, one paragraph per label: Monthly EMI, Total Interest, Total Payable, Tax Rebate, Effective Loan ROI); CTA row (link only); disclaimer row (remaining text, links allowed); optional "currency | INR" and "locale | en-IN" rows; optional "<input label> ticks | 1L | 10L | 1Cr" rows (tick labels) and "Amount in words | no".

## Slider details

Shared with calculator-loan-emi and calculator-fd (`scripts/calculator-slider.js`; see the calculator-loan-emi README, "Slider details"). Every slider gets tick labels under the track (clickable, derived from min / max, e.g. `50k 20L 40L 60L 80L 1Cr`), the value boxes show `10,00,000`, `9.5%` and `10 Years`, and the amount shows in words under its box ("Ten Lakh"). Optional rows: `Loan Amount ticks | 1L | 10L | 50L | 1Cr | 2Cr` (labels with K / L / Cr / %; `1Cr (70%)` pins a tick to a track position and bends the scale there) and `Amount in words | no`.

The source widget (campus-power) does not render its sliders on the live site (a script error stops it), so the import writes no ticks row and the block derives them.

## Supported variations

No variations.

## Universal Editor fields

N/A (Document Authoring project)
