import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { TextInput, TouchableOpacity } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import App from '../App';

jest.mock('react-native-linear-gradient', () => {
  const ReactLocal = require('react');
  const { View } = require('react-native');
  return ({ children, ...props }: { children?: React.ReactNode }) =>
    ReactLocal.createElement(View, props, children);
});

jest.mock('react-native-animatable', () => {
  const ReactLocal = require('react');
  const { View } = require('react-native');
  return {
    View: ({ children, ...props }: { children?: React.ReactNode }) =>
      ReactLocal.createElement(View, props, children),
  };
});

jest.mock('react-native-maps', () => {
  const ReactLocal = require('react');
  const { View } = require('react-native');
  const MockMapView = ReactLocal.forwardRef(
    ({ children, ...props }: { children?: React.ReactNode }, _ref: unknown) =>
      ReactLocal.createElement(View, props, children),
  );
  const MockMarker = (props: Record<string, unknown>) =>
    ReactLocal.createElement(View, props);
  return {
    __esModule: true,
    default: MockMapView,
    Marker: MockMarker,
  };
});

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
  multiRemove: jest.fn(),
}));

jest.mock('../hooks/useLocationTracking', () => ({
  useLocationTracking: () => ({
    currentPosition: null,
    followUserLocation: true,
    setFollowUserLocation: jest.fn(),
    mapRef: { current: null },
    moveMapTo: jest.fn(),
  }),
}));

beforeEach(() => {
  jest.clearAllMocks();
  (AsyncStorage.getItem as jest.Mock).mockResolvedValue(null);
  (AsyncStorage.setItem as jest.Mock).mockResolvedValue(undefined);
});

async function renderApp() {
  let renderer!: ReactTestRenderer.ReactTestRenderer;
  await act(async () => {
    renderer = ReactTestRenderer.create(<App />);
  });
  return renderer;
}

test('saves recent search on submit and chip selection, not while typing', async () => {
  const renderer = await renderApp();
  const input = renderer.root.findByType(TextInput);

  expect(input.props.returnKeyType).toBe('search');

  await act(async () => {
    input.props.onChangeText('시부');
  });

  expect(AsyncStorage.setItem).toHaveBeenCalledWith('SEARCH_KEYWORD', '시부');
  expect(AsyncStorage.setItem).not.toHaveBeenCalledWith(
    'RECENT_SEARCHES',
    expect.anything(),
  );

  await act(async () => {
    input.props.onChangeText('  시부야  ');
  });
  await act(async () => {
    input.props.onSubmitEditing({ nativeEvent: { text: '  시부야  ' } });
  });

  expect(AsyncStorage.setItem).toHaveBeenCalledWith(
    'RECENT_SEARCHES',
    JSON.stringify(['시부야']),
  );

  await act(async () => {
    input.props.onChangeText('하라주쿠');
  });
  await act(async () => {
    input.props.onSubmitEditing({ nativeEvent: { text: '하라주쿠' } });
  });

  expect(AsyncStorage.setItem).toHaveBeenLastCalledWith(
    'RECENT_SEARCHES',
    JSON.stringify(['하라주쿠', '시부야']),
  );

  const chipButton = renderer.root.find(
    node =>
      node.type === TouchableOpacity &&
      node.props.accessibilityLabel === '시부야 검색',
  );
  await act(async () => {
    chipButton.props.onPress();
  });

  expect(renderer.root.findByType(TextInput).props.value).toBe('시부야');
  expect(AsyncStorage.setItem).toHaveBeenCalledWith('SEARCH_KEYWORD', '시부야');
  expect(AsyncStorage.setItem).toHaveBeenLastCalledWith(
    'RECENT_SEARCHES',
    JSON.stringify(['시부야', '하라주쿠']),
  );

  await act(async () => {
    renderer.unmount();
  });
});

test('recent search chip avoids nested TouchableOpacity and deletes without selecting', async () => {
  (AsyncStorage.getItem as jest.Mock).mockImplementation(async (key: string) =>
    key === 'RECENT_SEARCHES' ? JSON.stringify(['시부야', '하라주쿠']) : null,
  );

  const renderer = await renderApp();

  const keywordButton = renderer.root.find(
    node =>
      node.type === TouchableOpacity &&
      node.props.accessibilityLabel === '시부야 검색',
  );
  const deleteButton = renderer.root.find(
    node =>
      node.type === TouchableOpacity &&
      node.props.accessibilityLabel === '시부야 삭제',
  );

  // Keyword button and delete button must not contain each other
  expect(keywordButton.findAllByType(TouchableOpacity)).toHaveLength(1);
  expect(deleteButton.findAllByType(TouchableOpacity)).toHaveLength(1);
  expect(keywordButton.parent).toBe(deleteButton.parent);

  await act(async () => {
    deleteButton.props.onPress();
  });

  expect(renderer.root.findByType(TextInput).props.value).toBe('');
  expect(AsyncStorage.setItem).toHaveBeenCalledWith(
    'RECENT_SEARCHES',
    JSON.stringify(['하라주쿠']),
  );

  await act(async () => {
    renderer.unmount();
  });
});
