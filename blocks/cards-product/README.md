# cards-product

Custom **cards** block. Purpose: Product cards (credit cards, savings programmes, FD plans, net-banking services) with card art or a coloured title band, a 'Best for' pill, tagline, feature bullets and CTAs.

## Authoring (Document Authoring)

Model: `standalone`

Single block table. Content: one row per card: [image (optional)] | [body]. Body, in order, every item optional: badge paragraph (before the title), h3 title (link allowed), label paragraph (green pill, first paragraph after the title), h4 tagline, ul of features, CTA paragraphs (<strong><a> = primary, plain <a> = secondary). Optional last row 'View all | <text and link>'. Catalogue option: body is h3 linked name, tagline paragraph, CTA paragraph, plus a third cell with the comma-separated categories ('Lifestyle & Entertainment, Travel Benefits').

## Supported variations

| Variation | Option class |
| --- | --- |
| Catalogue (filterable card catalogue) | `catalogue` |

## Universal Editor fields

N/A (Document Authoring project)
