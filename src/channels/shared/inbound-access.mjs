import { evaluateAccessPolicy } from './access-policy.mjs';
import { isSharedLocalCommand } from './command-permission.mjs';

export const COMMAND_PERMISSION_DENIED_MESSAGE = '你可以发送普通消息，但没有执行命令的权限。请联系管理员在 DSH 设置 → IM机器人 → 对应机器人 → 访问设置中，为你开启当前私聊或群聊场景的命令权限后重试。';
/**
 * Shown to an allowlisted sender when guest chat is off.
 *
 * A plain message still starts an Agent turn, and tools such as `read` or
 * `web_fetch` run without an approval, so "allowed to chat" would hand a guest
 * the Host's files. Only the owner chats unless the bot opts in.
 */
export const GUEST_CHAT_DENIED_MESSAGE = '机器人默认只允许所有者对话：普通消息会驱动 Agent 调用读取类工具，无法按发送者隔离。请让所有者在「访问设置」里为该场景开启访客对话，或改用命令。';
/**
 * Shown when guest chat is enabled but the tool-less preset is unavailable.
 *
 * Without that preset a guest turn would run with the bot's full tool set, so the
 * refusal is the safe answer rather than a silent fallback.
 */
export const GUEST_PRESET_UNAVAILABLE_MESSAGE = '访客对话已开启，但"无工具"的 Agent Preset 不可用（Host 未提供 agentPresets，或注册失败），为避免访客获得宿主工具权限，本次消息未处理。请查看 Host 日志后重试。';

const POLICY_NOT_CONFIGURED = Object.freeze({ allowed: true, reason: 'policy-not-configured' });
const PRIVILEGED_SENDER = Object.freeze({ allowed: true, reason: 'privileged-sender' });

/**
 * Read one committed policy snapshot and decide a single inbound event.
 * A missing provider is kept backward-compatible for direct bridge fixtures;
 * production always injects a provider, whose missing/damaged value fails closed.
 */
export function evaluateInboundAccess(accessPolicy, {
  conversationType,
  senderIds,
  text = '',
  hasImages = false,
  hasFiles = false,
  isCommand = isSharedLocalCommand(text, { hasImages, hasFiles }),
} = {}) {
  if (!accessPolicy) return POLICY_NOT_CONFIGURED;
  try {
    if (typeof accessPolicy.isPrivileged === 'function'
      && accessPolicy.isPrivileged(senderIds, conversationType) === true) {
      return PRIVILEGED_SENDER;
    }
  } catch {
    // A broken privilege lookup must not bypass the persisted policy.
  }
  let policy = null;
  try {
    policy = accessPolicy.getSettings();
  } catch {
    // Provider failures are equivalent to an unavailable persisted policy.
  }
  const decision = evaluateAccessPolicy(policy, {
    conversationType,
    senderIds,
    isCommand,
    ...(typeof accessPolicy.equals === 'function' ? { equals: accessPolicy.equals } : {}),
  });
  if (decision.allowed === true && isCommand !== true) {
    // A chat message starts a turn whose tools are not sandboxed per sender.
    if (!guestChatAllowed(accessPolicy)) return { allowed: false, reason: 'guest-chat-disabled' };
    // Guest chat is on, so the turn must run under the tool-less preset; without
    // it the guest would inherit the bot's tools.
    if (!guestPresetAvailable(accessPolicy)) return { allowed: false, reason: 'guest-preset-unavailable' };
  }
  return decision;
}

/** Whether a tool-less preset is registered for guest sessions. */
function guestPresetAvailable(accessPolicy) {
  if (typeof accessPolicy?.hasGuestPreset !== 'function') return false;
  try {
    return accessPolicy.hasGuestPreset() === true;
  } catch {
    return false;
  }
}

/** Whether the bot lets an allowlisted (non-owner) sender start a chat turn. */
function guestChatAllowed(accessPolicy) {
  if (typeof accessPolicy?.allowsGuestChat !== 'function') return false;
  try {
    return accessPolicy.allowsGuestChat() === true;
  } catch {
    return false;
  }
}
