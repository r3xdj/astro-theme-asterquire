import siteSettings from './site.json' with {type:'json'};
import { createRequire } from 'node:module';
import mathBlocks from './math-blocks.mjs';
import { parenthesizedStrike } from './parenthesized-strike.mjs';
import { renderDiagram, renderQuiverFrames } from './quiver.mjs';
import { contentHTML, contentURL } from './content-html.mjs';
import { postUrl } from './site-links.mjs';
const require=createRequire(import.meta.url);
const MarkdownIt=require('markdown-it');
const katex=require('@neilsustc/markdown-it-katex');
const anchor=require('markdown-it-anchor');
const footnote=require('markdown-it-footnote');
const taskLists=require('markdown-it-task-lists');
const Prism=require('prismjs');
require('prismjs/components/')(['bash','python','cpp','c','json','yaml','docker','sql','go','rust','php','powershell','http','typescript','asm6502','nasm','diff','latex','ini','regex']);
export const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const decodeSafe=v=>{try{return decodeURIComponent(v)}catch{return v}};
export function assetUrl(slug,val){
  if(!val)return '';
  if(/^(https?:|data:|\/\/|\/)/i.test(val))return val;
  return postUrl(slug)+val.split('/').map(v=>encodeURIComponent(decodeSafe(v))).join('/');
}
export const slugify = text => text.trim().replace(/[^\p{L}\p{N}\s_-]/gu, '').replace(/\s+/g, '-') || 'section';
const headingLabelTokens = tokens => tokens.filter(token =>
  ['text', 'code_inline', 'math_inline'].includes(token.type));

const md=new MarkdownIt({html:true,breaks:true,linkify:true,typographer:false}).use(katex,{strict:false,throwOnError:false}).use(footnote).use(taskLists,{label:true}).use(mathBlocks)
  .use(parenthesizedStrike)
  .use(anchor,{slugify,level:[1,2,3,4,5,6],getTokensText:t=>headingLabelTokens(t).map(c=>c.content).join('')});
// Keep [[note]](aside) intact until the note resolver runs. Otherwise the
// standard Markdown link rule consumes the entire aside as a URL.
md.inline.ruler.before('link', 'note-brackets', (state, silent) => {
  const start = state.pos;
  if (!state.src.startsWith('[[', start)) return false;
  const end = state.src.indexOf(']]', start + 2);
  if (end < 0 || end + 2 > state.posMax || state.src.slice(start, end).includes('\n')) return false;
  if (!silent) state.pending += state.src.slice(start, end + 2);
  state.pos = end + 2;
  return true;
});
md.validateLink = href => !!contentURL(href, true);
md.renderer.rules.html_block = (tokens, i, options, env) => contentHTML(tokens[i].content, env.allowEmbed);
md.renderer.rules.html_inline = (tokens, i) => contentHTML(tokens[i].content);
// Keep the table semantic. Only its wrapper scrolls on narrow screens.
md.renderer.rules.table_open = () => {
  const label = siteSettings.language === 'en' ? 'Table' : '表格';
  return '<div class="table-scroll" tabindex="0" role="group" aria-label="'+label+'"><table>\n';
};
md.renderer.rules.table_close = () => '</table></div>\n';
md.renderer.rules.th_open = md.renderer.rules.td_open = (tokens,i,options,env,self) => {
  const cell = tokens[i];
  const inline = tokens[i+1];
  if (cell.tag === 'th') cell.attrSet('scope','col');
  // Count the displayed label, excluding link destinations and formatting.
  const length = inline.children.reduce((n,t) => n + t.content.length, 0);
  if (length <= 14) cell.attrJoin('class','short-cell');
  return self.renderToken(tokens,i,options);
};
const oldImage=md.renderer.rules.image;
md.renderer.rules.image=(tokens,i,options,env,self)=>{
  const t=tokens[i], src=assetUrl(env.slug,t.attrGet('src'));
  if(env.missingImage?.(src)) {
    const alt=self.renderInlineAsText(t.children,options,env);
    return '<span class="subtle-arrow" role="img">〔'+(siteSettings.language === 'en' ? 'Missing image' : '原圖缺失')+(alt?' · '+esc(alt):'')+'〕</span>';
  }
  t.attrSet('src',src);t.attrSet('loading','lazy');t.attrSet('decoding','async');
  return oldImage(tokens,i,options,env,self);
};
md.renderer.rules.link_open=(tokens,i,options,env,self)=>{
  const token=tokens[i],href=token.attrGet('href')||'';
  const bareDomain = /^(?:[a-z0-9-]+\.)+(?:com|org|net|edu|io|dev)$/i.test(href);
  token.attrSet('href',bareDomain ? 'https://' + href : env.resolveLink(href));
  return self.renderToken(tokens,i,options);
};
export const renderCodeFence=(tokens,i)=>{
  const t = tokens[i];
  const info = t.info.trim();
  if (info === 'tikzcd') return renderDiagram(t.content) + '\n';
  const declared = info.split(/\s+/, 1)[0] || 'text';
  const caption = info.slice(declared.length).trim();
  const english = siteSettings.language === 'en';
  const label = esc(declared) + (caption ? ' <span class="code-caption">' + esc(caption) + '</span>' : '');
  const alias={sh:'bash',shell:'bash',console:'bash',zsh:'bash',py:'python','c++':'cpp',js:'javascript',ts:'typescript',asm:'nasm',ps1:'powershell'};
  const lang=(alias[declared]||declared).toLowerCase(),grammar=Prism.languages[lang];
  const code=grammar?Prism.highlight(t.content,grammar,lang):esc(t.content);
  return '<div class="code-block"><div class="code-toolbar"><span>'+label+'</span><div class="code-actions"><button type="button" class="code-toggle" aria-expanded="true" hidden>'+(english?'Collapse':'收起')+'</button><button type="button" class="copy-code" aria-label="'+(english?'Copy code':'複製程式碼')+'">'+(english?'Copy':'複製')+'</button></div></div><pre tabindex="0"><code class="language-'+esc(lang)+'">'+code+'</code></pre></div>\n';
};
md.renderer.rules.fence=renderCodeFence;
/** @param {(src:string)=>boolean} [missingImage] */
export function renderMarkdown(body,slug,resolveLink,missingImage=undefined,allowEmbed=true){
  const env={slug,resolveLink,missingImage,allowEmbed},tokens=md.parse(body,env);
  const headings = tokens.flatMap((token, index) => {
    if (token.type !== 'heading_open') return [];
    const label = headingLabelTokens(tokens[index + 1]?.children ?? []);
    return [{
      id: String(token.attrGet('id') || ''),
      level: Number(token.tag.slice(1)),
      text: label.map(child => child.content).join(''),
      labelHtml: md.renderer.renderInline(label, md.options, env),
    }];
  });
  const html = renderQuiverFrames(md.renderer.render(tokens,md.options,env))
    .replace(/(<a\b[^>]*\shref=)(["'])((?:\/|\.\.\/)[^"'<>]*)\2/gi,
      (_, prefix, quote, href) => prefix + quote + esc(resolveLink(href.replace(/&amp;/g, '&'))) + quote);
  return {html,headings};
}
