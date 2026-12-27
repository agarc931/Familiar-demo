import { describe, expect, it } from 'vitest'
import { safeNextPath } from '../redirect'

const origin = 'https://familiar.example'

describe('safeNextPath', () => {
  it('keeps paths on this site', () => {
    expect(safeNextPath('/auth/reset-password', origin)).toBe('/auth/reset-password')
    expect(safeNextPath('/home?prompt=hi#top', origin)).toBe('/home?prompt=hi#top')
  })

  it.each([null, '', 'home', '@evil.example', '.evil.example', '//evil.example', '/\\evil.example', '/\t/evil.example', 'https://evil.example', 'javascript:alert(1)'])(
    'sends %j to the home page instead', next => {
      expect(safeNextPath(next, origin)).toBe('/home')
    }
  )
})
