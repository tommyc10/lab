# lab

A place to build things to learn from: interface work, AI research, trials and experiments.
Each project lives in its own folder and stands on its own.

| Folder | What it is |
|---|---|
| [`bastion/`](bastion/) | The shared design system for Imperial Ops and Tarkin: near-black greys, hairline edges, one white accent, colour only for status. Open `bastion.html` to see it all live. |
| [`imperial-ops/`](imperial-ops/) | The command console of an Imperial battle station. A dense, keyboard-first interface prototype, with its design system beside it. |
| [`imperial-briefing/`](imperial-briefing/) | A chat-first help desk for Imperial services: ask a question, get an answer with a live diagram. Built on a copy of Bastion. |
| [`research/`](research/) | Notes and write-ups: AI research, papers, things worth understanding properly. |
| [`trials/`](trials/) | Small experiments and throwaway spikes: try an idea, keep what it taught. |

## Adding something

- A new project gets its own folder at the top level, with its own `README.md` saying what
  it is and how to run it.
- Nothing imports across folders. If two projects need the same thing, copy it, or make it its own
  folder.
- Run each project from its own folder (`cd imperial-ops && npm install && npm run dev`).
