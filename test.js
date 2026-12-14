import { StyleSheet, Platform } from 'react-native';
import { flattenStyles } from './DCIStyleSheetHelper';
import { getTheme } from '../styles/theme';

// Mock dependencies
jest.mock('react-native', () => ({
  StyleSheet: {
    create: jest.fn((styles) => styles),
  },
  Platform: {
    OS: 'ios',
  },
}));

jest.mock('./DCIStyleSheetHelper', () => ({
  flattenStyles: jest.fn((style) => style),
}));

jest.mock('../styles/theme', () => ({
  getTheme: jest.fn(() => ({
    FONT_FAMILY: 'CustomFont-Regular',
  })),
}));

describe('DCIStyleSheet', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('when Platform.OS is "ios"', () => {
    let DCIStyleSheet;
    let getPlatformStyles;

    beforeEach(() => {
      jest.isolateModules(() => {
        Platform.OS = 'ios';
        const module = require('./DCIStyleSheet');
        DCIStyleSheet = module.default;
        getPlatformStyles = module.getPlatformStyles;
      });
    });

    it('should flatten styles with iOS platformConfig in getPlatformStyles', () => {
      const mockStyles = {
        container: { flex: 1 },
        text: { fontSize: 14 },
      };

      flattenStyles.mockImplementation((style) => ({ ...style, flattened: true }));

      const result = getPlatformStyles(mockStyles);

      expect(flattenStyles).toHaveBeenCalledTimes(2);
      expect(flattenStyles).toHaveBeenNthCalledWith(
        1,
        mockStyles.container,
        expect.objectContaining({
          isIOS: true,
          isAndroid: false,
        })
      );
      expect(flattenStyles).toHaveBeenNthCalledWith(
        2,
        mockStyles.text,
        expect.objectContaining({
          isIOS: true,
          isAndroid: false,
        })
      );
      expect(result).toEqual({
        container: { flex: 1, flattened: true },
        text: { fontSize: 14, flattened: true },
      });
    });

    it('should call StyleSheet.create with processed platform styles', () => {
      const mockStyles = {
        button: { padding: 10 },
      };

      const result = DCIStyleSheet.create(mockStyles);

      expect(flattenStyles).toHaveBeenCalledWith(
        mockStyles.button,
        expect.objectContaining({ isIOS: true, isAndroid: false })
      );
      expect(StyleSheet.create).toHaveBeenCalledWith({
        button: { padding: 10 },
      });
      expect(result).toEqual({
        button: { padding: 10 },
      });
    });
  });

  describe('when Platform.OS is "android"', () => {
    let DCIStyleSheet;
    let getPlatformStyles;

    beforeEach(() => {
      jest.isolateModules(() => {
        Platform.OS = 'android';
        const module = require('./DCIStyleSheet');
        DCIStyleSheet = module.default;
        getPlatformStyles = module.getPlatformStyles;
      });
    });

    it('should flatten styles with Android platformConfig', () => {
      const mockStyles = {
        header: { height: 50 },
      };

      getPlatformStyles(mockStyles);

      expect(flattenStyles).toHaveBeenCalledWith(
        mockStyles.header,
        expect.objectContaining({
          isIOS: false,
          isAndroid: true,
        })
      );
    });
  });

  describe('edge cases', () => {
    it('should handle an empty styles object gracefully', () => {
      const DCIStyleSheet = require('./DCIStyleSheet').default;
      const result = DCIStyleSheet.create({});

      expect(flattenStyles).not.toHaveBeenCalled();
      expect(StyleSheet.create).toHaveBeenCalledWith({});
      expect(result).toEqual({});
    });
  });
});
