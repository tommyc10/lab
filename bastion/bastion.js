/* Bastion's two behaviours that CSS can't do alone. Optional: everything else is CSS.
 *
 *   Bastion.sheen()    keeps every loading shape on one band of light
 *   Bastion.hold(el)   hold-to-confirm: press for two seconds to fire el's "confirm" event
 *
 * Load it with a deferred script tag (src="bastion.js"). It wires up every .bs-hold and
 * .bs-skel on the page by itself, and you can call either function again after adding more. */
;(function () {
  var LAP = 2400 // the sheen's cycle, matching bs-sheen in bastion.css

  /* Each shape draws a window-wide band, shifted left by its own left edge (--sheen-x), so
   * they all show slices of one band. --sheen-clock starts a late shape mid-cycle, in step. */
  function sheen(root) {
    var shapes = (root || document).querySelectorAll('.bs-skel, [data-sheen-stale]')
    var clock = -(performance.now() % LAP) + 'ms'
    for (var i = 0; i < shapes.length; i++) {
      var el = shapes[i]
      el.style.setProperty('--sheen-x', el.getBoundingClientRect().left + 'px')
      if (!el.style.getPropertyValue('--sheen-clock')) el.style.setProperty('--sheen-clock', clock)
    }
  }

  /* Holding sets data-holding; CSS reveals the fill over 2s. If the fill finishes before the
   * person lets go, the button gets data-done and fires "confirm". Letting go early snaps back. */
  function hold(el) {
    if (el.__bastionHold) return
    el.__bastionHold = true
    var timer = null

    function start(e) {
      if (el.hasAttribute('data-done') || (e.type === 'keydown' && e.key !== ' ' && e.key !== 'Enter')) return
      if (e.type === 'keydown') {
        if (e.repeat) return
        e.preventDefault()
      }
      el.setAttribute('data-holding', '')
      clearTimeout(timer)
      timer = setTimeout(done, 2000) // the same two seconds as the CSS fill
    }
    function stop() {
      clearTimeout(timer)
      el.removeAttribute('data-holding')
    }
    function done() {
      el.removeAttribute('data-holding')
      el.setAttribute('data-done', '')
      el.dispatchEvent(new CustomEvent('confirm', { bubbles: true }))
    }

    el.addEventListener('pointerdown', start)
    el.addEventListener('pointerup', stop)
    el.addEventListener('pointerleave', stop)
    el.addEventListener('pointercancel', stop)
    el.addEventListener('keydown', start)
    el.addEventListener('keyup', stop)
    el.addEventListener('blur', stop)
  }

  function wire() {
    var holds = document.querySelectorAll('.bs-hold')
    for (var i = 0; i < holds.length; i++) hold(holds[i])
    sheen()
  }

  window.Bastion = { sheen: sheen, hold: hold, wire: wire }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wire)
  else wire()
  addEventListener('resize', function () {
    sheen()
  })
})()
