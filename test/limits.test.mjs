import assert from 'node:assert/strict';
import test from 'node:test';

import {
  DEFAULT_INBOUND_FILE_MAX_BYTES,
  DEFAULT_TARBALL_MAX_BYTES,
  normalizeByteLimit,
  resolveSizeLimits,
} from '../src/channels/shared/limits.mjs';

test('the shipped limits match the documented defaults', () => {
  assert.equal(DEFAULT_INBOUND_FILE_MAX_BYTES, 50 * 1024 * 1024);
  assert.equal(DEFAULT_TARBALL_MAX_BYTES, 32 * 1024 * 1024);
  assert.deepEqual(resolveSizeLimits({}), {
    inboundFileMaxBytes: DEFAULT_INBOUND_FILE_MAX_BYTES,
    tarballMaxBytes: DEFAULT_TARBALL_MAX_BYTES,
  });
});

test('a configured limit is used and a nonsense one falls back', () => {
  assert.deepEqual(resolveSizeLimits({ inboundFileMaxBytes: 1024 * 1024, tarballMaxBytes: '2048' }), {
    inboundFileMaxBytes: 1024 * 1024,
    tarballMaxBytes: 2048,
  });
  for (const bad of [0, -1, 1.5, 'lots', null, {}, 2 ** 40]) {
    assert.equal(normalizeByteLimit(bad, DEFAULT_INBOUND_FILE_MAX_BYTES), DEFAULT_INBOUND_FILE_MAX_BYTES, String(bad));
  }
});
