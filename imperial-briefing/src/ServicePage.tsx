import { ArrowRight, ChevronDown } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Diagram, ICON, secs, total } from './chart'
import { Link } from './router'
import { clamp } from './spring'
import { answer, type Question, type Service } from './services'

export function ServicePage({ service }: { service: Service }) {
  const [tech, setTech] = useState(false)
  return (
    <>
      <Hero service={service} tech={tech} />
      <How service={service} tech={tech} setTech={setTech} />
      <Parts service={service} tech={tech} />
      <Questions service={service} />
      <Close service={service} />
    </>
  )
}

function Hero({ service, tech }: { service: Service; tech: boolean }) {
  const story = service.scenarios[0]
  const [step, setStep] = useState(-1)
  const now = story.steps[step]
  const longest = Math.max(...service.scenarios.map((s) => total(s)))
  return (
    <section className="hero" id="top">
      <div className="wrap">
        <nav className="crumbs" aria-label="Breadcrumb"><Link to="/services">Services</Link><span aria-hidden>/</span><span aria-current="page">{service.name}</span></nav>
        <span className="bs-badge"><span className="bs-dot" data-status={service.stage === 'Pilot' ? 'inactive' : 'active'} data-hollow={service.stage === 'Rolling out' || undefined} />{service.rollout}</span>
        <h1 className="bs-hero">{service.name}</h1>
        <p className="bs-lead">{service.pitch}</p>
        <div className="ctas">
          <a className="bs-btn" data-variant="primary" href="#how">See how it works<ArrowRight /></a>
          <a className="bs-btn" href="#questions">Ask a question</a>
        </div>
      </div>
      <div className="wrap">
        <Diagram service={service} story={story} auto tech={tech} onStep={setStep} foot={52}>
          <div className="chrome caption" aria-live="polite">
            <span className="bs-id">{step >= 0 ? String(step + 1).padStart(2, '0') : '00'}</span>
            <span className="t" key={step}>{now ? now.title : `Following one ${service.start.split(' ').pop()}`}</span>
            <span className="pips">{story.steps.map((_, i) => <i key={i} data-on={i <= step || undefined} />)}</span>
          </div>
        </Diagram>
        <dl className="stats">
          <div><dt className="bs-stat-label">Start to finish</dt><dd className="bs-stat">{secs(total(story))}s</dd></div>
          <div><dt className="bs-stat-label">Parts working together</dt><dd className="bs-stat">{service.parts.length}</dd></div>
          <div><dt className="bs-stat-label">Situations rehearsed</dt><dd className="bs-stat">{service.scenarios.length}</dd></div>
          <div><dt className="bs-stat-label">Slowest case</dt><dd className="bs-stat">{secs(longest)}s</dd></div>
        </dl>
      </div>
    </section>
  )
}

function How({ service, tech, setTech }: { service: Service; tech: boolean; setTech: (t: boolean) => void }) {
  const [which, setWhich] = useState(0)
  const [step, setStep] = useState(0)
  const story = service.scenarios[which]
  const list = useRef<HTMLOListElement>(null)
  const top = useRef<HTMLElement>(null)

  useEffect(() => {
    const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && setStep(Number((e.target as HTMLElement).dataset.i))), { rootMargin: '-48% 0px -48% 0px' })
    list.current!.querySelectorAll('[data-i]').forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [story])

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if ((e.target as Element).closest('input, textarea') || e.metaKey || e.ctrlKey || e.altKey) return
      const d = e.key === 'j' ? 1 : e.key === 'k' ? -1 : 0
      if (!d) return
      const el = list.current!.querySelector<HTMLElement>(`[data-i="${clamp(step + d, 0, story.steps.length - 1)}"]`)
      // A key press jumps; the chart beside it still plays the request travelling to the step.
      el?.scrollIntoView({ block: 'center', behavior: 'instant' })
    }
    addEventListener('keydown', k)
    return () => removeEventListener('keydown', k)
  }, [step, story])

  function choose(i: number) {
    setWhich(i); setStep(0)
    const y = top.current!.getBoundingClientRect().top
    if (y < 0) scrollTo({ top: scrollY + y })
  }
  const last = story.steps.length - 1
  return (
    <section className="how" id="how" ref={top}>
      <div className="wrap">
        <div className="head">
          <p className="label">How it works</p>
          <h2 className="bs-title">Follow one {service.start.split(' ').pop()} from start to finish.</h2>
          <p className="bs-lead">Scroll, and the chart moves with you. Pick a situation to see how the service copes when things go wrong.</p>
        </div>
        <div className="bar">
          <div className="bs-segmented" role="tablist" aria-label="Situation">
            {service.scenarios.map((s, i) => <button key={s.id} className="bs-tab" role="tab" aria-selected={i === which} onClick={() => choose(i)}>{s.name}</button>)}
          </div>
          <div className="bar-end">
            <span className="keys"><span className="bs-kbd">J</span><span className="bs-kbd">K</span>to step</span>
            <button className="toggle" role="switch" aria-checked={tech} onClick={() => setTech(!tech)}><span>Technical detail</span><i /></button>
          </div>
        </div>
      </div>
      <div className="wrap split">
        <ol ref={list} className="steps" key={story.id}>
          {story.steps.map((s, i) => {
            const p = service.parts.find((x) => x.id === s.at)!
            return (
              <li key={i} data-i={i} data-on={i === step || undefined} data-tone={s.tone}>
                <p className="where"><span className="bs-id">{String(i + 1).padStart(2, '0')}</span>{tech ? p.tech : p.name}{s.tone && <span className="bs-pill" data-status={s.tone === 'alarm' ? 'danger' : 'active'}>{s.tone === 'alarm' ? 'Alarm raised' : 'All clear'}</span>}</p>
                <h3 className="bs-chapter">{s.title}</h3>
                <p className="bs-body">{s.text}</p>
                {tech && <pre className="call"><b>{s.call}</b><span>{s.ms} ms</span>{s.body && <code>{s.body}</code>}</pre>}
                {i === last && <p className="end bs-body"><b>Done in {secs(total(story))} seconds.</b> {story.end}</p>}
              </li>
            )
          })}
        </ol>
        <div className="stick">
          <Diagram service={service} story={story} auto={false} step={step} tech={tech} follow>
            <div className="chrome clock"><b className="bs-num">{secs(total(story, step))}s</b> so far</div>
          </Diagram>
        </div>
      </div>
    </section>
  )
}

function Parts({ service, tech }: { service: Service; tech: boolean }) {
  return (
    <section className="parts" id="parts">
      <div className="wrap">
        <div className="head">
          <p className="label">Parts</p>
          <h2 className="bs-title">{service.parts.length} parts, each with one job.</h2>
          <p className="bs-lead">Each part can fail without taking the whole service down. Here is what each one does, and what happens if it stops.</p>
        </div>
        <ul className="grid">
          {service.parts.map((p) => {
            const Icon = ICON[p.kind]
            return (
              <li key={p.id} className="bs-card">
                <div className="top"><span className="ic bs-raised"><Icon size={15} strokeWidth={2} /></span><span className="bs-id">{tech ? p.name : p.tech}</span></div>
                <h3 className="bs-card-title">{tech ? p.tech : p.name}</h3>
                <p className="bs-body">{p.does} {p.why}</p>
                <p className="if"><span>If it stops</span>{p.down}</p>
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}

function Questions({ service }: { service: Service }) {
  const [open, setOpen] = useState(0)
  const [text, setText] = useState('')
  const [got, setGot] = useState<Question | null>(null)
  return (
    <section className="questions" id="questions">
      <div className="wrap split2">
        <div className="head">
          <p className="label">Questions</p>
          <h2 className="bs-title">Ask anything about {service.name}.</h2>
          <p className="bs-lead">Answers come from the service briefing. If it is not covered, you will be told.</p>
          <form className="ask" onSubmit={(e) => { e.preventDefault(); if (text.trim()) { setGot(answer(service, text.trim())); setText('') } }}>
            <input className="bs-input" value={text} onChange={(e) => setText(e.target.value)} placeholder="What happens if…" aria-label="Your question" />
            <button className="bs-btn" disabled={!text.trim()}>Ask<span className="bs-kbd">↵</span></button>
          </form>
          {got && (
            <div className="got bs-card" key={got.q + got.text}>
              <p className="bs-card-title">{got.q}</p>
              <p className="bs-body">{got.text}</p>
              {got.parts.length > 0 && <p className="about">{got.parts.map((id) => <span key={id} className="bs-chip">{service.parts.find((p) => p.id === id)!.name}</span>)}</p>}
            </div>
          )}
        </div>
        <ul className="faq">
          {service.questions.map((q, i) => (
            <li key={q.q} data-open={i === open || undefined}>
              <button aria-expanded={i === open} onClick={() => setOpen(i === open ? -1 : i)}>{q.q}<ChevronDown size={16} /></button>
              <div className="a"><div><p className="bs-body">{q.text}</p></div></div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

function Close({ service }: { service: Service }) {
  return (
    <section className="close">
      <div className="wrap">
        <h2 className="bs-title">{CLOSE[service.stage][0].replace('#', service.name)}</h2>
        <p className="bs-lead">{CLOSE[service.stage][1]}</p>
        <div className="ctas"><Link className="bs-btn" data-variant="primary" to="/services">See every service<ArrowRight /></Link><a className="bs-btn" href="#questions">Ask a question</a></div>
      </div>
    </section>
  )
}

const CLOSE = {
  Live: ['# is live in every garrison.', 'If something here is unclear, ask the briefing. It answers from the same notes the engineers use.'],
  'Rolling out': ['# is rolling out now.', 'Garrisons switch over one at a time. Nothing changes for troopers until theirs does.'],
  Pilot: ['# is in pilot.', 'Two garrisons are trying it first. What they learn decides what the rest get.'],
}
