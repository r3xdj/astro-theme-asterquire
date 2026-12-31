export function initSlips(root: ParentNode) {
  for (const card of root.querySelectorAll('.note-flip')) {
    const slips = card.querySelectorAll<HTMLElement>('[data-slip]');
    const steps = card.querySelector<HTMLElement>('.note-steps')!;
    const output = steps.querySelector('output')!;
    steps.hidden = false;
    let index = 0;
    steps.querySelectorAll('button').forEach((button, i) => {
      button.onclick = () => {
        slips[index].inert = true;
        index = (index + (i ? 1 : -1) + slips.length) % slips.length;
        const next = slips[index];
        next.inert = false;
        output.value = (index + 1) + ' / ' + slips.length;
        if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
          next.animate([{opacity:0, transform:'translateY(5px)'}, {opacity:1, transform:'none'}], {duration:240});
        }
      };
    });
  }
}
