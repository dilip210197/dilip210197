jest.mock('../../js/common/nativeHook/LocationSettings', () => ({
  checkLocationSettings: jest.fn(),
  openLocationSettings: jest.fn(),
}));
