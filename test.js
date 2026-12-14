import { StyleSheet, Platform } from 'react-native';

// Mock dependencies
jest.mock('react-native', () => ({
  StyleSheet: {
    create: jest.fn((styles) => styles),
  },
  Platform: {
    OS: 'ios',
  },
}));

jest.mock('../../js/common/styles/DCIStyleSheetHelper', () => ({
  flattenStyles: jest.fn((style) => style),
}));

jest.mock('../../js/common/styles/theme', () => ({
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
    let flattenStyles;

    beforeEach(() => {
      jest.isolateModules(() => {
        Platform.OS = 'ios';
        flattenStyles = require('../../js/common/styles/DCIStyleSheetHelper').flattenStyles;
        const module = require('../../js/common/styles/DCIStyleSheet');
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
        }),
        expect.objectContaining({
          fontFamily: expect.anything(),
        })
      );
      expect(flattenStyles).toHaveBeenNthCalledWith(
        2,
        mockStyles.text,
        expect.objectContaining({
          isIOS: true,
          isAndroid: false,
        }),
        expect.objectContaining({
          fontFamily: expect.anything(),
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
        expect.objectContaining({ isIOS: true, isAndroid: false }),
        expect.objectContaining({ fontFamily: expect.anything() })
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
    let getPlatformStyles;
    let flattenStyles;

    beforeEach(() => {
      jest.isolateModules(() => {
        Platform.OS = 'android';
        flattenStyles = require('../../js/common/styles/DCIStyleSheetHelper').flattenStyles;
        const module = require('../../js/common/styles/DCIStyleSheet');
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
        }),
        expect.objectContaining({
          fontFamily: null,
        })
      );
    });
  });

  describe('edge cases', () => {
    it('should handle an empty styles object gracefully', () => {
      jest.isolateModules(() => {
        const flattenStyles = require('../../js/common/styles/DCIStyleSheetHelper').flattenStyles;
        const DCIStyleSheet = require('../../js/common/styles/DCIStyleSheet').default;
        const result = DCIStyleSheet.create({});

        expect(flattenStyles).not.toHaveBeenCalled();
        expect(StyleSheet.create).toHaveBeenCalledWith({});
        expect(result).toEqual({});
      });
    });
  });
});
