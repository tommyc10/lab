---
name: Imperial Ops
aesthetic: Midnight
version: 2.0
description: >
  A calm, keyboard-first command console for an Imperial battle station. One near-black page, hairline
  rules, one white accent, colour only for status. Every element changes what the officer does next, or it goes.
source_of_truth:
  product: src/styles/theme.css, src/styles/ui.css, src/styles/shell.css (plain CSS, classes prefixed mn-)
  tailwind_port: design-system/ (Tailwind v4, hand-written components, no component library)

colors:
  dark: # the home theme
    page: "#101010" # everything sits on it: sidebar, list and pane alike
    raised: "#1c1c1c" # the one thing that's picked, and anything you press
    line: "rgba(255,255,255,0.08)" # where one part ends and the next begins
    text: "#ededed" # what you read
    muted: "#999999" # everything that supports it
    status:
      green: "#45c47a" # running
      orange: "#f08a4b" # needs you
      red: "#f0565c" # real harm
    accent: { primary: "#fafafa", primary-fg: "#0a0a0a", primary-hover: "#e2e2e2" }
    mixed: # worked out from the five, never picked by eye
      line-strong: "text 16%" # fields, buttons, anything floating
      tint: "text 6%" # hover, key caps, empty tracks
      raised-hover: "text 5% over raised"
      orange-wash: "orange 8%"
      red-wash: "red 8%"
    glass: # only what floats
      glass: "rgba(24,24,24,0.78)" # action bar, decision form: blur 20px saturate 1.2
      glass-menu: "rgba(28,28,28,0.86)" # menus, popovers: blur 16px saturate 1.2
      glass-palette: "rgba(22,22,22,0.6)" # command palette: blur 40px saturate 1.8
      glass-toast: "rgba(28,28,28,0.88)" # toast: blur 20px
      glass-edge: "rgba(255,255,255,0.07)" # lit top edge
    focus: { focus-ring: "2px outline on anything pressable", focus-glow: "3px glow round a focused field" }
    chart: # one grey ramp; brightest = most important
      tone-1: "#ededed"
      tone-2: "#9a9a9a"
      tone-3: "#646464"
      tone-4: "#2b2b2b"
    glow: # both themes; Home's search button only, in order round its edge
      search-glow: "#f033b3 #ff7829 #ff3363 #2980ff #24c26b #1fb3b8 #3375ff #7345ff"
  light: # same names, new values. Components never change.
    page: "#ffffff"
    raised: "#f4f4f4"
    line: "rgba(0,0,0,0.08)"
    text: "#171717"
    muted: "#666666"
    status: { green: "#15803d", orange: "#b45309", red: "#c8232a" }
    accent: { primary: "#171717", primary-fg: "#ffffff", primary-hover: "#333333" }
    chart: { tone-1: "#171717", tone-2: "#737373", tone-3: "#b0b0b0", tone-4: "#dedede" }

typography:
  families:
    sans: "'Geist Variable', 'Geist Fallback', ui-sans-serif, system-ui, sans-serif"
    mono: "'Geist Mono Variable', 'Geist Mono Fallback', ui-monospace, monospace"
  weights: [400, 500, 600] # never 700
  scale: # five sizes; nothing between them
    detail: { size: 12px, line-height: 16px, weight: 400, use: "labels, meta, times, IDs, axis text; muted" }
    body: { size: 14px, line-height: 20px, weight: "400 sentences, 500 names and controls, 600 section headings", use: "everything else" }
    answer: { size: 16px, line-height: 24px, weight: 500, use: "the page's one sentence" }
    heading: { size: 20px, line-height: 28px, weight: 600, tracking: -0.02em, use: "list titles, key numbers" }
    title: { size: 28px, line-height: 32px, weight: 600, tracking: -0.025em, use: "one per page" }

spacing: # six steps
  steps: [4px, 8px, 12px, 16px, 24px, 40px]
  vertical: { name-to-detail: 4px, rows: 12px, groups: 24px, sections: 40px }
  shell: { sidebar: 240px, list: "320 to 440px", detail: 1fr, pane-gutter: 40px }
  reading-width: 68ch

rounded:
  sm: 6px # tabs, chips, menu items, key caps
  lg: 10px # buttons, fields, rows, menus, anything floating
  pill: 999px # dots, avatars
  data: 2px # chart bars only

heights: { kbd: 18px, tab: 28px, icon-button: 28px, nav-item: 32px, button: 34px, field: 34px, sticky-bar: 52px }

elevation:
  flat: "no shadow, no ring. Everything on the page."
  floating: "inset 0 1px 0 glass-edge, 0 0 0 1px line-strong, plus one drop shadow"
  z-index: { sticky: 10, panel: 2, chart-tip: 5, scrim: 50, palette: 51, tour: 100 }

motion:
  easing:
    out: "cubic-bezier(0.23, 1, 0.32, 1)" # almost everything
    in-out: "cubic-bezier(0.77, 0, 0.175, 1)" # something moving from A to B on screen
    drawer: "cubic-bezier(0.32, 0.72, 0, 1)" # sheets and drawers
  duration: { row-hover: 120ms, colour: 150ms, press: 160ms, panel: 200ms, arrive: 220ms, columns: 240ms, hold-to-confirm: "2000ms linear" }
  press-scale: 0.97 # 0.95 for icon buttons, 0.98 for wide controls

components:
  button: { height: 34px, radius: lg, padding: "0 12px", gap: 8px, type: "14px/500" }
  button-primary: { fill: primary, text: primary-fg, hover: primary-hover }
  button-secondary: { fill: raised, text: text, hover: raised-hover, edge: "inset ring line-strong" }
  button-ghost: { fill: transparent, text: muted, hover: "tint, text" }
  button-danger: { fill: red-wash, text: red, edge: "inset ring red 35%", hover: "red 14%" }
  icon-button: { size: 28px, radius: sm, text: muted, hover: tint, press-scale: 0.95 }
  tab: { height: 28px, radius: sm, padding: "0 8px", text: muted, active: "raised, inset ring line, text" }
  segmented: { track: "inset ring line, radius lg, padding 2px", item: tab }
  field: { height: 34px, radius: lg, fill: page, edge: "inset ring line-strong", focus: "line-strong + 3px focus-glow", invalid: "inset ring red 60%" }
  list-row: { radius: lg, padding: "8px 12px", gap: 12px, hover: tint, selected: "raised, no ring" }
  nav-item: { height: 32px, radius: sm, text: muted, hover: "tint, text", active: "raised, text, 500" }
  numbers: { layout: "a row, 40px apart, no boxes", value: heading, label: detail }
  section: { heading: "14px/600", rule: "1px line above, 24px each side", box: none }
  table: { box: none, head: "12px muted", row: "12px 0, border-top line, tabular-nums" }
  note: { box: none, icon: "14px, in the status colour", text: "first words 500 in the status colour, the rest muted" }
  dot: { size: 6 to 8px, inactive: "hollow, inset 1.5px muted" }
  menu: { radius: lg, padding: 4px, material: glass-menu, item: "30px, radius sm" }
  toast: { width: 340px, radius: lg, material: glass-toast }
  tooltip: { radius: lg, padding: "8px 12px", fill: raised, edge: "glass edge + ring line-strong", shadow: shadow-pop }
  dialog: { radius: lg, fill: page, edge: "ring line-strong", shadow: shadow-palette, overlay: overlay }
  command-palette: { width: 620px, top: 16vh, radius: lg, material: glass-palette, search: 52px, item: 38px }
  action-bar: { radius: lg, material: glass, shadow: shadow-float, position: "absolute, 40px from the pane's bottom, as wide as what's in it" }
  hold-button: { edge: "inset ring orange 45%", fill-on-hold: "orange, revealed left to right over 2s linear" }
  skeleton: { class: mn-skel, fill: tint, word: "a line 0.72em tall, inside the real text element", stale: "data-sheen-stale: 55% opacity", band: "sheen, 2.4s linear", clock: "useSheen on the page root" }
---

# Imperial Ops design system

This file is the contract. If you are an agent asked to build or change something for
Imperial Ops, read it once from the top, then keep to it. If you are a person learning how
the system works, the lessons live in `design-system/` (`npm run dev` there).

Imperial Ops started on **Bastion**, the shared system in `../bastion`. In December 2026 it
moved to the smaller set of tokens and sizes here. Bastion still holds the older ones; where
they disagree, this file wins for Imperial Ops.

## Overview

Imperial Ops is the command console of an Imperial battle station: signals, breaches, refits,
the directives that silence chatter, and a debrief and projection of what those did. The
officer using it is on watch, deciding what to hide and what to surface. So:

- **The test for every element:** does it change what the officer does next? If not, it goes.
- **Answer first.** A page opens with one sentence that says how things stand. The evidence
  is under it.
- **Calm.** Everything is grey until something needs an officer. Then it is one colour, once.
- **Say it once.** A number, a name or a status appears in one place on a screen.
- **Keyboard first.** Every action has a key. The keys live in `⌘K` and `?`, not on the page.

### The recipe, in eight rules

1. **Five colours do the work:** `page`, `raised`, `line`, `text`, `muted`.
2. **One surface.** Sidebar, list and pane are all `page`, parted by a hairline. `raised`
   marks the thing that's picked and the things you press, and nothing else.
3. **No boxes.** Sections, numbers, tables and notes sit straight on the page. Space groups
   them; a hairline parts them.
4. **Colour is status.** Green is running, orange needs you, red is real harm.
5. **Five type sizes:** 12, 14, 16, 20, 28. Emphasis is weight, or `text` against `muted`.
6. **Six spaces:** 4, 8, 12, 16, 24, 40.
7. **One white thing per screen:** the primary button.
8. **Only what floats is glass,** and only it has a shadow.

## How the code is organised

The product is plain CSS. No Tailwind, no CSS-in-JS.

- A component gets its look from a **class** (`mn-btn`), its variant or state from a **data
  attribute** (`data-variant="primary"`, `data-active`, `data-selected`, `data-status`),
  and its colours from **tokens** (`var(--raised)`). Never a raw hex in a component.
- Shared pieces are prefixed `mn-`. Each page has its own prefix for its own pieces:
  `ol-` Debrief and Projection (one shared family), `al-` Signals, `cw-` Refits, `ic-` Breaches, `hm-` Home, `lg-` Sign in,
  `hw-` Halloween mode.
- Tokens: `src/styles/theme.css`. Shared pieces: `src/styles/ui.css`. Page frame:
  `src/styles/shell.css`. Command palette: `src/styles/palette.css`. OS preferences:
  `src/styles/accessibility.css`. Every other component keeps its CSS beside its `.tsx`.
- Each page is self-contained under `src/pages/<page>/` with `model/types.ts` (the
  contract), `data/mockData.ts` (what the backend replaces), `hooks/` and `components/`. A new
  page asks `useFetched` whether its data is here, and draws its skeleton until it is.
- Tokens are declared on `.mn` and again on `.mn-menu, .mn-palette, .mn-toast, .mn-tour, .mn-keys`,
  because those render at the end of `<body>` and would not inherit them otherwise.
- The theme is `data-mn-theme="light"` on `<html>`; dark is the absence of it.
- Libraries: React 19, Base UI (`@base-ui/react`) for menus and popovers, `cmdk` for the
  palette, `sonner` for toasts, `lucide-react` for icons, `zustand` for the directives store,
  `border-beam` for the overnight block and `distortion-waves` for the sign-in and directive
  decision waves.
  No chart library and no router: charts are divs and SVG, routes are the URL hash.

Building in Tailwind instead? Use the port in `design-system/`: its `src/index.css` carries
these same tokens under the same names (see "Using this with Tailwind"). 

## Colors

**Five tokens.** `page` is behind everything. `raised` is a selected row, an active tab, the
page you're on in the sidebar, an everyday button. `line` parts things. `text` is what you
read. `muted` is what supports it: labels, meta, placeholders and the quiet half of a sentence.

**The rest are mixed from those five** in `theme.css` (`line-strong`, `tint`, `raised-hover`,
the washes), so a theme is eight values: the five and three status colours. Don't add a token
where a mix will do.

**Hover** is `tint` on the page and `raised-hover` on something raised.

**The accent is white.** `primary` on `primary-fg`, for the single most important action on
screen, the brand mark and the toast's check.

**Light** has the same names with new values: a white page, `#f4f4f4` raised, near-black
accent. No component has a rule of its own for light, bar the few that draw on canvas.

## Typography

One family, Geist; Geist Mono for identifiers and code. Five sizes, three weights.

| Size | For |
| --- | --- |
| 12 / 16 | Labels, meta, times, IDs, axis text. Muted |
| 14 / 20 | Everything else. 400 for sentences, 500 for names and controls, 600 for section headings |
| 16 / 24, 500 | The page's one sentence |
| 20 / 28, 600 | List titles and key numbers |
| 28 / 32, 600 | The title. One per page |

- The size between two of these doesn't exist. Change the weight or the tone instead.
- Home's greeting and the sign-in screens are the only places with a size of their own.
- `index.html` asks for both font files before the scripts. If they're late, `styles/fonts.css` draws
  the words in Arial and Menlo at Geist's own widths and line height, so nothing resizes when it lands.
- **Numbers in a column use `font-variant-numeric: tabular-nums`** and are right-aligned.
- **Body copy stops at 68ch.** Titles use `text-wrap: balance`, sentences `pretty`.
- **One line with an ellipsis** needs `min-width: 0` on its flex or grid parent.
- **Icons** are lucide, stroke 2, 14 to 16px, `muted` at rest and `text` when active.

## Layout

**The shell** is a three-column grid filling the viewport: sidebar 240px, list 320 to 440px,
detail `1fr`. Hairlines part them; the surface is the same.

**The sidebar** groups pages by the question someone comes with: Home first with no heading,
then *Live* (Breaches, Signals, Refits), *Tuning* (Directives, Debrief, Projections) and
*Pinned* (your crews, only once you've pinned one), with Clearance at the bottom above the
user, the shortcuts button and the theme. A count sits beside a page only when it asks
something of a person ("4 waiting", "1 late"), and only its number takes a colour. `[` and `]`
tuck the sidebar and the list away; from the button the columns animate over 240ms, from the
key they move at once.

**Home** (the Bridge) sits in the middle of an otherwise empty pane: a greeting, the date, a
52px search button that opens ⌘K, lit round its edge (see Motion), then every page as an icon
tile with its name and, when there is one, the sidebar's count. It has no charts, cards or
art. When the app opens on Home the sidebar starts collapsed.

**A detail page** goes: title, one line of facts, the answer sentence, the evidence. It never
opens empty: with nothing picked it shows the item that most needs a look (the newest open
breach, every refit, the first officer).

| Page | Opens with | Then |
| --- | --- | --- |
| Directives | The directive waiting longest | Four numbers in a row, the conditions, the breaches it would hide |
| Signals | "56 of 700 signals in the last hour reached an officer." | The dot chart, the picked signal, the directives at work |
| Breaches | The newest open breach | Its journey; press a checkpoint for that checkpoint's evidence, one at a time |
| Refits | Every refit | The timeline; pick a bar for its rail |
| Debrief | What today's directives would have caught | Tabs; the dispatches panel opens when you pick a group |
| Projections | What to expect, and how accurate it has been | The chart and systems, then tabs for predictions, days and causes |
| Clearance | The first officer | Their role and what they can see |

**A list column** is title, search, tabs, rows. No footer. A tab with nothing under it isn't
shown on Refits. Rows are a name over one line of detail, with one number or time on the
right. The list fades at its edges (8px top, 16px bottom) and starts 8px down, clear of the fade.

**The detail pane** has 40px at the sides, 24px when narrow. It is a container, and layouts
answer to *its* width, not the window's: below 760px things stack, above 980px a second
column may appear, and Directives moves the decision into a rail on the right. In a window under
1100px a page starts with its sidebar tucked away, and the list never takes more than 42% of it.

**Spacing** is 4, 8, 12, 16, 24 or 40. Down the page: 4 between a name and its detail, 12
between rows, 24 between groups, 40 between sections.

**Scroll bars** are a thin rounded thumb with no track, shown only while the pane is under the
pointer or scrolling (`styles/scroll.css`). Nothing scrolls sideways unless it's a table or code
that can't wrap, and a list that fits doesn't scroll at all.

**Floating things anchor to their pane**, not the window, and the scroll area gets enough
bottom padding that content can clear them.

## Materials

| Material | Recipe | Used for |
| --- | --- | --- |
| Page | `page` | Everything that isn't one of the next three |
| Card | `card`: lit from the top left, fading into the page + ring, and in dark a lit top edge | The few boxes named below, never a new one for looks |
| Raised | `raised`; a ring only on things you press | Picked rows, active tabs, buttons, tooltips |
| Glass | tint + `backdrop-filter` + lit top edge + ring `line-strong` + drop shadow | Action bar, decision form, menus, palette, toasts |

- **A card has to earn its box.** It holds one thing you act on or that stands apart from what's
  around it: the decision, a not-chatter note, the overnight block and sign-in. All of them use `card`, in both themes, and it stays off anything you press, because a
  gradient can't fade on hover. If something else seems to need a card, it needs more space above
  it, or a hairline. A chart is not in a box; neither is a table, a form, a warning or a row of
  numbers.
- Glass is for small things that float, never a page or a panel.
- Fields keep a ring, because it says where to type.
- Dialogs are solid `page` over a plain dim. The page behind is dimmed, never blurred.

## Shapes

Two corners and a pill: 6px for small things inside others, 10px for the rest. Chart bars use 2px.

## Components

The values are in the frontmatter under `components`. The rules they don't carry:

**Buttons.** *Primary* (white) is the one action the screen exists for; at most one per view.
*Secondary* (raised) is every other button. *Ghost* is cancel and toolbar icons. *Danger* is a
red wash with a red ring, never solid red. A button shows words, never its key: the key is in
its `title`, its `aria-keyshortcuts`, `⌘K` and the `?` sheet. Disabled is 40% opacity. There is
no spinner inside buttons, with two exceptions that wait on real work: Sign in and a directive
decision, each ending in a wave (see Motion). Everything else resolves into a toast.

**Conditions.** What a directive or refit matches, one per line in mono: `device matches x`. No
`where` or `and`; every line has to be met. The crew is left out where it's already under the title.

**Status.** A dot or a word in the status colour, never a pill. Inactive is a hollow ring; a
directive waiting for its window is a hollow green one. Always a word or a shape with the colour.

**Tabs and segmented control.** Tabs are bare; the chosen one is raised. A count sits beside
the label, lighter. When tabs choose a *mode* (a time range, a role), put them in a ringed track.

**The glass drop.** Choosing a tab or a sidebar page with the pointer carries the chip across as a
drop of clear glass (`components/GlassDrop/`). A press lifts it, 2px past the chip on every side. The
click sends it: the front edge leaves first and the back edge follows, so it stretches with its speed,
by 18px at most, and never bounces. It is clear, not frosted: words in the middle are sharp and a little larger, and
only a narrow band at the rim bends them, splitting into colour. It rests on the new choice, lights
it, and sinks back into the ordinary chip; until then the new choice stays unlit. It exists only while
it moves. Nothing at rest is this glass: no page, card or panel. From the keyboard, and with reduced
motion, the choice is simply there. A new set of `.mn-tabs` gets it for free.

**Fields.** `page` with a `line-strong` ring. Focus adds a 3px glow; invalid is a red ring at 60%.

**Numbers.** A row, 40px apart, no boxes and no meters: the number at 20px, its label under it
at 12px. Four at most, and leave out the ones that are zero. When a number is a problem, only
the number changes colour. Never repeat a number the answer sentence already gave.

**Notes and warnings.** An icon and a sentence on the page: the first words in the status
colour, the rest `muted`, and the button that deals with it at the end.

**Menu, toast, tooltip, dialog, palette.** Menus scale in from their trigger (0.96 to 1, 150ms
in, 100ms out). The toast is 340px, bottom right. The palette opens with no animation at all:
it is used a hundred times a day.

**Hold to confirm.** Overriding a safety check needs a two-second hold. The fill is a
solid copy of the button clipped away from the right; holding reveals it linearly (it is a
timer), letting go snaps it back in 200ms, completing turns it green.

## Status

| Colour | Means | Never means |
| --- | --- | --- |
| Green | Running: active, caught by a directive, signed in | "Good" in general, or decoration |
| Orange | Needs you: waiting for a decision, late, low confidence, an override | An error |
| Red | Real harm: a real breach, a hail that would be hidden, deny | "Important" |

Status colour goes on the smallest thing that carries the meaning: a dot, a number, a few
words. Never a background, never a title. In charts, one series may take a status colour; every
other series is a grey from the tone ramp.

## Motion

- **Easing out for almost everything** (`cubic-bezier(0.23, 1, 0.32, 1)`): it starts fast,
  so the interface feels like it answered immediately.
- **Durations by size:** 120ms row hover, 150ms colour, 160ms press, 200ms panels, 220ms
  the decision form, 240ms shell columns. Interface transitions stay under 320ms; only data
  stories (the breach journey, a chart drawing itself, a chart morphing to new figures)
  run longer. A page that draws itself in does so once per load, not on every visit.
- **Only `transform`, `opacity`, `filter` and colour animate.** Four exceptions: the shell's
  `grid-template-columns`, a chart morphing to new figures, which re-draws its marks
  each frame from the in-between figures (see Charts), the sliding thumb of a segmented control whose options
  differ in width, which moves by `transform` and changes `width` with it (240ms, in-out),
  because `scaleX` would squash its corners (a thumb over options of equal width only translates),
  and the glass drop, which draws itself each frame: it arrives in about 250ms and is a chip again by 400ms, while the page changes at once. A bar that grows is a fixed-width mark scaled with `scaleX` from its anchored end.
- **Press:** `scale(0.97)` on `:active`, `0.98` on something the width of its column (a nav item,
  the search button). A list row has no press: selecting it is the answer. **Hover** only inside
  `@media (hover: hover) and (pointer: fine)`.
- **Arriving:** `@starting-style { opacity: 0; transform: translateY(8px) scale(0.99);
  filter: blur(4px) }`. Menus use Base UI's `data-starting-style` / `data-ending-style`.
  Something that opens inside the page (the overnight block, a stream, the custom times, a new
  note) comes down 4px from what opened it, without the blur. A side panel comes 8px from its edge.
- **Leaving:** a floating bar goes back the way it came, in 150ms and still saying what it said
  (Clearance's changes bar). What closes many times a day (the decision form) just goes.
- **Keyboard-opened things appear instantly;** pointer-opened things animate. The decision
  form gets `data-animate` only when opened with the mouse. A page's own keys run with
  `data-mn-key` on `<html>` for two frames (`useKeyboardShortcuts`): anything a key changes that
  would slide or fade has a `:root[data-mn-key]` rule turning its transition off. Enter or Space on a
  button, and Enter in the palette, set it too.
- **Reduced motion:** movement is removed, a short opacity fade may stay.
- **The overnight block breathes** with the Border beam package (`border-beam`,
  libraries.dev/beam): `size="pulse-inner"`, `colorVariant="mono"`, `theme` from the app's
  theme, `duration={4.5}` (the default 2.3s pulse fidgets on a page open all watch), `active`
  until someone opens the block after a refresh; it goes still once looked at, and breathes
  again when the next refresh lands. On light it also takes
  `brightness={0.45}` and `glowSize={1.4}`: the default brightness washes mono's greys out
  to white on a light card. It waits on a decision, so it
  breathes in place rather than travels, and it's grey because colour here means status. The
  beam's wrapper is the block's outer box, so the glow leaves with it. Reduced motion: the
  package shows no glow at all; the heading ("Found overnight 3") carries the state.
- **Home's search button breathes in colour** (`components/SearchGlow/`, on the Bridge page): a crisp
  1px line, a glow up to 19px deep inside the edge and 22px outside it, and the eight `search-glow`
  colours. They stay where they are and swell in turn; nothing travels. It's the only decorative
  colour in the product, allowed because Home has nothing to decide and this is where you start.
  Never a second one, and never on a page with work on it. It runs at 30 frames a second, brightens
  by a third on hover and focus, and turns to ink on paper. Reduced motion: it holds still. No
  WebGL 2: the button keeps its plain ring.
- **Two things that resolve are carried into their result by a wave** (`distortion-waves`,
  libraries.dev/waves; `components/Wave/`): signing in, and a decision on a directive. Only these.
  They're the only moves longer than the interface's 320ms outside a data story, because each
  marks something that now holds: the watch starting, a directive silencing or not. Never on
  navigation, a pick in a list, a menu, the palette or any other form: those stay instant.
  - **The order: work, then wave, then result.** Press the button and it says what's
    happening ("Signing in…", "Enforcing…", with a spinner); nothing can change or close
    meanwhile. When the work is done, the wave pulls in towards the button and rises up the
    view, bending the form into its result. The wave is the work landing, so it never runs
    before the work has finished, and the result is already true when it ends.
  - **What it looks like.** Grey: the chart ramp's `tone-2` and `tone-3`, `tone-1` at the
    leading edge, read from the theme, so light on dark and dark on paper. Green only when the
    result is what green means: a directive sanctioned or enforced, now silencing. Never red, never
    decorative colour. No chromatic aberration (it splits text into red, green and blue), the
    band and rim dimmed, half the library's swell.
  - **Sign in** (`useHandoff.ts`): across the window. From the loading screen it leaves the
    brand mark once its ring has closed; from "Continue as" or the form, the button, once it
    has said "Signed in" for 240ms. The wave carries the sign-in layer into the page behind it.
    That page is the real one, mounted under the sign-in layer (both lie in one cell,
    `mn-stage`), so nothing redraws once the wave has gone. The front crosses in 1.3s, the
    edges clear by 2s, 36 sparks. The Halloween card waits until it has gone. Once a
    session: a reload with one goes straight in, with no screen and no wave.
  - **A decision on a directive** (`WaveSwap.tsx`): in the rail's decision card only. The directive
    engine takes a moment (0.9s in the mock) while the button says "Sanctioning…"; then the wave
    carries the form into the card, which now heads with what was done ("DIR-0447 enforced",
    a check, "Just now · reason saved to the ship’s log", the reason quoted) in the petitioner's
    place, above the directive's new state and buttons. The check is green when the directive now
    silences and grey when it stops. That heading is the confirmation, so there's no toast;
    it stays while the directive is showing. The front crosses in 0.9s, the edges clear by 1.4s, 20
    sparks; the card keeps the form's height until then. In narrow layouts the form floats as
    glass, which a picture can't hold, so there it closes as before and a toast says it; a toast
    also says it when the directive leaves the list (sanctioned while the list shows only petitioned).
    Moving on mid-wave (J, K, another pick) stops it and shows the result at once.
  - It runs after `⌘↵` and Enter too: it isn't something opened, it's the result arriving.
    Reduced motion or no WebGL 2: the library crossfades instead (about 330ms).
- **Waiting for something fetched sheens.** What's already known shows at once; a soft
  shape (`mn-skel`) stands wherever fetched content will land, cut to that content's size so
  nothing jumps when it arrives; and one band of light (`sheen`) crosses the window every
  2.4s, linear, then rests. Every shape on the page carries a slice of the same band, kept in
  step by one clock (`useSheen` on the page root), so a list and a pane waiting side by side
  read as one page loading, not two. Content about to be replaced (old rows during a search)
  keeps its place, sits back to 55% (`data-sheen-stale`) and takes the same light. The shapes
  follow the layout of what will land, in that component's own grid and spacing, and as many
  of them as will land (a breach's sections are drawn from how it ended, which its list row
  already knows), so the content fills the shapes it replaces instead of pushing the page about. When two
  columns wait together they also land together. A shape is never a real component's own
  parts: drawing a journey's line or dot while it loads made a slow fetch look like a journey
  that broke. Screen readers hear what's being fetched (`mn-sr`). Waiting is a state, not an
  entrance, so it looks the same from the keyboard; only the arrival differs (a pointer pick
  rises in over 220ms, a key shows it at once). Reduced motion: the band stops and the shapes
  breathe.
- **Every page waits this way,** the first time it's opened after a load. What it fetched is then
  kept, so going back to a page shows it at once (`hooks/useFetched.ts` stands in for the
  requests while the data is a mock). Whatever doesn't depend on the data is the real thing from the
  first frame, and works: the sidebar, titles, search, tabs, column heads, section headings that
  never change, key caps. Only what's fetched is a shape, counts included. Each skeleton lives
  beside its component and uses that component's own classes, with a `Word` (`components/Skeleton.tsx`)
  inside the real text element, so changing the layout changes both. Nothing on the page may move
  when the content lands. Keys that need the data do nothing yet, a linked item stays in the
  address, and a tour waits for something to point at. The page a sign-in opens was fetched behind its
  loading screen, so it lands whole.
- **Nothing moves unless the reader asked it to,** after the page has loaded too:
  - A sentence on its way is a run of words (`Words`), not a count of lines, so it wraps to as many
    lines as the real one.
  - A button that changes what it says holds every label it can show (`Labels`), so it never changes width.
  - A message that may come has its place from the start: a field's error has its line, and a sign-in
    that fails takes the line under the heading. What a search found is said beside the list's heading.
  - A pane or list that can outgrow its height keeps the scroll bar's 8px (`scrollbar-gutter: stable`).
  - A live list holds still while someone is in it, pointer over it or scrolled down. What arrived
    waits behind "3 new" beside the heading, and comes in when they leave or press it.
- **Turning to a page that's fetched** (a directive's breaches; `BreachPage.tsx`, `usePageTurn.ts`) is
  answered by the pager at once. The old rows sit back to 35% for 120ms, so a quick answer never
  flashes shapes; then shapes, as many as will land. The band starts at the table's left edge
  (`startSheen`), not on the page's beat, because nothing else on the page is waiting and a short
  wait would often miss it. Each row's shapes then fade into its words from the top down, 14ms
  apart, over by 320ms; from the keyboard the rows are just there. The box stays a full page tall
  throughout, so the pager never moves. Going back is instant.
- **Theme switch** dissolves through the View Transitions API over 200ms. Turning Halloween
  mode on flickers instead (640ms, two dips); with reduced motion it dissolves.

## Interaction patterns

**Keyboard.** One listener per page (`useKeyboardShortcuts`) decides who gets each key, in
order: the tour, `⌘K`, the open palette, an open decision (only `Esc` and `⌘↵`), a popup
that owns its keys, a focused field (`Esc`, `↵`, `↓` leave it), then the page's own map.

| Key | Does |
| --- | --- |
| `J` / `K` or `↓` / `↑` | Next / previous item in the list |
| `/` | Focus search |
| `⌘K` | Command palette |
| `S` `X` `E` `R` | Sanction, deny, enforce, rescind (Directives) |
| `F` | Mark the selected directive not chatter, or change its note (Directives) |
| `O` `P` `X` `T` | Jump to the overnight suggestions; petition, dismiss or tighten the one selected (Directives) |
| `M` | Plan refit for the picked window (Refits) |
| `1` to `5` `B` `T` | Jump to a chapter; group the dispatches by the next field; widen the dispatch dock (Debrief) |
| `[` `]` | Tuck away the sidebar / the list |
| `G` then a letter | Go to a page: `H` Bridge (helm), `B` Breaches, `S` Signals, `F` Refits, `D` Directives, `E` Debrief, `P` Projections, `C` Clearance. Shown in each sidebar item's tooltip |
| `?` | Every shortcut, in one sheet |
| `Esc` | Step back one layer |
| `⌘↵` | Submit the open decision |

Every key is in the `?` sheet (`components/Shortcuts/keys.ts`, also the keyboard button in the
sidebar and "Shortcuts" in `⌘K`) and in its control's `title`. A new key goes in that file. Key caps
appear only there, in `⌘K`, in the tours and on the search button.

**List and detail.** The list drives the detail pane. Selection is in the URL
(`#/directives/DIR-0428`), so every state is linkable and Back works.

**Making a decision.** Pressing Sanction opens a glass form over the detail pane (in wide
layouts, in the rail's decision card); it never navigates away from the evidence. Every change needs a written reason of at least 12
characters, which the form asks for and the page doesn't mention; a counter shows `7/12` then a green check. If the directive fails a safety check,
an orange override row appears and the person must hold for two seconds. Submitted, the
button says "Sanctioning…" while the fleet computer applies it; then, in wide layouts, a wave
carries the form into the card, which says what was done (see Motion). Otherwise a toast.

**Feedback.** Hover within 120ms, press immediately, result as a toast. Errors appear
beside the field that caused them, in a sentence that says what to do.

**The overnight block.** Holds what the last three *successful* refreshes found, newest night
first, each under its UTC date. A failed run ages nothing, and running a night twice counts
once. The heading says how many are waiting, and only mentions the
refresh when the latest run failed (orange "Refresh failed 07:30"). A pattern's three refreshes count from the one that first found it: seeing it again
adds evidence ("Seen again last night") but never resets its age. With no decision it moves to
the **Unseen** tab, still a suggestion, never a directive: only an officer sends something to
Petitioned, so that queue means "waiting on a sanctioner". Its row says which night found it, and P,
X and T work there as in the block. A dismissed pattern doesn't move. A night with nothing left
says why: "Ran, nothing new" or "All decided".

**The status tabs.** All · Petitioned · Active · Inactive · Unseen. All is every directive; it
leaves out Unseen, whose suggestions aren't directives, and the tab's count keeps them in sight.
Nothing expires out of Unseen yet. Five tabs need the room: Directives' list column is 440px
and its sort sits beside the search.

**Turning a directive on for a while.** Sanction and Enforce ask how long, like a refit:
Ongoing (the default, no end), 6h, 24h, 72h, Weekend (Friday 18:00 to Monday 08:00) or Custom
(from now by default; a start and an end, up to 14 days). One sentence under the choice says exactly when it runs.
A window that starts now turns the directive on until its end; one that starts later leaves it off,
and the form says "Schedule". `status` stays what is true now, so a running window is Active and
a waiting one sits in Inactive, labelled Scheduled with a hollow green dot. The header says
"Until Thu 1 Oct, 15:20" or the whole window, the row counts down ("41h left", "in 4d"), and the
fleet computer turns the directive off at the end and says so in the history ("Its window ended").
Rescinding a directive whose window hasn't started is "Cancel window" (its form's way out is "Keep window"). Search "scheduled", or ⌘K ›
"Show scheduled directives", lists them, waiting or running (`model/window.ts`).

**Not chatter.** Anyone can mark a directive not chatter with a note (`F`, or "Mark not chatter" in the
header): what it matches that matters. It changes nothing, and the directive carries on silencing or
not. It's there to be read, and can be ignored. The note sits under the decision in the rail (under the header in
one column), "Not chatter" beside the status, and a flag on the row. Turning the directive on
quotes it in the form. One note per directive: `F` again edits it, Remove takes it off with Undo
(which puts back only the note, and not over a newer one), and the ship’s log keeps every version.
Saved, cancelled or removed, focus stays on the note or the button that writes one. Search "not chatter", or ⌘K › "Show directives marked not
chatter". The note is grey: it's a note, not a status.

**Signing in.** There is no form on the way in: the Imperial ident net already knows who this
is (`pages/login/`, `lib/session.ts`).
- **Opening the app** with no session shows the loading screen over the page asked for (Home
  by default). It's the sidebar's brand tile at 56px, its ring an open arc going round while
  the work runs, "Imperial Ops" under it, and one line saying what is happening ("Checking
  your account", then "Loading Home", with the person's name and role once it's known). It
  fades in after 400ms, so a sign-in that answers at once never flashes it. When the page is
  ready the ring closes into the mark and the wave leaves from it.
- **The Imperial ident net has ended its session:** the screen becomes the sign-in card, "Sign
  in again", with one primary button, "Continue with Imperial Ident", that goes round the
  Imperial ident net and comes back to the loading screen.
- **Signing out** (the account menu on your name in the sidebar) leaves the app, not the
  Imperial ident net, so it lands on "Continue as": the account named in a well, one primary
  button ("Continue as Admiral Piett"), and "Use another account", which opens the email and
  password form.

**Empty and waiting.** An empty list says what would appear here and how to get it, in
`muted`, centred, with no illustration. A pane is never empty while its list has something in it. Waiting states say what is being computed.

**Failed to load.** Said where the content would have been, in its own box at its own size: an
orange icon ("not your doing"), what didn't load ("Couldn’t load page 3."), what to do ("Check
your connection and try again.") in `muted`, and a secondary "Try again". The rest of the page,
the pager included, keeps working. Never a toast: it would go while the gap stayed.

**Tours.** Offered in `⌘K` ("Take the tour") and never started for you: the page dims and blurs, a spotlight glides between
real elements (320ms, in-out), and a glass card explains each one.

## Charts

No chart library. Bars are divs, lines are SVG, everything is drawn with the same tokens.

- One grey ramp (`tone-1` to `tone-4`), brightest for what matters most. At most one
  series takes a status colour.
- Label directly on or beside the marks. Legends are a row of 8px squares with 12px text.
- Axis text is 12px `muted`; gridlines are `line`; the baseline is `line-strong`.
- Bars have 2px top corners. The current period is `text`, the past is `tone-4`.
- Tooltips are the solid tooltip recipe, and list every series with tabular figures.
- A chart offers a table view of the same numbers.
- **When the figures change, the chart morphs, it doesn't redraw.** Changing a scope (a
  service, a lookback, a horizon) keeps every panel mounted and tweens each chart from the
  figures it showed to the new ones over 420ms on the in-out curve: bars grow and shrink,
  lines reshape, axes glide, numbers count, ranked rows slide to their new place, and colour
  scales fade. Series line up by key, so a longer lookback slides older weeks in rather than
  replacing every bar. A change made from the keyboard (J/K, ⌘K) lands at once instead. Never
  remount a chart to show new figures, and never fade the page out and back in: that's a
  flash. (Debrief and Projection: `hooks/useTween.ts`, `hooks/useFlip.ts`.)
- The ramp carries an *order* (caught, partly caught, missed), not unrelated categories.
  Three series at most; beyond that, split into small charts.
- **A part-to-whole bar may shade within its groups.** It still has three groups at most,
  in ramp order, but each group may split into the kinds inside it, as shades of that
  group's own colour: the Debrief's verdict bar runs three greens (caught by a directive, by
  both, by a window), two greys (nothing, only a petitioned directive) and two hatches (couldn't
  read, no data). Allowed only when a key beside the bar names every shade with its count,
  each shade is pressable on its own, and 2px gaps keep neighbouring shades apart. This beats
  splitting into small charts when the point is that the parts add up to one whole.

## Voice

- Plain sentences that say what happened and what it means: "56 of 700 signals
  in the last hour reached an officer."
- No taglines, no helper text under a heading, no sentence that explains the page. If a label
  needs explaining, change the label.
- Don't count what isn't there: leave out "0 not started".
- Sentence case everywhere. No exclamation marks. British spelling.
- Labels are nouns ("Confidence", "Referred"); buttons are verbs ("Sanction", "Deny").
- IDs are mono (`DIR-0435`). Dates are `28 Sept`. Durations are `14 min`, `1h 21m`.
  Big numbers have separators: `14,568`.

## Accessibility

- Anything pressable shows `outline: 2px solid focus-ring; outline-offset: 2px` on
  `:focus-visible` (`-2px` for rows inside a list). Fields show the ring and glow instead.
- `prefers-reduced-transparency` and `prefers-contrast: more` turn glass into solid `raised`;
  more contrast also lifts `muted` and the line tokens.
- `prefers-reduced-motion` removes movement.
- Status is never colour alone: there is always a word, an icon or a shape change.
- Measured contrast is in Known gaps.

## Halloween mode

A costume the app wears in October, after Tesla's Halloween mode (software update 2026.38.3):
its look (the glowing sheet ghost, lit jack-o'-lanterns, a graveyard under a full moon), and
none of this file's calm. It's a toy, so it moves, everywhere. The rules below are the only
things it keeps.

- **The night.** The greys lean towards moonlit blue.
- **The costume.** The brand mark is a ghost that bobs and blinks. The primary button glows
  like the sheet and breathes. Focus and selection turn purple, after Tesla's purple path.
- **The haunting** flies over every page (`Haunting.tsx`, z-index 45, under ⌘K, dialogs and
  the tour): four sheet ghosts that wander, fade out and reappear, flee the pointer and shout
  "boo" when it gets close, and keep clear of whatever has focus; a flock of bats every 20s;
  a cobweb whose spider drops and climbs.
- **The scene** (`NightScene.tsx`) fills the places nobody is working yet, as Tesla's shows in
  Park: the whole night behind the sign-in card; a graveyard band along Home's foot and the
  Breaches pane when a number finds nothing. Witch across the moon, orbiting bats, lightning, twinkling stars,
  falling leaves, a blinking owl, a zombie hand, ghosts rising from graves, wisps, rolling fog,
  pumpkins that bounce and laugh.

Rules it keeps:

- **Status colours do not change.** Candlelight and pumpkins are scene tokens; never put one
  on a control, chip or number.
- **It never catches a click.** Every layer is `pointer-events: none`.
- **Reduced motion** removes the haunting entirely and stills the scene; lightning and leaves
  go. Turning it on flickers the page twice (under three flashes a second); lightning is two
  cracks under a second apart, every 11s.
- It's always night: while it's on the page shows dark, and a light pick comes back after.
  The theme button asking for light takes the costume off.
- Offered in October and on 1 November (the real date, not the prototype's clock): a card in
  the announcement row with a switch until dismissed, then ⌘K › "Turn on Halloween mode".
- Code: `hooks/useHalloween.ts` (one store, `<html data-mn-halloween>`), `styles/halloween.css`,
  `components/Halloween/` (creatures, scene, haunting, card, ⌘K item), `components/BrandMark.tsx`.
  Canvas charts read their colours again when it changes.

## Do's and Don'ts

**Do**

- Use a token for every colour, including inside `rgba()` washes where one exists.
- Part things with space first, a 1px `line` second.
- Draw a control's edge as an inset `box-shadow`.
- Give every primary action a single key, and list it in the `?` sheet.
- Keep one primary button per view.
- Open a page with its answer, in one sentence.
- Animate only transform, opacity, filter and colour.

**Don't**

- Don't put a box round something that sits on the page.
- Don't add a tagline, a helper line, a key cap or a second copy of a number.
- Don't use colour for anything that is not a status. No blue links, no brand tint. Home's search
  glow is the only exception.
- Don't put a drop shadow on anything that sits on the page.
- Don't use pure black or pure white as a surface in dark.
- Don't make text brighter than `text` for emphasis. Change the weight.
- Don't use weight 700, uppercase labels or letter-spaced caps.
- Don't blur the page behind a dialog.
- Don't animate the command palette, or anything opened from the keyboard.
- Don't add a radius, height or font size that is not in the scale.
- Don't add a chart library, and don't colour series decoratively.
- Don't use a solid red or green fill for a button or a card.

## Using this with Tailwind

`design-system/` is the same system as Tailwind v4 classes with no
component library. Its `src/index.css` carries these tokens under the same names, each
registered as a class (`bg-raised`, `text-muted`, `inset-ring-line`, `rounded-lg`, `shadow-pop`,
`ease-out`), plus the materials and type styles as one-word utilities (`surface-raised`,
`surface-field`, `glass-bar`, `glass-menu`, `type-title`, `type-detail`). Its `src/components`
are short hand-written files: a base class string, a lookup table of variants, and
`className` for placement only. `<Button>` with no variant is the everyday grey button;
`variant="primary"` is the single main action. `<Skeleton>` and `useSheen` are the sheen.
Behaviour for menus, popovers, tooltips and
dialogs comes from Base UI, the palette from `cmdk`, toasts from `sonner`, as in the product.

## Checklist before you say it is done

- [ ] No raw hex or `rgb()` in component code; every colour is a token.
- [ ] No colour that is not a status (Home's search glow aside). One primary button at most.
- [ ] Every space, corner, control height and font size is in the scale.
- [ ] No drop shadow on anything that is not floating.
- [ ] Hover, pressed, focus-visible, disabled and selected all exist and match the recipes.
- [ ] Hover rules sit inside `(hover: hover) and (pointer: fine)`.
- [ ] Numbers in columns are tabular and right-aligned.
- [ ] Works in dark and light, and with reduced motion and reduced transparency.
- [ ] The primary action has a key, and the key is in the `?` sheet.
- [ ] No box, tagline, helper line or repeated number was added.
- [ ] Nothing overflows the pane at 760px wide; long names truncate with an ellipsis.
- [ ] Copy is sentence case, plain, and says what the number means.

## Known gaps

- **The chart tones are not a categorical palette.** Green against `tone-2` is hard to tell apart
  for some colour vision, and `tone-3` is near 3:1 against the page. That is why direct labels, a
  legend, 2px gaps and a table view are requirements, not polish.
- **Per-page chart tokens duplicate each other.** `--al-hailed` and friends (Signals) and `--cw-*`
  (Refits) name greys close to `tone-1` to `tone-4`. New charts use those.
- **z-index is ad hoc** (1, 2, 5, 10, 50, 51, 100). The values in `elevation.z-index` are
  the ones in use; do not add new ones between them. Negative values are allowed only behind
  content inside an element that makes its own stacking context.
- **Contrast, measured on the page:** dark: `text` 16.3 (14.6 on `raised`), `muted` 6.7 (6.0 on `raised`), green 8.5 (7.7 on `raised`), orange 7.6 (6.9 on `raised`), red 5.6 (5.0 on `raised`). Light: `text` 17.9 (16.3 on `raised`), `muted` 5.7 (5.2 on `raised`), green 5.0 (4.6 on `raised`), orange 5.0 (4.6 on `raised`), red 5.6 (5.1 on `raised`).
- **No form library, and one loading state.** Sheen (`mn-skel`, see Motion) is the loading
  state, on every page that waits.
