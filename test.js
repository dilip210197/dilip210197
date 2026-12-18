import React from 'react';
import renderer, { act } from 'react-test-renderer';
import {
  _trackScreen,
  _trackEventWithDetails,
} from '../common/analytics/analyticsTracking';
import { launchURL } from '../common/components/launchDialer';
import { getBenefitsCountryList } from '../common/utils/commonUtils';
import devConfig from '../common/config/devConfig';

// Globals required before BenefitScreen is evaluated
global.LanguageProvider = {
  getText: jest.fn((key) => key),
};

global.ThemeConfiguration = {
  navigatorFullScreenStyle: { topBar: { visible: false } },
  newHeaderNavigationBackgroundColor: '#002244',
};

// Mock redux connect so we test the raw component directly
jest.mock('react-redux', () => ({
  __esModule: true,
  connect: () => (Component) => Component,
}));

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

jest.mock('../common/components/Icon', () => 'Icon');
jest.mock('../common/components/Button', () => 'Button');
jest.mock('../common/components/OfflineErrorMessage', () => 'OfflineErrorMessage');
jest.mock('../common/components/GradientImage', () => 'GradientImage');
jest.mock('../common/components/LocationHeader', () => 'LocationHeader');
jest.mock('../common/components/CommonHeader', () => 'CommonHeader');
jest.mock('../common/components/CountryList', () => 'CountryList');

jest.mock('../common/assets/Privileges-Inactive.png', () => 1, { virtual: true });

jest.mock('../common/components/launchDialer', () => ({
  launchURL: jest.fn(),
}));

jest.mock('../common/utils/commonUtils', () => ({
  getBenefitsCountryList: jest.fn(() => [
    { country: 'India', findYourOffer: 'https://offers.example.com/in' },
    { country: 'United States', findYourOffer: 'https://offers.example.com/us' },
  ]),
}));

jest.mock('../common/config/devConfig', () => ({
  useRedesign: false,
}));

jest.mock('../common/constants/globalConstants', () => ({
  NAV_BAR_TOP_PADDING: 20,
  ANDROID_PADDING_BOTTOM: 10,
  HEADER_HEIGHT: 60,
}));

jest.mock('../common/constants/iconConstants', () => ({
  __esModule: true,
  default: {
    RIGHT_ARROW_ICON: 'RIGHT_ARROW_ICON',
    ACCOUNT_ACCESS_BANNER: 'ACCOUNT_ACCESS_BANNER',
  },
}));

jest.mock('../common/analytics/analyticsTracking', () => ({
  _trackScreen: jest.fn(),
  _trackEventWithDetails: jest.fn(),
}));

jest.mock('../common/analytics/trackingConstants', () => ({
  __esModule: true,
  ANALYTICS_BENEFITS: 'ANALYTICS_BENEFITS',
  COUNTRY_LIST_SCREEN: 'COUNTRY_LIST_SCREEN',
  default: {
    BENEFITS_SCREEN: 'BENEFITS_SCREEN',
    BENEFITS_VISIT_WEBSITE_BTN: 'BENEFITS_VISIT_WEBSITE_BTN',
  },
}));

const BenefitScreenModule = require('../modules/benefits/BenefitScreen');
const BenefitScreen = BenefitScreenModule.default || BenefitScreenModule;

describe('BenefitScreen', () => {
  const sampleCountry = {
    country: 'India',
    findYourOffer: 'https://offers.example.com/in',
  };

  let defaultProps;

  beforeEach(() => {
    jest.clearAllMocks();
    devConfig.useRedesign = false;
    defaultProps = {
      connectionState: true,
      currentCountry: 'India',
      componentId: 'BenefitScreenComponent',
      navigator: {},
      navigation: { navigate: jest.fn() },
    };
  });

  describe('static options & lifecycle', () => {
    it('returns ThemeConfiguration.navigatorFullScreenStyle from static options', () => {
      expect(BenefitScreen.options()).toEqual({ topBar: { visible: false } });
    });

    it('tracks BENEFITS_SCREEN on mount and removes backHandler on unmount', () => {
      let tree;
      act(() => {
        tree = renderer.create(<BenefitScreen {...defaultProps} />);
      });

      const instance = tree.getInstance();
      const removeMock = jest.fn();
      instance.backHandler = { remove: removeMock };

      expect(_trackScreen).toHaveBeenCalledWith('BENEFITS_SCREEN');
      expect(instance.state).toEqual({
        showBankSearchScreen: false,
        countryName: '',
        countryID: '',
        webURL: '',
      });

      act(() => {
        tree.unmount();
      });

      expect(removeMock).toHaveBeenCalledTimes(1);
    });
  });

  describe('rendering states', () => {
    it('renders OfflineErrorMessage when connectionState is false', () => {
      let tree;
      act(() => {
        tree = renderer.create(
          <BenefitScreen {...defaultProps} connectionState={false} />
        );
      });

      expect(tree.root.findAllByType('OfflineErrorMessage')).toHaveLength(1);
      expect(global.LanguageProvider.getText).toHaveBeenCalledWith(
        'offline_disabled_message'
      );
    });

    it('renders ScrollView, GradientImage, CommonHeader, and disabled Button when online with no country selected', () => {
      let tree;
      act(() => {
        tree = renderer.create(<BenefitScreen {...defaultProps} />);
      });

      expect(tree.root.findAllByType('GradientImage')).toHaveLength(1);
      expect(tree.root.findAllByType('CommonHeader')).toHaveLength(1);
      const button = tree.root.findByType('Button');
      expect(button.props.disabled).toBe(true);
      expect(global.LanguageProvider.getText).toHaveBeenCalledWith('search_country');
      expect(getBenefitsCountryList).toHaveBeenCalled();
    });

    it('hides GradientImage when devConfig.useRedesign is true', () => {
      devConfig.useRedesign = true;
      let tree;
      act(() => {
        tree = renderer.create(<BenefitScreen {...defaultProps} />);
      });

      expect(tree.root.findAllByType('GradientImage')).toHaveLength(0);
    });
  });

  describe('country selection & visit website interactions', () => {
    it('opens and closes country search modal via _searchCountry and _onToggleSearchScreen', () => {
      let tree;
      act(() => {
        tree = renderer.create(<BenefitScreen {...defaultProps} />);
      });

      const instance = tree.getInstance();

      act(() => {
        instance._searchCountry();
      });
      expect(instance.state.showBankSearchScreen).toBe(true);

      act(() => {
        instance._onToggleSearchScreen();
      });
      expect(instance.state.showBankSearchScreen).toBe(false);
    });

    it('updates state on _onItemSelected, enables Button, and closes modal', () => {
      let tree;
      act(() => {
        tree = renderer.create(<BenefitScreen {...defaultProps} />);
      });

      const instance = tree.getInstance();

      act(() => {
        instance._searchCountry();
      });

      act(() => {
        instance._onItemSelected(sampleCountry);
      });

      expect(instance.state).toEqual({
        showBankSearchScreen: false,
        countryName: 'India',
        countryID: 'India',
        webURL: 'https://offers.example.com/in',
      });

      const button = tree.root.findByType('Button');
      expect(button.props.disabled).toBe(false);
    });

    it('tracks event with country_name and launches URL in _visitWebSite', async () => {
      let tree;
      act(() => {
        tree = renderer.create(<BenefitScreen {...defaultProps} />);
      });

      const instance = tree.getInstance();

      act(() => {
        instance._onItemSelected(sampleCountry);
      });

      await act(async () => {
        await instance._visitWebSite();
      });

      expect(_trackEventWithDetails).toHaveBeenCalledWith(
        'ANALYTICS_BENEFITS',
        'BENEFITS_VISIT_WEBSITE_BTN',
        { country_name: 'India' }
      );
      expect(launchURL).toHaveBeenCalledWith('https://offers.example.com/in');
    });
  });
});
