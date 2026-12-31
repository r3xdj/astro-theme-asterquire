import { site } from './site';
export const { homePageSize, archivePageSize } = site;

export function articlePages(count: number, pageSize: number) {
  return Array.from({ length: Math.ceil(count / pageSize) }, (_, index) => index + 1);
}
