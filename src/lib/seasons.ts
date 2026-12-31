const season = ['winter', 'spring', 'summer', 'autumn'][
  Math.floor(((new Date().getMonth() + 1) % 12) / 3)
];
document
  .querySelectorAll<HTMLElement>('[data-season="auto"]')
  .forEach((el) => (el.dataset.season = season));
export {};
