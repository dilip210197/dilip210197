import React from 'react';
import { InteractionManager } from 'react-native';
import renderer, { act } from 'react-test-renderer';
import { _trackScreen, _trackEventWithDetails } from '../../js/common/analytics/analyticsTracking';
import { getOfflineToggleState } from '../../js/common/offline/OfflineUtils';
import devConfig from '../../js/common/config/devConfig';

// Global variables required by CurrencyConverter.js
global.LanguageProvider = {
  getText: jest.fn((key) => key),
  getLocale: jest.fn(() => 'en-US'),
};

global.ThemeConfiguration = {
  DEFAULT_SPACING_THIRTY: 30,
};

// Mock child components & utilities
jest.mock('react-redux', () => ({
  __esModule: true,
  connect: () => (Component) => Component,
}));

jest.mock('../../js/common/components/Icon', () => 'Icon');
jest.mock('../../js/common/components/Modal', () => {
  const React = require('react');
  const { View } = require('react-native');
  return ({ children, ...props }) => (
    <View testID="custom-modal" {...props}>
      {children}
    </View>
  );
});
jest.mock('../../js/common/components/CurrencyTextInput', () => 'CurrencyTextInput');
jest.mock('../../js/modules/tools/currencyConverter/CurrencyList', () => 'CurrencyList');
jest.mock('../../js/common/components/LocationHeader', () => 'LocationHeader');
jest.mock('../../js/common/components/CommonHeader', () => 'CommonHeader');
jest.mock('../../js/common/components/GradientImage', () => 'GradientImage');
jest.mock('../../js/common/components/OfflineErrorMessage', () => 'OfflineErrorMessage');
jest.mock('../../js/common/global/ErrorComponent', () => 'ErrorComponent');
jest.mock('../../js/common/components/DCIActivityIndicator', () => 'ActivityIndicator');

jest.mock('../../js/common/components/Themeable', () => {
  const React = require('react');
  const { View } = require('react-native');
  return ({ children }) => <View testID="themeable">{children}</View>;
});

jest.mock('../../js/common/utils/currencyUtils/map', () => ({
  maps: {
    USD: '$',
    EUR: '€',
    GBP: '£',
  },
}));

jest.mock('../../js/modules/tools/currencyConverter/currencyConverterActions', () => ({
  getAllCurrencies: jest.fn(),
  saveSelectedCurrencies: jest.fn(),
  saveRecentCurrencyList: jest.fn(),
}));

jest.mock('../../js/common/config/devConfig', () => ({
  useRedesign: false,
}));

jest.mock('../../js/common/offline/OfflineUtils', () => ({
  getOfflineToggleState: jest.fn(() => false),
}));

jest.mock('../../js/common/offline/DownloadUtils', () => ({
  CURRENCY: 'CURRENCY',
}));

jest.mock('../../js/common/analytics/analyticsTracking', () => ({
  _trackScreen: jest.fn(),
  _trackEventWithDetails: jest.fn(),
}));

jest.mock('../../js/common/analytics/trackingConstants', () => ({
  __esModule: true,
  ANALYTICS_CURRENCY_CONVERTER: 'ANALYTICS_CURRENCY_CONVERTER',
  default: {
    CURRENCY_CONVERTOR_SCREEN: 'CURRENCY_CONVERTOR_SCREEN',
    CURRENCY_CONVERTOR_COUNTRY_SELECTION: 'CURRENCY_CONVERTOR_COUNTRY_SELECTION',
    CURRENCY_LIST_SCREEN: 'CURRENCY_LIST_SCREEN',
    CURRENCY_CONVERTER_ERROR_SCREEN: 'CURRENCY_CONVERTER_ERROR_SCREEN',
  },
}));

const CurrencyConverterModule = require('../modules/tools/currencyConverter/CurrencyConverter');
const CurrencyConverter = CurrencyConverterModule.default || CurrencyConverterModule;

describe('CurrencyConverter', () => {
  const usdCurrency = {
    name: 'US Dollar',
    curr_cd: 'USD',
    exchange_rate: 1.0,
  };

  const eurCurrency = {
    name: 'Euro',
    curr_cd: 'EUR',
    exchange_rate: 0.85,
  };

  const mockCurrencyActions = {
    getAllCurrencies: jest.fn(),
    saveSelectedCurrencies: jest.fn(),
    saveRecentCurrencyList: jest.fn(),
  };

  const defaultProps = {
    isLoading: false,
    isFail: false,
    currencies: [usdCurrency, eurCurrency],
    lastUpdated: '2026-12-15T10:00:00Z',
    connectionState: true,
    offlineAccessModules: [],
    selectedCurrency: {
      fromCurrencyItem: {},
      toCurrencyItem: {},
    },
    currencyActions: mockCurrencyActions,
    componentId: 'Component1',
    showFavoritesOnly: false,
  };

  beforeEach(() => {
    jest.clearAllMocks();
    devConfig.useRedesign = false;
    getOfflineToggleState.mockReturnValue(false);
    jest.spyOn(InteractionManager, 'runAfterInteractions').mockImplementation((cb) => cb());
  });

  afterEach(() => {
    InteractionManager.runAfterInteractions.mockRestore();
  });

  describe('lifecycle, initialization & analytics', () => {
    it('fetches all currencies and tracks screen on mount without tracking empty selection', () => {
      let tree;
      act(() => {
        tree = renderer.create(<CurrencyConverter {...defaultProps} />);
      });
      const instance = tree.getInstance();

      expect(instance.state.fromCurrencyValue).toBe('0');
      expect(instance.state.toConvertedValue).toBe('0');
      expect(instance.state.showCurrencyModal).toBe(false);
      expect(mockCurrencyActions.getAllCurrencies).toHaveBeenCalledTimes(1);
      expect(_trackScreen).toHaveBeenCalledWith('CURRENCY_CONVERTOR_SCREEN');
      expect(_trackEventWithDetails).not.toHaveBeenCalled();
    });

    it('tracks event details when both fromCurrencyItem and toCurrencyItem are populated on mount', () => {
      const propsWithSelected = {
        ...defaultProps,
        selectedCurrency: {
          fromCurrencyItem: usdCurrency,
          toCurrencyItem: eurCurrency,
        },
      };

      act(() => {
        renderer.create(<CurrencyConverter {...propsWithSelected} />);
      });

      expect(_trackEventWithDetails).toHaveBeenCalledWith(
        'ANALYTICS_CURRENCY_CONVERTER',
        'CURRENCY_CONVERTOR_COUNTRY_SELECTION',
        expect.objectContaining({
          from_currency: 'US Dollar (USD)',
          to_currency: 'Euro (EUR)',
        })
      );
    });
  });

  describe('helper methods & currency conversion logic', () => {
    it('resolves currency symbols case-insensitively and returns empty string for invalid/unknown codes', () => {
      let tree;
      act(() => {
        tree = renderer.create(<CurrencyConverter {...defaultProps} />);
      });
      const instance = tree.getInstance();

      expect(instance._getSymbolFromCurrency('usd')).toBe('$');
      expect(instance._getSymbolFromCurrency('EUR')).toBe('€');
      expect(instance._getSymbolFromCurrency('INR')).toBe('');
      expect(instance._getSymbolFromCurrency(null)).toBe('');
    });

    it('converts currency accurately when amount changes and valid currencies are selected', () => {
      const propsWithSelected = {
        ...defaultProps,
        selectedCurrency: {
          fromCurrencyItem: usdCurrency,
          toCurrencyItem: eurCurrency,
        },
      };

      let tree;
      act(() => {
        tree = renderer.create(<CurrencyConverter {...propsWithSelected} />);
      });
      const instance = tree.getInstance();

      act(() => {
        instance._onAmountChange('85');
      });

      expect(instance.state.fromCurrencyValue).toBe('85');
      expect(instance.state.toConvertedValue).toBe('100');
    });

    it('does not update toConvertedValue if either currency item is empty', () => {
      let tree;
      act(() => {
        tree = renderer.create(<CurrencyConverter {...defaultProps} />);
      });
      const instance = tree.getInstance();

      act(() => {
        instance._onAmountChange('50');
      });

      expect(instance.state.fromCurrencyValue).toBe('50');
      expect(instance.state.toConvertedValue).toBe('0');
    });

    it('formats _updateTextField for empty and populated CurrencyItem objects', () => {
      let tree;
      act(() => {
        tree = renderer.create(<CurrencyConverter {...defaultProps} />);
      });
      const instance = tree.getInstance();

      expect(instance._updateTextField({})).toBe('select_currency');
      expect(instance._updateTextField(usdCurrency)).toContain('USD');
    });
  });

  describe('modal interactions & currency item selection', () => {
    it('opens modal with selectedField "From" or "To" and toggles it closed', () => {
      let tree;
      act(() => {
        tree = renderer.create(<CurrencyConverter {...defaultProps} />);
      });
      const instance = tree.getInstance();

      act(() => {
        instance._loadCurrencyList(true);
      });
      expect(instance.state.showCurrencyModal).toBe(true);
      expect(instance.state.selectedField).toBe('From');

      act(() => {
        instance._onToggleCurrencyModal();
      });
      expect(instance.state.showCurrencyModal).toBe(false);

      act(() => {
        instance._loadCurrencyList(false);
      });
      expect(instance.state.showCurrencyModal).toBe(true);
      expect(instance.state.selectedField).toBe('To');
    });

    it('handles _onItemSelected for both "From" and "To" selections and saves recent currency', () => {
      const propsWithSelected = {
        ...defaultProps,
        selectedCurrency: {
          fromCurrencyItem: usdCurrency,
          toCurrencyItem: eurCurrency,
        },
      };

      let tree;
      act(() => {
        tree = renderer.create(<CurrencyConverter {...propsWithSelected} />);
      });
      const instance = tree.getInstance();

      act(() => {
        instance._loadCurrencyList(true);
        instance._onItemSelected(usdCurrency);
      });

      expect(instance.state.showCurrencyModal).toBe(false);
      expect(mockCurrencyActions.saveSelectedCurrencies).toHaveBeenCalledWith({
        fromCurrencyItem: usdCurrency,
      });
      expect(mockCurrencyActions.saveRecentCurrencyList).toHaveBeenCalledWith(usdCurrency);

      act(() => {
        instance._loadCurrencyList(false);
        instance._onItemSelected(eurCurrency);
      });

      expect(instance.state.showCurrencyModal).toBe(false);
      expect(mockCurrencyActions.saveSelectedCurrencies).toHaveBeenCalledWith({
        toCurrencyItem: eurCurrency,
      });
      expect(mockCurrencyActions.saveRecentCurrencyList).toHaveBeenCalledWith(eurCurrency);
    });
  });

  describe('conditional rendering states', () => {
    it('renders OfflineErrorMessage when offline and module toggle is disabled', () => {
      getOfflineToggleState.mockReturnValue(true);
      let tree;
      act(() => {
        tree = renderer.create(<CurrencyConverter {...defaultProps} connectionState={false} />);
      });

      expect(tree.root.findAllByType('OfflineErrorMessage')).toHaveLength(1);
    });

    it('renders ActivityIndicator when isLoading is true', () => {
      let tree;
      act(() => {
        tree = renderer.create(<CurrencyConverter {...defaultProps} isLoading={true} />);
      });

      expect(tree.root.findAllByType('ActivityIndicator')).toHaveLength(1);
    });

    it('renders OfflineErrorMessage when isFail is true and offline data is unavailable', () => {
      let tree;
      act(() => {
        tree = renderer.create(
          <CurrencyConverter
            {...defaultProps}
            isFail={true}
            currencies={undefined}
            connectionState={false}
          />
        );
      });

      expect(tree.root.findAllByType('OfflineErrorMessage')).toHaveLength(1);
    });

    it('renders ErrorComponent when isFail is true while online and retries on press', () => {
      let tree;
      act(() => {
        tree = renderer.create(
          <CurrencyConverter {...defaultProps} isFail={true} connectionState={true} />
        );
      });

      const errorComp = tree.root.findByType('ErrorComponent');
      expect(errorComp).toBeTruthy();

      mockCurrencyActions.getAllCurrencies.mockClear();
      act(() => {
        errorComp.props.onPress();
      });
      expect(mockCurrencyActions.getAllCurrencies).toHaveBeenCalledTimes(1);
    });

    it('renders CurrencyTextInput and converted output when currencies are selected, and hides CommonHeader when showFavoritesOnly is true', () => {
      devConfig.useRedesign = true;
      const propsWithSelected = {
        ...defaultProps,
        showFavoritesOnly: true,
        selectedCurrency: {
          fromCurrencyItem: usdCurrency,
          toCurrencyItem: eurCurrency,
        },
      };

      let tree;
      act(() => {
        tree = renderer.create(<CurrencyConverter {...propsWithSelected} />);
      });

      expect(tree.root.findAllByType('CurrencyTextInput')).toHaveLength(1);
      expect(tree.root.findAllByType('CommonHeader')).toHaveLength(0);
      expect(tree.root.findAllByType('GradientImage')).toHaveLength(0);
    });
  });
});
