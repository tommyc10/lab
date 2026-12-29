/** Marks whatever is scrolling with [data-scrolling] until it has been still for a moment, so its
 *  bar shows when the keyboard moves it, not only under the pointer (styles/scroll.css). */
export function markScrolling() {
  const timers = new WeakMap<Element, number>();
  const mark = ({ target }: Event) => {
    if (!(target instanceof HTMLElement)) return;
    target.dataset.scrolling = '';
    clearTimeout(timers.get(target));
    timers.set(target, window.setTimeout(() => delete target.dataset.scrolling, 800));
  };
  // Scroll events don't bubble, so they're caught on the way down.
  document.addEventListener('scroll', mark, { capture: true, passive: true });
}
