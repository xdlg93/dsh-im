/**
 * The DSH compatibility declaration.
 *
 * A later DSH release must not be blocked by the declaration alone: the range
 * spans every 0.2 / 0.3 / 0.4 release, prereleases included, and stops before
 * 0.5.0. DSH evaluates `engines.dsh` with `includePrerelease`, which is why a
 * prerelease such as 0.2.3-alpha.2 satisfies this range.
 */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import semver from 'semver';

const manifest = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));
const range = manifest.engines.dsh;
const accepts = (version) => semver.satisfies(version, range, { includePrerelease: true });

test('the range is one declaration that covers every 0.2 / 0.3 / 0.4 release', () => {
  assert.equal(range, '>=0.2.2-rc.5 <0.5.0');
  for (const version of [
    '0.2.2-rc.5', '0.2.2', '0.2.3-alpha.2', '0.2.9',
    '0.3.0-rc.1', '0.3.0', '0.3.7',
    '0.4.0-alpha.1', '0.4.9', '0.4.9-rc.1',
  ]) {
    assert.equal(accepts(version), true, version);
  }
});

test('the range stops at 0.5.0 and below the 0.2.2-rc.5 baseline', () => {
  for (const version of ['0.2.2-rc.4', '0.2.1', '0.1.9', '0.5.0', '0.6.0', '1.0.0']) {
    assert.equal(accepts(version), false, version);
  }
});

test('every release the manifest marks compatible is inside the range', () => {
  const compatibility = manifest.dsh.compatibility;
  assert.equal(compatibility.dshReleases[compatibility.dsh], 'compatible');
  for (const release of Object.keys(compatibility.dshReleases)) {
    assert.equal(accepts(release), true, release);
  }
});
