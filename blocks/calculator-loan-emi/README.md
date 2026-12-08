# calculator-loan-emi

Custom **calculator** block. Purpose: Working loan EMI calculator (home loan, personal loan) with an optional Eligibility tab; inputs and results are built and computed in the browser.

## Authoring (Document Authoring)

Model: `standalone`

Single block table. Content: all rows optional, any order within a tab: heading row (block title before any Tab row, panel heading after one); calculator key row (e.g. "home-loan"); tab rows "Tab | EMI" / "Tab | Eligibility" (rows after a tab row belong to it; unsupported tabs such as Affordability are ignored with their rows); EMI input rows "Loan Amount | default | min | max | step", "Interest Rate | ...", "Loan Tenure (Years) | ..." ("(Months)" in the label switches the unit); Eligibility input rows "Monthly Income | ...", "Existing EMIs | ...", "Interest Rate | ...", "Loan Tenure (Years) | ...", "FOIR | 50"; results labels row (one cell, one paragraph per label); CTA row (link only); disclaimer row (remaining text, links allowed); optional "currency | INR" and "locale | en-IN" rows; loan-type tabs: "Tab | <any label>" (optional icon image in the label cell) becomes an EMI tab when it has a "Rate | 10.85" row (rate shown, editable, in the results panel instead of a slider) and/or a "Tenure presets | 12M | 2Y | 5Y | Custom" row (preset buttons; values in M/Months or Y/Year; Custom reveals the tenure slider from the tab's tenure row); "Notes | text | text" lists feature notes in the results panel; a CTA row may hold several links (e.g. Details, Apply now). These quick rows also work in an EMI tab or without tabs (Tenure presets also in an Eligibility tab); optional "<input label> ticks | 20L | 1Cr (70%) | ..." rows (tick labels, see Slider details) and "Amount in words | no". A non-EMI/Eligibility tab without Rate or Tenure presets is still dropped with its rows (e.g. Affordability).

## Supported variations

No variations.

## Universal Editor fields

N/A (Document Authoring project)


## Content model in detail

Every row is optional. Values in input rows are numbers; commas, `₹` and `%` are ignored, so `50,00,000` and `8.75%` both work.

| Row | Example | Meaning |
| --- | --- | --- |
| Heading | `## Home Loan calculators` | Before any Tab row: block title. After a Tab row: that tab's panel heading. |
| Calculator key | `home-loan` | Single lowercase token; set as `data-type` on the block. |
| Tab | `Tab \| EMI`, `Tab \| Eligibility` | Starts a tab; the second cell is the tab label. Rows after it belong to it. Only EMI and Eligibility are supported; other tabs (for example `Tab \| Affordability`) are skipped together with their rows. Rows before the first Tab row go to the first tab. Without any Tab row the block is a single EMI calculator with no tab bar; with one Tab row there is also no tab bar. |
| Input | `Loan Amount \| 50,00,000 \| 20,00,000 \| 10,00,00,000 \| 1,000` | `Label \| default \| min \| max \| step`; trailing cells may be left out. The label is shown as written. |
| Results labels | one cell: `Monthly EMI` / `Total Interest` / `Total Payable` (one paragraph each) | Renames the outputs; matched by keyword, otherwise by position. `key \| Label` rows (e.g. `Monthly EMI \| EMI per month`) also work. |
| CTA | `[Apply now](/personal-banking/loans/home-loan/apply)` | A row holding only a link; shown under the results. |
| Disclaimer | `**Disclaimer:** For representation purpose only...` | Any other text row; shown below the tab's calculator. |
| Settings | `currency \| INR`, `locale \| en-IN` | Currency and number grouping (default Indian grouping, ₹). |

Input labels are recognised by keyword:

- EMI tab: amount (`amount`, `principal`), rate (`rate`, `interest`, `roi`), tenure (`tenure`, `duration`, `years`, `months`, `period`). A tenure label containing `month` (e.g. `Loan Tenure (Months)`) makes the tenure values months; otherwise they are years.
- Eligibility tab: income (`income`, `salary`), existing EMIs (`existing`, `other`, `obligation`, `emi`), rate, tenure, and `FOIR | 50` (share of income that may go to EMIs, in %; not shown as a field).

Defaults when rows are missing (home loan, from the source):

| Input | Default | Min | Max | Step |
| --- | --- | --- | --- | --- |
| Loan Amount | 20,00,000 | 20,00,000 | 10,00,00,000 | 1,000 |
| Interest Rate (% p.a.) | 8 | 7 | 18 | 0.01 |
| Loan Tenure (Years) | 5 | 1 | 30 | 1 |
| Monthly Income | 1,00,000 | 25,000 | 50,00,000 | 1,000 |
| Existing EMIs | 20,000 | 0 | 50,00,000 | 1,000 |
| Interest Rate (eligibility) | 8 | 1 | 20 | 0.05 |
| Loan Tenure (eligibility, years) | 10 | 1 | 30 | 1 |
| FOIR (%) | 50 | | | |

Calculations (r = annual rate / 12 / 100, n = tenure in months):

- Monthly EMI = P x r x (1+r)^n / ((1+r)^n - 1); Total Payable = EMI x n; Total Interest = Total Payable - P.
- Eligibility EMI = income x FOIR - existing EMIs (not below 0); Eligible Amount = EMI x ((1+r)^n - 1) / (r x (1+r)^n).

Example (home loan, two tabs):

| Calculator Loan EMI | | | | |
| --- | --- | --- | --- | --- |
| home-loan | | | | |
| Tab | EMI | | | |
| Calculate Your Monthly EMI (heading) | | | | |
| Loan amount | 20,00,000 | 20,00,000 | 10,00,00,000 | 1,000 |
| Interest rate | 8 | 7 | 18 | 0.01 |
| Loan Tenure (Years) | 5 | 1 | 30 | 1 |
| Monthly EMI / Total interest / Total payable | | | | |
| [Apply now](https://buy.icici.bank.in/...) | | | | |
| Disclaimer*: For representation purpose only. Final values may vary subject to bank's policy. | | | | |
| Tab | Eligibility | | | |
| Check your Home Loan eligibility (heading) | | | | |
| Monthly income | 1,00,000 | 25,000 | 50,00,000 | 1,000 |
| Other EMIs | 20,000 | 0 | 50,00,000 | 1,000 |
| Total eligible amount / Total EMI | | | | |
| [Apply now](/personal-banking/loans/home-loan) | | | | |

Personal loan (single EMI calculator, no tabs): `Loan Amount | 5,00,000 | 50,000 | 50,00,000 | 1,000`, `Interest Rate | 10.25 | 10.25 | 15 | 0.01`, `Loan Tenure (Months) | 12 | 12 | 72 | 1`, CTA `CHECK ELIGIBILITY`.

## Slider details (ticks, amount in words, value boxes)

Shared with calculator-edu-loan and calculator-fd (`scripts/calculator-slider.js`). Without the optional rows below, every slider still gets them:

- **Tick labels** under the track, each with a small dot on the track (source `.line-container .point`). They are derived from the input row's min / max: the minimum, multiples of a "nice" step (1, 2, 2.5 or 5 x 10^n, about five intervals) and the maximum, e.g. `50,000..50,00,000` gives `50k 10L 20L 30L 40L 50L`, `1..20 %` gives `1% 5% 10% 15% 20%`. Clicking a tick label sets the slider to that value. Below 600px the labels are 10px and the last one sits at 96% of the track (as on the source).
- **Value boxes** show the unit: amounts with Indian grouping (`20,00,000`), rates with `%` (`8%`), tenures with `Years` / `Months` (`5 Years`). Typing any of these forms works; the value is clamped to min / max when the box is left.
- **Amount in words** under every currency value box ("Twenty Lakh", Indian system, "Nine Hundred and Ninety Nine"), updated while typing and dragging.
- **Thumb states**: white 16px thumb with a 3px orange border; hover, focus and drag show a 3px light orange halo (source `.range__slider_range__input:hover / :focus`).

Optional rows:

| Row | Example | Meaning |
| --- | --- | --- |
| `<input label> ticks` | `Loan amount ticks \| 20L \| 1Cr \| 2Cr \| 4Cr \| 6Cr \| 8Cr \| 10Cr` | Tick labels of that slider instead of the derived ones (matched like the input row, by keyword; put it in the same tab). Labels accept K / L / Cr and `%`. A label may carry its track position, `1Cr (70%)` or `1Cr @ 70%`: the slider scale then bends there (piecewise linear between positioned ticks, min at 0% and max at 100%); ticks without a position are placed by value. |
| `Amount in words` | `Amount in words \| no` | Hides the amount in words (any other value shows it). Block-wide; the nri-banking widget hides it on the source. |
| `Tenure presets` | `Tenure presets \| 5 Years \| 8 Years \| 10 years \| Custom` | Now also works in an EMI or Eligibility tab (home-loan, personal-loan): the preset pills replace the tenure slider and the tab keeps its slider layout (label left, pills right-aligned from 600px; label over the pills on mobile). Below 600px the pills show short labels (`5Y`, `12M`). The legend drops a "(Years)" / "(Months)" suffix of the tenure label. `Custom` reveals the tenure slider. |

The import parser (`tools/importer/parsers/calculator-loan-emi.js`) writes a ticks row only when the source ticks differ from the derived ones (home-loan, personal-loan, nri-banking Home), and writes `Tenure presets` from the source duration options.

## Loan-type tabs (homepage "Choose Your Loan", nri-banking)

Any tab label works: `Tab | Personal`, `Tab | Home`, `Tab | Education`. The label cell may hold an icon image before the text (shown in the tab button). A tab whose label is not EMI or Eligibility becomes an EMI calculator tab **when it has a `Rate` or `Tenure presets` row**. Without one of those rows it is still dropped with its rows, as before (for example `Tab | Affordability`).

| Row | Example | Meaning |
| --- | --- | --- |
| Rate | `Rate \| 10.85` | The tab's interest rate. It shows in the results panel as "Interest rate @ 10.85 %" and the visitor can edit it in place. It replaces the interest-rate slider. |
| Tenure presets | `Tenure presets \| 12M \| 2Y \| 5Y \| Custom` | Preset buttons in place of the tenure slider. Values use M/Months or Y/Year (`12 Months`, `2 Year`). The label is shown as written. The first preset is selected. `Custom` reveals the tenure slider, configured by the tab's tenure row (e.g. `Duration (Months) \| 12 \| 6 \| 72 \| 1`) or by the defaults. |
| Notes | `Notes \| Minimal documentation \| No collateral required` | Feature notes listed in the results panel. |
| CTA | one cell: `[Details](/personal-banking/loans/personal-loan)` / `[Apply now](/.../apply)` | Several links are allowed. With two links, the first is dark orange and the second white. |

Each tab is calculated on its own: amount from its Amount row, rate from its Rate row, and tenure from the selected preset. The same rows also work in a plain EMI tab or in a block with no Tab rows. Existing blocks that have none of these rows are unchanged.

Example (homepage):

| Calculator Loan EMI | | | | |
| --- | --- | --- | --- | --- |
| Tab | (icon) Personal | | | |
| Amount | 50,000 | 50,000 | 50,00,000 | 10,000 |
| Rate | 10.25 | | | |
| Duration (Months) | 12 | 6 | 72 | 1 |
| Tenure presets | 12 Months | 2 Year | 5 Year | Custom |
| Notes | Minimal documentation | No collateral required | | |
| [Details](/personal-banking/loans/personal-loan) / [Apply now](/personal-banking/loans/personal-loan/apply) | | | | |
| Tab | (icon) Home | | | |
| Amount | 20,00,000 | 20,00,000 | 10,00,00,000 | 10,000 |
| Rate | 8.75 | | | |
| Tenure presets | 10 Year | 20 Year | Custom | |
| Notes | Online Application Process | Minimal documentation | | |
| [Details](/personal-banking/loans/home-loan) / [Apply now](https://buy.icici.bank.in/...) | | | | |

Source values (homepage): Personal 10.25%, 50,000 to 50,00,000, presets 12 Months / 2 Year / 5 Year; Home 8.75%, 20,00,000 to 10,00,00,000, presets 10 Year / 20 Year; Vehicle 9.1%, 1,00,000 to 2,00,00,000, presets 1 / 2 / 5 Year; Education 9.00%, 1,00,000 to 1,00,00,000, presets 6 Months / 1 Year / 2 Year. The Gold tab (ornament weight and carat) is a different calculator and is not modelled.

### Layout of loan-type tabs

When a block has a Rate row, or a loan-type tab (a label other than EMI / Eligibility) with Tenure presets, it uses the source card layout: title, tabs and inputs on the left, and the orange results panel beside them at full height (from 900px; stacked below). A heading authored straight above the block in the same column (for example "Choose Your Loan") becomes the block title. In these tabs the results panel shows the rate, the EMI (its label is kept for screen readers only), the total interest, the tab's disclaimer row, the notes and the CTAs. Total Payable is not shown. EMI / Eligibility calculators without these rows are unchanged.
