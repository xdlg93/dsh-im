/**
 * Size limits that used to be hard-coded constants.
 *
 * They are plugin options now, so an operator can raise or lower them without a
 * code change. Every value is validated: a nonsense limit falls back to the
 * default instead of disabling the guard.
 */

/** Default cap for one inbound file pulled into memory, in bytes. */
export const DEFAULT_INBOUND_FILE_MAX_BYTES = 50 * 1024 * 1024;
/** Default cap for the release tarball the updater downloads, in bytes. */
export const DEFAULT_TARBALL_MAX_BYTES = 32 * 1024 * 1024;
const MIN_BYTES = 1024;
const MAX_BYTES = 1024 * 1024 * 1024;

/**
 * Normalize one byte limit.
 *
 * @param value - configured value, in bytes; anything else falls back.
 * @param fallback - default to use when the value is unusable.
 * @returns a whole number of bytes within [1 KiB, 1 GiB].
 */
export function normalizeByteLimit(value, fallback) {
  const number = typeof value === 'string' && /^\d+$/u.test(value.trim()) ? Number(value) : value;
  if (!Number.isSafeInteger(number) || number < MIN_BYTES || number > MAX_BYTES) return fallback;
  return number;
}

/** Resolve both limits from one plugin config object. */
export function resolveSizeLimits(config = {}) {
  return {
    inboundFileMaxBytes: normalizeByteLimit(config.inboundFileMaxBytes, DEFAULT_INBOUND_FILE_MAX_BYTES),
    tarballMaxBytes: normalizeByteLimit(config.tarballMaxBytes, DEFAULT_TARBALL_MAX_BYTES),
  };
}
