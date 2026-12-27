'use strict'

const { test } = require('node:test')
const assert = require('node:assert/strict')
const semver = require('./index.js')
const Range = require('./classes/range.js')

const ipr = { includePrerelease: true }

test('partial tilde ranges gain the -0 lower bound under includePrerelease', () => {
  assert.equal(new Range('~1.2', ipr).range, '>=1.2.0-0 <1.3.0-0')
  assert.equal(new Range('~1', ipr).range, '>=1.0.0-0 <2.0.0-0')
  assert.equal(new Range('~0.2', ipr).range, '>=0.2.0-0 <0.3.0-0')
  assert.equal(new Range('~0', ipr).range, '<1.0.0-0')
  assert.equal(new Range('~1.2.x', ipr).range, '>=1.2.0-0 <1.3.0-0')
  assert.equal(new Range('~1.x', ipr).range, '>=1.0.0-0 <2.0.0-0')
  assert.equal(new Range('~>1.2', ipr).range, '>=1.2.0-0 <1.3.0-0')
})

test('partial tilde ranges match prereleases of the lower bound under includePrerelease', () => {
  assert.equal(semver.satisfies('1.2.0-alpha', '~1.2', ipr), true)
  assert.equal(semver.satisfies('1.0.0-alpha', '~1', ipr), true)
  assert.equal(semver.satisfies('0.2.0-0', '~0.2', ipr), true)
  assert.equal(semver.satisfies('1.2.0-alpha', '~1', ipr), true)
  assert.equal(semver.satisfies('1.3.0-alpha', '~1.2', ipr), false)
  assert.equal(semver.satisfies('1.3.0', '~1.2', ipr), false)
  assert.equal(semver.satisfies('2.0.0-alpha', '~1', ipr), false)
  assert.equal(semver.satisfies('1.2.3', '~1.2', ipr), true)
})

test('partial tilde matches the equivalent x-range under includePrerelease', () => {
  assert.equal(new Range('~1.2', ipr).range, new Range('1.2.x', ipr).range)
  assert.equal(new Range('~1', ipr).range, new Range('1.x', ipr).range)
  assert.equal(new Range('~0.2', ipr).range, new Range('0.2.x', ipr).range)
  assert.equal(semver.satisfies('1.2.0-alpha', '~1.2', ipr),
    semver.satisfies('1.2.0-alpha', '1.2.x', ipr))
})

test('tilde ranges without includePrerelease are unchanged', () => {
  assert.equal(new Range('~1.2').range, '>=1.2.0 <1.3.0-0')
  assert.equal(new Range('~1').range, '>=1.0.0 <2.0.0-0')
  assert.equal(semver.satisfies('1.2.0-alpha', '~1.2'), false)
  assert.equal(semver.satisfies('1.2.0', '~1.2'), true)
})

test('tilde ranges with a full version are unaffected by includePrerelease', () => {
  assert.equal(new Range('~1.2.3', ipr).range, '>=1.2.3 <1.3.0-0')
  assert.equal(new Range('~1.2.3-alpha.1', ipr).range, '>=1.2.3-alpha.1 <1.3.0-0')
  assert.equal(semver.satisfies('1.2.3-alpha', '~1.2.3', ipr), false)
  assert.equal(semver.satisfies('1.2.4-alpha', '~1.2.3', ipr), true)
  assert.equal(semver.satisfies('1.2.3', '~1.2.3', ipr), true)
})

test('caret and x-range forms remain unchanged', () => {
  assert.equal(new Range('^1.2', ipr).range, '>=1.2.0-0 <2.0.0-0')
  assert.equal(new Range('1.2.x', ipr).range, '>=1.2.0-0 <1.3.0-0')
  assert.equal(new Range('^1.2').range, '>=1.2.0 <2.0.0-0')
})

test('tilde with star partial forms under includePrerelease', () => {
  assert.equal(new Range('~1.*', ipr).range, '>=1.0.0-0 <2.0.0-0')
  assert.equal(new Range('~ 1.2', ipr).range, '>=1.2.0-0 <1.3.0-0')
  assert.equal(semver.validRange('~1.2', ipr), '>=1.2.0-0 <1.3.0-0')
})
