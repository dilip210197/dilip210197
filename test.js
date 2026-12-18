// Mock FlatList BEFORE importing 'react-native' so Animated.FlatList uses MockFlatList
jest.mock('react-native/Libraries/Lists/FlatList', () => {
  const React = require('react');
  const { View } = require('react-native');
  class MockFlatList extends React.Component {
    scrollToIndex = jest.fn();
    scrollToOffset = jest.fn();
    render() {
      const { data = [], renderItem, ListEmptyComponent, ...props } = this.props;
      return (
        <View {...props}>
          {Array.isArray(data) && data.length > 0
            ? data.map((item, index) => (
                <View key={`item-${index}`}>
                  {renderItem && renderItem({ item, index })}
                </View>
              ))
            : typeof ListEmptyComponent === 'function'
            ? <ListEmptyComponent />
            : ListEmptyComponent}
        </View>
      );
    }
  }
  return {
    __esModule: true,
    default: MockFlatList,
  };
});

import React from 'react';
import { InteractionManager } from 'react-native';
import renderer, { act } from 'react-test-renderer';
import store from 'react-native-simple-store';
import {
  _trackEvent,
  _trackScreen,
  _trackEventWithDetails,
} from '../common/analytics/analyticsTracking';
import { getOfflineToggleState } from '../common/offline/OfflineUtils';
import { addFavItemToStore, addFavItemArrayToStore } from '../common/utils/favoriteUtils';
import { handleOpenWithLinking } from '../common/utils/mapUtils';
import devConfig from '../common/config/devConfig';

// Globals required before ATMFinderScreen is evaluated
global.LanguageProvider = {
  getText: jest.fn((key) => key),
};

global.ThemeConfiguration = {
  primaryTintColor: '#004C97',
  drawerContentOverlayColor: 'rgba(0,0,0,0.5)',
  DEFAULT_SPACING_SIXTY: 60,
  secondaryButtonTextColor: '#FFFFFF',
  primaryButtonBackgroundColor: '#004C97',
};

// Mock redux connect
jest.mock('react-redux', () => ({
  __esModule: true,
  connect: () => (Component) => Component,
}));

// Synchronous thenable mock prevents act(...) console warnings
jest.mock('react-native-simple-store', () => ({
  get: jest.fn(() => ({
    then: (cb) => {
      cb('');
      return { catch: jest.fn() };
    },
  })),
  save: jest.fn(() => Promise.resolve()),
}));

jest.mock('@elastic/numeral', () =>
  jest.fn((val) => ({
    format: jest.fn(() => ({
      toString: () => Number(val).toFixed(2),
    })),
  }))
);

jest.mock('../common/components/BaseComponent', () => {
  const React = require('react');
  return class MockBaseComponent extends React.Component {
    componentDidMount() {}
    componentWillUnmount() {}
  };
});

jest.mock('../common/components/Modal', () => {
  const React = require('react');
  const { View } = require('react-native');
  return ({ children, ...props }) => (
    <View testID="custom-modal" {...props}>
      {children}
    </View>
  );
});

jest.mock('../common/components/Themeable', () => {
  const React = require('react');
  const { View } = require('react-native');
  return ({ children }) => <View testID="themeable">{children}</View>;
});

jest.mock('../common/components/LocationHeader', () => 'LocationHeader');
jest.mock('../common/components/DCICardMore', () => 'DCICardMore');
jest.mock('../common/components/DCIFavourite', () => 'DCIFavourite');
jest.mock('../common/components/OfflineErrorMessage', () => 'OfflineErrorMessage');
jest.mock('../common/global/ErrorComponent', () => 'ErrorComponent');
jest.mock('../common/components/NoFavoriteCard', () => 'NoFavoriteCard');
jest.mock('../common/components/NoLocationSelected', () => 'NoLocationSelected');
jest.mock('../common/components/GradientImage', () => 'GradientImage');
jest.mock('../modules/atmFinder/components/AtmNotAvailableCard', () => 'AtmNotAvailableCard');
jest.mock('../modules/atmFinder/components/ATMLocation', () => 'ATMLocation');
jest.mock('../common/components/DCIActivityIndicator', () => 'ActivityIndicator');
jest.mock('../common/components/Icon', () => 'Icon');
jest.mock('../common/components/MapView', () => {
  const React = require('react');
  const { View } = require('react-native');
  return class MockMapView extends React.Component {
    animateToRegion = jest.fn();
    render() {
      return <View testID="mock-map-view" {...this.props} />;
    }
  };
});
jest.mock('../modules/map/HomeMapCallout', () => 'CustomCallout');
jest.mock('../common/components/CommonHeader', () => 'CommonHeader');

jest.mock('../modules/map/MapConfiguration', () => ({
  atmFinderMapConfiguration: jest.fn(() => ({})),
}));

jest.mock('../common/utils/commonUtils', () => ({
  HAVERSINE_DISTANCE: jest.fn(() => 2.5),
  getIcon: jest.fn(() => 'mock-icon'),
}));

jest.mock('../common/offline/DownloadUtils', () => ({
  ATM_NOT_DOWNLOADED: 'ATM_NOT_DOWNLOADED',
  ATM: 'ATM',
}));

jest.mock('../common/utils/initialStateCategories', () => ({
  initialStateCategory: {
    ATMS_FILTER_DISTANCE: 25,
  },
}));

jest.mock('../common/utils/favoriteUtils', () => ({
  addFavItemToStore: jest.fn((key, id, cb) => cb && cb(true)),
  addFavItemArrayToStore: jest.fn((key, item, matcher, cb) => cb && cb()),
}));

jest.mock('../common/utils/mapUtils', () => ({
  handleOpenWithLinking: jest.fn(),
}));

jest.mock('../common/config/devConfig', () => ({
  useRedesign: false,
}));

jest.mock('../common/constants/screenConstants', () => ({
  __esModule: true,
  default: {
    ATM_FINDER_DETAILS_SCREEN: 'ATM_FINDER_DETAILS_SCREEN',
  },
}));

jest.mock('../common/constants/iconConstants', () => ({
  __esModule: true,
  default: {
    GO_ICON: 'GO_ICON',
    FAVOURITE_ICON: 'FAVOURITE_ICON',
    LOCATION_ICON_FILLED: 'LOCATION_ICON_FILLED',
    LIST_ICON_FILLED: 'LIST_ICON_FILLED',
    PIN_ATM_FINDER: 'PIN_ATM_FINDER',
    NAVIGATE_CURRENT_LOCATION: 'NAVIGATE_CURRENT_LOCATION',
    ATM_FINDER_BANNER: 'ATM_FINDER_BANNER',
    CURRENT_LOCATION_PIN: 'CURRENT_LOCATION_PIN',
  },
}));

jest.mock('../common/constants/globalConstants', () => ({
  ATM_PAGESIZE: 20,
  DUMMY_ITEM_HEIGHT: 50,
  VIEWABILITY_CONFIG: { itemVisiblePercentThreshold: 50 },
  BOTTOM_TAB_MARGIN: 50,
  HEADER_HEIGHT: 60,
}));

jest.mock('../common/analytics/analyticsTracking', () => ({
  _trackEvent: jest.fn(),
  _trackScreen: jest.fn(),
  _trackEventWithDetails: jest.fn(),
}));

jest.mock('../common/analytics/trackingConstants', () => ({
  __esModule: true,
  ANALYTICS_ATM: 'ANALYTICS_ATM',
  ANALYTICS_EVENT_TYPE: 'ANALYTICS_EVENT_TYPE',
  default: {
    ATM_MORE_MENU_DIRECTIONS_BTN: 'ATM_MORE_MENU_DIRECTIONS_BTN',
    ATM_MORE_MENU_FAV_BTN: 'ATM_MORE_MENU_FAV_BTN',
    ATM_MORE_MENU_UNFAV_BTN: 'ATM_MORE_MENU_UNFAV_BTN',
    LIST_ATM_MORE_BTN: 'LIST_ATM_MORE_BTN',
    ATM_MORE_MENU_CANCEL_BTN: 'ATM_MORE_MENU_CANCEL_BTN',
    ATM_SELECT_RESULT_BTN: 'ATM_SELECT_RESULT_BTN',
    ATM_FINDER_LANDING_SCREEN: 'ATM_FINDER_LANDING_SCREEN',
    ATM_CARD_MORE_SCREEN: 'ATM_CARD_MORE_SCREEN',
    ATM_FINDER_ERROR_SCREEN: 'ATM_FINDER_ERROR_SCREEN',
  },
}));

jest.mock('../common/offline/OfflineUtils', () => ({
  getOfflineToggleState: jest.fn(() => false),
}));

const ATMFinderScreenModule = require('../modules/atmFinder/ATMFinderScreen');
const ATMFinderScreen = ATMFinderScreenModule.default || ATMFinderScreenModule;

describe('ATMFinderScreen', () => {
  const sampleAtm = {
    atmIdentifier: 'ATM001',
    name: 'Test ATM Branch',
    latitude: 13.0827,
    longitude: 80.2707,
    geoPoint: { latitude: 13.0827, longitude: 80.2707 },
    location: { locationName: 'Chennai Central ATM' },
    address: {
      address1: '123 Mount Road',
      address2: 'Suite 4',
      address3
