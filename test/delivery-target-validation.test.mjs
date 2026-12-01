/**
 * Saving a delivery target must reject an account this bot never talked to.
 *
 * QQ and WeChat openids are per-account: an id copied from another bot has no
 * conversation to send into, and the platform answers with an opaque rejection.
 */
import assert from 'node:assert/strict';
import test from 'node:test';

import { createDeliveryAdapter } from '../plugin-src/host/delivery-adapter.mjs';

function adapterWith(sessions) {
  return createDeliveryAdapter({
    channel: 'qq',
    workspaces: {
      listDeliveryTargets: () => [],
      deliveryTargetFor: () => null,
      listSessionSyncTargets: () => [],
      setDeliveryTargetSessionSync: async () => {},
    },
    coreController: { sendProactiveText: async () => ({ sent: true }) },
    stateFor: async () => ({ snapshot: () => ({ sessions }) }),
  });
}

test('a target whose openid this bot has talked to is accepted', async () => {
  const adapter = adapterWith({ 'c2c:OWNER-OPENID': 'session-1' });
  await adapter.validateTargetRoute('qq_bot', {
    targetId: 'server-alert', name: '服务器监控通知', kind: 'user', route: { userOpenId: 'OWNER-OPENID' },
  });
});

test('an openid copied from another bot is refused with a named code', async () => {
  const adapter = adapterWith({ 'c2c:OWNER-OPENID': 'session-1' });
  await assert.rejects(adapter.validateTargetRoute('qq_bot', {
    targetId: 'vps-notify', name: 'VPS开通通知', kind: 'user', route: { userOpenId: 'OTHER-BOTS-OPENID' },
  }), { code: 'target-unreachable' });
});

test('an unreadable bot state does not block saving', async () => {
  const adapter = createDeliveryAdapter({
    channel: 'qq',
    workspaces: {
      listDeliveryTargets: () => [],
      deliveryTargetFor: () => null,
      listSessionSyncTargets: () => [],
      setDeliveryTargetSessionSync: async () => {},
    },
    coreController: { sendProactiveText: async () => ({ sent: true }) },
    stateFor: async () => { throw new Error('state unavailable'); },
  });
  await adapter.validateTargetRoute('qq_bot', {
    targetId: 'x', name: 'x', kind: 'user', route: { userOpenId: 'ANY' },
  });
});
