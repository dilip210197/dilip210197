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
      address3: 'Block B',
      cityName: 'Chennai',
      stateProvinceCode: 'TN',
      postalCode: '600002',
      countryCode: 'IN',
      formatted: '123 Mount Road, Chennai, TN 600002',
    },
    features: {
      SURCHARGE_FREE: 'YES',
    },
  };

  const mockATMFinderActions = {
    getAllATMLocations: jest.fn(),
  };

  const mockNavigation = {
    push: jest.fn(),
    navigate: jest.fn(),
  };

  let defaultProps;

  beforeEach(() => {
    jest.clearAllMocks();
    devConfig.useRedesign = false;
    getOfflineToggleState.mockReturnValue(false);
    store.get.mockImplementation(() => ({
      then: (cb) => {
        cb('');
        return { catch: jest.fn() };
      },
    }));

    jest
      .spyOn(InteractionManager, 'runAfterInteractions')
      .mockImplementation((cb) => cb());

    defaultProps = {
      isLoading: false,
      isFail: false,
      errorMessage: {},
      atmLocations: [sampleAtm],
      currentLocation: { lat: 13.0827, lon: 80.2707 },
      updatedLocation: null,
      connectionState: true,
      offlineAccessModules: [],
      distanceUnit: 'km',
      isImperial: false,
      isLocationEnabled: true,
      locationName: 'Chennai',
      showFavoritesOnly: false,
      componentId: 'ATMFinderScreenComponent',
      navigation: mockNavigation,
      ATMFinderActions: mockATMFinderActions,
      refreshCount: jest.fn(),
      onBackNavPress: jest.fn(),
    };
  });

  afterEach(() => {
    InteractionManager.runAfterInteractions.mockRestore();
  });

  describe('lifecycle methods & data fetching', () => {
    it('tracks screen, fetches favorite list and ATMs on mount, and cleans up on unmount', () => {
      let tree;
      act(() => {
        tree = renderer.create(<ATMFinderScreen {...defaultProps} />);
      });

      const instance = tree.getInstance();
      const backHandlerRemove = jest.fn();
      instance.backHandler = { remove: backHandlerRemove };

      expect(_trackScreen).toHaveBeenCalledWith('ATM_FINDER_LANDING_SCREEN');
      expect(store.get).toHaveBeenCalledWith('ATMLocationFavoriteList');
      expect(mockATMFinderActions.getAllATMLocations).toHaveBeenCalledWith({
        latitude: 13.0827,
        longitude: 80.2707,
        radius: 25,
        appType: 'DCI',
        maxResults: 20,
      });
      expect(instance._isMounted).toBe(true);

      act(() => {
        tree.unmount();
      });

      expect(instance._isMounted).toBe(false);
      expect(backHandlerRemove).toHaveBeenCalledTimes(1);
    });

    it('fetches favorites and sets state in componentWillAppear when store returns data', () => {
      store.get.mockImplementation((key) => ({
        then: (cb) => {
          cb(key === 'AtmFavoriteListItems' ? [sampleAtm] : '|ATM001|');
          return { catch: jest.fn() };
        },
      }));

      let tree;
      act(() => {
        tree = renderer.create(
          <ATMFinderScreen {...defaultProps} showFavoritesOnly={true} />
        );
      });

      const instance = tree.getInstance();
      act(() => {
        instance.componentWillAppear();
      });

      expect(instance.state.favouriteList).toBe('|ATM001|');
      expect(store.get).toHaveBeenCalledWith('AtmFavoriteListItems');
    });

    it('refetches ATMs in componentDidUpdate on connectionState or location changes', () => {
      let tree;
      act(() => {
        tree = renderer.create(<ATMFinderScreen {...defaultProps} />);
      });
      jest.clearAllMocks();

      const newLocation = { lat: 12.9716, lon: 77.5946 };
      act(() => {
        tree.update(
          <ATMFinderScreen
            {...defaultProps}
            connectionState={false}
            updatedLocation={newLocation}
          />
        );
      });

      expect(mockATMFinderActions.getAllATMLocations).toHaveBeenCalled();
    });
  });

  describe('sorting, item press & favorite actions', () => {
    it('sorts favorited ATMs first in _getSortedData and calculates distance', () => {
      const atm2 = { ...sampleAtm, atmIdentifier: 'ATM002' };
      let tree;
      act(() => {
        tree = renderer.create(
          <ATMFinderScreen {...defaultProps} atmLocations={[sampleAtm, atm2]} />
        );
      });

      const instance = tree.getInstance();
      act(() => {
        instance.setState({ favouriteList: '|ATM002|' });
      });

      const sorted = instance._getSortedData();
      expect(sorted[0].atmIdentifier).toBe('ATM002');
      expect(instance._getItemDistance(sampleAtm)).toBe(2.5);
    });

    it('pushes ATM_FINDER_DETAILS_SCREEN and tracks analytics in _onItemPress', () => {
      let tree;
      act(() => {
        tree = renderer.create(<ATMFinderScreen {...defaultProps} />);
      });

      act(() => {
        tree.getInstance()._onItemPress(sampleAtm);
      });

      expect(mockNavigation.push).toHaveBeenCalledWith(
        'ATM_FINDER_DETAILS_SCREEN',
        expect.objectContaining({
          atmData: sampleAtm,
        })
      );
      expect(_trackEventWithDetails).toHaveBeenCalledWith(
        'ANALYTICS_ATM',
        'ATM_SELECT_RESULT_BTN',
        expect.objectContaining({
          atm_name: 'Test ATM Branch',
          atm_address: '123 Mount Road, Chennai, TN 600002',
        })
      );
    });

    it('handles card more options, Go action, favorite toggle, and timeout', () => {
      let tree;
      act(() => {
        tree = renderer.create(<ATMFinderScreen {...defaultProps} />);
      });

      const instance = tree.getInstance();

      // Open Card More Options
      act(() => {
        instance._toggleCardMoreOptions(true, sampleAtm, false, '1234567890');
      });
      expect(instance.state.showCardMoreOptions).toBe(true);
      expect(_trackEvent).toHaveBeenCalledWith(
        'ANALYTICS_ATM',
        'LIST_ATM_MORE_BTN',
        'ANALYTICS_ATM',
        'ANALYTICS_EVENT_TYPE'
      );

      // Trigger Go option from DCICardMore
      const cardMore = tree.root.findByType('DCICardMore');
      const goOption = cardMore.props.cardMoreOptions.find((o) => o.type === 'Go');
      goOption.action();
      expect(handleOpenWithLinking).toHaveBeenCalled();

      // Press Favorite
      act(() => {
        instance._onFavButtonPress();
      });
      expect(addFavItemToStore).toHaveBeenCalled();
      expect(addFavItemArrayToStore).toHaveBeenCalled();
      expect(instance.state.showFavModal).toBe(true);
      expect(_trackEvent).toHaveBeenCalledWith(
        'ANALYTICS_ATM',
        'ATM_MORE_MENU_FAV_BTN',
        'ANALYTICS_ATM',
        'ANALYTICS_EVENT_TYPE'
      );

      // Favorite timeout closes modal
      act(() => {
        instance._favoriteTimeOut();
      });
      expect(instance.state.showFavModal).toBe(false);

      // Cancel card more options
      act(() => {
        instance._toggleCardMoreOptions(false);
      });
      expect(_trackEvent).toHaveBeenCalledWith(
        'ANALYTICS_ATM',
        'ATM_MORE_MENU_CANCEL_BTN',
        'ANALYTICS_ATM',
        'ANALYTICS_EVENT_TYPE'
      );
    });
  });

  describe('map view switching, callouts & layout', () => {
    it('switches to map view, builds map data, renders callout, and animates to current location', () => {
      let tree;
      act(() => {
        tree = renderer.create(<ATMFinderScreen {...defaultProps} />);
      });

      const instance = tree.getInstance();

      act(() => {
        instance._switchView(true);
      });
      expect(instance.state.isMapSwitchOn).toBe(true);

      const mapData = instance._getMapData();
      expect(mapData.markerDataSource).toHaveLength(1);

      const callout = instance._renderCustomCallout({ item: sampleAtm, code: 0 });
      expect(callout).toBeTruthy();

      // Callout press navigates to details screen
      act(() => {
        instance._onMarkerCalloutPress(0, { item: sampleAtm });
      });
      expect(mockNavigation.push).toHaveBeenCalledWith(
        'ATM_FINDER_DETAILS_SCREEN',
        expect.any(Object)
      );

      // Navigate to current location animates mapView
      act(() => {
        instance._navigateToCurrentLocation();
      });
      expect(instance.mapView.animateToRegion).toHaveBeenCalled();

      // Map container layout measure
      instance.view = {
        measure: jest.fn((cb) => cb(0, 0, 300, 400, 10, 20)),
      };
      instance._onMapContainerLayout({});
      expect(instance.mapContainerPosition).toEqual({
        x: 10,
        y: 20,
        pageWidth: 300,
        pageHeight: 400,
      });
    });
  });

  describe('conditional rendering states', () => {
    it('renders OfflineErrorMessage when offline and toggle is disabled', () => {
      getOfflineToggleState.mockReturnValue(true);
      let tree;
      act(() => {
        tree = renderer.create(
          <ATMFinderScreen {...defaultProps} connectionState={false} />
        );
      });

      expect(tree.root.findAllByType('OfflineErrorMessage')).toHaveLength(1);
    });

    it('renders NoLocationSelected when updatedLocation is nil and location is disabled', () => {
      let tree;
      act(() => {
        tree = renderer.create(
          <ATMFinderScreen
            {...defaultProps}
            currentLocation={undefined}
            updatedLocation={null}
            isLocationEnabled={false}
            atmLocations={undefined}
          />
        );
      });

      expect(tree.root.findAllByType('NoLocationSelected')).toHaveLength(1);
    });

    it('renders ActivityIndicator when isLoading is true', () => {
      let tree;
      act(() => {
        tree = renderer.create(
          <ATMFinderScreen {...defaultProps} isLoading={true} />
        );
      });

      expect(tree.root.findAllByType('ActivityIndicator')).toHaveLength(1);
    });

    it('renders OfflineErrorMessage when isFail is true and error is ATM_NOT_DOWNLOADED', () => {
      let tree;
      act(() => {
        tree = renderer.create(
          <ATMFinderScreen
            {...defaultProps}
            isFail={true}
            errorMessage={{ errorMessage: 'ATM_NOT_DOWNLOADED' }}
          />
        );
      });

      expect(tree.root.findAllByType('OfflineErrorMessage')).toHaveLength(1);
    });

    it('renders ErrorComponent when isFail is true with generic error while online', () => {
      let tree;
      act(() => {
        tree = renderer.create(
          <ATMFinderScreen
            {...defaultProps}
            isFail={true}
            errorMessage={{ errorMessage: 'NETWORK_ERROR' }}
          />
        );
      });

      expect(tree.root.findAllByType('ErrorComponent')).toHaveLength(1);
    });

    it('renders CommonHeader and list items in normal loaded state', () => {
      let tree;
      act(() => {
        tree = renderer.create(<ATMFinderScreen {...defaultProps} />);
      });

      expect(tree.root.findAllByType('CommonHeader')).toHaveLength(1);
      expect(tree.root.findAllByType('ATMLocation')).toHaveLength(1);
    });
  });
});
