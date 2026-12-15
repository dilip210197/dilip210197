import React from 'react';
import { InteractionManager, Linking } from 'react-native';
import renderer, { act } from 'react-test-renderer';
import store from 'react-native-simple-store';
import Preference from 'react-native-preference';
import DeviceInfo from 'react-native-device-info';
import { _trackEvent } from '../../js/common/analytics/analyticsTracking';
import { getOfflineToggleState } from '../../js/common/offline/OfflineUtils';
import { openWebViewScreen } from '../../js/common/utils/commonUtils';
import { addFavItemToStore, addFavItemArrayToStore } from '../../js/common/utils/favoriteUtils';
import devConfig from '../../js/common/config/devConfig';

// Global variables required before LoungesScreen is evaluated
global.LanguageProvider = {
  getText: jest.fn((key) => key),
  getSupportedLocale: jest.fn(() => 'en'),
  getPPSupportedLocale: jest.fn(() => 'en'),
};

global.ThemeConfiguration = {
  primaryTintColor: '#004C97',
  drawerContentOverlayColor: 'rgba(0,0,0,0.5)',
  newHeaderNavigationBackgroundColor: '#002244',
  tabIconSelectedColor: '#004C97',
  navBarTextColor: '#FFFFFF',
};

global.KillSwitch = {
  moduleProperties: {
    HDFCCustomer: { isEnabled: false },
    priorityPass: { isEnabled: false },
    WooriCardCustomer: { isEnabled: false },
  },
};

global.ActiveScreen = 'LoungesScreenComponent';
global.Platform = {
  OS: 'ios',
  select: jest.fn((objs) => objs.ios),
};

// Class-based FlatList mock so Animated.createAnimatedComponent(FlatList) & refs (.scrollToIndex) work
jest.mock('react-native/Libraries/Lists/FlatList', () => {
  const React = require('react');
  const { View } = require('react-native');
  class MockFlatList extends React.Component {
    scrollToIndex = jest.fn();
    scrollToOffset = jest.fn();
    render() {
      const { data = [], renderItem, ListHeaderComponent, ListEmptyComponent, ...props } = this.props;
      return (
        <View {...props}>
          {typeof ListHeaderComponent === 'function' ? <ListHeaderComponent /> : ListHeaderComponent}
          {data && data.length > 0
            ? data.map((item, index) => (
                <View key={`item-${index}`}>{renderItem && renderItem({ item, index })}</View>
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

// Mock external & native modules
jest.mock('react-redux', () => ({
  __esModule: true,
  connect: () => (Component) => Component,
}));

jest.mock('@react-native-community/netinfo', () => ({
  addEventListener: jest.fn(() => jest.fn()),
  refresh: jest.fn(() => Promise.resolve({ type: 'wifi' })),
  fetch: jest.fn(() => Promise.resolve({ type: 'wifi' })),
}));

jest.mock('react-native-simple-store', () => ({
  get: jest.fn(() => Promise.resolve('')),
  save: jest.fn(() => Promise.resolve()),
}));

jest.mock('react-native-preference', () => ({
  get: jest.fn(() => ''),
  set: jest.fn(),
}));

jest.mock('react-native-device-info', () => ({
  hasNotch: jest.fn(() => false),
  getUniqueId: jest.fn(() => 'MOCK_DEVICE_ID'),
}));

jest.mock('../../js/common/components/BaseComponent', () => {
  const React = require('react');
  return class MockBaseComponent extends React.Component {
    componentDidMount() {}
    componentWillUnmount() {}
  };
});

jest.mock('../../js/common/components/Modal', () => {
  const React = require('react');
  const { View } = require('react-native');
  return ({ children, ...props }) => (
    <View testID="custom-modal" {...props}>
      {children}
    </View>
  );
});

jest.mock('../../js/common/components/Themeable', () => {
  const React = require('react');
  const { View } = require('react-native');
  return ({ children }) => <View testID="themeable">{children}</View>;
});

jest.mock('../../js/common/components/DCITopBar', () => 'DCITopBar');
jest.mock('../../js/common/components/NoFavoriteCard', () => 'NoFavoriteCard');
jest.mock('../../js/common/components/NoLocationSelected', () => 'NoLocationSelected');
jest.mock('../../js/modules/lounges/components/LoungesCard', () => 'LoungesCard');
jest.mock('../../js/modules/lounges/components/LoungesRating', () => 'LoungesRating');
jest.mock('../../js/modules/lounges/components/LoungesNotAvailableCard', () => 'LoungesNotAvailableCard');
jest.mock('../../js/common/components/LocationHeader', () => 'LocationHeader');
jest.mock('../../js/common/components/OfflineErrorMessage', () => 'OfflineErrorMessage');
jest.mock('../../js/common/global/ErrorComponent', () => 'ErrorComponent');
jest.mock('../../js/common/components/DCICardMore', () => 'DCICardMore');
jest.mock('../../js/common/components/DCIFavourite', () => 'DCIFavourite');
jest.mock('../../js/common/components/DCIShare', () => 'DCIShare');
jest.mock('../../js/modules/lounges/components/FilterLounge', () => 'FilterLounge');
jest.mock('../../js/common/components/GradientImage', () => 'GradientImage');
jest.mock('../../js/common/components/DCIActivityIndicator', () => 'ActivityIndicator');
jest.mock('../../js/modules/lounges/components/PriorityPassScreen', () => 'PriorityPassScreen');
jest.mock('../../js/modules/lounges/components/HdfcCustomerScreen', () => 'HdfcCustomerScreen');
jest.mock('../../js/common/components/Icon', () => 'Icon');
jest.mock('../../js/common/components/CommonHeader', () => 'CommonHeader');

// Mock images required by CATEGORY_CARD_META
jest.mock('../../js/common/assets/images/Lounges-Image.png', () => 1, { virtual: true });
jest.mock('../../js/common/assets/images/Restaurant.png', () => 2, { virtual: true });
jest.mock('../../js/common/assets/images/benefits/spas.jpg', () => 3, { virtual: true });
jest.mock('../../js/common/assets/images/Hotel-Booking.png', () => 4, { virtual: true });
jest.mock('../../js/common/assets/images/Website_Image.png', () => 5, { virtual: true });
jest.mock('../../js/common/assets/images/Tickets.png', () => 6, { virtual: true });
jest.mock('../../js/common/assets/images/tools/benefits.jpg', () => 7, { virtual: true });

jest.mock('../../js/common/utils/commonUtils', () => ({
  openWebViewScreen: jest.fn(),
  PARTNER_BIN: 'PARTNER_BIN',
  getIcon: jest.fn(() => 'mock-icon'),
  PARTNER_LOUNGE_PROVIDER: 'PARTNER_LOUNGE_PROVIDER',
}));

jest.mock('../../js/common/utils/initialStateCategory', () => ({
  initialStateCategory: {
    LOUNGES_FILTER_DISTANCE: 50,
  },
}));

jest.mock('../../js/common/components/launchDialer', () => ({
  launchTel: jest.fn(),
}));

jest.mock('../../js/common/utils/crypto', () => ({
  encryptDataWithCBCMode: jest.fn(() => Promise.resolve('ENCRYPTED_TOKEN')),
}));

jest.mock('../../js/common/utils/favoriteUtils', () => ({
  addFavItemToStore: jest.fn((key, code, cb) => cb && cb(true)),
  addFavItemArrayToStore: jest.fn((key, item, matcher, cb) => cb && cb()),
}));

jest.mock('../../js/common/utils/mapUtils', () => ({
  handleOpenWithLinking: jest.fn(),
}));

jest.mock('../../js/common/offline/OfflineUtils', () => ({
  getOfflineToggleState: jest.fn(() => false),
}));

jest.mock('../../js/common/offline/DownloadUtils', () => ({
  LOUNGES: 'LOUNGES',
}));

jest.mock('../../js/common/config/devConfig', () => ({
  useRedesign: false,
}));

jest.mock('../../js/common/constants/globalConstants', () => ({
  HDFC_COUNTRY: 'IN',
  PRIORITYPASS_LOGIN_URL: 'https://pp.example.com/en/login',
  PRIORITYPASS_REGISTER_URL: 'https://pp.example.com/en/register',
  BOTTOM_TAB_MARGIN: 50,
  HEADER_HEIGHT: 60,
  WOORI_CARD_COUNTRY: 'KR',
  HDFC_INDIA_MESSAGE: 'HDFC India Message',
  PREF_PRIVILEGE_LOUNGE_TOOLTIP: 'PREF_PRIVILEGE_LOUNGE_TOOLTIP',
  PAGESIZE: 20,
}));

jest.mock('../../js/common/constants/screenConstants', () => ({
  __esModule: true,
  default: {
    LOUNGES_DETAILS_SCREEN: 'LOUNGES_DETAILS_SCREEN',
    LOUNGES_SCREEN: 'LOUNGES_SCREEN',
    BIN_ENTRY_SCREEN: 'BIN_ENTRY_SCREEN',
  },
}));

jest.mock('../../js/common/constants/iconConstants', () => ({
  __esModule: true,
  default: {
    DINERS_CIR_LOGO: 'DINERS_CIR_LOGO',
    LEFT_HERO_ARROW: 'LEFT_HERO_ARROW',
    GO_ICON_OPTION_MENU: 'GO_ICON_OPTION_MENU',
    FAVOURITE_ICON: 'FAVOURITE_ICON',
    RATING_ICON_OPTION_MENU: 'RATING_ICON_OPTION_MENU',
    SHARE_ICON_OPTION_MENU: 'SHARE_ICON_OPTION_MENU',
    CALL_ICON: 'CALL_ICON',
    LOUNGE_SCREEN_BANNER: 'LOUNGE_SCREEN_BANNER',
  },
}));

jest.mock('../../js/common/analytics/analyticsTracking', () => ({
  _trackEvent: jest.fn(),
  _trackEventWithDetails: jest.fn(),
}));

jest.mock('../../js/common/analytics/trackingConstants', () => ({
  __esModule: true,
  ANALYTICS_LOUNGES: 'ANALYTICS_LOUNGES',
  ANALYTICS_SHARING: 'ANALYTICS_SHARING',
  ANALYTICS_EVENT_TYPE: 'ANALYTICS_EVENT_TYPE',
  default: {
    LOUNGE_MORE_MENU_UNFAV_BTN: 'LOUNGE_MORE_MENU_UNFAV_BTN',
    LOUNGE_MORE_MENU_FAV_BTN: 'LOUNGE_MORE_MENU_FAV_BTN',
    LOUNGE_MORE_MENU_CANCEL_BTN: 'LOUNGE_MORE_MENU_CANCEL_BTN',
    LIST_LOUNGE_MORE_BTN: 'LIST_LOUNGE_MORE_BTN',
    LOUNGE_MORE_MENU_RATE_BTN: 'LOUNGE_MORE_MENU_RATE_BTN',
    LOUNGES_SHARE_BTN: 'LOUNGES_SHARE_BTN',
    LOUNGE_MORE_MENU_DIRECTIONS_BTN: 'LOUNGE_MORE_MENU_DIRECTIONS_BTN',
    LOUNGE_MORE_MENU_DETAILS_BTN: 'LOUNGE_MORE_MENU_DETAILS_BTN',
    LOUNGES_CARD_MORE_SCREEN: 'LOUNGES_CARD_MORE_SCREEN',
    LOUNGES_LANDING_ERROR_SCREEN: 'LOUNGES_LANDING_ERROR_SCREEN',
    LOUNGE_CARD_SELECT: 'LOUNGE_CARD_SELECT',
    PRIORITY_PASS_SCREEN: 'PRIORITY_PASS_SCREEN',
    PRIORITY_PASS_LOGIN: 'PRIORITY_PASS_LOGIN',
    DREAM_FOLKS_SCREEN: 'DREAM_FOLKS_SCREEN',
    PRIORITY_PASS_REGISTER: 'PRIORITY_PASS_REGISTER',
  },
}));

const LoungesScreenModule = require('../modules/lounges/LoungesScreen');
const LoungesScreen = LoungesScreenModule.default || LoungesScreenModule;

describe('LoungesScreen', () => {
  const sampleLounge = {
    dci_code: 'DCI001',
    lounge_name: 'Plaza Premium Lounge',
    title: 'Plaza Premium Lounge',
    airport_name: 'Chennai International Airport',
    city: 'Chennai',
    country: 'India',
    terminal: 'T1,T2',
    facilities: 'wifi,shower',
    distance: 5,
    category: 'lounge',
    telephone: '+91-44-12345678',
    rating_average: '4.5',
    rating_count: '120',
    markerDataSource: 'MAA',
    slug: 'plaza-premium-maa',
    media: [{ url: 'https://example.com/logo.png' }],
  };

  const mockLoungesActions = {
    getAllAmenities: jest.fn(),
    getAllLounges: jest.fn(),
    getLoungesByCountry: jest.fn(),
    getHDFCLoungeSSO: jest.fn(),
  };

  const mockGlobalActions = {
    setPriorityPassHeaderVisibility: jest.fn(),
    setBINTopBarVisibility: jest.fn(),
    hidePriorityPassScreen: jest.fn(),
    updateRecentFavoriteItem: jest.fn(),
  };

  const mockNavigation = {
    navigate: jest.fn(),
    push: jest.fn(),
    setOptions: jest.fn(),
  };

  let linkingRemoveMock;
  let defaultProps;

  beforeEach(() => {
    jest.clearAllMocks();
    devConfig.useRedesign = false;
    getOfflineToggleState.mockReturnValue(false);
    Preference.get.mockReturnValue('');
    store.get.mockResolvedValue('');

    global.KillSwitch.moduleProperties = {
      HDFCCustomer: { isEnabled: false },
      priorityPass: { isEnabled: false },
      WooriCardCustomer: { isEnabled: false },
    };

    linkingRemoveMock = jest.fn();
    jest.spyOn(Linking, 'addEventListener').mockReturnValue({ remove: linkingRemoveMock });
    jest.spyOn(InteractionManager, 'runAfterInteractions').mockImplementation((cb) => cb());

    defaultProps = {
      isLoading: false,
      isFail: false,
      lounges: [sampleLounge],
      currentLocation: { lat: 13.0827, lon: 80.2707 },
      updatedLocation: null,
      loungesFilterOptions: [
        { tagName: 'wifi', isSelected: false },
        { tagName: 'spa', isSelected: false },
      ],
      filterLoungeDistance: 50,
      loungeTerminalOptions: [
        { tagName: 'T1', isSelected: false },
        { tagName: 'T3', isSelected: false },
      ],
      amenities: null,
      connectionState: true,
      offlineAccessModules: [],
      homeScreenSelectedModule: 'LOUNGES_SCREEN',
      isImperial: false,
      isLocationEnabled: true,
      locationName: 'Chennai',
      redirectSSOurL: '',
      ssoLoading: false,
      updatedCountryName: 'India',
      shouldShowBINTopBar: false,
      shouldShowPriorityPassTopBar: false,
      dismissPriorityPassScreen: false,
      isWeatherLoaded: false,
      countryCode: 'IN',
      isCountrySelected: false,
      showFavoritesOnly: false,
      isLoungeSelected: false,
      componentId: 'LoungesScreenComponent',
      navigation: mockNavigation,
      navigator: {},
      loungesActions: mockLoungesActions,
      globalActions: mockGlobalActions,
      refreshCount: jest.fn(),
      start: jest.fn(),
      copilotEvents: { on: jest.fn() },
    };
  });

  afterEach(() => {
    Linking.addEventListener.mockRestore();
    InteractionManager.runAfterInteractions.mockRestore();
  });

  describe('lifecycle methods & initial data fetching', () => {
    it('subscribes to Linking, fetches amenities and lounges on mount, and cleans up on unmount', async () => {
      let tree;
      await act(async () => {
        tree = renderer.create(<LoungesScreen {...defaultProps} />);
      });

      const instance = tree.getInstance();
      expect(Linking.addEventListener).toHaveBeenCalledWith('url', instance._handleDeepLink);
      expect(mockLoungesActions.getAllAmenities).toHaveBeenCalledWith({ lang: 'en' });
      expect(mockLoungesActions.getAllLounges).toHaveBeenCalledTimes(1);
      expect(instance._isMounted).toBe(true);

      act(() => {
        tree.unmount();
      });

      expect(linkingRemoveMock).toHaveBeenCalledTimes(1);
      expect(instance._isMounted).toBe(false);
    });

    it('fetches lounges by country when isCountrySelected is true', async () => {
      const props = {
        ...defaultProps,
        isCountrySelected: true,
        updatedLocation: { lat: 13.0, lon: 80.2 },
      };

      await act(async () => {
        renderer.create(<LoungesScreen {...props} />);
      });

      expect(mockLoungesActions.getLoungesByCountry).toHaveBeenCalledWith(
        expect.objectContaining({
          country_s: 'India',
          lang: 'en',
        })
      );
    });

    it('handles componentDidAppear and fetches favorite lists from store', async () => {
      store.get.mockResolvedValue('|DCI001|');
      let tree;
      await act(async () => {
        tree = renderer.create(<LoungesScreen {...defaultProps} />);
      });

      const instance = tree.getInstance();
      instance.isPriorityPassEnabled = true;

      await act(async () => {
        instance.componentDidAppear();
      });

      expect(store.get).toHaveBeenCalledWith('LoungesFavoriteList');
      expect(mockGlobalActions.setPriorityPassHeaderVisibility).toHaveBeenCalledWith(true);
      expect(instance.state.favouriteList).toBe('|DCI001|');
    });

    it('reacts to prop changes in componentDidUpdate (connectionState, updatedLocation, homeScreenSelectedModule)', async () => {
      let tree;
      await act(async () => {
        tree = renderer.create(<LoungesScreen {...defaultProps} />);
      });

      const instance = tree.getInstance();
      jest.clearAllMocks();

      const newLocation = { lat: 12.9716, lon: 77.5946 };
      await act(async () => {
        tree.update(
          <LoungesScreen
            {...defaultProps}
            connectionState={false}
            updatedLocation={newLocation}
            homeScreenSelectedModule="BENEFITS_SCREEN"
          />
        );
      });

      expect(defaultProps.start).toHaveBeenCalledTimes(1);
      expect(mockLoungesActions.getAllLounges).toHaveBeenCalled();
      expect(instance.state.isFilterApplied).toBe(false);
    });

    it('encrypts device ID and timestamp in _fetchLoungeSSO', async () => {
      let tree;
      await act(async () => {
        tree = renderer.create(<LoungesScreen {...defaultProps} />);
      });

      await act(async () => {
        await tree.getInstance()._fetchLoungeSSO();
      });

      expect(DeviceInfo.getUniqueId).toHaveBeenCalled();
      expect(encryptDataWithCBCMode).toHaveBeenCalled();
      expect(mockLoungesActions.getHDFCLoungeSSO).toHaveBeenCalledWith({
        token: 'ENCRYPTED_TOKEN',
      });
    });
  });

  describe('filtering, category grouping & distance logic', () => {
    it('evaluates _isFilterApplied for amenities, terminals, and distance filters', async () => {
      let tree;
      await act(async () => {
        tree = renderer.create(<LoungesScreen {...defaultProps} />);
      });
      const instance = tree.getInstance();

      expect(instance._isFilterApplied()).toBe(false);
      expect(instance._isFilterApplied(true)).toEqual({
        isCategoryFilterApplied: false,
        isTerminalFilterApplied: false,
        isDistanceFilterApplied: false,
      });

      await act(async () => {
        tree.update(
          <LoungesScreen
            {...defaultProps}
            loungesFilterOptions={[{ tagName: 'wifi', isSelected: true }]}
            loungeTerminalOptions={[{ tagName: 'T1', isSelected: true }]}
            filterLoungeDistance={25}
          />
        );
      });

      expect(instance._isFilterApplied()).toBe(true);
      expect(instance._isFilterApplied(true)).toEqual({
        isCategoryFilterApplied: true,
        isTerminalFilterApplied: true,
        isDistanceFilterApplied: true,
      });

      const filtered = instance._getFilteredData();
      expect(filtered).toHaveLength(1);
      expect(filtered[0].dci_code).toBe('DCI001');
    });

    it('filters out lounges exceeding distance or missing selected terminal/amenity', async () => {
      const props = {
        ...defaultProps,
        loungesFilterOptions: [{ tagName: 'spa', isSelected: true }],
        loungeTerminalOptions: [{ tagName: 'T1', isSelected: true }],
        filterLoungeDistance: 10,
      };

      let tree;
      await act(async () => {
        tree = renderer.create(<LoungesScreen {...props} />);
      });

      const filtered = tree.getInstance()._getFilteredData();
      expect(filtered).toHaveLength(0);
    });

    it('groups lounges by normalized category and updates selectedCategory on _onCategoryPress', async () => {
      const multiCategoryLounges = [
        { ...sampleLounge, dci_code: 'L1', category: 'lounge' },
        { ...sampleLounge, dci_code: 'E1', category: 'eat' },
      ];

      let tree;
      await act(async () => {
        tree = renderer.create(<LoungesScreen {...defaultProps} lounges={multiCategoryLounges} />);
      });

      const instance = tree.getInstance();
      const derived = instance._getDerivedCategoryData();
      expect(derived.categoryCards.map((c) => c.id)).toEqual(['lounge', 'eat']);
      expect(derived.selectedCategory).toBe('lounge');

      act(() => {
        instance._onCategoryPress('eat');
      });
      expect(instance.state.selectedCategory).toBe('eat');
    });
  });

  describe('modals, favorites, sharing, ratings & Priority Pass interactions', () => {
    it('toggles filter modal and applies filter state', async () => {
      let tree;
      await act(async () => {
        tree = renderer.create(<LoungesScreen {...defaultProps} />);
      });
      const instance = tree.getInstance();

      act(() => {
        instance._toggleFilterModal();
      });
      expect(instance.state.isFilter).toBe(true);

      act(() => {
        instance._filterApplyBtnPress();
      });
      expect(instance.state.isFilter).toBe(false);
      expect(instance.state.isEmptyContent).toBe(false);
    });

    it('opens card more options, adds favorite, triggers timeout, and toggles ratings/share modals', async () => {
      let tree;
      await act(async () => {
        tree = renderer.create(<LoungesScreen {...defaultProps} />);
      });
      const instance = tree.getInstance();

      act(() => {
        instance._toggleCardMoreOptions(true, sampleLounge, false);
      });
      expect(instance.state.showCardMoreOptions).toBe(true);
      expect(_trackEvent).toHaveBeenCalledWith(
        'ANALYTICS_LOUNGES',
        'LIST_LOUNGE_MORE_BTN',
        'ANALYTICS_LOUNGES',
        'ANALYTICS_EVENT_TYPE'
      );

      act(() => {
        instance._onFavButtonPress();
      });
      expect(addFavItemToStore).toHaveBeenCalled();
      expect(addFavItemArrayToStore).toHaveBeenCalled();
      expect(instance.state.showFavModal).toBe(true);

      act(() => {
        instance._favoriteTimeOut();
      });
      expect(instance.state.showFavModal).toBe(false);

      act(() => {
        instance._toggleRatingsModal(true);
      });
      expect(instance.state.ratingsModalVisible).toBe(true);

      act(() => {
        instance._toggleShareModal(true);
      });
      expect(instance.state.showShareModal).toBe(true);
    });

    it('navigates to Priority Pass WebView, BIN entry screen, and handles _openWebView branches', async () => {
      let tree;
      await act(async () => {
        tree = renderer.create(<LoungesScreen {...defaultProps} />);
      });
      const instance = tree.getInstance();

      act(() => {
        instance._openPriorityPassWebView(true);
      });
      expect(openWebViewScreen).toHaveBeenCalledWith(
        mockNavigation,
        'https://pp.example.com/en/login',
        undefined,
        undefined,
        'LOUNGES_SCREEN',
        undefined,
        true,
        expect.any(Object)
      );

      act(() => {
        instance._openPriorityPassWebView(false);
      });
      expect(openWebViewScreen).toHaveBeenCalledWith(
        mockNavigation,
        'https://pp.example.com/en/register',
        undefined,
        undefined,
        'LOUNGES_SCREEN',
        undefined,
        true,
        expect.any(Object)
      );

      act(() => {
        instance._openWebView(true);
      });
      expect(mockNavigation.navigate).toHaveBeenCalledWith('HOME_STACK_TAB', {
        screen: 'INFO_SCREEN',
      });

      act(() => {
        instance._navigateToBINEntryScreen();
      });
      expect(mockNavigation.push).toHaveBeenCalledWith('BIN_ENTRY_SCREEN', {
        isFromLounge: true,
      });
    });

    it('renders top bar when Priority Pass or BIN top bar flags are enabled', async () => {
      global.KillSwitch.moduleProperties.priorityPass.isEnabled = true;
      const props = {
        ...defaultProps,
        shouldShowPriorityPassTopBar: true,
      };

      let tree;
      await act(async () => {
        tree = renderer.create(<LoungesScreen {...props} />);
      });

      const topBar = tree.getInstance()._renderTopBar();
      expect(topBar).toBeTruthy();
    });
  });

  describe('conditional rendering states', () => {
    it('renders OfflineErrorMessage when offline and module toggle is disabled', async () => {
      getOfflineToggleState.mockReturnValue(true);
      let tree;
      await act(async () => {
        tree = renderer.create(<LoungesScreen {...defaultProps} connectionState={false} />);
      });

      expect(tree.root.findAllByType('OfflineErrorMessage')).toHaveLength(1);
    });

    it('renders NoLocationSelected when updatedLocation is nil and location services are disabled', async () => {
      let tree;
      await act(async () => {
        tree = renderer.create(
          <LoungesScreen {...defaultProps} updatedLocation={null} isLocationEnabled={false} />
        );
      });

      expect(tree.root.findAllByType('NoLocationSelected')).toHaveLength(1);
    });

    it('renders ActivityIndicator when isLoading is true', async () => {
      let tree;
      await act(async () => {
        tree = renderer.create(<LoungesScreen {...defaultProps} isLoading={true} />);
      });

      expect(tree.root.findAllByType('ActivityIndicator')).toHaveLength(1);
    });

    it('renders ErrorComponent when isFail is true on LOUNGES_SCREEN while online', async () => {
      let tree;
      await act(async () => {
        tree = renderer.create(
          <LoungesScreen
            {...defaultProps}
            isFail={true}
            homeScreenSelectedModule="LOUNGES_SCREEN"
            connectionState={true}
            updatedLocation={{ lat: 13.08, lon: 80.27 }}
          />
        );
      });

      const instance = tree.getInstance();
      act(() => {
        instance.isLoading = false;
        instance.forceUpdate();
      });

      expect(tree.root.findAllByType('ErrorComponent')).toHaveLength(1);
    });

    it('renders HDFC_INDIA_MESSAGE when currentLocation and updatedLocation are empty while location is disabled', async () => {
      let tree;
      await act(async () => {
        tree = renderer.create(
          <LoungesScreen
            {...defaultProps}
            currentLocation={{}}
            updatedLocation={{}}
            isLocationEnabled={false}
            connectionState={false}
          />
        );
      });

      const textNodes = tree.root.findAllByProps({ children: 'HDFC India Message' });
      expect(textNodes.length).toBeGreaterThan(0);
    });

    it('renders OfflineErrorMessage when lounges are undefined while offline', async () => {
      let tree;
      await act(async () => {
        tree = renderer.create(
          <LoungesScreen
            {...defaultProps}
            lounges={undefined}
            isLocationEnabled={true}
            currentLocation={{ lat: 13.08, lon: 80.27 }}
            connectionState={false}
          />
        );
      });

      expect(tree.root.findAllByType('OfflineErrorMessage')).toHaveLength(1);
    });

    it('renders FlatList_Lounges and CommonHeader in normal loaded state', async () => {
      let tree;
      await act(async () => {
        tree = renderer.create(<LoungesScreen {...defaultProps} />);
      });

      expect(tree.root.findByProps({ testID: 'FlatList_Lounges' })).toBeTruthy();
      expect(tree.root.findAllByType('CommonHeader')).toHaveLength(1);
    });
  });
});
