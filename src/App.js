import React from 'react';
import { StatusBar } from 'react-native';
import { AuthProvider } from './store';
import { AppNavigator } from './navigation';

const App = () => {
  return (
    <AuthProvider>
      <StatusBar barStyle="light-content" backgroundColor="#0F172A" />
      <AppNavigator />
    </AuthProvider>
  );
};

export default App;
