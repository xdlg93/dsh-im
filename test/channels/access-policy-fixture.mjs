export { COMMAND_PERMISSION_DENIED_MESSAGE } from '../../src/channels/shared/inbound-access.mjs';
import { accessPolicyProvider } from '../../plugin-src/host/channels/shared/access-policy-production.mjs';

function scope(users = []) {
  return {
    mode: 'allowlist',
    open: {
      defaultCanExecuteCommands: false,
      commandPermissionOverrides: [],
    },
    allowlist: {
      users: users.map(({ id, canExecuteCommands = false }) => ({
        id,
        canExecuteCommands,
      })),
    },
  };
}

export function directAccessPolicy({
  users = [],
  privilegedIds = [],
} = {}) {
  const privileged = new Set(privilegedIds);
  const settings = {
    direct: scope(users),
    group: scope(),
  };
  return {
    getSettings: () => settings,
    // These fixtures exercise messaging behaviour, so they model a bot whose
    // operator enabled guest chat; the deny path is covered by its own tests.
    allowsGuestChat: () => true,
    hasGuestPreset: () => true,
    isPrivileged: (senderIds) => (
      (Array.isArray(senderIds) ? senderIds : [senderIds])
        .some((senderId) => privileged.has(senderId))
    ),
  };
}

// Exercise the actual Host owner extraction in channel bridge tests, instead
// of assuming that production supplies the fixture's privileged sender set.
export function configuredAccessPolicy({ channel, config, users = [] }) {
  const settings = { direct: scope(users), group: scope() };
  return accessPolicyProvider({ accessPolicyFor: () => settings }, 'configured_bot', {
    // These tests exercise messaging behaviour, so they model a bot whose
    // operator enabled guest chat and whose tool-less preset is registered.
    channel,
    config: { ...config, allowGuestChat: true, guestAgentPreset: 'dsh-im-guest' },
  });
}
