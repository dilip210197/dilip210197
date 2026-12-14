import React from 'react';
import { I18nManager, Platform } from 'react-native';
import renderer, { act } from 'react-test-renderer';
import Preference from 'react-native-preference';

// Mock native modules triggered by transitive screen imports
jest.mock('@react-native-community/netinfo', () => ({
  fetch: jest.fn(() => Promise.resolve({ isConnected: true })),
  addEventListener: jest.fn(() => jest.fn()),
  useNetInfo: jest.fn(() => ({ isConnected: true })),
}));

// Mock React Navigation libraries
jest.mock('@react-navigation/bottom-tabs', () => {
  const React = require('react');
  const { View } = require('react-native');
  return {
    createBottomTabNavigator: jest.fn(() => {
      const Navigator = ({ children, screenOptions, ...props }) => (
        <View testID="tab-navigator" screenOptions={screenOptions} {...props}>
          {children}
        </View>
      );
      const Screen = ({ children, name, component: Component, options, ...props }) => (
        <View testID={`tab-screen-${name}`} options={options} {...props}>
          {Component ? <Component /> : children}
        </View>
      );
      return { Navigator, Screen };
    }),
  };
});

jest.mock('@react-navigation/drawer', () => {
  const React = require('react');
  const { View } = require('react-native');
  return {
    createDrawerNavigator: jest.fn(() => {
      const Navigator = ({ children, screenOptions, drawerContent, ...props }) => (
        <View testID="drawer-navigator" screenOptions={screenOptions} {...props}>
          {drawerContent && drawerContent({ navigation: { closeDrawer: jest.fn() } })}
          {children}
        </View>
      );
      const Screen = ({ children, name, component: Component, options, ...props }) => {
        const mockProps = {
          navigation: { openDrawer: jest.fn(), goBack: jest.fn(), getParent: jest.fn() },
          route: { name: 'HOME_SCREEN' },
        };
        return (
          <View testID={`drawer-screen-${name}`} options={options} {...props}>
            {typeof children === 'function' ? children(mockProps) : Component ? <Component /> : children}
          </View>
        );
      };
      return { Navigator, Screen };
    }),
  };
});

jest.mock('@react-navigation/native-stack', () => {
  const React = require('react');
  const { View } = require('react-native');
  return {
    createNativeStackNavigator: jest.fn(() => {
      const Navigator = ({ children, screenOptions, ...props }) => {
        const resolvedOptions =
          typeof screenOptions === 'function'
            ? screenOptions({
                navigation: { openDrawer: jest.fn(), goBack: jest.fn(), getParent: jest.fn() },
                route: { name: 'HOME_SCREEN' },
              })
            : screenOptions;
        return (
          <View testID="stack-navigator" screenOptions={resolvedOptions} {...props}>
            {children}
          </View>
        );
      };
      const Screen = ({ name, component: Component, options, ...props }) => (
        <View testID={`stack-screen-${name}`} options={options} {...props}>
          {Component ? <Component /> : null}
        </View>
      );
      return { Navigator, Screen };
    }),
  };
});

jest.mock('@react-navigation/elements', () => ({
  HeaderBackButton: 'HeaderBackButton',
}));

jest.mock('react-native-safe-area-context', () => {
  const React = require('react');
  return {
    withSafeAreaInsets: (Component) => (props) => (
      <Component {...props} insets={{ top: 20, bottom: 34, left: 0, right: 0 }} />
    ),
  };
});

jest.mock('react-native-preference', () => ({
  get: jest.fn(),
  set: jest.fn(),
}));

jest.mock('../common/config/devConfig', () => ({
  useRedesign: true,
}));

jest.mock('../common/components/Icon', () => 'Icon');
jest.mock('../common/components/Themeable', () => {
  const React = require('react');
  const { View } = require('react-native');
  return ({ children }) => <View testID="themeable-wrapper">{children}</View>;
});
jest.mock('../common/components/drawer/Drawer', () => 'DrawerItems');

jest.mock('../common/styles/theme', () => ({
  getTheme: jest.fn(() => ({
    navBarTextColor: '#000000',
    moduleHeaderFontFamily: 'System',
    moduleHeaderTitleColor: '#111111',
    newHeaderNavigationBackgroundColor: '#FFFFFF',
    newHeaderPrimaryTitleColor: '#004C97',
    newHeaderBodyMediumFontFamily: 'System',
  })),
}));

jest.mock('../common/utils/commonUtils', () => ({
  getIcon: jest.fn((iconName) => ({ uri: iconName })),
}));

// Mock all screen modules required inside stack navigators
const mockScreen = () => {
  const React = require('react');
  const { View } = require('react-native');
  return () => <View />;
};

jest.mock('../../js/modules/home/HomeScreen', () => ({ default: mockScreen() }));
jest.mock('../../js/modules/globalDining/DiningScreen', () => ({ default: mockScreen() }));
jest.mock('../../js/common/components/MerchantOffersScreen', () => ({ default: mockScreen() }));
jest.mock('../../js/modules/globalDining/DiningDetailsScreen', () => ({ default: mockScreen() }));
jest.mock('../../js/modules/map/HomeMapScreen', () => ({ default: mockScreen() }));
jest.mock('../../js/modules/hotelBooking/HotelBookingScreen', () => ({ default: mockScreen() }));
jest.mock('../../js/modules/atmFinder/ATMFinderScreen', () => ({ default: mockScreen() }));
jest.mock('../../js/modules/favorite/FavoritesScreen', () => ({ default: mockScreen() }));
jest.mock('../../js/modules/accountAccess/AccountAccessScreen', () => ({ default: mockScreen() }));
jest.mock('../../js/modules/tools/currencyConverter/CurrencyConverterScreen', () => ({ default: mockScreen() }));
jest.mock('../../js/modules/tools/tipCalculator/TipCalculatorScreen', () => ({ default: mockScreen() }));
jest.mock('../../js/modules/tools/cardAcceptance/CardAcceptanceScreen', () => ({ default: mockScreen() }));
jest.mock('../../js/common/offline/OfflineUtils', () => ({ default: mockScreen() }));
jest.mock('../../js/modules/settings/notifications/NotificationScreen', () => ({ default: mockScreen() }));
jest.mock('../../js/modules/preferences/PreferencesScreen', () => ({ default: mockScreen() }));
jest.mock('../../js/modules/binEntry/BinEntryScreen', () => ({ default: mockScreen() }));
jest.mock('../../js/modules/general/ContactScreen', () => ({ default: mockScreen() }));
jest.mock('../../js/modules/contactIssuer/ContactIssuerAdapter', () => ({ default: mockScreen() }));
jest.mock('../../js/modules/general/TermsScreen', () => ({ default: mockScreen() }));
jest.mock('../../js/modules/general/AboutScreen', () => ({ default: mockScreen() }));
jest.mock('../../js/common/components/DCIWebView', () => ({ default: mockScreen() }));
jest.mock('../../js/modules/atmFinder/ATMFinderDetailsScreen', () => ({ default: mockScreen() }));
jest.mock('../../js/modules/settings/offline/ATMDownloadScreen', () => ({ default: mockScreen() }));
jest.mock('../../js/modules/hotelBooking/HotelDetailsScreen', () => ({ default: mockScreen() }));
jest.mock('../../js/modules/carRentals/CarRentalsScreen', () => ({ default: mockScreen() }));
jest.mock('../../js/modules/general/CustomerFAQ', () => ({ default: mockScreen() }));
jest.mock('../../js/modules/map/MapScreen', () => ({ default: mockScreen() }));
jest.mock('../../js/modules/lounges/LoungesScreen', () => ({ default: mockScreen() }));
jest.mock('../../js/modules/lounges/LoungesDetailsScreen', () => ({ default: mockScreen() }));
jest.mock('../../js/modules/benefits/BenefitsScreen', () => ({ default: mockScreen() }));
jest.mock('../../js/modules/general/InfoScreen', () => ({ default: mockScreen() }));

// Global KillSwitch & LanguageProvider used inside HomeTabNavigator
global.KillSwitch = {
  moduleProperties: {
    lounges: { isEnabled: true },
    benefits: { isEnabled: true },
  },
};

global.LanguageProvider = {
  getText: jest.fn((key) => key),
};

const HomeTabNavigatorModule = jest.requireActual('../common/components/HomeTabNavigator');
const HomeTabNavigator = HomeTabNavigatorModule.default || HomeTabNavigatorModule;

describe('HomeTabNavigator', () => {
  const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

  beforeEach(() => {
    jest.clearAllMocks();
    I18nManager.isRTL = false;
    Platform.OS = 'ios';
    global.KillSwitch.moduleProperties.lounges.isEnabled = true;
    global.KillSwitch.moduleProperties.benefits.isEnabled = true;
  });

  describe('initial state and rendering', () => {
    it('renders correctly and initializes badge state', async () => {
      Preference.get.mockResolvedValue('1700000000000');
      jest.spyOn(Date, 'now').mockReturnValue(1700000000000 + THIRTY_DAYS_MS + 1000);

      let tree;
      await act(async () => {
        tree = renderer.create(<HomeTabNavigator />);
      });

      const instance = tree.getInstance();
      expect(instance.state.showBadge).toBe(false);
      expect(tree.toJSON()).toBeTruthy();

      Date.now.mockRestore();
    });

    it('sets drawerPosition to "right" when I18nManager.isRTL is false and "left" when true', async () => {
      Preference.get.mockResolvedValue(null);

      I18nManager.isRTL = false;
      let ltrTree;
      await act(async () => {
        ltrTree = renderer.create(<HomeTabNavigator />);
      });
      const ltrDrawer = ltrTree.root.findByProps({ testID: 'drawer-navigator' });
      expect(ltrDrawer.props.screenOptions.drawerPosition).toBe('right');

      I18nManager.isRTL = true;
      let rtlTree;
      await act(async () => {
        rtlTree = renderer.create(<HomeTabNavigator />);
      });
      const rtlDrawer = rtlTree.root.findByProps({ testID: 'drawer-navigator' });
      expect(rtlDrawer.props.screenOptions.drawerPosition).toBe('left');
    });
  });

  describe('componentDidMount badge timestamp logic', () => {
    it('sets new timestamp in Preference and sets showBadge to true when no timestamp exists', async () => {
      const mockNow = 1700000000000;
      jest.spyOn(Date, 'now').mockReturnValue(mockNow);
      Preference.get.mockResolvedValue(null);
      Preference.set.mockResolvedValue();

      let tree;
      await act(async () => {
        tree = renderer.create(<HomeTabNavigator />);
      });

      expect(Preference.get).toHaveBeenCalledWith('LOUNGE_BADGE_TIMESTAMP_KEY');
      expect(Preference.set).toHaveBeenCalledWith('LOUNGE_BADGE_TIMESTAMP_KEY', mockNow.toString());
      expect(tree.getInstance().state.showBadge).toBe(true);

      Date.now.mockRestore();
    });

    it('sets showBadge to true when existing timestamp is less than 30 days old', async () => {
      const mockNow = 1700000000000;
      const tenDaysAgo = (mockNow - 10 * 24 * 60 * 60 * 1000).toString();
      jest.spyOn(Date, 'now').mockReturnValue(mockNow);
      Preference.get.mockResolvedValue(tenDaysAgo);

      let tree;
      await act(async () => {
        tree = renderer.create(<HomeTabNavigator />);
      });

      expect(Preference.set).not.toHaveBeenCalled();
      expect(tree.getInstance().state.showBadge).toBe(true);

      Date.now.mockRestore();
    });

    it('sets showBadge to false when existing timestamp is older than 30 days', async () => {
      const mockNow = 1700000000000;
      const fortyDaysAgo = (mockNow - THIRTY_DAYS_MS - 1000).toString();
      jest.spyOn(Date, 'now').mockReturnValue(mockNow);
      Preference.get.mockResolvedValue(fortyDaysAgo);

      let tree;
      await act(async () => {
        tree = renderer.create(<HomeTabNavigator />);
      });

      expect(Preference.set).not.toHaveBeenCalled();
      expect(tree.getInstance().state.showBadge).toBe(false);

      Date.now.mockRestore();
    });
  });

  describe('tab visibility based on KillSwitch flags', () => {
    it('renders Home, Lounges, and Benefits tabs when both KillSwitch flags are enabled', async () => {
      Preference.get.mockResolvedValue(null);
      global.KillSwitch.moduleProperties.lounges.isEnabled = true;
      global.KillSwitch.moduleProperties.benefits.isEnabled = true;

      let tree;
      await act(async () => {
        tree = renderer.create(<HomeTabNavigator />);
      });

      const tabNavigator = tree.root.findByProps({ testID: 'tab-navigator' });
      const tabScreens = tabNavigator.findAll(
        (node) => node.props.testID && node.props.testID.startsWith('tab-screen-')
      );

      expect(tabScreens).toHaveLength(3);
    });

    it('hides Lounges and Benefits tabs when KillSwitch flags are false', async () => {
      Preference.get.mockResolvedValue(null);
      global.KillSwitch.moduleProperties.lounges.isEnabled = false;
      global.KillSwitch.moduleProperties.benefits.isEnabled = false;

      let tree;
      await act(async () => {
        tree = renderer.create(<HomeTabNavigator />);
      });

      const tabNavigator = tree.root.findByProps({ testID: 'tab-navigator' });
      const tabScreens = tabNavigator.findAll(
        (node) => node.props.testID && node.props.testID.startsWith('tab-screen-')
      );

      expect(tabScreens).toHaveLength(1);
    });
  });

  describe('tabBarIcon rendering (focused vs unfocused)', () => {
    it('renders active and inactive tab icons without crashing', async () => {
      Preference.get.mockResolvedValue(null);

      let tree;
      await act(async () => {
        tree = renderer.create(<HomeTabNavigator />);
      });

      const tabNavigator = tree.root.findByProps({ testID: 'tab-navigator' });
      const tabScreens = tabNavigator.findAll(
        (node) => node.props.testID && node.props.testID.startsWith('tab-screen-')
      );

      tabScreens.forEach((screen) => {
        const { tabBarIcon } = screen.props.options;
        expect(typeof tabBarIcon).toBe('function');

        const focusedView = renderer.create(tabBarIcon({ focused: true, color: '#004C97' }));
        const unfocusedView = renderer.create(tabBarIcon({ focused: false, color: '#8E8E93' }));

        expect(focusedView.toJSON()).toBeTruthy();
        expect(unfocusedView.toJSON()).toBeTruthy();
      });
    });
  });

  describe('stack headerLeft and headerRight interactions', () => {
    it('renders DCI logo on HOME_SCREEN when !canGoBack, and back/home pill button on other screens', async () => {
      Preference.get.mockResolvedValue(null);

      let tree;
      await act(async () => {
        tree = renderer.create(<HomeTabNavigator />);
      });

      const stackNavigator = tree.root.findAllByProps({ testID: 'stack-navigator' })[0];
      const { headerLeft, headerRight } = stackNavigator.props.screenOptions;

      // 1. On HOME_SCREEN with !canGoBack -> renders DCI logo
      const logoHeader = renderer.create(headerLeft({ canGoBack: false }));
      expect(logoHeader.root.findByProps({ testID: 'dci_logo' })).toBeTruthy();

      // 2. When canGoBack is true -> renders back pill button
      const backHeader = renderer.create(headerLeft({ canGoBack: true }));
      const backButton = backHeader.root.findByProps({ testID: 'header_back_button' });
      expect(backButton).toBeTruthy();

      // 3. headerRight -> opens drawer on press
      const rightHeader = renderer.create(headerRight());
      const menuButton = rightHeader.root.findByProps({ testID: 'header_menu_button' });
      expect(menuButton).toBeTruthy();
      expect(typeof menuButton.props.onPress).toBe('function');
      menuButton.props.onPress();
    });
  });
});
