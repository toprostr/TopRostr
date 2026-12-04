// @vitest-environment node
import { readdirSync, readFileSync } from 'node:fs'
import { extname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, it } from 'vitest'

const appRoot = fileURLToPath(new URL('../../', import.meta.url))

const blockedCopy = new RegExp([
  String.raw`\b${'fr' + 'ee'}\b`,
  String.raw`\b${'ap' + 'ply'}\b`,
  'top' + 'rostr',
  'jp' + 'morgan',
  String.raw`\b${'ba' + 'nk'}(?:s|ing)?\b`,
  'the' + 'infatuation',
].join('|'), 'i')

const binaryImages = new Set(['.jpg', '.jpeg', '.png', '.webp'])

function stripAllowedAddresses(text) {
  // Use a character class so the scanner can scan its own patterns.
  return text
    .replace(/(?<![\w.+-])[t]oprostr@gmail\.com(?![\w-]|\.[\w-])/gi, '')
    .replace(/https:\/\/[t]oprostr\.com(?![\w@-]|\.[\w-])/g, '')
}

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
      expect(stripAllowedAddresses(readFileSync(join(appRoot, path), 'utf8')), path).not.toMatch(blockedCopy)
    }
  }
})

it('allows the privacy email and mailto link while catching the brand name', () => {
  const contact = 'mailto:TopRostr@gmail.com toprostr@gmail.com'
  expect(stripAllowedAddresses(contact)).not.toMatch(blockedCopy)
  expect(stripAllowedAddresses(`Welcome to ${'Top' + 'Rostr'}. ${contact}`)).toMatch(blockedCopy)
})

it.each([
  'FR' + 'EE',
  'AP' + 'PLY',
  'Top' + 'Rostr',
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
