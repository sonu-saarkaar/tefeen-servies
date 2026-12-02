/**
 * @format
 */

import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import App from '../App';

import { Animated } from 'react-native';

jest.spyOn(Animated, 'loop').mockReturnValue({
  start: jest.fn(),
  stop: jest.fn(),
  reset: jest.fn(),
} as any);

test('renders correctly', async () => {
  jest.useFakeTimers();
  let root: ReactTestRenderer.ReactTestRenderer | undefined;
  await ReactTestRenderer.act(async () => {
    root = ReactTestRenderer.create(<App />);
  });

  // Cleanup after test
  if (root) {
    await ReactTestRenderer.act(async () => {
      root?.unmount();
    });
  }
  jest.clearAllTimers();
  jest.useRealTimers();
});
