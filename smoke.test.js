"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");

for (const task of [
  "oss-semver-inc-dotted-prerelease",
  "oss-semver-tilde-prerelease-bound",
  "oss-semver-xrange-order",
]) {
  test(`baseline smoke for ${task}`, () => {
    const semver = require(`./tasks/${task}/index.js`);
    assert.equal(semver.valid("1.2.3"), "1.2.3");
    assert.equal(semver.inc("1.2.3", "patch"), "1.2.4");
    assert.equal(semver.inc("1.2.3-alpha.0", "prerelease", "alpha"), "1.2.3-alpha.1");
    assert.equal(semver.satisfies("1.2.3", "^1.2.0"), true);
    assert.equal(semver.validRange("1.2.x"), ">=1.2.0 <1.3.0-0");
  });
}
