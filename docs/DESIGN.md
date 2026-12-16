# Boutline design

How Boutline looks and how its screens are put together: the visual language,
layout, navigation, motion and component conventions every screen follows. What
the product does, screen by screen, is in `BOUTLINE.md`.

This document changes when a design practice does: a new token, a new primitive, a
new pattern meant for reuse. Building a screen out of the existing practices doesn't
need an entry here.

The hi-fi pass is underway: a navy brand, a palette of tokens, and status colors,
light mode only. Screens move over to the hi-fi Figma one at a time, and the rest
still look like the earlier outlined set. Components use tokens, never raw colors.

## Layout

- Mobile-first, since most people use Boutline from the venue floor. One column:
  `mx-auto flex w-full max-w-mobile flex-col gap-10 px-4 py-10` (`max-w-mobile` is
  440px).
- Spacing: `gap-1`/`gap-2` inside a control, `gap-3`/`gap-4` between items in a list
  or section, `gap-10` between page sections.
- Group content with `Section`, whose title is a small uppercase muted label.
- The page scrollbar is hidden everywhere (`scrollbar-width: none` on `html`); pages
  still scroll. Scrollable areas inside a page keep their scrollbars.
- A row of controls too wide for the screen scrolls sideways with its scrollbar
  hidden, and fades out at the edge with more past it as the scroll hint. The date
  strip fades the same way, but over 0.75rem of padding past its visible page, so the
  days on show stay whole and the next page's days fade in as it's dragged.
- A tabbed level's body is the centred mobile column (`EventTabBody`, `TournamentTabBody`), chosen per tab from the URL. From `lg`, a tab whose content spreads across cards leaves it for a `px-10` margin, with the back button and title on that margin's left edge and its search row kept at phone length; tabs that are a single list stay in the column. The tournament Overview lays its info card across the top, its details in one row, over Ongoing, Upcoming and Completed stacked full width, not in columns, so a short or empty section leaves no gap beside a long one. The tournament Events tab keeps its search and day strip at phone length over its time groups' card grid. The tournament Fencers tab keeps its search at phone length over full-width fencer rows, which move the club and country out from under the name into their own columns once the list is at least `@3xl` wide (a container query, so the same rows stay phone cards in the mobile column). The tournament Clubs tab keeps its search at phone length over a grid of club cards at least 20rem wide, and a club's page lays out like the Fencers tab, so every tournament tab now leaves the column.
- An event's tabs lay out in `EventTabBody`, the centred column. From `lg`, every
  tab leaves it for a `px-10` margin, left-aligned with the search row at phone
  length; a bout's pages stay in the column. Pools lays its cards in a three-column grid. The pool page runs its
  24rem bout grid, the bout column and the standings across to the right margin, the
  bout column wider; it holds a dashed empty panel until a square is picked, so the
  row keeps its balance, and the pin grows to `size-11.5`. Its Pools / Pool Results
  tabs shrink to their labels (`px-4`) rather than splitting the row. Pool Results keeps its search phone-width and
  spreads its table across the page, adding Club, Pool, TR and Ind columns. Tableau
  shows as many bracket rounds as fit, `w-32` round buttons, and its list view as a
  grid of 22rem cards. Fencers lays out like the tournament Fencers tab, and Results'
  ranking rows move the club and country into their own columns the same way.
- The admin tournament and event dashboards leave the mobile column on every tab
  from `lg`: header, tab row and body all sit on a `px-10` margin, search rows and
  forms stay at phone length, and the light tab row's tabs shrink to their labels
  (`px-4`). Events and Referees lay their cards in a grid of cards at least 20rem
  wide (Events' cards fill their row so the View buttons line up; Referees' keep
  their own height as they expand), Pools in three columns whose cards also fill their row, a pool's bouts in a grid
  of cards at least 22rem wide, and the Fencers check-in list, an event's Fencers
  and its Results move the club into its own column once the list is at least
  `@3xl` wide.
- The tableau fills the screen under the tabs over its `Background` pattern at
  every width, so the back link and event title float over it. The round buttons,
  the bracket and its skeleton run off the screen edge past the page margin, and
  the bracket still snaps its columns to the margin (`scroll-px`). Picking a round
  scrolls the page only when that round's first bout is out of view, then
  highlights its column once; a search that jumps to a round highlights it too.
- The other tournament and event tabs, and View Pins, each sit over a `Background`
  pattern at 25% opacity that fills the screen under the tabs. Below `lg` the page
  spans the screen through its padding rather than the mobile column, so the
  pattern isn't cropped to the column while the content stays in it. Cards on a
  pattern take a solid `card` fill and the `Card` border and shadow.
- A list split by start time (a day's tournaments, a day's events) uses `TimeGroup`:
  a `title` time heading over its cards, one column on phones and, from `lg`, a
  grid of cards at least 20rem wide that fills the row and wraps. `TimeGroupList` is
  the same grid without a heading. `/tournaments` leaves the mobile column from `lg`
  for a `px-10` margin, moving the heading above the search row (phones keep the
  search row first), keeping its search row at phone length, with the calendar
  moved up from the heading to sit beside the filter button as a framed toggle, and
  its date strip shows a week of days rather than five (`WeekStrip wide`).
  `/admin/tournaments` leaves the column from `lg` for a `px-10` margin, with its
  create card and status tabs at phone length over a 20rem card grid. The creation
  form and its event page widen to a centered `max-w-4xl` column: fields in two
  columns, event cards in a 20rem grid, their buttons at phone length.
- A tab's search row sticks 16px below the top of the screen (`top-4`, the page
  gutter) as the page scrolls, with the tableau's round buttons under it. Sticky
  controls over scrolling content get, only once stuck, a soft backdrop that fades
  in: solid `background` with a light blur across the row down to the controls'
  lower edge, then fading to transparent over the next 2.5rem, ignoring pointer events, so content fades out beneath them. Unselected pills there
  take a solid `background` fill so their labels stay legible.

## Navigation

- **Global nav** (every page): an obsidian bar with the slanted blue plate and the
  BOUTLINE wordmark. Its menu slides a sidebar in from the left with the current
  route's item highlighted by a green bar, closed by an X at its top left. It is
  light on public pages and obsidian with white items on admin pages. While signed
  in, a logout icon also sits at the bar's right end.
- **Tabs:** a full-width obsidian row directly under the global nav. From `lg` the
  row moves up into the global nav, right of the plate, with each tab as wide as its
  label, and the active tab's green underline spans the whole tab. The underline
  slides to a newly chosen tab.
- **Nested pages** keep their level's tab bar with their tab active, but not the
  level's header. Each draws one back button, labelled with where it goes, in its
  place. `TabPageOnly` hides the level's header by URL depth, so a loading screen
  above the layout agrees.
- **Admin dashboards** (tournament and event) use a light in-page tab row under their
  header instead of the obsidian row, and it stays in the page from `lg` too:
  `text-sm` labels on a `border-outline` hairline (from `lg` each tab is as wide as its label and the hairline stops at the last tab), with the active tab
  `font-semibold text-obsidian` over a 2px `accent-green` underline, which slides to
  a newly chosen tab like the obsidian row's (`NavigationBar` with
  `surface="light"`). A light row too wide for the screen scrolls sideways with
  faded edges like any control row, keeping the active tab in view. The event dashboard's row replaces the tournament's rather than
  stacking under it. Both levels space alike: the header sits 1rem under the navbar with
  1.5rem under it, and the tab's body starts 2.5rem under the row. Both headers use
  `Text` `caption` for the label and meta and `title` for the name. The header
  stays white, and the tab's pattern fades in from white over its first 5rem
  (`PatternEdgeFade`), so it never starts on a hard edge. The pinned page
  uses the same row under its title, with its tabs shrinking to their labels (`px-4`)
  from `lg` rather than splitting the wide page.
- The hi-fi navigation set is `logo`, `navbar`, `navigation-bar` and
  `navigation-item`. `global-nav` renders `navbar` as its header. `navigation-bar`
  is the obsidian row of `navigation-item` tabs, and `tab-nav` renders it with the
  active tab taken from the URL path (so a loading screen above the layout marks the
  same tab). The logo takes its tone from the text colour (`text-white` or
  `text-blue`).

## Color

Tokens live in `src/app/globals.css`.

| Token | Use |
| --- | --- |
| `background` / `foreground` | page and text; `foreground` is also the outline color |
| `muted` / `muted-foreground` | hover fills, secondary text, empty states |
| `selected` (blue) | only a chosen state: filled button, toggle on, active tab, and an on `ChipGroup` chip (filled `blue`, white text, `blue-dark` on hover, so it never matches an idle chip's `blue-lighter` hover) |
| `destructive` | errors and destructive actions; hi-fi destructive actions (Button `destructive` variant) use `red-dark` |
| `border`, `input`, `ring` | hairlines, field borders, focus rings |
| `brand` | alias of the hi-fi navy `blue` (#21358b), kept for existing uses |
| `charcoal` (#1e1e1e) | the `Text` `heading` variant |
| `green` (#32944b) | the V tile on the pool bout card |
| `amber` (#f5a623) | the Eliminated dot on pool results, beside `accent-green` for Advanced |
| `yellow` (#f5c400) and `red` (#d90036) | only fencing cards: the referee screen's card buttons and card swatches. A yellow that counts as red is one swatch split diagonally, yellow top-left and red bottom-right |

No Tailwind palette colors. Status pills (tournament, pool and event status) go
through the `StatusBadge` primitive, which maps a status to one of the status pairs.
A pinned item turns light blue, with its pin and rating badge in navy.

## Type

Geist Sans; Geist Mono for aligned numbers. Hi-fi screens use Manrope
(`font-manrope`), and the BOUTLINE wordmark uses Special Gothic Expanded One
(`font-wordmark`). Body and controls `text-sm`, metadata
`text-xs text-muted-foreground`, at most `font-medium`. Typed text in an `Input` or
`Textarea` is `text-base` below `lg`, since iOS Safari zooms into any field under
16px when it takes focus. Sizes from `text-2xl` up are
reserved for scores, bout banners and the event page heading. Referee scores go up
to `text-9xl`.

Page text uses the `Text` primitive (`textVariants` inside other primitives' slots):

| Variant | Style | Use |
| --- | --- | --- |
| `heading` | `text-2xl font-semibold text-charcoal` | Title/H3, the event name on its tabs |
| `title` | `text-xl font-semibold` | titles and time headings; uppercase where the design is |
| `subtitle` | `text-sm font-semibold` | row names |
| `body` | `text-sm` | |
| `caption` | `text-xs font-medium text-neutral-secondary` | times and metadata |
| `muted` | `text-sm text-neutral-secondary` | empty states |

## Shape and interaction

- `--radius` 0.625rem, with `rounded-sm`…`rounded-xl` derived from it. List cards
  use `rounded-md`; pills (tab nav, icon buttons, avatars) use `rounded-full`. 1px
  `border-foreground`, no shadows, except floating surfaces (select menu, dropdown,
  date field popover, upload dialog, modal, filter sheet, toast) which use
  `shadow-md`.
- Hi-fi pool cards are white with a `border-outline` border, `rounded-[12px]` and
  `shadow-sm`; pool grid cells and their header pills use a 4px radius.
- Focus `focus-visible:ring-2 ring-ring`; hover `bg-muted`; disabled `opacity-50`.
- Icons are Material's Outlined set from `@mui/icons-material`, imported by path
  (`@mui/icons-material/SearchOutlined`), at `size-4`, `aria-hidden` when
  decorative. A filled glyph marks only a set state, like a pinned item.
  `globals.css` puts MUI's `mui` layer before `utilities` so Tailwind sizes and
  colors win.
- Referee touch targets are large (`h-32`), because they are pressed under time
  pressure.

## Motion

- Transitions and keyframes ease in-out.
- Every animation is off under reduced motion (`motion-safe:` or a
  `prefers-reduced-motion` override), and the screen still makes sense without it.
  A fade that shows a state change, such as an icon swap, stays and loses only its
  movement or resize.
- A control that changes its icon (pin, clear search, list or bracket, edit or done)
  swaps it through `IconSwap`: the old icon fades, blurs and shrinks out in 100ms
  while the new one fades, sharpens and grows in over 150ms, in the same spot. A
  glyph whose weight sits off its box's centre is nudged a pixel to look centred.
- Content a control jumps to is highlighted once (`animate-highlight`): a
  `blue-light/60` backdrop fades in, holds until the scroll has landed and fades out
  over 1.5s. It is a fade, so it stays under reduced motion.
- A list that reorders in place, like a pinned-first list when an item is pinned,
  slides its moved items to their new spots over 250ms (`useReorderAnimation`)
  instead of jumping. Filtering, paging and resizing don't slide.
- Collapsibles animate height and opacity (`animate-collapsible-down`/`-up`).
- A one-time choice's confirm sleeve (see Components) slides in from the control's
  right edge, right to left, over 200ms. Moving the arming to another option slides
  the old sleeve back out to the right, left to right, as the new one slides in. It's
  a `translate` transition, so both directions come from one rule; under reduced
  motion the sleeve appears and disappears without moving.
- `Background` patterns fade in from their top-left corner once the image has
  loaded, and stay fixed to the screen as the page scrolls, cropped to their section.
  On a main page the section starts under the page's tabs and runs edge to edge to
  the bottom, so the heading and tabs sit on plain background. Admin pages and the
  other tournament and event tabs show their pattern at 25% opacity.

## Components

- Primitives live in `src/components/primitives/`: shadcn-generated, restyled, with
  `cva` variants, `cn`, `data-slot`, and behavior from `radix-ui`.
- The set includes the global nav, tab nav, section, list, card, chip (the filter
  tag: `rounded-md border-blue-light bg-blue-lightest text-blue` with a close X when
  it is removable), chip group, text, label, button, segmented button, search bar,
  dropdown, text field, select, date field, time field, checkbox, radio, toggle,
  slider, calendar, dropzone and upload dialog, modal, filter sheet, selection bar,
  toast, tooltip,
  progress indicators, a loading spinner, an infinite list end, and a shimmering
  skeleton block.
- **Form fields** (text field, select, date field, time field) share one hi-fi
  frame: a `text-xs` label above a `rounded-md border-outline` box that turns
  `border-blue` with a `ring-blue-lighter` halo on focus or open, a 2px
  `border-red-dark` when `aria-invalid` or `:user-invalid` (a required field left
  empty once edited or submitted), and `bg-disabled` when disabled. A required
  field's label ends in a `text-red-dark` asterisk, hidden from screen readers since
  `required` is already announced. A required `ChipGroup` takes the same
  `aria-invalid`, which gives each of its chips that 2px `border-red-dark`.
  - Select is Radix Select, its menu capped at `max-h-80` and scrolling past that.
  - The date field opens the calendar in a Radix Popover on the picked day (or
    today) and shows `MMM d, yyyy`. With `presentation="modal"` it opens a
    "Calendar" modal over the darkened page instead, and the pick only lands on
    Choose Date (the dashboard Settings forms use this).
  - The time field is a Select of 15-minute slots shown as `h:mm a` behind a clock
    icon, holding the `HH:mm` a native time input would; an off-grid value is added
    to the list.
  - A birth date stays a typed native date input, since paging a calendar back
    years is slower than typing it.
- **Modal:** a `rounded-3xl p-5` card with an `text-xl` title and close (X) header,
  a muted description, and a two-column `ModalFooter` (outline Cancel plus a filled
  or `destructive` action). A confirmation can pass an `icon`, which sits above
  the title and centers the header and description, with the X in the top corner.
  Every delete confirmation uses `ConfirmDeleteModal`: a 72px `red-light` tile with
  the outlined trash in `red-dark`, then Cancel and a `destructive` Confirm.
- **Sheet:** the `rounded-t-3xl` bottom-anchored container with a `text-xl` title and
  close (X) header. From `lg` it opens as a centred `rounded-3xl` modal instead,
  popping in like `Modal`. The filter sheet and the create forms build on it.
- **One-time choice:** a choice among options that can't be undone (how to referee a
  bout) confirms on the same control with `ConfirmSleeve`. The first tap arms it: a
  navy `blue` sleeve covers the whole control with a white title ("Tap again to
  confirm") and a muted line saying what it commits to ("This can't be changed."),
  and the second tap, on the sleeve, commits. The control clips the sleeve, so it
  never changes size. Tapping another option moves the arming to it; tapping
  elsewhere, or a change to what it would commit, disarms it.
- **Referee confirmations:** a one-way step mid-bout (ending the bout, starting
  overtime) asks in a `Modal` instead, so it can't be missed under time pressure:
  a question title ("End bout?"), what it commits to in the description, and an
  outline Keep fencing beside the filled action.
- **Filter sheet:** a `Sheet`, so a bottom sheet on phones and a modal from `lg`. Its search sections are a label
  above a `FilterSearchField`, whose suggestions show in a `Dropdown` of
  `DropdownOption` rows while typing, floating over the sections below rather than
  pushing them down. Picked values show as removable `Chip` tags at the top until
  submitted. Other sections are a slider, a Select, and rows of outline chips
  (`ChipGroup` / `ChipGroupItem`), then a full-width Clear All and a filled submit.
  `triggerActive` gives the trigger its applied look while filters are on: a filled
  `blue` button with a white icon (`blue-dark` on hover), so it never reads as the
  idle button's light hover tint.
- **Applied filters** show as `Name: Value` removable `Chip` tags (e.g. "Status: In
  Progress") under the page's search bar.
- **Selection bar:** while edit mode has rows checked, a light panel (`bg-background`,
  `border-outline`, `shadow-md`, `rounded-t-xl`) docks to the bottom of the screen
  with "N selected", an X that clears the selection, and the selection's actions
  passed in as children, two to a row with an odd last one full width
  (`SelectionBar`, used by the creation form and the dashboard Fencers tab).
- **Location search:** results come from an external geocoder (Geoapify, over
  OpenStreetMap data), so included in the component is attribution text toggled by an
  "(i)" below it (`IconSwap` between `InfoOutlined` and `Info`, labelled
  "Show data providers"). There is also a "Use my location" control with space for
  text explaining lack of location permissions or browser support.
- **Floating tool button:** a 48px round `bg-obsidian` button with a white icon and
  `shadow-md`, fixed at `z-35`, above the selection bar (`z-30`) and below overlays
  (`z-40`/`z-50`). It follows the pointer while dragged and on release
  snaps to the nearer side edge, 16px in, keeping its height as a share of the
  viewport; a move under 6px is a tap, not a drag. It is a real button: Enter and
  Space open it, arrow keys move it up and down or switch its side. The snap takes
  200ms ease-in-out, only under `motion-safe`. Its position is remembered per device,
  and a reset-position control sits in the sheet it opens.
- **Autofill (demo tools):** one text `sm` button per form, end-aligned above its
  fields; fills every field it owns with valid sample data; hidden when demo tools are off.
- **Toast:** a single obsidian row with white `text-sm`, a leading icon, an
  `accent-green` action, and no close button.
- **Score history:** one list shared by the referee screen and the spectator views
  (pool page, tableau bout dialog, pinned bouts), read-only outside the referee
  screen. A live audit's ticking text sits outside `aria-live` regions.
- A component used by one route stays in that route's `_components/` until a second
  route needs it.

## Loading states

Fetched content shows a skeleton of its page until it arrives. Only what depends on
the response shimmers as `Skeleton` blocks; fixed headings, labels, tabs, static
cards and controls that need no fetched data render for real, so nothing but the
data changes when it lands. Controls that would act on unloaded data are disabled.

- A page's search and filter controls are the exception: its loading screen renders
  them live, never as a shimmer or disabled. URL-driven ones carry over through the
  URL. Client-side ones (the pools, tableau and admin pool pages) keep their state in
  `useLoadingDraft`, so the loaded page starts from what was typed or applied. The
  Pools tab's two views share one search instead, held in React state by
  `PoolingSearchProvider` around the page, so switching views keeps it and leaving
  the tab clears it.
  Suggestions and filter options that come from the data fill in when it lands.
- Each fetching route segment has its own `loading.tsx`, under its tab bar. A layout
  that fetches gets its boundary one level up, which draws its tabs too (the
  dashboard's `(dashboard)` group, the tournament's `(tournament)` group, the event
  shell in `events/loading.tsx`).
- The event shell lays out in the tab's own `EventTabBody` column and draws the Pools
  skeleton on Pools, so nothing jumps when the layout resolves. Its back link is
  always real. The tournament and event names it already saw on the way in
  (remembered on navigation, in memory) render for real and shimmer on a fresh load.
- Route groups and in-page `Suspense` keep a fallback off pages it doesn't fit:
  `/tournaments` and `/admin/tournaments` use `Suspense`, and an event's fencer list
  sits in `fencers/(list)`. Client fetches render their skeleton in place.
- No `loading.tsx` sits beside a tabbed layout, where it would wrap every tab: a tab
  switch shows the nearest fallback the browser already has until the new tab's own
  arrives, so the tournament Overview's lives in `(tournament)/(sections)/(overview)`.
- A page's Add and Edit Mode buttons render disabled in its skeleton
  (`EditModeRowSkeleton`, which follows `?edit=1` like `EditModeLink`), and the real
  ones ease out of those disabled colours over 200ms (`Button`'s `fromDisabled`, via
  `starting:`), since they land in the same spot. Add buttons stay in Edit Mode too,
  so the row doesn't shift when it's toggled.
- A text-line skeleton sized as a fraction of its row (`w-2/3`) also gets a fixed
  `max-w-*` it never reaches on a phone, so on desktop a title or list row's line
  doesn't stretch across the page.
- A skeleton's first child is a screen-reader-only `role="status"` "Loading …"
  label; the blocks are `aria-hidden`. `Skeleton` shimmers with `motion-safe:` and
  stays flat when reduced motion is on.
- Live content refreshes in place: a poll never brings back the skeleton, dims the
  list or shows a spinner. A `LastUpdated` caption says when it last landed ("Updated
  just now", "Updated 15s ago", "Updated 2 min ago") and adds " · Couldn't refresh"
  when a poll fails. The ticking text is never a live region; only the paused,
  retrying status is announced, once.
- The `Loading` spinner is left for inline waits, such as `FilterSearchField`
  suggestions.
- A form modal or sheet can't be closed while its save is pending: its submit and
  Cancel are disabled and close requests are ignored. `apiRequest` gives up after
  15 seconds with a `RequestTimeoutError`; the modal then unlocks, shows the timeout
  message inline above its submit, and relabels the submit "Retry" until the next
  attempt.
- Lists never page with buttons. The server renders the first page and
  `useInfiniteList` appends the next as the list's end nears the viewport, with
  `InfiniteListEnd` after the list. While more are left it is a spinner, which is
  also the marker that triggers the next page, so it shows and spins before the
  page hydrates. Its arc turns with `animate-spin-ease` (each turn eases in-out)
  and fades in over 150ms via `starting:`; under reduced motion the arc stays
  still. A failed page shows its error with a Try again button that asks for the
  same rows again. A list that scrolled past its first page ends in a caption
  ("All 60 fencers shown"); one that never paged ends plainly. A search or filter
  starts the list over from its first page. While that page loads on the client, the
  list already shown stays, dimmed and unclickable, under the `InfiniteListEnd`
  spinner stuck below the search row; the skeleton is only for a first load.

## Error states

A fetch that fails while a page renders is caught as close to it as possible, so the
navigation above it stays usable and only the failed part is fetched again.

- The fallback is `LoadError`: a centred `text-destructive` `role="alert"` line naming
  what didn't load ("Pool results couldn't load.") over an outline `sm` Try again
  button, matching `InfiniteListEnd`'s failed page. It never shows the error's text,
  which Next hides in production.
- A tabbed area gets an `error.tsx` below the layout that draws its tabs (the event
  dashboard's sits in `events/[eventId]`), so a failed tab keeps the header and tabs.
- Views switched by a search param inside one page (the Pools tab's Pools and Pool
  Results) each get their own `catchError` boundary, keyed by view, so a failed
  view keeps the view switch and switching clears the error.
- Try again calls the boundary's `retry()`, which re-fetches only what it wraps.
- Actions after load (a button, a form) report failures in a toast or inline, as
  above; they never throw to a boundary.

## Open questions

- Dark mode, and whether `selected` stays blue.
- Desktop layouts for the admin tournament list and the creation form.
