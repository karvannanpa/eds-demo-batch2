# cards-redirect

Custom **cards** block. Purpose: Redirect tiles: each tile is one link with a title, optional subtitle and an arrow. Default tiles are dark (charcoal gradient, orange arrow); the `orange` option makes them orange with a white arrow. The `dark` option is the contact tile ("Need Help? Contact Us"): a dark tile with a large title and several contact links instead of one whole-tile link.

## Authoring (Document Authoring)

Model: `standalone`

Single block table. Content: one row per tile, one body cell: title (h2/h3 or <p><strong>), optional subtitle (heading or paragraph; &nbsp;-only paragraphs are dropped), and the tile link as the last paragraph (a linked title also works).

Contact tile (a row with more than one link, use with the `dark` option): the title, then one label paragraph and one link paragraph per contact item, e.g.

| Cards Redirect (dark) |
| --- |
| **Need Help?**<br>Contact Us<br>[1800 1080](/contact-us)<br>Write To Us<br>[customer.care@icicibank.com](mailto:customer.care@icicibank.com)<br>Visit Us<br>**[LIST OF BRANCHES](/find-atm-branch)** |

Plain links are text links (stacked in the main column); bold links are CTA buttons with an arrow (aside column, aligned to the bottom). The tile itself is not a link.

## Supported variations

| Variation | Option class |
| --- | --- |
| Orange | `orange` |
| Dark (contact tile) | `dark` |

## Universal Editor fields

N/A (Document Authoring project)
