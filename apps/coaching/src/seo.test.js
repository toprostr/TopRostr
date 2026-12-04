import { expect, it } from 'vitest'
import { pageHead, siteOrigin } from './seo.js'

it('uses homepage metadata for the root path', () => {
  const { title, tags } = pageHead('/')
  expect(title).toBe('TopRostr | Career chats with Alejandro Suarez')
  expect(tags).toContainEqual({
    name: 'description',
    content: "Tell me your goals, and we'll see if I can help. No program and no pressure, just a conversation.",
  })
})

it('normalizes route casing and trailing slashes for canonical metadata', () => {
  const { title, tags } = pageHead('/ABOUT///', 'https://coaching.example/path')
  expect(title).toBe('About | TopRostr')
  expect(tags).toContainEqual({ rel: 'canonical', href: 'https://coaching.example/about' })
})

it('falls back to the production origin for a non-web URL', () => {
  expect(siteOrigin('file:///tmp/site')).toBe('https://toprostr.com')
})
