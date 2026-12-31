import { z } from 'astro/zod';
import settings from './presentation.json';

// The Studio form and hand-written JSON share the same limits. Only checked
// numbers are used in CSS. Text labels are escaped by Astro at render time.
const label = (max: number) => z.string().max(max).refine(s => !/[\u0000-\u001f\u007f]/u.test(s));
const integer = (min: number, max: number) => z.number().int().min(min).max(max);
export const presentation = z.object({
  brand: label(36).refine(s => s.trim().length > 0),
  footer: label(100),
  theme: z.enum(['system', 'light', 'dark']),
  sky: z.enum(['animated', 'still', 'plain']),
  articleLink: label(28), mapLink: label(28), fragmentsLink: label(28), libraryLink: label(28),
  sidebar: z.enum(['right', 'left', 'below']),
  statistics: z.boolean(), shelf: z.boolean(), board: z.boolean(),
  autoplay: z.boolean(), seconds: integer(5, 120),
  desktopSize: integer(16, 24), mobileSize: integer(16, 22),
  lineHeight: z.number().min(1.5).max(2.6),
  tracking: z.number().min(0).max(12),
  paragraphGap: z.number().min(0.5).max(2),
  articleWidth: integer(680, 1200), contentsWidth: integer(200, 360),
}).parse(settings);
