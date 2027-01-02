import { describe, expect, it } from 'vitest'
import { canonicalJson, hashOf, roundHalfEven, sha256Hex, toMinor, fromMinor } from '@lumina/contracts'

describe('hashing', () => {
  it('matches published SHA-256 test vectors', () => {
    expect(sha256Hex('')).toBe('e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855')
    expect(sha256Hex('abc')).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad')
    expect(sha256Hex('abcdbcdecdefdefgefghfghighijhijkijkljklmklmnlmnomnopnopq')).toBe('248d6a61d20638b8e5c026930c3e6039a33ce45964ff2167f6ecedd419db06c1')
  })
  it('encodes non-ASCII text as UTF-8 (£ sign)', () => {
    // expected value from Node crypto.createHash('sha256').update('£'), an independent implementation
    expect(sha256Hex('£')).toBe('b4fe151e413445357b1c0935e7cf04a429492ebd23dc62bfadb2f898c431c1fd')
  })
  it('canonical JSON ignores key order and undefined fields', () => {
    expect(canonicalJson({ b: 1, a: { d: 2, c: [1, { z: 0, y: 1 }] }, u: undefined })).toBe('{"a":{"c":[1,{"y":1,"z":0}],"d":2},"b":1}')
    expect(hashOf({ x: 1, y: 2 })).toBe(hashOf({ y: 2, x: 1 }))
    expect(() => canonicalJson({ x: Number.NaN })).toThrow()
  })
})

describe('money policy', () => {
  it('rounds half to even', () => {
    expect(roundHalfEven(0.125, 2)).toBe(0.12)
    expect(roundHalfEven(0.375, 2)).toBe(0.38)
    expect(roundHalfEven(2.5, 0)).toBe(2)
    expect(roundHalfEven(3.5, 0)).toBe(4)
    expect(roundHalfEven(-2.5, 0)).toBe(-2)
  })
  it('stores integer minor units', () => {
    expect(toMinor(4132.2314, 'GBP')).toEqual({ minor: 413223, currency: 'GBP' })
    expect(fromMinor({ minor: 413223, currency: 'GBP' })).toBe(4132.23)
    expect(() => toMinor(Infinity, 'GBP')).toThrow()
  })
})
