import settings from './appearance.json' with { type: 'json' }

export const enabledPage = (name) => settings.pages.some((p) => p.id === name && p.enabled)
export const disabledRoute = (pathname) => {
  const name = pathname.split('/')[1]
  return name !== 'articles' && settings.pages.some((p) => p.id === name && !p.enabled)
}
