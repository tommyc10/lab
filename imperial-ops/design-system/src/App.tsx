/* The design system on one page. Each block is the real component and one line on why it is
 * that way. The page is built from the system it shows; DESIGN.md is the full contract. */
import * as React from "react"
import { ArrowDownWideNarrowIcon, FilterIcon, HouseIcon, MoonIcon, SirenIcon, SunIcon, TriangleAlertIcon, XIcon } from "lucide-react"

import { Button } from "@/components/button"
import { SplitBar, WeeklyBars } from "@/components/charts"
import { CommandPalette, PaletteGroup, PaletteItem } from "@/components/command-palette"
import { Field, Input, SearchBox, Textarea } from "@/components/field"
import { HoldButton } from "@/components/hold-button"
import { Kbd } from "@/components/kbd"
import { ListRow } from "@/components/list-row"
import { JumpButton, NavItem } from "@/components/nav"
import { Dialog, DialogClose, DialogContent, DialogTrigger, Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger, Tooltip, TooltipProvider } from "@/components/overlays"
import { Avatar, CodeBlock, Empty, Note, Section } from "@/components/section"
import { Fetching, Skeleton, useSheen } from "@/components/skeleton"
import { Numbers } from "@/components/stat"
import { StatusLabel } from "@/components/status-dot"
import { Table } from "@/components/table"
import { Tabs } from "@/components/tabs"
import { notify, Toaster } from "@/components/toast"
import { useTheme } from "@/lib/use-theme"

const PARTS = ["Colour", "Type", "Space", "Controls", "Lists", "Evidence", "Waiting", "Floating", "A page"]
const id = (part: string) => part.toLowerCase().replace(" ", "-")

/** One idea: its name, why it is that way, and the real thing. */
function Block({ name, why, children }: { name: string; why: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-x-10 gap-y-4 pb-10 last:pb-0 lg:grid-cols-[240px_minmax(0,1fr)]">
      <div>
        <div className="text-base font-medium">{name}</div>
        <p className="mt-1 text-base text-pretty text-muted">{why}</p>
      </div>
      <div className="min-w-0">{children}</div>
    </div>
  )
}

function Part({ name, children }: { name: string; children: React.ReactNode }) {
  return (
    <section id={id(name)} className="scroll-mt-10 border-t py-10">
      <h2 className="type-heading mb-6">{name}</h2>
      {children}
    </section>
  )
}

const COLOURS = [
  ["page", "Everything sits on it"],
  ["raised", "What's picked, what you press"],
  ["line", "Where one part ends"],
  ["text", "What you read"],
  ["muted", "What supports it"],
  ["green", "Running"],
  ["orange", "Needs you"],
  ["red", "Real harm"],
]

const TYPE = [
  ["type-title", "28 / 32", "Superlaser pre-charge warnings"],
  ["type-heading", "20 / 28", "Directives"],
  ["type-answer", "16 / 24", "56 of 700 signals in the last hour reached an officer."],
  ["text-base font-medium", "14 / 20", "Names, controls and sentences"],
  ["type-detail", "12 / 16", "Reactor Core · 28 Sept"],
]

const SPACE = [
  [4, "A name and its detail"],
  [8, "Inside a control"],
  [12, "Between rows"],
  [16, "Inside a pane"],
  [24, "Between groups"],
  [40, "Between sections"],
] as const

const ROWS = [
  { name: "Superlaser pre-charge sequence warnings", detail: "Reactor Core · 11 breaches", value: "47%", warn: true, status: "needs-you" },
  { name: "Deck 12 CO2 warnings during watch change", detail: "Life Support · 97 breaches", value: "84%", status: "needs-you" },
  { name: "Reactor coolant flow jitter at 40–60% output", detail: "Reactor Core · 198 breaches", value: "89%", status: "running" },
  { name: "Turbolift door sensor flapping", detail: "Facilities · 58 breaches", value: "69%", status: "inactive" },
] as const

const BREACHES = [
  { id: "BRC-40355", what: "Coolant pressure low", crew: "Reactor Core", took: "14 min" },
  { id: "BRC-40341", what: "Pre-charge out of range", crew: "Reactor Core", took: "1h 21m" },
]

function List() {
  const [picked, setPicked] = React.useState(0)
  const [tab, setTab] = React.useState("all")
  return (
    <div className="max-w-sm">
      <SearchBox placeholder="Search directives" aria-label="Search directives" />
      <Tabs className="mt-3 mb-2" label="Status" value={tab} onChange={setTab} items={[{ value: "all", label: "All", count: 20 }, { value: "waiting", label: "Waiting", count: 8 }, { value: "active", label: "Active", count: 8 }]} />
      <div className="flex flex-col gap-px">
        {ROWS.map((row, i) => (
          <ListRow key={row.name} {...row} selected={i === picked} onClick={() => setPicked(i)} />
        ))}
      </div>
    </div>
  )
}

function Waiting() {
  const root = React.useRef<HTMLDivElement>(null)
  useSheen(root)
  return (
    <div ref={root} className="max-w-sm">
      <Fetching>Fetching directives</Fetching>
      {[72, 58, 64].map((width) => (
        <div key={width} className="px-3 py-2">
          <div className="text-base"><Skeleton shape="word" style={{ width: `${width}%` }} /></div>
          <div className="type-detail mt-1"><Skeleton shape="word" style={{ width: `${width / 2}%` }} /></div>
        </div>
      ))}
    </div>
  )
}

/** A directive's page, from the pieces above: title, answer, evidence, and the decision in reach. */
function Page() {
  return (
    <div className="relative overflow-hidden rounded-lg inset-ring inset-ring-line">
      <div className="p-10 pb-24">
        <StatusLabel status="needs-you">Waiting 2 days</StatusLabel>
        <h3 className="type-title mt-2">Superlaser pre-charge sequence warnings</h3>
        <p className="type-detail mt-2">Reactor Core · petitioned by the tactical droid</p>
        <p className="type-answer mt-6">It would hide 11 breaches a quarter, and none of them were real.</p>
        <Numbers className="my-10" items={[{ value: "47%", label: "Confidence", tone: "needs-you" }, { value: "76%", label: "Purity" }, { value: 11, label: "Breaches in 90 days" }]} />
        <Section title="Silences when">
          <CodeBlock>
            device matches <b>superlaser-tributary-*</b>{"\n"}and sequence = <b>pre-charge</b>
          </CodeBlock>
        </Section>
        <Section title="Breaches it would hide">
          <WeeklyBars values={[1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2]} from="13 Jul" />
        </Section>
        <div className="surface-card max-w-sm p-4">
          <p className="type-detail">A card, for the one thing that stands apart: lit from the top left, in both themes.</p>
        </div>
      </div>
      <div className="glass-bar absolute right-10 bottom-10 flex gap-2 p-2">
        <Button variant="danger">Deny</Button>
        <Button variant="primary">Sanction</Button>
      </div>
    </div>
  )
}

export function App() {
  const [theme, toggle] = useTheme()
  const [palette, setPalette] = React.useState(false)
  const [range, setRange] = React.useState("4w")

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "k" || !(e.metaKey || e.ctrlKey)) return
      e.preventDefault()
      setPalette((open) => !open)
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [])

  const jump = (part: string) => {
    setPalette(false)
    document.getElementById(id(part))?.scrollIntoView()
  }

  return (
    <TooltipProvider>
      <div className="mx-auto grid max-w-[1200px] md:grid-cols-[200px_minmax(0,1fr)]">
        <nav aria-label="Parts" className="sticky top-0 hidden h-svh flex-col gap-px self-start border-r px-3 py-10 md:flex">
          <JumpButton className="mb-3" onClick={() => setPalette(true)}>Jump to</JumpButton>
          {PARTS.map((part) => (
            <NavItem key={part} href={`#${id(part)}`}>{part}</NavItem>
          ))}
        </nav>

        <main className="min-w-0 px-6 pt-10 pb-24 md:px-10">
          <header className="flex items-start justify-between gap-6 pb-10">
            <div>
              <h1 className="type-title">Imperial Ops design system</h1>
              <p className="type-answer mt-2 text-muted">Every element changes what the officer does next, or it goes.</p>
            </div>
            <Tooltip label={theme === "dark" ? "Light theme" : "Dark theme"}>
              <Button variant="ghost" size="icon" aria-label="Switch theme" onClick={toggle}>{theme === "dark" ? <SunIcon /> : <MoonIcon />}</Button>
            </Tooltip>
          </header>

          <Part name="Colour">
            <Block name="Five tokens, three statuses" why="Everything is grey until something needs a person, so one orange number is impossible to miss.">
              <ul className="grid grid-cols-2 gap-6 xl:grid-cols-4">
                {COLOURS.map(([token, use]) => (
                  <li key={token}>
                    <span className="block h-10 rounded-lg inset-ring inset-ring-line" style={{ background: `var(--${token})` }} />
                    <span className="mt-2 block text-base font-medium">{token}</span>
                    <span className="type-detail">{use}</span>
                  </li>
                ))}
              </ul>
            </Block>
          </Part>

          <Part name="Type">
            <Block name="Five sizes" why="If two things look too alike, change the weight or the tone. A size in between is never the answer.">
              <ul>
                {TYPE.map(([cls, size, sample]) => (
                  <li key={cls} className="grid grid-cols-[80px_minmax(0,1fr)] items-baseline border-t py-3 first:border-t-0 first:pt-0">
                    <span className="type-detail tabular-nums">{size}</span>
                    <span className={cls}>{sample}</span>
                  </li>
                ))}
              </ul>
            </Block>
          </Part>

          <Part name="Space">
            <Block name="Six steps" why="The closer two things are related, the smaller the gap. Space groups things, so boxes don't have to.">
              <ul className="flex flex-col gap-3">
                {SPACE.map(([px, use]) => (
                  <li key={px} className="grid grid-cols-[40px_56px_minmax(0,1fr)] items-center">
                    <span className="tabular-nums">{px}</span>
                    <span className="h-3 rounded-[2px] bg-text" style={{ width: px }} />
                    <span className="text-muted">{use}</span>
                  </li>
                ))}
              </ul>
            </Block>
            <Block name="Two corners" why="6px for small things inside others, 10px for the rest.">
              <div className="flex gap-6">
                <span className="grid size-10 place-items-center rounded-sm bg-raised text-xs text-muted">6</span>
                <span className="grid size-10 place-items-center rounded-lg bg-raised text-xs text-muted">10</span>
              </div>
            </Block>
          </Part>

          <Part name="Controls">
            <Block name="Buttons" why="One white button per view. A button shows words; its key lives in ⌘K and the shortcuts sheet.">
              <div className="flex flex-wrap items-center gap-2">
                <Button variant="primary">Sanction</Button>
                <Button>Edit</Button>
                <Button variant="danger">Deny</Button>
                <Button variant="ghost">Cancel</Button>
                <Button disabled>Schedule</Button>
                <Button variant="ghost" size="icon" aria-label="Sort"><ArrowDownWideNarrowIcon /></Button>
              </div>
            </Block>
            <Block name="Hold to confirm" why="Overriding a safety check takes two seconds, so it can't happen by accident.">
              <HoldButton />
            </Block>
            <Block name="Mode" why="Tabs that change how you look, not what you look at, sit in a ringed track.">
              <Tabs variant="segmented" label="Range" value={range} onChange={setRange} items={[{ value: "2w", label: "2 weeks" }, { value: "4w", label: "4 weeks" }, { value: "8w", label: "8 weeks" }]} />
            </Block>
            <Block name="Fields" why="The ring says where to type. One line underneath: help or the error, never both.">
              <div className="grid max-w-sm gap-6">
                <Field label="Name" htmlFor="name"><Input id="name" defaultValue="Turbolift door sensors" /></Field>
                <Field label="Reason" htmlFor="reason" error="Add 5 more characters." aside={<span className="text-muted tabular-nums">7/12</span>}>
                  <Textarea id="reason" rows={2} aria-invalid defaultValue="chatter" />
                </Field>
              </div>
            </Block>
          </Part>

          <Part name="Lists">
            <Block name="A list" why="Title, search, tabs, rows. The picked row is the only raised thing in it.">
              <List />
            </Block>
            <Block name="Sidebar" why="A count sits beside a page only when it asks something of a person.">
              <div className="w-56">
                <NavItem><HouseIcon /> Home</NavItem>
                <NavItem><SirenIcon /> Breaches</NavItem>
                <NavItem active><FilterIcon /> Directives <span className="ml-auto text-xs font-normal text-muted"><b className="font-medium text-orange">8</b> waiting</span></NavItem>
              </div>
            </Block>
            <Block name="Status" why="A dot and a word, never a pill, and never colour alone.">
              <div className="flex flex-wrap gap-6">
                <StatusLabel status="running">Active</StatusLabel>
                <StatusLabel status="needs-you">Waiting</StatusLabel>
                <StatusLabel status="harm">Hid a real breach</StatusLabel>
                <StatusLabel status="inactive">Inactive</StatusLabel>
              </div>
            </Block>
          </Part>

          <Part name="Evidence">
            <Block name="Numbers" why="A row with no boxes. When a number is a problem, only the number changes colour.">
              <Numbers items={[{ value: "47%", label: "Confidence", tone: "needs-you" }, { value: "76%", label: "Purity" }, { value: "14,568", label: "Signals hidden" }]} />
            </Block>
            <Block name="A warning" why="It sits on the page beside what it's about, with the button that deals with it.">
              <Note tone="harm" icon={<TriangleAlertIcon />} title="3 real breaches would have been hidden." action={<Button>Show them</Button>}>All three were in Reactor Core.</Note>
            </Block>
            <Block name="A chart" why="One grey ramp. Only one series may take a status colour, and every part is labelled.">
              <SplitBar parts={[{ label: "Caught by a directive", value: 1074, tone: "green" }, { label: "By a refit", value: 286, tone: "tone-2" }, { label: "Not caught", value: 689, tone: "tone-3" }]} />
            </Block>
            <Block name="A table" why="Hairlines between rows, numbers on the right in even-width figures.">
              <Table
                caption="Breaches"
                rowKey={(row) => row.id}
                rows={BREACHES}
                columns={[
                  { head: "Breach", cell: (row) => <span className="text-text">{row.what}</span> },
                  { head: "Number", cell: (row) => <span className="type-id">{row.id}</span> },
                  { head: "Crew", cell: (row) => row.crew },
                  { head: "Took", cell: (row) => row.took, align: "right" },
                ]}
              />
            </Block>
            <Block name="Nothing here" why="Say what would be here, and how to get it.">
              <Empty title="No directives match" action={<Button>Clear search</Button>}>Try a system or a crew.</Empty>
            </Block>
            <Block name="A person" why="Initials on grey.">
              <Avatar initials="AP" />
            </Block>
          </Part>

          <Part name="Waiting">
            <Block name="One band of light" why="Shapes the size of what will land, so nothing jumps, and one band crosses them all together.">
              <Waiting />
            </Block>
          </Part>

          <Part name="Floating">
            <Block name="Glass" why="Only small things that float are glass, and only they have a shadow.">
              <div className="flex flex-wrap items-center gap-2">
                <Menu>
                  <MenuTrigger render={<Button>Menu</Button>} />
                  <MenuContent>
                    <MenuItem>Copy link</MenuItem>
                    <MenuItem>Mark not chatter</MenuItem>
                    <MenuSeparator />
                    <MenuItem danger>Rescind</MenuItem>
                  </MenuContent>
                </Menu>
                <Button onClick={() => notify({ title: "DIR-0435 sanctioned", description: "Reason recorded in the ship’s log" })}>Toast</Button>
                <Button onClick={() => setPalette(true)}>Command palette</Button>
                <Dialog>
                  <DialogTrigger render={<Button>Dialog</Button>} />
                  <DialogContent title="Coolant pressure low">
                    <p className="type-body">You work inside a dialog, so it's solid, over a plain dim.</p>
                    <DialogClose render={<Button className="self-end"><XIcon /> Close</Button>} />
                  </DialogContent>
                </Dialog>
              </div>
            </Block>
          </Part>

          <Part name="A page">
            <p className="type-body mb-6">Title, answer, evidence, with the decision always in reach. If a new page needs a piece that isn't above, add it to DESIGN.md first.</p>
            <Page />
          </Part>
        </main>
      </div>

      <CommandPalette open={palette} onOpenChange={setPalette} placeholder="Jump to…">
        <PaletteGroup heading="Parts">
          {PARTS.map((part) => <PaletteItem key={part} onSelect={() => jump(part)}>{part}</PaletteItem>)}
        </PaletteGroup>
        <PaletteGroup heading="Page">
          <PaletteItem onSelect={() => { setPalette(false); toggle() }} meta={<Kbd>↵</Kbd>}>Switch theme</PaletteItem>
        </PaletteGroup>
      </CommandPalette>
      <Toaster />
    </TooltipProvider>
  )
}
