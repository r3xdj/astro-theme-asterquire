import zh from './pages.zh-TW.json'
import en from './pages.en.json'

export const pagesLanguage = document.documentElement.lang === 'en' ? 'en' : 'zh-TW'
export const pagesUI: typeof zh = pagesLanguage === 'en' ? en : zh
