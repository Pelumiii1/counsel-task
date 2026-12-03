const DEFAULT_SITE_URL = 'https://counseltask.com'

export const SITE_CONFIG = {
  name: 'CounselTask',
  url: (import.meta.env.VITE_SITE_URL as string | undefined)?.replace(/\/+$/, '') || DEFAULT_SITE_URL,
  defaultTitle: 'CounselTask — Verified Lawyer-Only Legal Support Marketplace',
  defaultDescription:
    'Post a task — holding brief, court appearance, drafting, or legal research — and get matched with a verified Nigerian lawyer. Or find assignments and get paid securely.',
  ogImagePath: '/og-image.png',
  ogImageWidth: '1200',
  ogImageHeight: '630',
  ogImageAlt: 'CounselTask — Verified Lawyer-Only Legal Support Marketplace',
  themeColor: '#041626',
  locale: 'en_NG',
} as const

export interface SeoMetaOptions {
  title?: string
  description?: string
  path?: string
  image?: string
  noIndex?: boolean
}

export function buildSeoHead(options: SeoMetaOptions = {}) {
  const title = options.title
    ? `${options.title} | ${SITE_CONFIG.name}`
    : SITE_CONFIG.defaultTitle
  const description = options.description || SITE_CONFIG.defaultDescription
  const normalizedPath = options.path
    ? options.path.startsWith('/')
      ? options.path
      : `/${options.path}`
    : '/'
  const url = `${SITE_CONFIG.url}${normalizedPath === '/' ? '' : normalizedPath}`
  const imageUrl = options.image
    ? options.image.startsWith('http')
      ? options.image
      : `${SITE_CONFIG.url}${options.image.startsWith('/') ? options.image : `/${options.image}`}`
    : `${SITE_CONFIG.url}${SITE_CONFIG.ogImagePath}`

  const meta: Array<Record<string, string>> = [
    { title },
    { name: 'description', content: description },
    { name: 'theme-color', content: SITE_CONFIG.themeColor },

    // Open Graph
    { property: 'og:type', content: 'website' },
    { property: 'og:site_name', content: SITE_CONFIG.name },
    { property: 'og:locale', content: SITE_CONFIG.locale },
    { property: 'og:url', content: url },
    { property: 'og:title', content: title },
    { property: 'og:description', content: description },
    { property: 'og:image', content: imageUrl },
    { property: 'og:image:secure_url', content: imageUrl },
    { property: 'og:image:type', content: 'image/png' },
    { property: 'og:image:width', content: SITE_CONFIG.ogImageWidth },
    { property: 'og:image:height', content: SITE_CONFIG.ogImageHeight },
    { property: 'og:image:alt', content: SITE_CONFIG.ogImageAlt },

    // Twitter / X Card
    { name: 'twitter:card', content: 'summary_large_image' },
    { name: 'twitter:title', content: title },
    { name: 'twitter:description', content: description },
    { name: 'twitter:image', content: imageUrl },
    { name: 'twitter:image:alt', content: SITE_CONFIG.ogImageAlt },
  ]

  if (options.noIndex) {
    meta.push({ name: 'robots', content: 'noindex, nofollow' })
  }

  return {
    meta,
    links: [{ rel: 'canonical', href: url }],
  }
}
