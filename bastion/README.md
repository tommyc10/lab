# Bastion

The shared design system for Imperial Ops and Tarkin: near-black greys,
hairline edges, one white accent, colour only for status.

| File | What it is |
| --- | --- |
| [`bastion.html`](bastion.html) | **Start here.** The showcase: every token and piece live, each with its HTML, its CSS (read straight from `bastion.css`), its Tailwind, and notes on what each property does. Edit any CSS and watch it change. One file, opens by double-click, safe to share. |
| [`DESIGN.md`](DESIGN.md) | The contract: every value and rule, written for agents and people. |
| [`bastion.css`](bastion.css) | The system in plain CSS. Tokens, materials and every `bs-` piece. |
| [`bastion.tailwind.css`](bastion.tailwind.css) | The same system for Tailwind v4: tokens as classes, Bastion's scales, `surface-card`, `glass-menu`, `type-title`. |
| [`bastion.js`](bastion.js) | Optional: hold-to-confirm and the shared loading sheen. |
| [`fonts/`](fonts) | Geist and Geist Mono (variable, Latin), under the SIL Open Font License. |
| [`showcase/template.html`](showcase/template.html) | The showcase's source. |
| [`build.mjs`](build.mjs) | Rebuilds `bastion.html` from the template, CSS, JS and fonts. |

## Use it

Plain CSS: copy `bastion.css`, `bastion.js` and `fonts/` into a project, then

```html
<html lang="en-GB" data-theme="dark">
<link rel="stylesheet" href="bastion.css">
<script src="bastion.js" defer></script>
...
<button class="bs-btn" data-variant="primary">Approve <span class="bs-kbd">A</span></button>
```

Tailwind v4: copy `bastion.tailwind.css` beside `bastion.css` and `@import` it as your main
stylesheet. Then `bg-l3`, `text-fg-2`, `inset-ring-line-2`, `rounded-lg` (9px) and
`surface-card` all work, and so do the `bs-` classes.

Light theme: `data-theme="light"` on `<html>`, or on any element for a band of light.

## Change it

1. Change `DESIGN.md` first, so the rule is written down.
2. Change `bastion.css` (and `bastion.tailwind.css` if you added a token).
3. Add or update the example in `showcase/template.html`.
4. Run `node build.mjs` to rebuild `bastion.html`.

A piece one product needs stays in that product with the product's own prefix. A piece every
product needs moves here.
