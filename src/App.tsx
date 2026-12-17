import React from 'react';
import { OperationsProvider } from './context/OperationsContext';
import { AppShell } from './components/layout/AppShell';

export const App: React.FC = () => {
  return (
    <OperationsProvider>
      <AppShell />
    </OperationsProvider>
  );
};

export default App;
