// Cheerio's selector adapters still import the DOM predicates removed in domutils 4.
export * from 'domutils-core'
export { isTag, isCDATA, isText, isComment, isDocument, hasChildren } from 'domhandler'
