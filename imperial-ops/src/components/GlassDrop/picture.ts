/* A picture of a row of tabs or the sidebar's pages, for the lens to bend. The browser won't hand a page's
 * pixels to a canvas, so the words and icons are drawn again, each where the page has it. */

/** How an option looks: the colour of its label, its icon and its count. */
export interface Look {
  label: string;
  icon: string;
  count: string;
}

/** Drawn at twice the screen's sharpness, so the words stay crisp when the glass enlarges them. */
export const SHARPER = 2;

const COUNT = '.mn-tab:not([data-bad]) > span';

export const lookOf = (item: Element): Look => ({
  label: getComputedStyle(item).color,
  icon: getComputedStyle(item.querySelector('svg') ?? item).color,
  count: getComputedStyle(item.querySelector(COUNT) ?? item).color,
});

const icons = new Map<string, HTMLImageElement>();

/** The icon as an image. A new one takes a moment to load, and `ready` says when. */
function iconImage(svg: SVGElement, colour: string, ready: () => void) {
  const { width, height } = svg.getBoundingClientRect();
  const key = `${colour} ${width} ${height} ${svg.innerHTML}`;
  let image = icons.get(key);
  if (!image) {
    const copy = svg.cloneNode(true) as SVGElement;
    copy.setAttribute('style', `color:${colour}`);
    image = new Image();
    image.onload = ready;
    image.src = `data:image/svg+xml,${encodeURIComponent(new XMLSerializer().serializeToString(copy))}`;
    icons.set(key, image);
  }
  return image;
}

/** Draws the items on `canvas`, which stands over `area` of the page. Labels and icons take the look; a
 *  count that has a colour of its own keeps it. */
export function paint(canvas: HTMLCanvasElement, area: DOMRect, items: Iterable<Element>, look: Look, ready: () => void) {
  const context = canvas.getContext('2d')!;
  const scale = devicePixelRatio * SHARPER;
  canvas.width = Math.round(area.width * scale);
  canvas.height = Math.round(area.height * scale);
  context.scale(scale, scale);
  context.translate(-area.x, -area.y);

  for (const item of items) {
    for (const svg of item.querySelectorAll('svg')) {
      const image = iconImage(svg, look.icon, ready);
      const r = svg.getBoundingClientRect();
      if (image.complete) context.drawImage(image, r.x, r.y, r.width, r.height);
    }
    const label = item.matches('.mn-nav-label') ? null : (item.querySelector('.mn-nav-text') ?? item);
    const text = document.createTreeWalker(item, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    while (text.nextNode()) {
      const node = text.currentNode as Text;
      const holder = node.parentElement!;
      const style = getComputedStyle(holder);
      canvas.style.fontVariantNumeric = style.fontVariantNumeric; // the font takes figures of equal width from here
      context.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
      context.fillStyle = holder === label ? look.label : holder.matches(COUNT) ? look.count : style.color;
      const { fontBoundingBoxAscent: up, fontBoundingBoxDescent: down } = context.measureText('x');
      // Letter by letter, so kerning and figures of equal width land exactly where the page puts them.
      for (let i = 0; i < node.length; i++) {
        range.setStart(node, i);
        range.setEnd(node, i + 1);
        const r = range.getBoundingClientRect();
        context.fillText(node.data[i], r.x, r.y + (r.height * up) / (up + down));
      }
    }
  }
}
