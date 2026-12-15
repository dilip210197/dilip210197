jest.mock('@react-native-community/netinfo', () => ({
  addEventListener: jest.fn(() => jest.fn()),
  refresh: jest.fn(() => Promise.resolve({ type: 'wifi' })),
  fetch: jest.fn(() => Promise.resolve({ type: 'wifi' })),
}));
