import React from 'react';
import renderer, { act } from 'react-test-renderer';
import {
  _trackScreen,
  _trackEventWithDetails,
} from '../common/analytics/analyticsTracking';

// Globals required by AirportServicesScreen
global.LanguageProvider = {
  getText: jest.fn((key) => key),
};

global.ThemeConfiguration = {
  primaryTintColor: '#004C97',
};

// Mock react-redux connect so we test the raw component directly
jest.mock('react-redux', () => ({
  __esModule: true,
  connect: () => (Component) => Component,
}));

// Mock react-native-webview with injectJavaScript support on ref
jest.mock('react-native-webview', () => {
  const React = require('react');
  const { View } = require('react-native');
  class MockWebView extends React.Component {
    injectJavaScript = jest.fn();
    render() {
      return <View testID="mock-webview" {...this.props} />;
    }
  }
  return {
    __esModule: true,
    WebView: MockWebView,
  };
});

jest.mock('../common/components/Themeable', () => {
  const React = require('react');
  const { View } = require('react-native');
  return ({ children }) => <View testID="themeable">{children}</View>;
});

jest.mock('../common/components/OfflineErrorMessage', () => 'OfflineErrorMessage');
jest.mock('../common/components/DCIActivityIndicator', () => 'ActivityIndicator');

jest.mock('../common/constants/globalConstants', () => ({
  BOTTOM_TAB_MARGIN: 50,
  HEADER_HEIGHT: 60,
  AIRPORT_SERVICES_WEBURL: 'https://airport-services.example.com',
}));

jest.mock('../common/analytics/analyticsTracking', () => ({
  _trackScreen: jest.fn(),
  _trackEventWithDetails: jest.fn(),
}));

jest.mock('../common/analytics/trackingConstants', () => ({
  __esModule: true,
  ANALYTICS_AIRPORT_SERVICES: 'ANALYTICS_AIRPORT_SERVICES',
  default: {
    AIRPORT_SERVICES_SCREEN: 'AIRPORT_SERVICES_SCREEN',
  },
}));

const AirportServicesScreenModule = require('../modules/airportServices/AirportServicesScreen');
const AirportServicesScreen =
  AirportServicesScreenModule.default || AirportServicesScreenModule;

describe('AirportServicesScreen', () => {
  let defaultProps;

  beforeEach(() => {
    jest.clearAllMocks();
    defaultProps = {
      connectionState: true,
      countryCode: 'IN',
      javascriptToInject: 'window.testInit = true;',
      route: {
        params: {
          javascriptToInject: 'console.log("injected");',
        },
      },
    };
  });

  describe('lifecycle & analytics', () => {
    it('initializes with isLoading: true and tracks screen & event on mount', () => {
      let tree;
      act(() => {
        tree = renderer.create(<AirportServicesScreen {...defaultProps} />);
      });

      const instance = tree.getInstance();
      expect(instance.state.isLoading).toBe(true);
      expect(_trackScreen).toHaveBeenCalledWith('AIRPORT_SERVICES_SCREEN');
      expect(_trackEventWithDetails).toHaveBeenCalledWith(
        'ANALYTICS_AIRPORT_SERVICES',
        'ANALYTICS_AIRPORT_SERVICES',
        { countryCode: 'IN' }
      );
    });
  });

  describe('rendering states', () => {
    it('renders OfflineErrorMessage when connectionState is false', () => {
      let tree;
      act(() => {
        tree = renderer.create(
          <AirportServicesScreen {...defaultProps} connectionState={false} />
        );
      });

      const offlineComponents = tree.root.findAllByType('OfflineErrorMessage');
      expect(offlineComponents).toHaveLength(1);
      expect(global.LanguageProvider.getText).toHaveBeenCalled();
    });

    it('renders ActivityIndicator and WebView when online and loading', () => {
      let tree;
      act(() => {
        tree = renderer.create(<AirportServicesScreen {...defaultProps} />);
      });

      expect(tree.root.findAllByType('ActivityIndicator')).toHaveLength(1);
      const webView = tree.root.findByProps({ testID: 'mock-webview' });
      expect(webView).toBeTruthy();
      expect(webView.props.source).toEqual({
        uri: 'https://airport-services.example.com',
      });
      expect(webView.props.injectedJavaScript).toBe('window.testInit = true;');
      expect(webView.props.javaScriptEnabled).toBe(true);
      expect(webView.props.scrollEnabled).toBe(true);
    });
  });

  describe('WebView onLoadComplete', () => {
    it('sets isLoading to false, hides ActivityIndicator, and calls injectJavaScript on ref', () => {
      let tree;
      act(() => {
        tree = renderer.create(<AirportServicesScreen {...defaultProps} />);
      });

      const instance = tree.getInstance();
      const webView = tree.root.findByProps({ testID: 'mock-webview' });

      act(() => {
        webView.props.onLoad();
      });

      expect(instance.state.isLoading).toBe(false);
      expect(tree.root.findAllByType('ActivityIndicator')).toHaveLength(0);
      expect(instance.webView.injectJavaScript).toHaveBeenCalledWith(
        'console.log("injected");'
      );
    });

    it('does not throw if this.webView ref is null when onLoadComplete runs', () => {
      let tree;
      act(() => {
        tree = renderer.create(<AirportServicesScreen {...defaultProps} />);
      });

      const instance = tree.getInstance();
      instance.webView = null;

      expect(() => {
        act(() => {
          instance.onLoadComplete();
        });
      }).not.toThrow();

      expect(instance.state.isLoading).toBe(false);
    });
  });
});
