import { pagesUI as msg } from './i18n/pages-client';
import { treeEdgePath, type MapPoint } from './article-world';

type MapNode = MapPoint & { element: HTMLElement; initialX: number; initialY: number };
type View = MapPoint & { scale: number };
type Drag = MapPoint & { id: number; moved: boolean; node?: MapNode };

const viewport = document.querySelector<HTMLElement>('.world-viewport');
const board = viewport?.querySelector<HTMLElement>('.world-board');
const controls = document.querySelector<HTMLElement>('.world-controls');
const compass = board?.querySelector<HTMLButtonElement>('.world-compass');

if (viewport && board && controls && compass) {
  const width = board.offsetWidth;
  const height = board.offsetHeight;
  const elements = [...board.querySelectorAll<HTMLElement>('[data-map-node]')];
  const nodes = new Map<string, MapNode>(elements.map(element => {
    const x = Number(element.dataset.x);
    const y = Number(element.dataset.y);
    return [element.dataset.mapNode!, { element, x, y, initialX: x, initialY: y }];
  }));
  const edges = [...board.querySelectorAll<SVGPathElement>('[data-from][data-to]')].map(path => ({
    path, from: nodes.get(path.dataset.from!)!, to: nodes.get(path.dataset.to!)!,
  }));
  const root = nodes.get('root')!;
  const articles = [...nodes.values()].filter(node => node.element.matches('.world-article'));
  const status = document.querySelector<HTMLElement>('[data-map-status]');
  // Search both directions so cross-references can form cycles.
  type Step = typeof edges[number] & { direction: number };
  const adjacent = new Map(elements.map(el => [nodes.get(el.dataset.mapNode!)!, [] as Step[]]));
  for (const {from, to, path} of edges) {
    adjacent.get(from)!.push({from,to,path,direction:1});
    adjacent.get(to)!.push({from:to,to:from,path,direction:-1});
  }
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let selected: MapNode | undefined;
  let guideRoute: SVGPathElement[] = [];
  let scale = 1;
  let minScale = .45;
  let x = 0;
  let y = 0;
  const traveller = board.querySelector<HTMLElement>('.world-traveller')!;
  const scene = viewport.closest<HTMLElement>('.article-world-page')!;
  let flightFrame = 0;
  let suppressClick = false;
  let drag: Drag | undefined;
  const touches = new Map<number, MapPoint>();

  function touchPair() {
    const [first, second] = touches.values();
    if (!first || !second) return;
    return {
      x: (first.x + second.x) / 2,
      y: (first.y + second.y) / 2,
      distance: Math.hypot(second.x - first.x, second.y - first.y),
    };
  }

  function drawNode(node: MapNode, nextX: number, nextY: number) {
    node.x = Math.max(130, Math.min(width - 130, nextX));
    node.y = Math.max(32, Math.min(height - 115, nextY));
    node.element.style.setProperty('--map-x', node.x + 'px');
    node.element.style.setProperty('--map-y', node.y + 'px');
    for (const edge of edges) {
      if (edge.from === node || edge.to === node) edge.path.setAttribute('d', treeEdgePath(edge.from, edge.to));
    }
    if (node === selected) pointCompass(node);
  }

  function clampOffset(value: number, canvas: number, windowSize: number) {
    if (selected) return Math.max(windowSize / 2 - canvas, Math.min(windowSize / 2, value));
    if (canvas <= windowSize) return (windowSize - canvas) / 2;
    return Math.max(windowSize - canvas, Math.min(0, value));
  }

  function draw(flying = false) {
    if (!viewport || !board) return;
    if (!flying) stopFlight();
    x = clampOffset(x, width * scale, viewport.clientWidth);
    y = clampOffset(y, height * scale, viewport.clientHeight);
    board.style.setProperty('--map-camera', `translate(${x}px, ${y}px) scale(${scale})`);
    board.style.setProperty('--map-label-scale', String(Math.max(1, .76 / scale)));
    if (!reducedMotion.matches) {
      scene.style.setProperty('--sky-x', `${Math.round((x + width * scale / 2) * .09)}px`);
      scene.style.setProperty('--sky-y', `${Math.round((y + height * scale / 2) * .09)}px`);
    }
    viewport.toggleAttribute('data-map-compact', scale < .63);
    viewport.toggleAttribute('data-map-overview', scale < .55);
    viewport.setAttribute('data-map-ready', '');
  }

  function defaultScale(viewWidth: number, viewHeight: number) {
    const aspect = viewWidth / viewHeight;
    // Give portrait screens a usable centre, with space to pan to outer stars.
    return Math.min(1, aspect < 1 ? viewHeight / height * .86 : Math.min(viewWidth / width, viewHeight / height));
  }

  function fit() {
    if (!viewport) return;
    minScale = Math.min(1, viewport.clientWidth / width, viewport.clientHeight / height);
    scale = defaultScale(viewport.clientWidth, viewport.clientHeight);
    x = viewport.clientWidth / 2 - root.x * scale;
    y = viewport.clientHeight / 2 - root.y * scale;
    draw();
  }

  function zoom(factor: number, anchorX: number, anchorY: number, endX = anchorX, endY = anchorY) {
    const nextScale = Math.max(minScale, Math.min(2.1, scale * factor));
    const ratio = nextScale / scale;
    x = endX - (anchorX - x) * ratio;
    y = endY - (anchorY - y) * ratio;
    scale = nextScale;
    draw();
  }

  function readView(viewWidth: number, viewHeight: number): View {
    return { x: (viewWidth / 2 - x) / (width * scale), y: (viewHeight / 2 - y) / (height * scale), scale };
  }

  function applyView(view: View) {
    if (!viewport) return;
    minScale = Math.min(1, viewport.clientWidth / width, viewport.clientHeight / height);
    scale = Math.max(minScale, view.scale);
    x = viewport.clientWidth / 2 - view.x * width * scale;
    y = viewport.clientHeight / 2 - view.y * height * scale;
    draw();
  }

  function pointCompass(node: MapNode) {
    const angle = Math.atan2(node.y - root.y, node.x - root.x) * 180 / Math.PI + 90;
    compass?.style.setProperty('--compass-angle', angle + 'deg');
  }

  function stopFlight() {
    if (!flightFrame) return;
    cancelAnimationFrame(flightFrame);
    flightFrame = 0;
    traveller.hidden = true;
    board?.removeAttribute('data-flying');
    for (const path of guideRoute) path.style.removeProperty('--remaining');
  }

  const neighbours = document.querySelector<HTMLElement>('.star-neighbours')!;
  function showNeighbours(node: MapNode) {
    for (const {path, to, direction} of adjacent.get(node)!) {
      const label = direction === 1 ? path.dataset.forward : path.dataset.backward;
      if (!label) continue;
      path.classList.add('is-linked');
      to.element.setAttribute('data-linked', '');
      const button = document.createElement('button');
      button.type = 'button';
      const title = document.createElement('strong');
      title.textContent = to.element.getAttribute('aria-label');
      button.append(label, title);
      button.onclick = () => {
        guideNode(to);
        to.element.focus({ preventScroll: true });
      };
      neighbours.append(button);
    }
    neighbours.hidden = !neighbours.childElementCount;
    neighbours.scrollTop = 0;
  }

  function clearGuide() {
    if (selected) for (const {path, to} of adjacent.get(selected)!) {
      path.classList.remove('is-linked');
      to.element.removeAttribute('data-linked');
    }
    neighbours.hidden = true;
    neighbours.replaceChildren();
    stopFlight();
    for (const path of guideRoute) path.classList.remove('is-guided');
    guideRoute = [];
    selected?.element.removeAttribute('data-guided');
    selected = undefined;
    compass?.classList.remove('is-spinning');
    compass?.style.removeProperty('--compass-angle');
    if (status) status.textContent = '';
  }

  function routeBetween(start: MapNode, end: MapNode) {
    const queue = [start];
    const visited = new Map<MapNode, Step>();
    for (const node of queue) {
      if (node === end) break;
      for (const step of adjacent.get(node)!) {
        if (step.to === start || visited.has(step.to)) continue;
        visited.set(step.to, step);
        queue.push(step.to);
      }
    }
    const route: Step[] = [];
    for (let step = visited.get(end); step; step = visited.get(step.from)) route.unshift(step);
    return route;
  }

  function guideNode(node: MapNode) {
    const departure = selected && selected !== node ? selected : root;
    clearGuide();
    if (highlighted && highlighted !== node.element.dataset.skyGroup) highlight();
    selected = node;
    showNeighbours(node);
    node.element.setAttribute('data-guided', '');
    pointCompass(node);

    const route = routeBetween(departure, node);
    guideRoute = route.map(edge => edge.path);
    travelTo(node, route);
  }

  function bringIntoView(node: HTMLElement) {
    if (!viewport) return;
    const bounds = viewport.getBoundingClientRect();
    const marker = node.getBoundingClientRect();
    const previousX = x;
    const previousY = y;
    if (marker.left < bounds.left + 16) x += bounds.left + 16 - marker.left;
    else if (marker.right > bounds.right - 16) x -= marker.right - bounds.right + 16;
    if (marker.top < bounds.top + 16) y += bounds.top + 16 - marker.top;
    else if (marker.bottom > bounds.bottom - 16) y -= marker.bottom - bounds.bottom + 16;
    if (x !== previousX || y !== previousY) draw();
  }

  function travelTo(node: MapNode, route: Array<typeof edges[number] & { direction: number }>) {
    if (!board || !viewport || !compass || !route.length) return;
    const startScale = scale;
    const endScale = Math.max(1.08, Math.min(scale, 1.35));
    const { clientWidth: w, clientHeight: h } = viewport;
    const origin = route[0].from;
    const offsetX = x + origin.x * scale - w / 2;
    const offsetY = y + origin.y * scale - h / 2;
    let total = 0;
    const legs = route.map(edge => {
      const length = Math.max(1, Math.hypot(edge.to.x - edge.from.x, edge.to.y - edge.from.y));
      const start = total;
      total += length;
      return { ...edge, start, length };
    });
    const duration = Math.min(3900, 950 + total * .65 + 75 * legs.length);
    const started = performance.now();
    const ease = (t: number) => t * t * (3 - 2 * t);
    const name = node.element.getAttribute('aria-label');
    if (status) status.textContent = msg.pgNavTo + name;
    if (!reducedMotion.matches) {
      void compass.offsetWidth;
      compass.classList.add('is-spinning');
      board.setAttribute('data-flying', '');
      traveller.hidden = false;
    }
    const follow = (now: number) => {
      const t = reducedMotion.matches ? 1 : Math.max(0, Math.min(1, (now - started) / duration));
      const progress = ease(t);
      const distance = progress * total;
      let point: MapPoint = origin;
      for (const leg of legs) {
        if (distance < leg.start) break;
        const fraction = Math.min(1, (distance - leg.start) / leg.length);
        leg.path.classList.add('is-guided');
        leg.path.style.setProperty('--remaining', String(leg.direction * (1 - fraction)));
        point = {
          x: leg.from.x + (leg.to.x - leg.from.x) * fraction,
          y: leg.from.y + (leg.to.y - leg.from.y) * fraction,
        };
      }
      traveller.style.left = point.x + 'px';
      traveller.style.top = point.y + 'px';
      scale = startScale + (endScale - startScale) * progress;
      const settle = 1 - ease(Math.min(1, t * 3));
      x = w / 2 + offsetX * settle - point.x * scale;
      y = h * (.5 - .12 * progress) + offsetY * settle - point.y * scale;
      draw(true);
      if (t < 1) flightFrame = requestAnimationFrame(follow);
      else {
        stopFlight();
        if (status) status.textContent = msg.pgLocated + name + ' · ' + (node.element.matches('.world-junction') ? msg.pgOpenCategory : msg.pgOpenArticle);
        bringIntoView(node.element);
      }
    };
    flightFrame = requestAnimationFrame(follow);
  }

  fit();
  controls.hidden = false;
  compass.disabled = articles.length === 0;
  let viewWidth = viewport.clientWidth;
  let viewHeight = viewport.clientHeight;
  new ResizeObserver(() => {
    if (viewWidth === viewport.clientWidth && viewHeight === viewport.clientHeight) return;
    const wasFitted = scale === defaultScale(viewWidth, viewHeight);
    const view = readView(viewWidth, viewHeight);
    viewWidth = viewport.clientWidth;
    viewHeight = viewport.clientHeight;
    if (wasFitted) fit();
    else applyView(view);
    if (selected) bringIntoView(selected.element);
  }).observe(viewport);

  const legend = document.querySelectorAll<HTMLButtonElement>('[data-constellation]');
  const constellationParts = board.querySelectorAll<HTMLElement | SVGElement>('[data-sky-group]');
  let highlighted: string | undefined;

  function highlight(topic?: string) {
    highlighted = topic;
    for (const button of legend) {
      button.setAttribute('aria-pressed', String(button.dataset.constellation === topic));
    }
    for (const part of constellationParts) {
      part.classList.toggle('is-distant', !!topic && part.dataset.skyGroup !== topic);
      part.classList.toggle('is-bright', !!topic && part.dataset.skyGroup === topic);
    }
  }
  for (const button of legend) {
    button.addEventListener('click', () => {
      const topic = button.dataset.constellation;
      clearGuide();
      highlight(highlighted === topic ? undefined : topic);
      fit();
      if (!highlighted) return;
      // Frame the chosen constellation and the compass together, even in portrait.
      const group = [root, ...articles.filter(n => n.element.dataset.skyGroup === highlighted)];
      const xs = group.map(n => n.x), ys = group.map(n => n.y);
      const left = Math.min(...xs), right = Math.max(...xs);
      const top = Math.min(...ys), bottom = Math.max(...ys);
      scale = Math.max(minScale, Math.min(.52,
        (viewport.clientWidth - 90) / Math.max(1, right - left),
        (viewport.clientHeight - 90) / Math.max(1, bottom - top)));
      x = viewport.clientWidth / 2 - (left + right) * scale / 2;
      y = viewport.clientHeight / 2 - (top + bottom) * scale / 2;
      draw();
    });
  }

  controls.addEventListener('click', event => {
    const action = (event.target as HTMLElement).closest<HTMLButtonElement>('[data-zoom]')?.dataset.zoom;
    if (action === 'center') {
      highlight();
      clearGuide();
      for (const node of nodes.values()) {
        if (node.x !== node.initialX || node.y !== node.initialY) drawNode(node, node.initialX, node.initialY);
      }
      fit();
    }
    if (action === 'in' || action === 'out') {
      zoom(action === 'in' ? 1.2 : 1 / 1.2, viewport.clientWidth / 2, viewport.clientHeight / 2);
    }
  });
  compass.addEventListener('click', () => {
    const pool = highlighted ? articles.filter(node => node.element.dataset.skyGroup === highlighted) : articles;
    const candidates = pool.length > 1 ? pool.filter(node => node !== selected) : pool;
    const node = candidates[Math.floor(Math.random() * candidates.length)];
    if (!node) return;
    guideNode(node);
    node.element.focus({ preventScroll: true });
  });
  compass.addEventListener('animationend', event => {
    if (event.animationName === 'world-compass-turn') compass.classList.remove('is-spinning');
  });
  const targetPath = new URLSearchParams(location.hash.slice(1)).get('article');
  const target = targetPath && articles.find(n => n.element.getAttribute('href') === import.meta.env.BASE_URL + targetPath.slice(1));
  if (target) guideNode(target);

  viewport.addEventListener('wheel', event => {
    if (event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    const bounds = viewport.getBoundingClientRect();
    const units = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? viewport.clientHeight : 1;
    const amount = Math.max(-180, Math.min(180, (event.deltaY || event.deltaX) * units));
    zoom(Math.exp(-amount * .002), event.clientX - bounds.left, event.clientY - bounds.top);
  }, { passive: false });

  viewport.addEventListener('pointerdown', event => {
    if (event.button !== 0) return;
    const target = event.target as Element;
    const point = { x: event.clientX, y: event.clientY };
    const marker = target.closest<HTMLElement>('.world-article, .world-junction');
    const node = marker ? nodes.get(marker.dataset.mapNode!) : undefined;
    if (event.pointerType === 'touch') {
      if (!touches.size) {
        endDrag();
        suppressClick = false;
        drag = { id: event.pointerId, ...point, moved: false, node };
      }
      touches.set(event.pointerId, point);
      if (touches.size > 1) {
        endDrag();
        suppressClick = true;
        for (const id of touches.keys()) viewport.setPointerCapture(id);
        viewport.classList.add('is-dragging');
      }
      stopFlight();
      return;
    }
    if (!event.isPrimary || touches.size) return;
    suppressClick = false;
    if (target.closest('.world-compass')) return;
    stopFlight();
    drag = { id: event.pointerId, ...point, moved: false, node };
  });
  viewport.addEventListener('pointermove', event => {
    const point = { x: event.clientX, y: event.clientY };
    if (touches.has(event.pointerId)) {
      const previous = touchPair();
      touches.set(event.pointerId, point);
      const next = touchPair();
      if (previous && next) {
        const bounds = viewport.getBoundingClientRect();
        const left = bounds.left + viewport.clientLeft;
        const top = bounds.top + viewport.clientTop;
        const factor = previous.distance > 0 && next.distance > 0 ? next.distance / previous.distance : 1;
        zoom(factor, previous.x - left, previous.y - top, next.x - left, next.y - top);
        return;
      }
    }
    if (drag?.id !== event.pointerId) return;
    const dx = point.x - drag.x;
    const dy = point.y - drag.y;
    if (!drag.moved) {
      if (Math.hypot(dx, dy) < (event.pointerType === 'touch' ? 8 : 5)) return;
      drag.moved = true;
      suppressClick = true;
      viewport.setPointerCapture(event.pointerId);
      viewport.classList.add('is-dragging');
      drag.node?.element.classList.add('is-moving');
    }
    drag.x = point.x;
    drag.y = point.y;
    if (drag.node) {
      drawNode(drag.node, drag.node.x + dx / scale, drag.node.y + dy / scale);
    } else {
      x += dx;
      y += dy;
      draw();
    }
  });
  function endDrag() {
    drag?.node?.element.classList.remove('is-moving');
    drag = undefined;
    viewport?.classList.remove('is-dragging');
  }
  function release(event: PointerEvent) {
    if (touches.delete(event.pointerId)) {
      if (!touches.size) endDrag();
      else if (touches.size === 1) {
        // Start the remaining finger at its current position when a pinch ends.
        const [id, point] = touches.entries().next().value!;
        drag = { id, ...point, moved: true };
      }
    } else if (drag?.id === event.pointerId) endDrag();
  }
  viewport.addEventListener('pointerup', release);
  viewport.addEventListener('pointercancel', release);
  viewport.addEventListener('lostpointercapture', event => {
    if (event.target === viewport) release(event);
  });
  viewport.addEventListener('pointerleave', event => {
    if (event.pointerType !== 'touch' && !drag?.moved) release(event);
  });
  viewport.addEventListener('click', event => {
    if (event.detail && suppressClick) {
      suppressClick = false;
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    suppressClick = false;
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const target = event.target as Element;
    if (!target.closest('[data-map-node]')) {
      clearGuide();
      if (highlighted) highlight();
      return;
    }
    const link = target.closest<HTMLAnchorElement>('a.world-article, a.world-junction');
    const node = link && nodes.get(link.dataset.mapNode!);
    if (node && selected === node && flightFrame) { event.preventDefault(); return; }
    if (!node || selected === node) return;
    event.preventDefault();
    guideNode(node);
  }, true);

  viewport.addEventListener('keydown', event => {
    const directions: Record<string, [number, number]> = {
      ArrowLeft: [56, 0], ArrowRight: [-56, 0], ArrowUp: [0, 56], ArrowDown: [0, -56],
    };
    const direction = directions[event.key];
    if (direction) {
      event.preventDefault();
      const nodeId = (event.target as HTMLElement).closest<HTMLElement>('.world-article, .world-junction')?.dataset.mapNode;
      const node = nodeId && nodes.get(nodeId);
      if (event.shiftKey && node) {
        drawNode(node, node.x - direction[0] / 2, node.y - direction[1] / 2);
        return;
      }
      x += direction[0];
      y += direction[1];
      draw();
    }
  });
  viewport.addEventListener('focusin', event => {
    const link = (event.target as HTMLElement).closest('.world-article, .world-junction');
    if (link instanceof HTMLElement && link.matches(':focus-visible') && !drag && !flightFrame) bringIntoView(link);
  });
}
