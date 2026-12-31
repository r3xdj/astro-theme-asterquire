import { getEntry } from 'astro:content';
import { resolveAuthor } from './author';
import { design } from './appearance';
import { presentation } from './presentation';

const settings = design.identity;
const profile = resolveAuthor(settings, (await getEntry('about', 'about'))?.data);
export const articleAuthor = profile.author;
export const profileName = profile.name;
export const avatar = profile.avatar || 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><circle cx="32" cy="32" r="32" fill="#45435e"/><path fill="#e5defe" d="M32 7 Q34 30 57 32 Q34 34 32 57 Q30 34 7 32 Q30 30 32 7"/></svg>');
export const penName = profile.penName;
export const github = profile.github;
export const githubUrl = github ? 'https://github.com/' + github : '';
export const feed = {
  title: settings?.useBrand ? presentation.brand : undefined,
  description: settings?.feedDescription?.trim(),
  author: settings?.author?.trim(),
};
