# cards-checklist

Custom **cards** block. Purpose: Compact list of benefit/check items with a check icon, two columns from tablet up.

## Authoring (Document Authoring)

Model: `standalone`

Single block table. Content: one row per item, one cell of text; an optional icon image in the cell replaces the CSS check mark; optional 'Tab | <label>' rows start a tabbed group: the following item rows belong to that tab (a Tab row with an empty label is dropped with its rows) and the block renders a pill tab bar; rows before the first Tab row stay above the tabs.

## Supported variations

| Variation | Option class |
| --- | --- |
| Tabs (Tab | label rows) | `tabs` |

## Universal Editor fields

N/A (Document Authoring project)
