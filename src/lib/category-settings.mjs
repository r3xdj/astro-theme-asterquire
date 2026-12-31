// 鍵對應 Markdown 原名，子分類使用「上層/下層」。
// tab 只改首頁與文章庫，label 改全站分類名稱，slug 只改這一層的網址。
export const categorySettings = {
  Fiction: { slug: 'fiction' },
};

// Compare each branch independently so moving a parent carries all descendants.
export function compareBranches(a, b) {
  for (let i=0; i<Math.min(a.length,b.length); i++) {
    if (a[i]===b[i]) continue;
    const rank = path => categoryOption(path.slice(0,i+1)).order ?? Number.MAX_SAFE_INTEGER;
    return rank(a)-rank(b) || a[i].localeCompare(b[i],'zh-Hant');
  }
  return a.length - b.length;
}

export function categoryOption(names) {
  const key = names.join('/');
  return Object.hasOwn(categorySettings, key) ? categorySettings[key] : {};
}

for (const [name, options] of Object.entries(categorySettings)) {
  const { slug, order } = options;
  if (order !== undefined && (!Number.isSafeInteger(order)||order<0)) throw Error('Invalid category order: '+name);
  if (slug !== undefined && (typeof slug !== 'string' || !/^[\p{L}\p{N}_-]+$/u.test(slug))) {
    throw new Error('分類網址請使用單層文字、數字、底線或連字號：' + name);
  }
}
