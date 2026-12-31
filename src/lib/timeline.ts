import { pagesUI as msg, pagesLanguage } from './i18n/pages-client';
import { pageCount } from './i18n/pages-count';
const monthFormat = new Intl.DateTimeFormat(pagesLanguage, { year: 'numeric', month: 'long' });
const formatMonth = (key: string) => {
  const [year, month] = key.split('-').map(Number);
  return monthFormat.format(new Date(year, month - 1));
};
const total = (count: number) => pageCount(count, 'entries', pagesLanguage);
const calendar = document.querySelector<HTMLElement>('[data-activity-calendar]');
const timeline = calendar?.querySelector<HTMLElement>('.timeline-widget');

if (timeline && calendar) {
  const tablist = timeline.querySelector<HTMLElement>('.timeline-tabs')!;
  const tabs = [...tablist.querySelectorAll<HTMLButtonElement>('[data-timeline-tab]')];
  const panels = tabs.map(tab => timeline.querySelector<HTMLElement>('#pane-' + tab.dataset.timelineTab)!);
  const entries = [...timeline.querySelectorAll<HTMLElement>('.timeline-item')].map(element => {
    const date = element.querySelector('.time')?.textContent?.trim().match(/^(\d{4})[/-](0?[1-9]|1[0-2])(?:\D|$)/);
    const month = date ? date[1] + '-' + date[2].padStart(2, '0') : '';
    const tags = new Set<string>(JSON.parse(element.dataset.tags || '[]'));
    return { element, month, tags, panel: panels.find(panel => panel.contains(element))! };
  });
  const grid = calendar.querySelector<HTMLElement>('[data-calendar-grid]')!;
  const status = calendar.querySelector<HTMLElement>('[data-calendar-month]')!;
  const reset = calendar.querySelector<HTMLButtonElement>('[data-calendar-reset]')!;
  let selected = 0;
  let month = '';

  function filtersFor(panel: HTMLElement) {
    const selectedValue = (key: string) => panel.querySelector<HTMLButtonElement>(
      '[data-filter-group="' + key + '"] [aria-pressed=true]'
    )?.dataset.timelineFilter || '';
    return { category: selectedValue('category'), tag: selectedValue('tag') };
  }

  function matchesFilters({element,tags}: (typeof entries)[number], {category,tag}: ReturnType<typeof filtersFor>) {
    return (!category || element.dataset.category === category) && (!tag || tags.has(tag));
  }

  function update() {
    const options = new Map(panels.map(panel => [panel, filtersFor(panel)]));
    for (const entry of entries) {
      entry.element.hidden = Boolean(month && entry.month !== month) ||
        !matchesFilters(entry, options.get(entry.panel)!);
    }
    tabs.forEach((tab, index) => {
      const active = selected === index;
      const panel = panels[index];
      const count = entries.filter(entry => entry.panel === panel && !entry.element.hidden).length;
      if (month) {
        tab.dataset.count = String(count);
        tab.setAttribute('aria-label', tab.textContent?.trim() + ' · ' + total(count));
      } else {
        delete tab.dataset.count;
        tab.removeAttribute('aria-label');
      }
      tab.classList.toggle('active', active);
      tab.tabIndex = active ? 0 : -1;
      tab.setAttribute('aria-selected', String(active));
      panel.hidden = !active;
      panel.classList.toggle('active', active);
    });
    for (const cell of grid.querySelectorAll<HTMLButtonElement>('[data-month]')) {
      cell.setAttribute('aria-pressed', String(cell.dataset.month === month));
    }
    const current = entries.filter(entry => entry.panel === panels[selected] && !entry.element.hidden).length;
    status.textContent = (month ? formatMonth(month) : msg.pgAllMonths) +
      ' · ' + tabs[selected].textContent?.trim() + ' · ' + (current ? total(current) : msg.pgNoMonth);
    reset.disabled = !month;
  }

  tablist.hidden = false;
  for (const label of timeline.querySelectorAll<HTMLElement>('.timeline-fallback')) label.hidden = true;
  tablist.setAttribute('role', 'tablist');
  tablist.setAttribute('aria-label', msg.pgTablist);
  tabs.forEach((tab, index) => {
    const panel = panels[index];
    tab.id = 'tab-' + panel.id;
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-controls', panel.id);
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', tab.id);
    tab.addEventListener('click', () => {
      selected = index;
      update();
    });
  });
  tablist.addEventListener('keydown', event => {
    const index = tabs.indexOf(event.target as HTMLButtonElement);
    if (index < 0) return;
    const moves: Record<string, number> = {
      Home: 0, End: tabs.length - 1, ArrowLeft: (index + tabs.length - 1) % tabs.length,
      ArrowRight: (index + 1) % tabs.length,
    };
    if (moves[event.key] === undefined) return;
    event.preventDefault();
    selected = moves[event.key];
    update();
    tabs[selected].focus();
  });
  for (const group of timeline.querySelectorAll<HTMLElement>('[data-filter-group]')) {
    group.hidden = false;
    const filters = [...group.querySelectorAll<HTMLButtonElement>('[data-timeline-filter]')];
    for (const filter of filters) filter.addEventListener('click', () => {
      for (const item of filters) {
        item.classList.toggle('active', item === filter);
        item.setAttribute('aria-pressed', String(item === filter));
      }
      update();
    });
  }

  const years = [...new Set(entries.map(entry => entry.month.slice(0, 4)).filter(Boolean))].sort().reverse();
  const monthLabels = document.createElement('div');
  monthLabels.className = 'calendar-row calendar-labels';
  monthLabels.setAttribute('aria-hidden', 'true');
  monthLabels.append(document.createElement('span'));
  for (let index = 1; index <= 12; index++) {
    const label = document.createElement('span');
    label.textContent = String(index);
    monthLabels.append(label);
  }
  grid.append(monthLabels);
  for (const year of years) {
    const row = document.createElement('div');
    row.className = 'calendar-row';
    const label = document.createElement('span');
    label.className = 'calendar-year';
    label.textContent = year;
    row.append(label);
    for (let index = 1; index <= 12; index++) {
      const key = year + '-' + String(index).padStart(2, '0');
      const matches = entries.filter(entry => entry.month === key);
      const cell = document.createElement('button');
      cell.type = 'button';
      cell.className = 'calendar-cell';
      cell.dataset.month = key;
      cell.dataset.level = String(Math.min(matches.length, 4));
      cell.setAttribute('aria-label', formatMonth(key) + ' · ' + total(matches.length));
      cell.title = cell.getAttribute('aria-label')!;
      cell.addEventListener('click', () => {
        month = month === key ? '' : key;
        if (month) {
          const firstMatch = matches.find(entry => entry.panel === panels[selected]) ?? matches[0];
          if (firstMatch) {
            selected = panels.indexOf(firstMatch.panel);
            // Visibility still reflects the previous month. Test only the selected filters.
            const options = filtersFor(firstMatch.panel);
            if (!matches.some(entry => entry.panel === firstMatch.panel && matchesFilters(entry, options))) {
              for (const button of firstMatch.panel.querySelectorAll<HTMLButtonElement>('[data-timeline-filter]')) {
                const active = button.dataset.timelineFilter === '';
                button.classList.toggle('active', active);
                button.setAttribute('aria-pressed', String(active));
              }
            }
          }
        }
        update();
      });
      row.append(cell);
    }
    grid.append(row);
  }
  reset.addEventListener('click', () => {
    month = '';
    update();
  });
  update();
  calendar.querySelector<HTMLElement>('[data-calendar-controls]')!.hidden = false;
}
