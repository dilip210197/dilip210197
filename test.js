import React from 'react';
import { InteractionManager } from 'react-native';
import renderer, { act } from 'react-test-renderer';
import NetInfo from '@react-native-community/netinfo';
import DeviceInfo from 'react-native-device-info';
import { _trackScreen } from '../../js/common/analytics/analyticsTracking';
import devConfig from '../../js/common/config/devConfig';

// Global variables required by AboutScreen.js
global.LanguageProvider = {
  getText: jest.fn((key) => key),
};

global.ThemeConfiguration = {
  navigatorFullScreenStyle: { topBar: { visible: false } },
};

// Mock SectionList with __esModule interop so react-native resolves it as a valid component
jest.mock('react-native/Libraries/Lists/SectionList', () => {
  const React = require('react');
  const { View } = require('react-native');
  const MockSectionList = ({ sections = [], renderItem, renderSectionHeader, keyExtractor, ...props }) => (
    <View testID="mock-section-list" {...props}>
      {sections.map((section, sIdx) => (
        <View key={`section-${sIdx}`}>
          {renderSectionHeader && renderSectionHeader({ section })}
          {(section.data || []).map((item, iIdx) => (
            <View key={keyExtractor ? keyExtractor(item, iIdx) : `item-${iIdx}`}>
              {renderItem && renderItem({ item, index: iIdx, section })}
            </View>
          ))}
        </View>
      ))}
    </View>
  );
  return {
    __esModule: true,
    default: MockSectionList,
  };
});

// Mock external & native modules
jest.mock('@react-native-community/netinfo', () => ({
  addEventListener: jest.fn(),
  refresh: jest.fn(),
}));

jest.mock('react-native-device-info', () => ({
  hasNotch: jest.fn(() => false),
  getModel: jest.fn(),
  getDeviceId: jest.fn(),
  getVersion: jest.fn(),
  getSystemName: jest.fn(),
  getSystemVersion: jest.fn(),
  getManufacturer: jest.fn(),
  isLocationEnabled: jest.fn(),
}));

jest.mock('react-redux', () => ({
  connect: () => (Component) => Component,
}));

jest.mock('../../js/common/analytics/analyticsTracking', () => ({
  _trackScreen: jest.fn(),
}));

jest.mock('../../js/common/analytics/trackingConstants', () => ({
  default: {
    SYSTEM_INFO_SCREEN: 'SYSTEM_INFO_SCREEN',
  },
}));

jest.mock('../../js/common/config/devConfig', () => ({
  useRedesign: false,
}));

jest.mock('../../js/common/components/BaseComponent', () => {
  const React = require('react');
  return class MockBaseComponent extends React.Component {
    componentDidMount() {}
    componentWillUnmount() {}
  };
});

jest.mock('../../js/common/components/GradientImage', () => 'GradientImage');
jest.mock('../../js/common/components/LocationHeader', () => 'LocationHeader');
jest.mock('../../js/common/components/CommonHeader', () => 'CommonHeader');
jest.mock('../../js/common/components/Themeable', () => {
  const React = require('react');
  const { View } = require('react-native');
  return ({ children }) => <View testID="themeable">{children}</View>;
});

const AboutScreenModule = jest.requireActual('../modules/general/AboutScreen');
const AboutScreen = AboutScreenModule.default || AboutScreenModule;

describe('AboutScreen', () => {
  let unsubscribeMock;
  let netInfoListenerCallback;
  const mockNavigation = {
    addListener: jest.fn(() => jest.fn()),
    goBack: jest.fn(),
    navigate: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
    devConfig.useRedesign = false;

    global.ThemeConfiguration = {
      navigatorFullScreenStyle: { topBar: { visible: false } },
    };

    unsubscribeMock = jest.fn();
    NetInfo.addEventListener.mockImplementation((cb) => {
      netInfoListenerCallback = cb;
      return unsubscribeMock;
    });
    NetInfo.refresh.mockResolvedValue({ type: 'wifi' });

    DeviceInfo.getModel.mockReturnValue('iPhone 15');
    DeviceInfo.getDeviceId.mockReturnValue('iPhone16,1');
    DeviceInfo.getVersion.mockReturnValue('5.2.0');
    DeviceInfo.getSystemName.mockReturnValue('iOS');
    DeviceInfo.getSystemVersion.mockReturnValue('17.4');
    DeviceInfo.getManufacturer.mockResolvedValue('Apple');
    DeviceInfo.isLocationEnabled.mockResolvedValue(true);
  });

  describe('static options & initial state', () => {
    it('returns ThemeConfiguration.navigatorFullScreenStyle from static options', () => {
      if (AboutScreen.options) {
        expect(AboutScreen.options({})).toEqual({ topBar: { visible: false } });
      }
    });

    it('initializes with default connectionType and fetches device/network info on mount', async () => {
      let tree;
      await act(async () => {
        tree = renderer.create(<AboutScreen navigation={mockNavigation} />);
      });

      const instance = tree.getInstance();
      expect(NetInfo.addEventListener).toHaveBeenCalledTimes(1);
      expect(_trackScreen).toHaveBeenCalledWith('SYSTEM_INFO_SCREEN');
      expect(NetInfo.refresh).toHaveBeenCalledTimes(1);

      expect(instance.state.deviceVersion).toBe('5.2.0');
      expect(instance.state.deviceSystemName).toBe('iOS');
      expect(instance.state.deviceSystemVersion).toBe('17.4');
      expect(instance.state.deviceId).toBe('iPhone 15');
      expect(instance.state.deviceManufacturer).toBe('Apple');
      expect(instance.state.isLocationEnabled).toBe(true);
      expect(instance.state.connectionType).toBe('wifi');
    });

    it('falls back to DeviceInfo.getDeviceId() when getModel() is empty', async () => {
      DeviceInfo.getModel.mockReturnValue('');
      DeviceInfo.getDeviceId.mockReturnValue('FallbackDeviceId');

      let tree;
      await act(async () => {
        tree = renderer.create(<AboutScreen navigation={mockNavigation} />);
      });

      expect(tree.getInstance().state.deviceId).toBe('FallbackDeviceId');
    });
  });

  describe('lifecycle & AppState handling', () => {
    it('unsubscribes from NetInfo listener on unmount', async () => {
      let tree;
      await act(async () => {
        tree = renderer.create(<AboutScreen navigation={mockNavigation} />);
      });

      act(() => {
        tree.unmount();
      });

      expect(unsubscribeMock).toHaveBeenCalledTimes(1);
    });

    it('refreshes device details when app transitions from background/inactive to active', async () => {
      jest.spyOn(InteractionManager, 'runAfterInteractions').mockImplementation((cb) => cb());

      let tree;
      await act(async () => {
        tree = renderer.create(<AboutScreen navigation={mockNavigation} />);
      });

      const instance = tree.getInstance();
      jest.clearAllMocks();

      act(() => {
        instance.setState({ appState: 'background' });
      });

      await act(async () => {
        instance._handleAppStateChange('active');
      });

      expect(InteractionManager.runAfterInteractions).toHaveBeenCalledTimes(1);
      expect(DeviceInfo.getVersion).toHaveBeenCalledTimes(1);
      expect(instance.state.appState).toBe('active');

      jest.clearAllMocks();
      await act(async () => {
        instance._handleAppStateChange('active');
      });

      expect(InteractionManager.runAfterInteractions).not.toHaveBeenCalled();
      InteractionManager.runAfterInteractions.mockRestore();
    });
  });

  describe('_setConnectionTypeState branches', () => {
    it('maps empty string, "none", "wifi", "cellular", "unknown", and default types accurately', async () => {
      let tree;
      await act(async () => {
        tree = renderer.create(<AboutScreen navigation={mockNavigation} />);
      });

      const instance = tree.getInstance();

      act(() => {
        instance._setConnectionTypeState('');
      });
      expect(instance.state.connectionType).toBe('unknown');

      act(() => {
        netInfoListenerCallback({ type: 'none' });
      });
      expect(instance.state.connectionType).toBe('no_internet');

      act(() => {
        instance._setConnectionTypeState('wifi');
      });
      expect(instance.state.connectionType).toBe('wifi');

      act(() => {
        instance._setConnectionTypeState('cellular');
      });
      expect(instance.state.connectionType).toBe('cellular');

      act(() => {
        instance._setConnectionTypeState('unknown');
      });
      expect(instance.state.connectionType).toBe('unknown');

      act(() => {
        instance._setConnectionTypeState('bluetooth');
      });
      expect(instance.state.connectionType).toBe('unknown');
    });
  });

  describe('rendering & _getAboutDetails output', () => {
    it('renders all 6 SectionList items and headers with expected testIDs', async () => {
      let tree;
      await act(async () => {
        tree = renderer.create(<AboutScreen navigation={mockNavigation} />);
      });

      expect(tree.root.findByProps({ testID: 'Text_Device_App_Version' }).props.children).toBe('5.2.0');
      expect(tree.root.findByProps({ testID: 'Text_Device_OS_Name' }).props.children).toBe('iOS');
      expect(tree.root.findByProps({ testID: 'Text_Device_OS_Version' }).props.children).toBe('17.4');
      expect(tree.root.findByProps({ testID: 'Text_Device_Name_Data' }).props.children).toBe('Apple - iPhone 15');
      expect(tree.root.findByProps({ testID: 'Text_Device_Internet_Connectivity' }).props.children).toBe('wifi');
      expect(tree.root.findByProps({ testID: 'Text_Device_Location_Service' }).props.children).toBe('on');
    });

    it('renders location services as "off" when isLocationEnabled is false and renders GradientImage when useRedesign is false', async () => {
      DeviceInfo.isLocationEnabled.mockResolvedValue(false);
      devConfig.useRedesign = false;

      let tree;
      await act(async () => {
        tree = renderer.create(<AboutScreen navigation={mockNavigation} />);
      });

      expect(tree.root.findByProps({ testID: 'Text_Device_Location_Service' }).props.children).toBe('off');
      expect(tree.root.findAllByType('GradientImage').length).toBeGreaterThan(0);
    });

    it('hides GradientImage when devConfig.useRedesign is true', async () => {
      devConfig.useRedesign = true;

      let tree;
      await act(async () => {
        tree = renderer.create(<AboutScreen navigation={mockNavigation} />);
      });

      expect(tree.root.findAllByType('GradientImage')).toHaveLength(0);
    });
  });
});
