/**
 * @license
 * Copyright 2025 AionUi (aionui.com)
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import AgentModalContent from '@/renderer/components/settings/SettingsModal/contents/AgentModalContent';
import SettingsPageWrapper from '../components/SettingsPageWrapper';
import ClaudeSubscriptionAccounts from './ClaudeSubscriptionAccounts';

const AgentSettings: React.FC = () => {
  return (
    <SettingsPageWrapper>
      <AgentModalContent />
      <ClaudeSubscriptionAccounts />
      <ClaudeSubscriptionAccounts provider='codex' />
    </SettingsPageWrapper>
  );
};

export default AgentSettings;
