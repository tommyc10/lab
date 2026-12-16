# Imperial Briefing

A chat-first site for the Imperial Army's services. You open it on a question box, like Claude or ChatGPT. Ask how a service works, what happens when part of it fails, or where troops are deployed, and the answer arrives with a live chart, steps, a region card or a schedule you can click. The services sit in the sidebar, each with a full page. Mock data throughout.

    npm install
    npm run dev      # http://localhost:5230

Or just open [`imperial-briefing.html`](imperial-briefing.html): the whole site in one file, no install or server. Rebuild it with `npm run single`. In that file the pages live after a `#`, so it works from disk.

## The chat

- **Start:** `/` is an empty chat with four starter questions. The box under the question picks the scope: all services, or one. `?about=<id>` opens it scoped.
- **Answers:** each one shows what it is reading, writes itself out, then shows its blocks: a draggable flow chart, the steps, the parts, a region card, the regions short of troopers, or the lifts on a timeline. Rows in a block ask the next question for you.
- **What if a part stops:** a failure map of the service: the stopped part in red, the parts that wait for it dashed, and the rest still working. Click any part to ask about it instead.
- **How the services connect:** ask how one service works with the others, what one sends another, or what happens to the rest if a whole service stops. The answer is a radius map: rings for shared systems, live, rolling out, pilot and planned services, and labelled lines for what each one hands the next. The same map has its own page at `/connections`, with a panel for whatever you pick.
- **Follow-ups:** the last answer offers three next questions. A follow-up keeps its context, so "who is in command?" after a question about Lothal answers about Lothal.
- **Search (⌘K):** jump to any service, region or past chat, or type a whole question and press Enter to ask it.
- **Today:** the start screen shows how many regions are short, the lifts in transit and the service rolling out. Click one to ask about it.
- **Sidebar:** New chat (N), the services with their rollout state, an ask button on each, and your recent chats, kept in this browser's localStorage.
- **On a service page:** a floating box at the bottom starts a chat about that service.

## What is on a service page

- **Hero:** the service's name, what it does in one line, and a live flow chart playing one request through it.
- **How it works:** scroll, and a sticky chart follows the request step by step. Tabs replay the same service when things go wrong.
- **The parts:** what each one does, why it exists, and what happens if it stops.
- **Questions:** common questions, plus a box that answers from the briefing.

In any chart: drag the background to look around, drag a card to move it, click a card to read about it, and pinch or ⌘-scroll to zoom. Reset puts everything back.

## Adding a service

Add an object to `SERVICES` in `src/services.ts`: parts with a column and row, the wires between them, and the steps of each story. Nothing else changes.

## Files

- `src/services.ts`: all the content, and how a question finds its answer
- `src/flow.ts`: the flow chart: wires, the travelling request, dragging and the camera
- `src/App.tsx`: the routes: `/` and `/chat/<id>` (chat), `/services`, `/services/<id>`, `/troops`
- `src/shell.tsx`: the sidebar and the phone top bar
- `src/Chat.tsx`: the chat page, the question box, the scope menu and the ask bar
- `src/brain.ts`: works out what a question is about and builds the answer and its blocks
- `src/blocks.tsx`: the blocks an answer can carry
- `src/chats.ts`: saved chats
- `src/Palette.tsx`: the ⌘K search
- `src/links.ts`: what each service hands another, and what happens when either end stops
- `src/Connect.tsx`, `src/connect.css`: the radius map and the connections page
- `src/Hub.tsx`: every service at `/services`, with search (`/` focuses it, Enter opens the first match) and area filters
- `src/ServicePage.tsx`: one service: how it works, its parts and questions
- `src/Troops.tsx`, `src/deployments.ts`: troop deployments: how troopers move, the galaxy map of regions, asking about a region, and the lift schedule
- `src/chart.tsx`: the draggable chart component and its small home-page thumbnail
- `src/app.css`: the website
- `src/bastion/`: Bastion's stylesheet and Geist fonts, copied from `~/Developer/projects/bastion`. Light by default; the moon button switches to dark.

## What is faked

Everything. The services, timings and data are written by hand. Questions match on keywords and remember what the chat was about. There is no AI model behind it.
