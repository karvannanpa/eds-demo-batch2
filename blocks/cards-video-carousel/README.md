# cards-video-carousel

Custom **cards** block. Purpose: Featured video slides that rotate automatically, one full-width slide at a time.

## Authoring (Document Authoring)

Model: `standalone`

Single block table. Content: one row per slide: image cell (thumbnail, optional) | body cell with a category paragraph ('Category | Subcategory'), a heading with the title link, optional text paragraphs.

## Supported variations

No variations.

## Universal Editor fields

N/A (Document Authoring project)

## Example

| Cards Video Carousel | |
| --- | --- |
| (thumbnail image) | Personal \| Pockets<br>### [Track your account deliverables on Pockets app](/personal-banking/iplay/track-your-account-deliverables-pockets-app)<br>Optional text |
| (thumbnail image) | Personal \| Pockets<br>### [Recharge your mobile now with Pockets app](/personal-banking/iplay/recharge-mobile-pockets-app) |

The first paragraph above the heading becomes the category pill. Other paragraphs are text. The thumbnail links to the title URL.

## Behaviour

- One slide is shown at a time. The slides advance every 5 seconds and loop back to the first slide.
- Previous / Pause / Next buttons. Pause changes to Play (label "Start autoplay"). The buttons come first in reading order and display below the slides.
- Autoplay pauses while the mouse is over the carousel or keyboard focus is inside it, and while the browser tab is hidden. It does not start under `prefers-reduced-motion: reduce`; the visitor can still start it with Play.
- Hidden slides are `inert` (not focusable). Slide changes are announced (`aria-live="polite"`) only while autoplay is stopped.
- The heart button saves the video URL path in `localStorage` (`icici-video-favourites`), the same list the Favourites filter of cards-video-library reads.
- Share is not modelled (the source opens a social share box).
- With one row there are no controls and no autoplay.
