# Restyle the Kestrel portal to match the reference dashboard

Bring the uploaded Kestrel portal into this project and restyle it so its layout, colours, type and icons mirror the reference screenshot (desktop and phone). Kestrel's own name, logo and made-up data stay, so the copy is a style match, not a copy of the real university's brand.

## What the user will see

Desktop (three columns under a photo banner):
```text
+----------------------------------------------------------------+
| logo   My Docs v  Student Resources v  Campus Resources v  My Menu v   search chat inbox |
+----------------------------------------------------------------+
|        navy-tinted campus photo banner, big white KESTREL mark |
+-------------------+----------------------------+----------------+
| name / ID / major | MY MENU (outline icons)  ✎ | COURSEWORK AT  |
| BALANCES ^        | STUDENT RESOURCES          |  A GLANCE      |
|  meal prints park |  navy rounded icon tiles   | MY DAY   06-10 |
|  tuition          | CAMPUS RESOURCES           | FAVORITE       |
| ACADEMIC PROFILE ^|  navy rounded icon tiles   |  COURSES       |
|  GPA, hours, prog |                            |                |
|  advisor card     |                            |                |
+-------------------+----------------------------+----------------+
```
Phone: "Student" title bar with profile icon, smaller banner, stacked sections, and a bottom tab bar (Home, Messages, Search, Favorites, Menu) with red active tab.

## Visual rules
- White page, navy (#1F2A5A-ish) for tiles, icons and banner tint; red (#C8102E-ish) for main section titles, balances amounts, badges and active tab.
- Section titles in a condensed, uppercase display font (e.g. Oswald / Bebas-style); red for profile sections, navy for the centre and right columns; thin grey rule under each.
- Body text in a plain small sans serif, grey secondary text.
- "My Menu" uses thin navy outline icons; resource lists use filled navy rounded-square tiles with white icons, labels under them; one red tile for Emergency Info.
- Red number badges on Announcements/Discussions; collapse chevrons on Balances and Academic Profile.

## Keep from Kestrel
All features stay working: day timeline with now-line and day stepping, favourites and grade toggle, editable My Menu with undo, resource tabs, search palette (⌘K), loading/empty/error simulation via `?sim=`.

## Technical details
- Port `src/data`, `src/lib/hooks.ts`, `src/components`, `src/panels` into this TanStack Start project; render the dashboard from `src/routes/index.tsx` and set its title/description.
- Replace Kestrel's paper/stock CSS with new tokens in `src/styles.css` (oklch navy/red/white) and a rewritten stylesheet; drop the "ink-press" Paid stamp effect.
- Load the condensed heading font via a `<link>` in the root head.
- Guard browser-only code (localStorage, URL params, window) for server rendering.
- Generate one campus-style banner photo (no real university) and store it as a hosted asset.
- Lucide icons for both outline and tile styles.
- Check desktop 1280px and phone 390px in the browser.
