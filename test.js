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
        (node) =>
          node.type === 'View' &&
          node.props.testID &&
          node.props.testID.startsWith('tab-screen-')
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
        (node) =>
          node.type === 'View' &&
          node.props.testID &&
          node.props.testID.startsWith('tab-screen-')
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
        (node) =>
          node.type === 'View' &&
          node.props.testID &&
          node.props.testID.startsWith('tab-screen-')
      );

      tabScreens.forEach((screen) => {
        const { tabBarIcon } = screen.props.options;
        expect(typeof tabBarIcon).toBe('function');

        let focusedView;
        let unfocusedView;
        act(() => {
          focusedView = renderer.create(tabBarIcon({ focused: true, color: '#004C97' }));
          unfocusedView = renderer.create(tabBarIcon({ focused: false, color: '#8E8E93' }));
        });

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
      let logoHeader;
      act(() => {
        logoHeader = renderer.create(headerLeft({ canGoBack: false }));
      });
      expect(logoHeader.root.findByProps({ testID: 'dci_logo' })).toBeTruthy();

      // 2. When canGoBack is true -> renders back pill button
      let backHeader;
      act(() => {
        backHeader = renderer.create(headerLeft({ canGoBack: true }));
      });
      const backButton = backHeader.root.findByProps({ testID: 'header_back_button' });
      expect(backButton).toBeTruthy();

      // 3. headerRight -> opens drawer on press
      let rightHeader;
      act(() => {
        rightHeader = renderer.create(headerRight());
      });
      const menuButton = rightHeader.root.findByProps({ testID: 'header_menu_button' });
      expect(menuButton).toBeTruthy();
      expect(typeof menuButton.props.onPress).toBe('function');
      act(() => {
        menuButton.props.onPress();
      });
    });
  });
});
