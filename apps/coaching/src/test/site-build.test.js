// @vitest-environment node
import { expect, it, vi } from 'vitest'
import viteConfig from '../../vite.config.js'

function generateAssets(siteUrl) {
  vi.stubEnv('VITE_SITE_URL', siteUrl)
  try {
    const { plugins } = viteConfig({ mode: 'test' })
    const { generateBundle } = plugins.find(({ name }) => name === 'coaching-site-pages')
    const bundle = { 'index.html': { source: '<head><title>AS</title></head>' } }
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

it('emits distinct metadata for every page and lists public routes in the sitemap', () => {
  const origin = 'https://coaching.example'
  const files = generateAssets(origin)
  for (const [file, path] of [
    ['index.html', '/'], ['about.html', '/about'], ['book.html', '/book'], ['privacy.html', '/privacy'],
  ]) {
    expect(files.get(file)).toContain(`rel="canonical" href="${origin}${path}"`)
    expect(files.get('sitemap.xml')).toContain(`<loc>${origin}${path}</loc>`)
  }
  expect(files.get('auth/callback.html')).toContain('name="robots" content="noindex"')
  expect(files.get('404.html')).toContain('<title>Page not found | AS Career Coaching</title>')
  expect(files.get('sitemap.xml')).not.toMatch(/callback|404/)
  expect(files.get('robots.txt')).toContain(`Sitemap: ${origin}/sitemap.xml`)
})

it('generates page metadata without requiring a deployment origin', () => {
  const files = generateAssets('')
  expect(files.get('about.html')).toContain('<title>About | AS Career Coaching</title>')
  expect(files.get('about.html')).not.toContain('rel="canonical"')
  expect(files.has('sitemap.xml')).toBe(false)
})
