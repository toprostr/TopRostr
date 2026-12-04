// @vitest-environment node
import { readdirSync, readFileSync } from 'node:fs'
import { extname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, it } from 'vitest'

const appRoot = fileURLToPath(new URL('../../', import.meta.url))

const blockedCopy = new RegExp([
  String.raw`\b${'fr' + 'ee'}\b`,
  String.raw`\b${'ap' + 'ply'}\b`,
  'jp' + 'morgan',
  String.raw`\b${'ba' + 'nk'}(?:s|ing)?\b`,
  'the' + 'infatuation',
].join('|'), 'i')

const binaryImages = new Set(['.jpg', '.jpeg', '.png', '.webp'])

function sourceFiles(path) {
  return readdirSync(join(appRoot, path), { withFileTypes: true })
    .flatMap((entry) => {
      const child = join(path, entry.name)
      return entry.isDirectory() ? sourceFiles(child) : child
    })
}

it('keeps restricted copy out of the source and public text files', () => {
  for (const path of ['index.html', 'site-build.js', 'vite.config.js', ...sourceFiles('src'), ...sourceFiles('public'), ...sourceFiles('api'), ...sourceFiles('supabase')]) {
    if (!binaryImages.has(extname(path).toLowerCase())) {
      expect(readFileSync(join(appRoot, path), 'utf8'), path).not.toMatch(blockedCopy)
    }
  }
})

it('allows TopRostr, its privacy email, and its production domain', () => {
  expect('TopRostr at https://toprostr.com, mailto:toprostr@gmail.com').not.toMatch(blockedCopy)
})

it.each([
  'FR' + 'EE',
  'AP' + 'PLY',
  'JP' + 'MorganChase',
  'Ba' + 'nk',
  'ba' + 'nks',
  'ba' + 'nking',
  'The' + 'Infatuation',
])('catches restricted copy in a sentence (%s)', (sample) => {
  expect(`Example: ${sample}.`).toMatch(blockedCopy)
})

it.each([
  'Capital One', 'Chase', 'Mastercard', 'Truist', 'Bristol Myers Squibb', 'Church & Dwight',
  "L'Oréal", 'Estée Lauder', 'Michael Kors', "Macy's", 'Tangle Teezer',
  'em' + 'ba' + 'nkment', 'care' + 'fr' + 'ee', 're' + 'ap' + 'ply',
])('allows %s', (sample) => {
  expect(sample).not.toMatch(blockedCopy)
})
