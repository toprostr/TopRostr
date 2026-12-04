// @vitest-environment node
import { readFileSync } from 'node:fs'
import { expect, it, vi } from 'vitest'
import viteConfig from '../../vite.config.js'
import { restrictedVisitorCopy } from './restrictedVisitorCopy.js'

function generateAssets(siteUrl) {
  vi.stubEnv('VITE_SITE_URL', siteUrl)
  try {
    const { plugins } = viteConfig({ mode: 'test' })
    const { generateBundle } = plugins.find(({ name }) => name === 'coaching-site-pages')
    const source = readFileSync(new URL('../../index.html', import.meta.url), 'utf8')
    const bundle = { 'index.html': { source } }
    const files = new Map()
    generateBundle.handler.call({
      emitFile: ({ fileName, source }) => files.set(fileName, source),
    }, {}, bundle)
    files.set('index.html', bundle['index.html'].source)
    return files
  } finally {
    vi.unstubAllEnvs()
  }
}

it('keeps restricted wording out of generated public pages, crawl files, and the share SVG', () => {
  for (const [file, source] of generateAssets('https://toprostr.com')) {
    expect(source, file).not.toMatch(restrictedVisitorCopy)
  }
  const shareImage = readFileSync(new URL('../../public/og-image.svg', import.meta.url), 'utf8')
  expect(shareImage).not.toMatch(restrictedVisitorCopy)
})

it.each([
  ['', 'https://toprostr.com'],
  ['https://coaching.example/', 'https://coaching.example'],
])('generates metadata and crawl assets with VITE_SITE_URL set to "%s"', (siteUrl, origin) => {
  const files = generateAssets(siteUrl)
  for (const [file, path] of [
    ['index.html', '/'], ['about.html', '/about'], ['book.html', '/book'], ['privacy.html', '/privacy'],
  ]) {
    expect(files.get(file)).toContain(`rel="canonical" href="${origin}${path}"`)
    expect(files.get(file)).toContain(`property="og:url" content="${origin}${path}"`)
    expect(files.get(file)).toContain(`property="og:image" content="${origin}/og-image.png"`)
    expect(files.get(file)).toContain(`name="twitter:image" content="${origin}/og-image.png"`)
    expect(files.get('sitemap.xml')).toContain(`<loc>${origin}${path}</loc>`)
  }
  expect(files.get('auth/callback.html')).toContain('name="robots" content="noindex"')
  const home = files.get('index.html')
  const description = "Tell me your goals, and we'll see if I can help. No program and no pressure, just a conversation."
  expect(home.match(/name="description"/g)).toHaveLength(1)
  expect(home).toContain(`name="description" content="${description}"`)
  expect(home).toContain(`property="og:description" content="${description}"`)
  expect(home).toContain(`name="twitter:description" content="${description}"`)
  const organization = home.match(/<script type="application\/ld\+json">([^<]+)<\/script>/)[1]
  expect(JSON.parse(organization)).toEqual({
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'TopRostr',
    url: 'https://toprostr.com',
  })
  for (const [file, title] of [
    ['index.html', 'TopRostr | Career chats with Alejandro Suarez'],
    ['about.html', 'About | TopRostr'],
    ['book.html', 'Book an intro chat | TopRostr'],
    ['privacy.html', 'Privacy | TopRostr'],
    ['auth/callback.html', 'Sign in | TopRostr'],
    ['404.html', 'Page not found | TopRostr'],
  ]) {
    const html = files.get(file)
    expect(html).toContain(`<title>${title}</title>`)
    expect(html).toContain('property="og:site_name" content="TopRostr"')
    expect(html).toContain('name="twitter:card" content="summary_large_image"')
    expect(html).toContain('property="og:image:alt" content="TopRostr lockup"')
    expect(html).toContain('name="twitter:image:alt" content="TopRostr lockup"')
  }
  expect(files.get('sitemap.xml')).not.toMatch(/callback|404/)
  expect(files.get('robots.txt')).toContain(`Sitemap: ${origin}/sitemap.xml`)
})
