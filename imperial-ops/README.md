# Imperial Ops

The command console of an Imperial battle station. Hundreds of signals arrive from the
station's sensors every hour; the console decides which of them reach an officer. Directives
silence the chatter, refits hold back the noise of planned work, and breaches gather what's real.
The officer on watch keeps that line honest: hide nothing real, and wake nobody for chatter.

```sh
npm install
npm run dev        # http://localhost:5188
```

Demo sign-in: `ops@imperial.ops` / `hold-the-line`.

## The pages

| Page | Key | What it's for |
|---|---|---|
| Bridge | `G` `H` | A greeting, search, and a way into every page |
| Breaches | `G` `B` | The newest open breach, and every breach's journey, checkpoint by checkpoint |
| Signals | `G` `S` | How many signals reached an officer, and what became of each one |
| Refits | `G` `F` | Planned work allowed to be chatty, crew by crew; late ones turn orange |
| Directives | `G` `D` | Standing orders that silence chatter, and petitions waiting for a decision |
| Debrief | `G` `E` | Today's directives and refits replayed over past dispatches |
| Projections | `G` `P` | What the next weeks should hold, from the patterns the debrief found |
| Clearance | `G` `C` | Who's been summoned aboard, and what each of them can see |

On Directives: `S` sanctions, `X` denies, `E` enforces, `R` rescinds. Every decision needs a
reason. `⌘K` jumps anywhere, takes a page's tour and switches the sample data, and `?` lists
every shortcut.

## Glossary

| Word | Means |
|---|---|
| Signal | One reading from one system. Most are chatter. |
| Hail | A signal that reached an officer. |
| Breach | Something real that a crew works on. Many signals can fold into one. |
| Directive | A standing order that silences signals matching its conditions. It must never hide a real breach. |
| Petition | A directive drafted (by a droid or an officer) and waiting to be sanctioned or denied. |
| Refit | Planned work on a system. Signals inside it are held back, not lost. |
| Dispatch | A piece of work raised for a crew, as replayed in the debrief. |
| Crew / Division | Who a device belongs to, and the larger command the crew sits in. |
| Device | The specific part a signal came from, such as `turbolift-03-door-a`. |
| Threat level | T1 (most urgent) to T4. |
| Probe droid, tactical droid, echo scanner | The droids that petition directives from patterns they find. |

## Where things are

- `DESIGN.md` is the contract for how it looks and behaves. Read it before changing any UI.
- `src/pages/<page>/` holds each page, self-contained.
- `design-system/` is the same system rebuilt in Tailwind v4, every piece live on one page
  (`cd design-system && npm install && npm run dev`).
- `tours/` holds the guided tours.
