/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React from 'react';
import { AccessibilityProvider } from './context/AccessibilityContext';
import { AuthProvider } from './context/AuthContext';
import { RootNavigator } from './navigation/RootNavigator';

export default function App() {
  return (
    <AccessibilityProvider>
      <AuthProvider>
        <RootNavigator />
      </AuthProvider>
    </AccessibilityProvider>
  );
}
