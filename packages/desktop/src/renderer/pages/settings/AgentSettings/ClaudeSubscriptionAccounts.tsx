/**
 * @license
 * Copyright 2025 AionUi (aionui.com)
 * SPDX-License-Identifier: Apache-2.0
 */

import { ipcBridge } from '@/common';
import { Button, Card, Input, Message, Popconfirm, Space, Switch, Typography } from '@arco-design/web-react';
import React, { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { ClaudeSubscriptionAccount } from '@/common/adapter/ipcBridge';

type Props = {
  /** Which CLI's login pool to manage. */
  provider?: 'claude' | 'codex';
};

const ClaudeSubscriptionAccounts: React.FC<Props> = ({ provider = 'claude' }) => {
  const { t } = useTranslation();
  const api = provider === 'codex' ? ipcBridge.codexSubscriptions : ipcBridge.claudeSubscriptions;
  const text =
    provider === 'codex'
      ? {
          title: t('settings.codexSubscriptions.title'),
          description: t('settings.codexSubscriptions.description'),
          loginCommand: t('settings.codexSubscriptions.loginCommand'),
          loadFailed: t('settings.codexSubscriptions.loadFailed'),
          saveFailed: t('settings.codexSubscriptions.saveFailed'),
          deleteFailed: t('settings.codexSubscriptions.deleteFailed'),
        }
      : {
          title: t('settings.claudeSubscriptions.title'),
          description: t('settings.claudeSubscriptions.description'),
          loginCommand: t('settings.claudeSubscriptions.loginCommand'),
          loadFailed: t('settings.claudeSubscriptions.loadFailed'),
          saveFailed: t('settings.claudeSubscriptions.saveFailed'),
          deleteFailed: t('settings.claudeSubscriptions.deleteFailed'),
        };
  const [accounts, setAccounts] = useState<ClaudeSubscriptionAccount[]>([]);
  const [label, setLabel] = useState('');
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      setAccounts(await api.list.invoke());
    } catch {
      Message.error(text.loadFailed);
    } finally {
      setLoading(false);
    }
  }, [api, text.loadFailed]);

  useEffect(() => {
    void refresh();
    // Sign-in happens in a terminal, so re-check when the user comes back.
    const onFocus = (): void => {
      void refresh();
    };
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [refresh]);

  const createAccount = async () => {
    const nextLabel = label.trim();
    if (!nextLabel) return;
    try {
      await api.create.invoke({ label: nextLabel });
      setLabel('');
      await refresh();
    } catch {
      Message.error(text.saveFailed);
    }
  };

  const updateAccount = async (account: ClaudeSubscriptionAccount, patch: { enabled?: boolean; in_pool?: boolean }) => {
    try {
      await api.update.invoke({ id: account.id, ...patch });
      await refresh();
    } catch {
      Message.error(text.saveFailed);
    }
  };

  const deleteAccount = async (account: ClaudeSubscriptionAccount) => {
    try {
      await api.delete.invoke({ id: account.id });
      await refresh();
    } catch {
      Message.error(text.deleteFailed);
    }
  };

  return (
    <Card className='mt-4'>
      <Space direction='vertical' size='medium' className='w-full'>
        <div>
          <Typography.Title heading={6}>{text.title}</Typography.Title>
          <Typography.Paragraph>{text.description}</Typography.Paragraph>
        </div>
        <Space>
          <Input
            value={label}
            onChange={setLabel}
            onPressEnter={() => void createAccount()}
            placeholder={t('settings.claudeSubscriptions.accountName')}
            maxLength={64}
          />
          <Button type='primary' onClick={() => void createAccount()} loading={loading}>
            {t('settings.claudeSubscriptions.add')}
          </Button>
        </Space>
        {accounts.map((account) => (
          <Card key={account.id} size='small'>
            <Space direction='vertical' className='w-full'>
              <Space>
                <Typography.Text bold>{account.label}</Typography.Text>
                <Typography.Text type={account.signed_in ? 'success' : 'warning'}>
                  {account.signed_in
                    ? t('settings.claudeSubscriptions.signedIn')
                    : t('settings.claudeSubscriptions.notSignedIn')}
                </Typography.Text>
              </Space>
              <Typography.Text type='secondary'>{text.loginCommand}</Typography.Text>
              <Typography.Text code copyable>
                {account.profile_directory}
              </Typography.Text>
              <Space>
                <Switch checked={account.enabled} onChange={(enabled) => void updateAccount(account, { enabled })} />
                <Typography.Text>{t('settings.claudeSubscriptions.enabled')}</Typography.Text>
                <Switch
                  checked={account.in_pool}
                  disabled={!account.signed_in && !account.in_pool}
                  onChange={(in_pool) => void updateAccount(account, { in_pool })}
                />
                <Typography.Text>{t('settings.claudeSubscriptions.pool')}</Typography.Text>
                <Popconfirm
                  title={t('settings.claudeSubscriptions.deleteAccount', { name: account.label })}
                  onOk={() => deleteAccount(account)}
                >
                  <Button status='danger'>{t('settings.claudeSubscriptions.delete')}</Button>
                </Popconfirm>
              </Space>
              {!account.signed_in && !account.in_pool && (
                <Typography.Text type='secondary'>{t('settings.claudeSubscriptions.poolNeedsSignIn')}</Typography.Text>
              )}
            </Space>
          </Card>
        ))}
      </Space>
    </Card>
  );
};

export default ClaudeSubscriptionAccounts;
