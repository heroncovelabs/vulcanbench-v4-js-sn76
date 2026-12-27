'use strict'
const { test } = require('node:test')
const assert = require('node:assert/strict')

const SemVer = require('./classes/semver')
const semver = require('./index.js')

const inc = (version, release, identifier, identifierBase) =>
  new SemVer(version).inc(release, identifier, identifierBase).version

test('dotted identifier increments the numeric segment that follows the matched prefix', () => {
  // Acceptance examples from the bug report
  assert.equal(inc('3.0.0-alpha.beta.5.4', 'prerelease', 'alpha.beta'), '3.0.0-alpha.beta.5.5')
  assert.equal(inc('3.0.0-alpha.beta.5.4', 'prerelease', 'alpha.beta.5'), '3.0.0-alpha.beta.5.5')
  assert.equal(inc('1.2.3-alpha.10.beta.2', 'prerelease', 'alpha.10.beta'), '1.2.3-alpha.10.beta.3')
})

test('dotted identifier keeps the trailing prerelease components after the bumped number', () => {
  // Only the numeric segment directly after the prefix is bumped
  assert.equal(inc('3.0.0-alpha.beta.5.4', 'prerelease', 'alpha.beta'), '3.0.0-alpha.beta.5.5')
  assert.equal(inc('1.2.3-alpha.beta.5.4', 'prerelease', 'alpha.beta.5'), '1.2.3-alpha.beta.5.5')
  // Only the first numeric segment after the prefix is bumped; the rest stay as-is
  assert.equal(inc('1.2.3-alpha.beta.7.9', 'prerelease', 'alpha.beta'), '1.2.3-alpha.beta.7.10')
})

test('dotted identifier appends .0 when the segment after the prefix is not numeric', () => {
  assert.equal(inc('1.2.3-alpha.beta', 'prerelease', 'alpha.beta'), '1.2.3-alpha.beta.0')
  assert.equal(inc('1.2.3-alpha.beta.gamma', 'prerelease', 'alpha.beta'), '1.2.3-alpha.beta.0')
  assert.equal(inc('1.2.3-alpha.beta', 'prerelease', 'alpha.beta.5'), '1.2.3-alpha.beta.5.0')
  assert.equal(inc('1.2.3-alpha', 'prerelease', 'alpha.beta'), '1.2.3-alpha.beta.0')
  assert.equal(inc('1.2.3-beta', 'prerelease', 'alpha.beta'), '1.2.3-alpha.beta.0')
  assert.equal(inc('1.2.3', 'prerelease', 'alpha.beta'), '1.2.4-alpha.beta.0')
})

test('dotted identifier that does not match the current prerelease prefix resets it', () => {
  assert.equal(inc('1.2.3-alpha.9.beta', 'prerelease', 'alpha.beta'), '1.2.3-alpha.beta.0')
  assert.equal(inc('1.2.3-beta.1', 'prerelease', 'alpha.beta'), '1.2.3-alpha.beta.0')
  assert.equal(inc('1.2.3-alpha.beta.5.4', 'prerelease', 'alpha.beta.6'), '1.2.3-alpha.beta.6.0')
  assert.equal(inc('1.2.3-alpha.beta', 'prerelease', 'alpha.gamma'), '1.2.3-alpha.gamma.0')
})

test('dotted identifier requires the whole identifier to match the prefix', () => {
  assert.equal(inc('1.2.3-alpha.beta.5.4', 'prerelease', 'alpha.beta.5.4'), '1.2.3-alpha.beta.5.4.0')
  assert.equal(inc('1.2.3-alpha.beta.5.4', 'prerelease', 'beta'), '1.2.3-beta.0')
  assert.equal(inc('1.2.3-alpha.beta.5.4', 'prerelease', 'beta.5'), '1.2.3-beta.5.0')
  assert.equal(inc('1.2.3-alpha.beta.5.4', 'prerelease', 'beta.5.4'), '1.2.3-beta.5.4.0')
})

test('dotted identifier with numeric components matches numerically', () => {
  assert.equal(inc('1.2.3-alpha.10.beta.2', 'prerelease', 'alpha.10.beta'), '1.2.3-alpha.10.beta.3')
  // The segment right after the prefix ('beta') is not numeric, so .0 is appended
  assert.equal(inc('1.2.3-alpha.10.beta.2', 'prerelease', 'alpha.10'), '1.2.3-alpha.10.0')
  assert.equal(inc('1.2.3-alpha.10.beta.2', 'prerelease', 'alpha.10.beta.2'), '1.2.3-alpha.10.beta.2.0')
  assert.equal(inc('1.2.3-alpha.10.beta', 'prerelease', 'alpha.10.beta'), '1.2.3-alpha.10.beta.0')
  assert.equal(inc('1.2.3-0.alpha.2', 'prerelease', '0.alpha'), '1.2.3-0.alpha.3')
})

test('prerelease increment with no identifier is unchanged', () => {
  assert.equal(inc('1.2.3-alpha.9.beta', 'prerelease'), '1.2.3-alpha.10.beta')
  assert.equal(inc('3.0.0-alpha.beta.5.4', 'prerelease'), '3.0.0-alpha.beta.5.5')
  assert.equal(inc('1.2.3-alpha.beta', 'prerelease'), '1.2.3-alpha.beta.0')
  assert.equal(inc('1.2.3', 'prerelease'), '1.2.4-0')
})

test('plain single-token identifier behaves exactly as before', () => {
  // Existing numeric segment after the identifier is bumped
  assert.equal(inc('1.2.3-alpha.9.beta', 'prerelease', 'alpha'), '1.2.3-alpha.10.beta')
  assert.equal(inc('1.2.3-beta.1', 'prerelease', 'beta'), '1.2.3-beta.2')
  assert.equal(inc('1.2.3-alpha.1', 'prerelease', 'alpha', '1'), '1.2.3-alpha.2')
  // Non-numeric or missing segment after the identifier is reset to base
  assert.equal(inc('1.2.3-alpha', 'prerelease', 'alpha'), '1.2.3-alpha.0')
  assert.equal(inc('1.2.3-alpha.beta', 'prerelease', 'alpha'), '1.2.3-alpha.0')
  // Non-matching identifier resets the prerelease
  assert.equal(inc('1.2.3-beta', 'prerelease', 'alpha'), '1.2.3-alpha.0')
  assert.equal(inc('1.2.3', 'prerelease', 'beta'), '1.2.4-beta.0')
  assert.equal(inc('1.2.3', 'prerelease', 'beta', '1'), '1.2.4-beta.1')
})

test('dotted identifier base handling', () => {
  // identifierBase '1' only applies when the prerelease is reset
  assert.equal(inc('1.2.3', 'prerelease', 'alpha.beta', '1'), '1.2.4-alpha.beta.1')
  assert.equal(inc('1.2.3-beta', 'prerelease', 'alpha.beta', '1'), '1.2.3-alpha.beta.1')
  assert.equal(inc('1.2.3-alpha.beta', 'prerelease', 'alpha.beta', '1'), '1.2.3-alpha.beta.1')
  assert.equal(inc('1.2.3-alpha.beta.5.4', 'prerelease', 'alpha.beta', '1'), '1.2.3-alpha.beta.5.5')
  // identifierBase 0 behaves like the default
  assert.equal(inc('1.2.3-alpha.beta.5.4', 'prerelease', 'alpha.beta', 0), '1.2.3-alpha.beta.5.5')
  assert.equal(inc('1.2.3', 'prerelease', 'alpha.beta', 0), '1.2.4-alpha.beta.0')
  // identifierBase false
  assert.equal(inc('1.2.3', 'prerelease', 'alpha.beta', false), '1.2.4-alpha.beta')
  assert.equal(inc('1.2.3-alpha', 'prerelease', 'alpha.beta', false), '1.2.3-alpha.beta')
  assert.equal(inc('1.2.3-alpha.beta.5.4', 'prerelease', 'alpha.beta', false), '1.2.3-alpha.beta.5.5')
  assert.equal(inc('1.2.3-alpha.beta.0', 'prerelease', 'alpha.beta', false), '1.2.3-alpha.beta.1')
  assert.equal(inc('1.2.3-alpha.0', 'prerelease', 'alpha', false), '1.2.3-alpha.1')
  assert.equal(inc('1.2.3-alpha.beta.5', 'prerelease', 'alpha.beta', false), '1.2.3-alpha.beta.6')
})

test('identifierBase false throws when the identifier already exists verbatim', () => {
  assert.throws(
    () => inc('1.2.3-alpha', 'prerelease', 'alpha', false),
    { message: 'invalid increment argument: identifier already exists' }
  )
  assert.throws(
    () => inc('1.2.3-alpha.beta', 'prerelease', 'alpha.beta', false),
    { message: 'invalid increment argument: identifier already exists' }
  )
  // The version has a numeric segment after the prefix, so it is incremented
  // instead of triggering the "already exists" error
  assert.equal(inc('1.2.3-alpha.beta.5', 'prerelease', 'alpha.beta.5', false), '1.2.3-alpha.beta.5')
  assert.equal(inc('1.2.3-alpha.beta.5', 'prerelease', 'alpha.beta', false), '1.2.3-alpha.beta.6')
  // A dotted identifier that exactly matches the whole prerelease with no
  // numeric segment behaves like the single-token "identifier already exists"
  assert.throws(
    () => inc('1.2.3-alpha.beta', 'prerelease', 'alpha.beta', false),
    { message: 'invalid increment argument: identifier already exists' }
  )
})

test('identifier is empty when identifierBase is false', () => {
  assert.throws(
    () => inc('1.2.3', 'prerelease', undefined, false),
    { message: 'invalid increment argument: identifier is empty' }
  )
  assert.throws(
    () => inc('1.2.3-alpha.beta.5.4', 'prerelease', '', false),
    { message: 'invalid increment argument: identifier is empty' }
  )
  // Empty string identifier behaves like no identifier
  assert.equal(inc('1.2.3-alpha.beta.5.4', 'prerelease', ''), '1.2.3-alpha.beta.5.5')
})

test('invalid dotted identifiers are rejected', () => {
  for (const bad of ['alpha.', '.alpha', 'alpha..beta', 'alpha.01', '01.alpha', 'alpha.beta..0']) {
    assert.throws(
      () => inc('1.2.3-alpha.beta', 'prerelease', bad),
      { message: `invalid identifier: ${bad}` },
      `expected "${bad}" to be rejected`
    )
  }
})

test('prerelease-type increments reset and then apply the dotted identifier', () => {
  assert.equal(inc('1.2.3', 'prepatch', 'alpha.beta'), '1.2.4-alpha.beta.0')
  assert.equal(inc('1.2.3-alpha.beta.5.4', 'prepatch', 'alpha.beta'), '1.2.4-alpha.beta.0')
  assert.equal(inc('1.2.3', 'preminor', 'alpha.beta'), '1.3.0-alpha.beta.0')
  assert.equal(inc('1.2.3-beta.1', 'preminor', 'alpha.beta'), '1.3.0-alpha.beta.0')
  assert.equal(inc('1.2.3', 'premajor', 'alpha.beta'), '2.0.0-alpha.beta.0')
  assert.equal(inc('1.2.3-alpha.1', 'premajor', 'alpha.beta'), '2.0.0-alpha.beta.0')
  assert.equal(inc('1.2.3', 'prerelease', 'alpha.beta'), '1.2.4-alpha.beta.0')
  // The low-level 'pre' increment matches the same prefix rules
  assert.equal(inc('1.2.3-alpha.beta.5.4', 'pre', 'alpha.beta'), '1.2.3-alpha.beta.5.5')
  assert.equal(inc('1.2.3-alpha.beta', 'pre', 'alpha.beta'), '1.2.3-alpha.beta.0')
})

test('non-prerelease increments are unaffected', () => {
  assert.equal(inc('1.2.3-alpha.beta.5.4', 'patch'), '1.2.3')
  assert.equal(inc('1.2.3-alpha.beta.5.4', 'minor'), '1.3.0')
  assert.equal(inc('1.2.3-alpha.beta.5.4', 'major'), '2.0.0')
  assert.equal(inc('1.2.3-alpha.beta.5.4', 'release'), '1.2.3')
  assert.equal(inc('1.2.3', 'patch'), '1.2.4')
})

test('incremented versions remain valid semver and compare as expected', () => {
  const next = inc('3.0.0-alpha.beta.5.4', 'prerelease', 'alpha.beta')
  assert.equal(semver.valid(next), next)
  assert.equal(new SemVer(next).prerelease.join('.'), 'alpha.beta.5.5')
  assert.equal(semver.gt(next, '3.0.0-alpha.beta.5.4'), true)
  assert.equal(semver.lt(next, '3.0.0-alpha.beta.5.4'), false)
  assert.equal(semver.compare(next, '3.0.0-alpha.beta.5.5'), 0)

  const reset = inc('1.2.3-alpha.9.beta', 'prerelease', 'alpha.beta')
  assert.equal(semver.valid(reset), reset)
  assert.equal(semver.gt(reset, '1.2.3-alpha.9.beta'), true)
})

test('build metadata is preserved through dotted prerelease increments', () => {
  assert.equal(inc('1.2.3-alpha.beta.5.4+build.1', 'prerelease', 'alpha.beta'), '1.2.3-alpha.beta.5.5')
  const sv = new SemVer('1.2.3-alpha.beta.5.4+build.1').inc('prerelease', 'alpha.beta')
  assert.equal(sv.raw, '1.2.3-alpha.beta.5.5+build.1')
  assert.deepEqual(sv.build, ['build', '1'])
})

test('dotted identifier increments mutate the instance and return it', () => {
  const sv = new SemVer('3.0.0-alpha.beta.5.4')
  const returned = sv.inc('prerelease', 'alpha.beta')
  assert.equal(returned, sv)
  assert.equal(sv.version, '3.0.0-alpha.beta.5.5')
  assert.equal(sv.raw, '3.0.0-alpha.beta.5.5')
  assert.deepEqual(sv.prerelease, ['alpha', 'beta', 5, 5])
})

test('module-level semver.inc passes dotted identifiers through', () => {
  assert.equal(semver.inc('3.0.0-alpha.beta.5.4', 'prerelease', 'alpha.beta'), '3.0.0-alpha.beta.5.5')
  assert.equal(semver.inc('3.0.0-alpha.beta.5.4', 'prerelease', 'alpha.beta.5'), '3.0.0-alpha.beta.5.5')
  assert.equal(semver.inc('1.2.3-alpha.10.beta.2', 'prerelease', 'alpha.10.beta'), '1.2.3-alpha.10.beta.3')
  assert.equal(semver.inc('1.2.3-alpha.9.beta', 'prerelease'), '1.2.3-alpha.10.beta')
  assert.equal(semver.inc('1.2.3', 'prerelease', 'alpha.beta', false), '1.2.4-alpha.beta')
  assert.equal(semver.inc('not a version', 'prerelease', 'alpha.beta'), null)
})

test('loose option accepts dotted identifiers', () => {
  const sv = new SemVer('=1.2.3-alpha.beta.5.4', { loose: true }).inc('prerelease', 'alpha.beta')
  assert.equal(sv.version, '1.2.3-alpha.beta.5.5')
  const loose = require('./functions/inc')
  assert.equal(loose('v1.2.3-alpha.beta.5.4', 'prerelease', { loose: true }, 'alpha.beta'), '1.2.3-alpha.beta.5.5')
  assert.equal(loose('1.2.3-alpha.beta', 'prerelease', { loose: true }, 'alpha.beta'), '1.2.3-alpha.beta.0')
  assert.equal(loose('1.2.3-alpha.beta', 'prerelease', { loose: true }, 'alpha.beta', false), null)
})
