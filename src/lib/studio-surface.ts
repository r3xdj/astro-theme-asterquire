// Only loaded inside the dedicated local design frame. No Electron APIs.
import type { DesignBlock, Designer, ArticleLayout } from "./appearance-schema";
import { renderCard, cardStyle } from "./rich-card";
import { articleWidth } from "./designer.mjs";
import { boxFor, layoutCSS } from "./box-layout";
import { attachHandles } from "./box-handles";
import { attachMarquee } from "./marquee";
let currentId = "";
let currentSelection: string[] = [];
let detachMarquee: (() => void) | undefined;
type State = {
  selection?: string[];
  blocks: Pick<Designer, "main" | "sidebar" | "side" | "tokens" | "phoneSide">;
  mobile: boolean;
  dark: boolean;
  selected: string;
  edit: boolean;
  layout: ArticleLayout;
};
const root = document.documentElement;
const home = document.querySelector<HTMLElement>(".home-main");
const pane = document.querySelector<HTMLElement>(".design-page");
const main = home ?? pane?.querySelector<HTMLElement>("[data-lane=main]");
const rail = (home ?? pane)?.querySelector<HTMLElement>(
  ".home-sidebar,[data-lane=sidebar]",
);
const byId = new Map(
  Array.from(
    document.querySelectorAll<HTMLElement>("[data-design-block]"),
    (n) => [n.dataset.designBlock!, n],
  ),
);
const saved = new WeakMap<HTMLElement, string>();
let editable = false;
const send = (action: string, detail = {}) =>
  parent.postMessage({ channel: "studio:surface", action, ...detail }, "*");
const css = document.createElement("style");
css.textContent = `
html[data-arrange] [data-design-block]{cursor:grab;touch-action:none;outline-offset:-3px}
html[data-arrange] [data-design-block]:not(:has([data-design-block]:hover)):hover{outline:2px dashed var(--accent)}
html[data-arrange] [data-design-block][data-chosen]{outline:3px solid var(--accent)}
html[data-arrange] [data-design-block][data-floating]{opacity:.55}
html[data-arrange] [data-design-block][data-drop=before]{box-shadow: inset 0 5px var(--accent)}
html[data-arrange] [data-design-block][data-drop=after]{box-shadow: inset 0 -5px var(--accent)}
html[data-arrange] [data-design-block] :is(iframe,video){pointer-events:none}
html[data-arrange]{scroll-behavior:auto;user-select:none}
html[data-arrange] [data-design-block] *{cursor:inherit}
html[data-arrange] .article-world-page :is(.world-viewport,.world-controls,.world-legend){pointer-events:none}
`;
document.head.append(css);
const theme = document.createElement("style");
document.head.append(theme);
// Override, rather than stack, the declarations of the initial Astro render.
// This also lets undo remove a layout without leaving stale geometry behind.
const placement = document.querySelector<HTMLStyleElement>("style[data-design-placement]") ?? document.createElement("style");
if (!placement.isConnected) document.head.append(placement);
let handles: { key: string; node: HTMLElement; dispose: () => void } | undefined;
const isTool = (e: Event) => e.composedPath().some(n => n instanceof HTMLElement && n.hasAttribute("data-box-tool"));
function updateCard(el: HTMLElement, b: DesignBlock) {
  el.className = b.kind === "divider" ? "design-divider" : "design-text";
  el.dataset.align = b.align || "left";
  el.dataset.tone = b.tone || "plain";
  el.removeAttribute("style");
  for (const [key, value] of Object.entries(cardStyle(b.css).style))
    el.style.setProperty(key, value);
  if (b.width) el.style.width = b.width + "%";
  el.replaceChildren();
  function child(tag: string, text: string) {
    const part = document.createElement(tag);
    part.textContent = text;
    el.append(part);
    return part;
  }
  if (b.title) child(b.kind === "divider" ? "span" : "h2", b.title);
  if (b.kind === "divider") return;
  if (b.text) {
    if (b.format && b.format !== "plain") {
      const body = child("div", "");
      body.className = "design-rich";
      body.innerHTML = renderCard(b);
    } else child("p", b.text);
  }
  if (b.href && /^(?:https:\/\/|\/(?![\/\\])|#)/i.test(b.href))
    child("a", (b.link || b.href) + " ↗").setAttribute("href", b.href);
}
const original = new WeakMap<HTMLElement, string>();
function copy(el: HTMLElement, sel: string, content?: string) {
  const node = el.querySelector<HTMLElement>(sel);
  if (!node) return;
  if (!original.has(node)) original.set(node, node.textContent || "");
  const value = content || original.get(node)!;
  if (node.textContent !== value) node.textContent = value;
}
function refresh({ blocks, dark, selected, selection, edit, layout, mobile }: State) {
  currentId = selected;
  currentSelection = selection ?? [selected];
  if (edit && !detachMarquee)
    detachMarquee = attachMarquee(document, (ids, additive, range) =>
      send("select", { id: ids[0], ids, additive: range ? false : additive, range }),
    );
  if (!edit && detachMarquee) {
    detachMarquee();
    detachMarquee = undefined;
  }
  editable = edit;
  root.toggleAttribute("data-arrange", editable);
  root.dataset.theme = dark ? "dark" : "light";
  const t = blocks.tokens;
  const colors = Object.entries({
    ...(dark ? t.night : t.daylight),
    accent: dark ? t.dark : t.light,
  })
    .filter(([k, v]) => /^[a-z]+$/.test(k) && /^#[a-f0-9]{6}$/i.test(v))
    .map(([k, v]) => "--" + k + ":" + v)
    .join(";");
  theme.textContent =
    "html:root[data-theme] body,html:root[data-theme] body .article-world-page{--design-gap:" +
    Number(t.gap) +
    "px;--design-radius:" +
    Number(t.radius) +
    "px;--read-leading:" +
    Number(t.leading) +
    ";" +
    colors +
    "}";
  const article = document.querySelector<HTMLElement>(".reading-main");
  if (article) {
    article.dataset.articleLayout = layout;
    article.style.setProperty(
      "--read-width",
      articleWidth(layout, t.width) + "px",
    );
  }
  if (!main || !rail) return;
  const box = pane ?? home?.querySelector<HTMLElement>(".home-content");
  if (box)
    box.dataset.sidebar =
      blocks.side === "bottom" && home ? "below" : blocks.side;
  const visible = new Set<string>();
  for (const lane of ["main", "sidebar"] as const) {
    const dest = lane === "main" ? main : rail;
    let prev: HTMLElement | undefined;
    for (const b of blocks[lane]) {
      let el = byId.get(b.id);
      if (b.kind === "text" || b.kind === "divider") {
        if (!el) {
          el = document.createElement("div");
          el.dataset.designBlock = b.id;
          byId.set(b.id, el);
        }
        const sig = JSON.stringify(b);
        if (saved.get(el) !== sig) {
          updateCard(el, b);
          saved.set(el, sig);
        }
      }
      if (!el) continue;
      visible.add(b.id);
      el.hidden = b.hidden && b.phone?.hidden !== false;
      el.toggleAttribute("data-chosen", currentSelection.includes(b.id));
      if (b.kind === "section") {
        let title = el.querySelector<HTMLElement>(":scope > .design-kicker");
        if (b.title && !title) {
          title = document.createElement("h2");
          title.className = "design-kicker";
          el.prepend(title);
        }
        if (title) {
          title.textContent = b.title || "";
          title.hidden = !b.title;
        }
      }
      if (b.kind === "shelf")
        copy(el, ".deck-head > a,.deck-head > span", b.title);
      if (b.kind === "hero") {
        el.dataset.align = b.align || "left";
        copy(el, "h1", b.title);
        copy(el, ".hero-subtitle", b.text);
      }
      if (b.kind === "profile") {
        copy(el, "h2", b.title);
        copy(el, "p:last-of-type", b.text);
      }
      if (b.kind === "feed") copy(el, ".article-library h2", b.title);
      if (b.kind === "board") {
        copy(el, ".to-board", b.title ? b.title + " ↗" : "");
        copy(el, ".deck-caption", b.text);
      }
      const next: Element | null = prev
        ? prev.nextElementSibling
        : dest.firstElementChild;
      if (next !== el) dest.insertBefore(el, next);
      prev = el;
    }
  }
  for (const [id, el] of byId)
    if (!visible.has(id)) {
      el.remove();
      byId.delete(id);
    }
  const present = (b: DesignBlock) => byId.has(b.id);
  const lanes = { ...blocks, main: blocks.main.filter(present), sidebar: blocks.sidebar.filter(present) };
  const styles = layoutCSS(lanes, false, !!home) + layoutCSS(lanes, true, !!home);
  if (styles !== placement.textContent) placement.textContent = styles;
  (home ?? pane)?.toggleAttribute("data-boxed", !!styles);
  const current = edit && [...lanes.main, ...lanes.sidebar].find(b => b.id === selected);
  const node = byId.get(selected);
  const boxState = current && boxFor(current, mobile);
  // Reordering same-size neighbours can move a block without firing a resize.
  const key = JSON.stringify([selected, mobile, boxState, styles, blocks.side,
    lanes.main.map(b => b.id), lanes.sidebar.map(b => b.id)]);
  if (handles && (handles.key !== key || handles.node !== node)) {
    handles.dispose();
    handles = undefined;
  }
  if (!handles && node && boxState) {
    const dispose = attachHandles(document, {
      id: selected,
      box: boxState,
      scale: 1,
      change: box => send("box", { id: selected, box }),
    });
    handles = { key, node, dispose };
  }
}
let start:
  | { node: HTMLElement; x: number; y: number; drag: boolean; id: number }
  | undefined;
let target: HTMLElement | undefined;
function clear() {
  start?.node.removeAttribute("data-floating");
  if (start && root.hasPointerCapture(start.id))
    root.releasePointerCapture(start.id);
  target?.removeAttribute("data-drop");
  start = target = undefined;
}
function hit(x: number, y: number) {
  return (
    document
      .elementFromPoint(x, y)
      ?.closest<HTMLElement>("[data-design-block]") || undefined
  );
}
function track(x: number, y: number) {
  if (!start) return;
  if (!start.drag && Math.hypot(x - start.x, y - start.y) < 5) return;
  start.drag = true;
  start.node.dataset.floating = "";
  target?.removeAttribute("data-drop");
  target = hit(x, y);
  if (!target || target === start.node) return;
  const box = target.getBoundingClientRect();
  target.dataset.drop = y < box.top + box.height / 2 ? "before" : "after";
}
addEventListener(
  "pointerdown",
  (e) => {
    if (!editable || e.button !== 0 || !e.isPrimary || e.shiftKey || isTool(e)) return;
    const el = e.target as Element;
    if (el.closest(".home-sidebar") && !el.closest(".home-sidebar [data-design-block]")) return;
    const node = hit(e.clientX, e.clientY);
    if (!node) return;
    e.stopImmediatePropagation();
    e.preventDefault();
    // Preventing native drag also prevents Chromium focusing the child frame.
    // Explicit focus keeps Escape, F2 and Delete bound to this interaction.
    window.focus();
    start = { node, x: e.clientX, y: e.clientY, drag: false, id: e.pointerId };
    root.setPointerCapture(e.pointerId);
  },
  true,
);
addEventListener("pointermove", (e) => {if(start?.id===e.pointerId) track(e.clientX, e.clientY)}, true);
addEventListener(
  "wheel",
  (e) => {
    if (!start) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    scrollBy(0, e.deltaY * (e.deltaMode===1 ? 16 : e.deltaMode===2 ? innerHeight : 1));
    track(e.clientX, e.clientY);
  },
  { capture: true, passive: false },
);
addEventListener(
  "pointerup",
  (e) => {
    if (!start || start.id !== e.pointerId) return;
    track(e.clientX, e.clientY);
    const id = start.node.dataset.designBlock;
    if (!start.drag) send("select", { id, additive: e.ctrlKey || e.metaKey, range: e.shiftKey, inside: e.altKey });
    else if (target && target !== start.node)
      send("move", {
        id,
        target: target.dataset.designBlock,
        after: target.dataset.drop === "after",
      });
    clear();
  },
  true,
);
addEventListener("pointercancel", clear);
addEventListener("blur", clear);
addEventListener(
  "click",
  (e) => {
    if (isTool(e)) return;
    if (editable || (e.target as Element)?.closest("a")) {
      e.preventDefault();
      e.stopImmediatePropagation();
    }
  },
  true,
);
addEventListener(
  "contextmenu",
  (e) => {
    if (isTool(e)) return;
    const el = hit(e.clientX, e.clientY);
    if (!el || !editable) return;
    e.preventDefault();
    send("menu", {
      id: el.dataset.designBlock,
      x: e.clientX / innerWidth,
      y: e.clientY / innerHeight,
    });
  },
  true,
);
addEventListener(
  "keydown",
  (e) => {
    if (!editable || e.isComposing || e.keyCode === 229 || isTool(e)) return;
    if (e.target instanceof Element && e.target.closest("input,textarea,select,[contenteditable=true]")) return;
    if (e.key === "Escape" && start) {
      e.preventDefault();
      e.stopImmediatePropagation();
      clear();
      return;
    }
    if (document.querySelector("[data-marquee-hit],[data-box-handle][data-active]")) return;
    const id = currentId;
    const mod = e.ctrlKey || e.metaKey;
    const letter = e.key.toLowerCase();
    const key = mod && !e.altKey && (letter === "z" || letter === "y") ? (letter === "z" && !e.shiftKey ? "undo" : "redo")
      : mod && letter === "g" ? (e.shiftKey ? "ungroup" : "group")
      : mod && e.key.toLowerCase() === "a" ? "all"
      : e.key === "Escape" && currentSelection.length > 1 ? "clear" : undefined;
    if (id && key) {
      e.preventDefault();
      e.stopImmediatePropagation();
      send("key", { id, key });
      return;
    }
    if (
      id &&
      (["Delete", "F2"].includes(e.key) || (e.ctrlKey && e.key.toLowerCase()==="d") ||
        (e.altKey && ["ArrowUp", "ArrowDown"].includes(e.key)))
    ) {
      e.preventDefault();
      send("key", { id, key: e.key });
    }
  },
  true,
);
addEventListener("message", (e) => {
  if (
    e.source !== parent ||
    !["null", "file://"].includes(e.origin) ||
    e.data?.channel !== "studio:canvas"
  )
    return;
  if (e.data.reveal)
    byId.get(e.data.reveal)?.scrollIntoView({ block: "nearest" });
  else refresh(e.data.state);
});
send("ready");
