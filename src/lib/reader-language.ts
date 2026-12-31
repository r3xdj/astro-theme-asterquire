import en from './i18n/reading.en.json'
import zh from './i18n/reading.zh-TW.json'
export const reading = document.documentElement.lang === 'en' ? en : zh
