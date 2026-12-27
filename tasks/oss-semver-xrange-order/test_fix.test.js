'use strict'

const { test } = require('node:test')
const assert = require('node:assert/strict')

const semver = require('./index.js')
const { Range, Comparator } = semver

// A wildcard segment may only be followed by more wildcards.  A fixed
// (non-wildcard) segment after a wildcard is not a meaningful range and
// must be rejected rather than silently coerced into some other range.

test('wildcard followed by a fixed segment is invalid', () => {
  const invalid = [
    '1.x.5', // fixed patch after an x minor
    'x.1.2', // fixed minor after an x major
    'x.1', // fixed minor after an x major, no patch
    'x.x.1', // fixed patch after x.x
    '1.x.0',
    '1.x.5-alpha',
    '1.x.5-alpha.1',
    '1.x.5+build',
    'x.0.0',
    '0.x.1',
    '1.*.5',
    '1.*.0',
    '*.*.5',
    '*.1.2',
    '*.*.1',
    '*.1.*',
    'x.1.x',
    '1.X.5',
    'X.1.2',
    'x.x.5',
    '1.x.x.1', // too many segments: never expandable
  ]

  for (const range of invalid) {
    assert.equal(semver.validRange(range), null, `validRange(${JSON.stringify(range)}) should be null`)
    assert.throws(
      () => new Range(range),
      TypeError,
      `new Range(${JSON.stringify(range)}) should throw a TypeError`
    )
    assert.equal(semver.satisfies('1.5.0', range), false, `satisfies should not match invalid range ${range}`)
    assert.equal(semver.maxSatisfying(['1.0.0', '1.5.0', '2.0.0'], range), null)
  }
})

test('well-formed x-ranges are unchanged', () => {
  const valid = [
    ['1.2.x', '>=1.2.0 <1.3.0-0'],
    ['1.2.*', '>=1.2.0 <1.3.0-0'],
    ['1.2.X', '>=1.2.0 <1.3.0-0'],
    ['2.x', '>=2.0.0 <3.0.0-0'],
    ['2.*', '>=2.0.0 <3.0.0-0'],
    ['2.x.x', '>=2.0.0 <3.0.0-0'],
    ['2.x.*', '>=2.0.0 <3.0.0-0'],
    ['1.x', '>=1.0.0 <2.0.0-0'],
    ['1.x.x', '>=1.0.0 <2.0.0-0'],
    ['1.x.*', '>=1.0.0 <2.0.0-0'],
    ['1.*', '>=1.0.0 <2.0.0-0'],
    ['1.*.*', '>=1.0.0 <2.0.0-0'],
    ['x', '*'],
    ['x.x', '*'],
    ['x.x.x', '*'],
    ['*', '*'],
    ['*.*', '*'],
    ['*.*.*', '*'],
    ['10.x.x', '>=10.0.0 <11.0.0-0'],
    ['1.2', '>=1.2.0 <1.3.0-0'],
    ['1.2.3', '1.2.3'],
    // a wildcard with a prerelease is still a wildcard
    ['1.2.x-alpha', '>=1.2.0 <1.3.0-0'],
    // build metadata is stripped before expansion
    ['1.2.x+build', '>=1.2.0 <1.3.0-0'],
  ]

  for (const [range, expected] of valid) {
    assert.equal(semver.validRange(range), expected, `validRange(${JSON.stringify(range)})`)
  }

  // The expansion still matches the same versions as before.
  assert.equal(semver.satisfies('1.2.5', '1.2.x'), true)
  assert.equal(semver.satisfies('1.3.0', '1.2.x'), false)
  assert.equal(semver.satisfies('2.9.9', '2.x'), true)
  assert.equal(semver.satisfies('3.0.0', '2.x'), false)
  assert.equal(semver.satisfies('0.0.0', 'x'), true)
  assert.equal(semver.satisfies('9.9.9', 'x'), true)
})

test('invalid x-ranges are rejected with any comparator prefix', () => {
  for (const prefix of ['', '=', '>', '>=', '<', '<=']) {
    for (const base of ['1.x.5', 'x.1.2', 'x.x.1']) {
      const range = `${prefix}${base}`
      assert.equal(semver.validRange(range), null, `validRange(${JSON.stringify(range)}) should be null`)
      assert.throws(() => new Range(range), TypeError, `new Range(${JSON.stringify(range)}) should throw`)
    }
  }
})

test('invalid x-ranges are rejected anywhere in a range list', () => {
  assert.equal(semver.validRange('1.x.5 || 1.2.3'), null)
  assert.equal(semver.validRange('1.2.3 || 1.x.5'), null)
  assert.equal(semver.validRange('1.2.x || 1.2.3'), '>=1.2.0 <1.3.0-0||1.2.3')
  assert.equal(semver.validRange('1.2.3 || 1.2.x'), '1.2.3||>=1.2.0 <1.3.0-0')
  assert.equal(semver.validRange('1.x.5 1.2.3'), null)
  assert.equal(semver.validRange('1.2.3 1.x.5'), null)
  assert.equal(semver.validRange('>=1.0.0 1.x.5'), null)
})

test('loose and includePrerelease modes reject invalid x-ranges too', () => {
  for (const options of [{ loose: true }, { includePrerelease: true }, { loose: true, includePrerelease: true }]) {
    assert.equal(semver.validRange('1.x.5', options), null)
    assert.equal(semver.validRange('x.1.2', options), null)
    assert.equal(semver.validRange('x.x.1', options), null)
    assert.throws(() => new Range('1.x.5', options), TypeError)
    assert.throws(() => new Range('x.1.2', options), TypeError)
  }

  // valid ranges still expand the same way under both options
  assert.equal(semver.validRange('1.2.x', { loose: true }), '>=1.2.0 <1.3.0-0')
  assert.equal(semver.validRange('1.2.x', { includePrerelease: true }), '>=1.2.0-0 <1.3.0-0')
  assert.equal(semver.validRange('2.x', { includePrerelease: true }), '>=2.0.0-0 <3.0.0-0')
  assert.equal(semver.validRange('x', { includePrerelease: true }), '*')
  assert.equal(semver.validRange('x.x', { includePrerelease: true }), '*')
})

test('the comparator must not be expanded for invalid x-ranges', () => {
  // The raw input is left untouched: it is not rewritten into some other
  // comparator, so the parser rejects it.
  for (const comp of ['1.x.5', 'x.1.2', 'x.x.1', '1.x.0', '*.1.*']) {
    assert.throws(() => new Comparator(comp), TypeError, `new Comparator(${JSON.stringify(comp)}) should throw`)
    assert.throws(() => new Range(comp), TypeError, `new Range(${JSON.stringify(comp)}) should throw`)
  }

  // And the error comes from the untouched comparator, not from a
  // mangled expansion.
  assert.throws(
    () => new Range('1.x.5'),
    /Invalid comparator: 1\.x\.5/,
    'invalid x-range should be reported as-is'
  )
})

test('toComparators rejects invalid x-ranges and keeps valid ones', () => {
  assert.throws(() => semver.toComparators('1.x.5'), TypeError)
  assert.throws(() => semver.toComparators('x.1.2'), TypeError)
  assert.deepEqual(semver.toComparators('1.2.x'), [['>=1.2.0', '<1.3.0-0']])
  assert.deepEqual(semver.toComparators('2.x'), [['>=2.0.0', '<3.0.0-0']])
  assert.deepEqual(semver.toComparators('x'), [['']])
})

test('existing ranges and operators that touch xranges still work', () => {
  // star / any
  assert.equal(semver.validRange('*'), '*')
  assert.equal(semver.validRange('>=0.0.0'), '*')

  // gtlt forms of valid x-ranges
  assert.equal(semver.validRange('>=1.x'), '>=1.0.0')
  assert.equal(semver.validRange('>1.x'), '>=2.0.0')
  assert.equal(semver.validRange('<=1.2.x'), '<1.3.0-0')
  assert.equal(semver.validRange('<1.x'), '<1.0.0-0')
  assert.equal(semver.validRange('>1.2.x'), '>=1.3.0')

  // tilde, caret and hyphen ranges
  assert.equal(semver.validRange('~1.2.3'), '>=1.2.3 <1.3.0-0')
  assert.equal(semver.validRange('^1.2.3'), '>=1.2.3 <2.0.0-0')
  assert.equal(semver.validRange('1.2.3 - 2.3.4'), '>=1.2.3 <=2.3.4')

  // the smoke contract
  assert.equal(semver.valid('1.2.3'), '1.2.3')
  assert.equal(semver.inc('1.2.3', 'patch'), '1.2.4')
  assert.equal(semver.inc('1.2.3-alpha.0', 'prerelease', 'alpha'), '1.2.3-alpha.1')
  assert.equal(semver.satisfies('1.2.3', '^1.2.0'), true)
  assert.equal(semver.validRange('1.2.x'), '>=1.2.0 <1.3.0-0')
})
