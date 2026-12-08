# promo-poster

Custom **promo** block. Purpose: App download or brand statement poster with a large gradient-text heading, optional text, QR code and app store badges.

## Authoring (Document Authoring)

Model: `standalone`

Single block table. Content: row 1: heading cell (h2, <br> kept); row 2 (optional): text paragraph; row 3 (optional): QR code image (unlinked) | store badge links (each an <a> wrapping its badge image, e.g. Apple App Store, Google Play).

## Supported variations

No variations.

## Universal Editor fields

N/A (Document Authoring project)

## Link list (country flags)

With more than two image links in row 3 (for example the nri-banking "We are present globally" poster with one flag link per overseas branch), the block shows a right-aligned list of links instead of store badges. Each link shows its image followed by the image alt text as a visible label ("US", "Canada", ...), separated by "|". The unlinked image of that row becomes a decorative illustration at the top right, behind the heading, instead of a QR code. One or two image links keep the app-download look.
