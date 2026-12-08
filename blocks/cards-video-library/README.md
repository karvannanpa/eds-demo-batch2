# cards-video-library

Custom **cards** block. Purpose: Filterable library of video cards (search, favourites, two-level product type filter, load more).

## Authoring (Document Authoring)

Model: `standalone`

Single block table. Content: one row per video: image cell (thumbnail) | body cell with a 'Category | Subcategory' paragraph and a heading with the title link; optional settings rows: 'Search | <placeholder>', 'No results | <message>', 'Load more | <button label>'.

## Supported variations

| Variation | Option class |
| --- | --- |
| Load more on scroll | `auto-load` |

## Universal Editor fields

N/A (Document Authoring project)

## Example

| Cards Video Library | |
| --- | --- |
| Search | Searching for a specific video? |
| No results | No videos match your search. Try another product type. |
| (thumbnail image) | Personal \| Activations<br>### [How to get ICICI Bank Net Banking User ID](/personal-banking/iplay/how-to-get-internet-banking-user-id) |
| (thumbnail image) | Personal \| Deposits<br>### [How to open a Fixed Deposit](/personal-banking/iplay/open-fixed-deposit) |

Settings rows are optional and can be anywhere. Their first cell is the key (`Search`, `No results`, `Load more`). Without a `No results` row the block shows "No videos found."

## Behaviour

- Search: matches every typed word against the titles (case and accent insensitive), 150 ms after typing stops.
- All / Favourites: the heart on each card saves the video URL path in `localStorage` (`icici-video-favourites`), shared with cards-video-carousel. A card un-hearted in the Favourites view stays until the next filter change, so keyboard focus is not lost.
- By Product Type: a dropdown with one checkbox per category (selects all its subcategories, shows a mixed state when some are checked) and one per subcategory. Several can be checked; a video matches any checked one. Categories and subcategories appear in authored order.
- Clear All resets search, video type and product type.
- Shows 9 cards, then 9 more per Load more click (focus moves to the first new card). With the `auto-load` option, the next 9 also load when the end of the grid scrolls into view.
- Below 900px the video type and product type filters open in a bottom sheet (native modal dialog: Escape, backdrop click, close button or "Show results" close it). Filters apply immediately.
- A hidden live region announces "Showing 9 of 206 videos" or the no-results text.
- Share is not modelled (the source opens a social share box).
