/**
 * @license
 * Copyright 2025 AionUi (aionui.com)
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ClaudeSubscriptionAccount } from '@/common/adapter/ipcBridge';

const list = vi.fn();
const update = vi.fn();
const codexList = vi.fn();
const codexUpdate = vi.fn();

vi.mock('@/common', () => ({
  ipcBridge: {
    claudeSubscriptions: {
      list: { invoke: () => list() },
      create: { invoke: vi.fn() },
      update: { invoke: (params: unknown) => update(params) },
      delete: { invoke: vi.fn() },
    },
    codexSubscriptions: {
      list: { invoke: () => codexList() },
      create: { invoke: vi.fn() },
      update: { invoke: (params: unknown) => codexUpdate(params) },
      delete: { invoke: vi.fn() },
    },
  },
}));

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

const { default: ClaudeSubscriptionAccounts } =
  await import('@/renderer/pages/settings/AgentSettings/ClaudeSubscriptionAccounts');

const account = (overrides: Partial<ClaudeSubscriptionAccount>): ClaudeSubscriptionAccount => ({
  id: 'acc-1',
  label: 'Work',
  profile_directory: 'C:/profiles/acc-1',
  signed_in: false,
  in_pool: false,
  enabled: true,
  blocked_until: null,
  created_at: 1,
  ...overrides,
});

/** The failover-pool switch is the second switch on an account card. */
const poolSwitch = () => screen.getAllByRole('switch')[1];

describe('ClaudeSubscriptionAccounts', () => {
  beforeEach(() => {
    list.mockReset();
    update.mockReset();
    update.mockResolvedValue(undefined);
    codexList.mockReset();
    codexUpdate.mockReset();
    codexUpdate.mockResolvedValue(undefined);
  });

  it('blocks adding a signed-out account to the pool and explains why', async () => {
    list.mockResolvedValue([account({ signed_in: false })]);
    render(<ClaudeSubscriptionAccounts />);

    expect(await screen.findByText('settings.claudeSubscriptions.notSignedIn')).toBeInTheDocument();
    expect(screen.getByText('settings.claudeSubscriptions.poolNeedsSignIn')).toBeInTheDocument();
    expect(poolSwitch()).toBeDisabled();
  });

  it('lets a signed-in account join the pool', async () => {
    list.mockResolvedValue([account({ signed_in: true })]);
    render(<ClaudeSubscriptionAccounts />);

    expect(await screen.findByText('settings.claudeSubscriptions.signedIn')).toBeInTheDocument();
    expect(screen.queryByText('settings.claudeSubscriptions.poolNeedsSignIn')).not.toBeInTheDocument();
    fireEvent.click(poolSwitch());
    await waitFor(() => expect(update).toHaveBeenCalledWith({ id: 'acc-1', in_pool: true }));
  });

  it('still lets a pooled account that signed out be removed from the pool', async () => {
    list.mockResolvedValue([account({ signed_in: false, in_pool: true })]);
    render(<ClaudeSubscriptionAccounts />);

    await screen.findByText('settings.claudeSubscriptions.notSignedIn');
    expect(poolSwitch()).not.toBeDisabled();
  });

  it('re-checks sign-in state when the window regains focus', async () => {
    list.mockResolvedValue([account({ signed_in: false })]);
    render(<ClaudeSubscriptionAccounts />);
    await screen.findByText('settings.claudeSubscriptions.notSignedIn');

    list.mockResolvedValue([account({ signed_in: true })]);
    window.dispatchEvent(new Event('focus'));
    expect(await screen.findByText('settings.claudeSubscriptions.signedIn')).toBeInTheDocument();
  });

  it('manages the Codex pool through the Codex API with Codex wording', async () => {
    codexList.mockResolvedValue([account({ id: 'cx-1', signed_in: true })]);
    render(<ClaudeSubscriptionAccounts provider='codex' />);

    expect(await screen.findByText('settings.codexSubscriptions.title')).toBeInTheDocument();
    expect(screen.getByText('settings.codexSubscriptions.loginCommand')).toBeInTheDocument();
    fireEvent.click(poolSwitch());
    await waitFor(() => expect(codexUpdate).toHaveBeenCalledWith({ id: 'cx-1', in_pool: true }));
    expect(list).not.toHaveBeenCalled();
    expect(update).not.toHaveBeenCalled();
  });
});
