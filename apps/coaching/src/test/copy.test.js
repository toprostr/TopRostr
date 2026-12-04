// @vitest-environment node
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, it } from 'vitest'

const appRoot = fileURLToPath(new URL('../../', import.meta.url))

const blockedCopy = [
  ['fr', 'ee'],
  ['ap', 'ply'],
  ['top', 'rostr'],
  ['jp', 'morgan'],
  ['ch', 'ase'],
  ['the', 'infat', 'uation'],
  ['capital', ' one'],
  ['master', 'card'],
  ['tru', 'ist'],
  ['bristol', ' myers squibb'],
  ['church', ' & dwight'],
  ['l’', 'oréal'],
  ['l\'', 'oréal'],
  ['estée', ' lauder'],
  ['michael', ' kors'],
  ['macy', '\'s'],
  ['tangle', ' teezer'],
]

function sourceFiles(path) {
  return readdirSync(join(appRoot, path), { withFileTypes: true })
    .flatMap((entry) => {
      const child = join(path, entry.name)
      return entry.isDirectory() ? sourceFiles(child) : child
    })
}

it('keeps restricted copy out of the source and public files', () => {
  for (const path of ['index.html', ...sourceFiles('src'), ...sourceFiles('public')]) {
    const contents = readFileSync(join(appRoot, path), 'utf8').toLowerCase()
    for (const parts of blockedCopy) {
      expect(contents, path).not.toContain(parts.join(''))
    }
  }
})
