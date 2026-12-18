import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { _trackScreen } from '../common/analytics/analyticsTracking';
import { getItemCount } from '../common/utils/favoriteUtils';
import devConfig from '../common/config/devConfig';

// Globals required before FavoriteScreen is evaluated
global.LanguageProvider = {
  getText: jest.fn((key) => key),
};

global.ThemeConfiguration = {
  DEFAULT_SPACING_TWENTY: 20,
  DEFAULT_SPACING_TWENTY_FIVE: 25,
  TEXT_SIZE_MEDIUM: 14,
};

global.KillSwitch = {
  moduleProperties: {
    lounges: { isEnabled: true },
    privileges: { isEnabled: true },
    ATMFinder: { isEnabled: true },
    dining: { isEnabled: true },
  },
};

// Mock react-redux connect so we test the raw component directly
jest.mock('react-redux', () => ({
  __esModule: true,
  connect: () => (Component) => Component,
}));

jest.mock('../common/components/Themeable', () => {
  const React = require('react');
  const { View } = require('react-native');
  return ({ children }) => <View testID="themeable">{children}</View>;
});

jest.mock('../modules/lounges/LoungesScreen', () => 'LoungesScreen');
jest.mock('../common/components/LocationHeader', () => 'LocationHeader');
jest.mock('../common/components/CommonHeader', () => 'CommonHeader');
jest.mock('../common/components/CarouselButtons', () => 'CarouselButtons');
jest.mock('../modules/privilege/PrivilegeScreen', () => 'PrivilegeScreen');
jest.mock('../modules/atmFinder/ATMFinderScreen', () => 'ATMFinderScreen');
jest.mock('../modules/globalDining/DiningScreen', () => 'DiningScreen');
jest.mock('../common/components/NoFavoriteCard', () => 'NoFavoriteCard');
jest.mock('../common/components/DCIActivityIndicator', () => 'ActivityIndicator');
jest.mock('../common/components/GradientImage', () => 'GradientImage');

jest.mock('../common/config/devConfig', () => ({
  useRedesign: false,
}));

jest.mock('../common/constants/iconConstants', () => ({
  __esModule: true,
  default: {
    FAVORITES_BANNER: 'FAVORITES_BANNER',
  },
}));

jest.mock('../common/constants/globalConstants', () => ({
  HEADER_HEIGHT: 60,
}));

jest.mock('../common/analytics/analyticsTracking', () => ({
  _trackScreen: jest.fn(),
}));

jest.mock('../common/analytics/trackingConstants', () => ({
  __esModule: true,
  default: {
    FAVORITE_SCREEN: 'FAVORITE_SCREEN',
  },
}));

jest.mock('../common/utils/favoriteUtils', () => ({
  getItemCount: jest.fn((countsToFetch, currentCounts, cb) => {
    cb([1, 2, 3, 4], false);
  }),
}));

const FavoriteScreenModule = require('../modules/favorite/FavoriteScreen');
const FavoriteScreen = FavoriteScreenModule.default || FavoriteScreenModule;

describe('FavoriteScreen', () => {
  const mockNavigation = {
    push: jest.fn(),
    navigate: jest.fn(),
  };

  let defaultProps;

  beforeEach(() => {
    jest.clearAllMocks();
    devConfig.useRedesign = false;
    global.KillSwitch.moduleProperties = {
      lounges: { isEnabled: true },
      privileges: { isEnabled: true },
      ATMFinder: { isEnabled: true },
      dining: { isEnabled: true },
    };

    // Default synchronous mock that keeps isFavoriteLoading false after mount
    getItemCount.mockImplementation((countsToFetch, currentCounts, cb) => {
      cb([1, 2, 3, 4], false);
    });

    defaultProps = {
      recentFavoriteItem: null,
      componentId: 'FavoriteScreenComponent',
      onBackNavPress: jest.fn(),
      navigation: mockNavigation,
    };
  });

  describe('lifecycle & default key selection', () => {
    it('tracks FAVORITE_SCREEN, fetches counts on mount, and cleans up on unmount', () => {
      let tree;
      act(() => {
        tree = renderer.create(<FavoriteScreen {...defaultProps} />);
      });

      const instance = tree.getInstance();
      const removeMock = jest.fn();
      instance.navigationEventListener = { remove: removeMock };

      expect(instance._isMounted).toBe(true);
      expect(_trackScreen).toHaveBeenCalledWith('FAVORITE_SCREEN');
      expect(getItemCount).toHaveBeenCalledTimes(1);
      expect(instance.state.key).toBe('Lounges');
      expect(instance.state.isFavoriteLoading).toBe(false);

      act(() => {
        tree.unmount();
      });

      expect(instance._isMounted).toBe(false);
      expect(removeMock).toHaveBeenCalledTimes(1);
    });

    it('refetches favorite counts on componentDidAppear and when recentFavoriteItem changes', () => {
      let tree;
      act(() => {
        tree = renderer.create(<FavoriteScreen {...defaultProps} />);
      });
      jest.clearAllMocks();

      act(() => {
        tree.getInstance().componentDidAppear();
      });
      expect(getItemCount).toHaveBeenCalledTimes(1);

      act(() => {
        tree.update(
          <FavoriteScreen {...defaultProps} recentFavoriteItem="DCI001" />
        );
      });
      expect(getItemCount).toHaveBeenCalledTimes(2);
    });

    it('selects fallback default keys based on KillSwitch flags', () => {
      global.KillSwitch.moduleProperties.lounges.isEnabled = false;
      let tree;
      act(() => {
        tree = renderer.create(<FavoriteScreen {...defaultProps} />);
      });
      expect(tree.getInstance().state.key).toBe('Privileges');

      global.KillSwitch.moduleProperties.privileges.isEnabled = false;
      act(() => {
        tree = renderer.create(<FavoriteScreen {...defaultProps} />);
      });
      expect(tree.getInstance().state.key).toBe('ATMs');

      global.KillSwitch.moduleProperties.ATMFinder.isEnabled = false;
      act(() => {
        tree = renderer.create(<FavoriteScreen {...defaultProps} />);
      });
      expect(tree.getInstance().state.key).toBe('Dining');
    });
  });

  describe('rendering states', () => {
    it('renders ActivityIndicator while isFavoriteLoading is true', () => {
      getItemCount.mockImplementation(() => {
        // Leave loading state untouched
      });

      let tree;
      act(() => {
        tree = renderer.create(<FavoriteScreen {...defaultProps} />);
      });

      expect(tree.root.findAllByType('ActivityIndicator')).toHaveLength(1);
    });

    it('renders NoFavoriteCard when total favorite count sum is 0', () => {
      getItemCount.mockImplementation((countsToFetch, currentCounts, cb) => {
        cb([0, 0, 0, 0], false);
      });

      let tree;
      act(() => {
        tree = renderer.create(<FavoriteScreen {...defaultProps} />);
      });

      expect(tree.root.findAllByType('NoFavoriteCard')).toHaveLength(1);
      expect(tree.root.findAllByType('CommonHeader')).toHaveLength(1);
    });

    it('renders GradientImage when useRedesign is false and hides it when true', () => {
      let tree;
      act(() => {
        tree = renderer.create(<FavoriteScreen {...defaultProps} />);
      });
      expect(tree.root.findAllByType('GradientImage')).toHaveLength(1);

      devConfig.useRedesign = true;
      act(() => {
        tree = renderer.create(<FavoriteScreen {...defaultProps} />);
      });
      expect(tree.root.findAllByType('GradientImage')).toHaveLength(0);
    });
  });

  describe('category switching & navigation', () => {
    it('renders LoungesScreen by default and switches between Privileges, ATMs, and Dining', () => {
      let tree;
      act(() => {
        tree = renderer.create(<FavoriteScreen {...defaultProps} />);
      });

      const instance = tree.getInstance();
      expect(tree.root.findAllByType('LoungesScreen')).toHaveLength(1);

      act(() => {
        instance._filterByCategory({ key: 'Privileges' });
      });
      expect(tree.root.findAllByType('PrivilegeScreen')).toHaveLength(1);

      act(() => {
        instance._filterByCategory({ key: 'ATMs' });
      });
      expect(tree.root.findAllByType('ATMFinderScreen')).toHaveLength(1);

      act(() => {
        instance._filterByCategory({ key: 'Dining' });
      });
      expect(tree.root.findAllByType('DiningScreen')).toHaveLength(1);

      // Default branch returns empty View
      act(() => {
        instance._filterByCategory({ key: 'Unknown' });
      });
      expect(tree.root.findAllByType('DiningScreen')).toHaveLength(0);
    });

    it('calls navigation.push in _redirectToScreen', () => {
      let tree;
      act(() => {
        tree = renderer.create(<FavoriteScreen {...defaultProps} />);
      });

      act(() => {
        tree.getInstance()._redirectToScreen('LOUNGES_DETAILS_SCREEN', 'Details', {});
      });

      expect(mockNavigation.push).toHaveBeenCalledWith('LOUNGES_DETAILS_SCREEN', {});
    });

    it('fetches a specific favorite list when listName is passed to _getFavoriteCount', () => {
      let tree;
      act(() => {
        tree = renderer.create(<FavoriteScreen {...defaultProps} />);
      });
      jest.clearAllMocks();

      act(() => {
        tree.getInstance()._getFavoriteCount('LoungesFavoriteListItems');
      });

      expect(getItemCount).toHaveBeenCalledWith(
        ['LoungesFavoriteListItems'],
        expect.any(Array),
        expect.any(Function)
      );
    });
  });
});
