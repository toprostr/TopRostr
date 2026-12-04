import { readFileSync } from 'node:fs'
import { pageHead, pages, siteOrigin } from './src/seo.js'

const escape = (value) => value.replaceAll('&', '&amp;').replaceAll('"', '&quot;')
  .replaceAll('<', '&lt;').replaceAll('>', '&gt;')

function withPageHead(html, path, siteUrl) {
  const { title, tags } = pageHead(path, siteUrl)
  const metadata = tags.map((attributes) => {
    const values = Object.entries(attributes).map(([key, value]) => `${key}="${escape(value)}"`).join(' ')
    return `<${attributes.rel ? 'link' : 'meta'} data-page-head ${values}>`
  })
  if (path === '/') {
    const organization = {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: 'TopRostr',
      url: siteOrigin(),
    }
    metadata.push(`<script type="application/ld+json">${JSON.stringify(organization)}</script>`)
  }
  return html.replace(/^[ \t]*<meta data-page-head [^>]*>\r?\n?/m, '')
    .replace(/<title>[^<]*<\/title>/, [`<title>${escape(title)}</title>`, ...metadata].join('\n    '))
}

export function siteBuild(siteUrl) {
  return {
    name: 'coaching-site-pages',
    generateBundle: {
      order: 'post',
      handler(_options, bundle) {
        const shell = bundle['index.html']
        const html = String(shell.source)
        shell.source = withPageHead(html, '/', siteUrl)

        const routes = {
          ...Object.fromEntries(Object.keys(pages).slice(1).map((path) => [`${path.slice(1)}.html`, path])),
          'auth/callback.html': '/auth/callback',
          '404.html': '/404',
        }
        for (const [fileName, path] of Object.entries(routes)) {
          this.emitFile({ type: 'asset', fileName, source: withPageHead(html, path, siteUrl) })
        }

        const origin = siteOrigin(siteUrl)
        const robots = readFileSync(new URL('./public/robots.txt', import.meta.url), 'utf8')
        this.emitFile({
          type: 'asset',
          fileName: 'robots.txt',
          source: `${robots}Sitemap: ${origin}/sitemap.xml\n`,
        })
        const urls = Object.keys(pages).map((path) => `  <url><loc>${escape(origin + path)}</loc></url>`)
        this.emitFile({
          type: 'asset',
          fileName: 'sitemap.xml',
          source: [
            '<?xml version="1.0" encoding="UTF-8"?>',
            '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
            ...urls,
            '</urlset>',
            '',
          ].join('\n'),
        })
      },
    },
  }
}
