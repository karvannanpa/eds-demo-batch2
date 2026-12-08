# table-rates

Custom **table** block. Purpose: Authorable rate / notice table (FD interest rates by amount slab, premature-withdrawal penalties, important notices with PDF links).

## Authoring (Document Authoring)

Model: `standalone`

Single block table. Content: all rows optional, in order: 'Caption | <text>' (caption of the table it is in; before the first Tab row it is the default caption of every tab); 'Tab | <label>' rows start a tab whose following rows form its own table (scripts/block-tabs.js; a Tab row with an empty label is dropped with its rows; rows before the first Tab row render as a table above the tabs); then per table: the first row is a header row, the following rows are header rows too while every non-empty cell is bold; then data rows (links, bold and <br> kept; a fully bold data cell becomes a row header). Merged header cells: an empty header cell joins the header cell directly above it when that cell spans one column (rowspan), otherwise the non-empty header cell to its left (colspan); a leading empty cell with nothing to join stays an empty corner cell. Explicit colspan/rowspan (or data-colspan/data-rowspan) cell attributes are honoured as well.

## Supported variations

| Variation | Option class |
| --- | --- |
| Tabs (Tab | label rows) | `tabs` |

## Universal Editor fields

N/A (Document Authoring project)

## Worked example (grouped header + tabs)

| Table Rates | | | | |
| --- | --- | --- | --- | --- |
| Tab | Less than ₹3 Cr. | | | |
| Tenure | With premature withdrawal facility | | | |
| | **General citizen** | **Senior citizen** | | |
| 7 to 45 Days | 2.75% | 3.25% | | |
| Tab | 3 - < 5 Cr. | | | |
| With premature withdrawal facility | | Tenure | Without premature withdrawal facility | |
| **General citizen** | **Senior citizen** | | **General citizen** | **Senior citizen** |
| 3.75% | 3.75% | 7 to 29 Days | 3.75% | 3.75% |

- Row 1 of each tab is always a header row. Row 2 is a header row because all its non-empty cells are bold.
- `With premature withdrawal facility` followed by an empty cell spans 2 columns (colspan 2).
- The empty cell under `Tenure` joins `Tenure` (rowspan 2), because `Tenure` spans one column.
- Without Tab rows, the block is one static table (e.g. notices: `Sr. No | Important Notices | Link`, then one row per notice).
- `Caption | <text>` adds a visible table caption. Without one, the scroll region is named after the tab label.
