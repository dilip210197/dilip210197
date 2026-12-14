const Screen = ({ name, component: Component, options, ...props }) => {
        const mockNavigation = {
          addListener: jest.fn(() => jest.fn()),
          navigate: jest.fn(),
          goBack: jest.fn(),
          openDrawer: jest.fn(),
          getParent: jest.fn(),
        };
        return (
          <View testID={`stack-screen-${name}`} options={options} {...props}>
            {Component ? <Component navigation={mockNavigation} route={{ name }} /> : null}
          </View>
        );
      };


jest.mock('../../js/modules/settings/offline/OfflineAccessScreen', () => ({ default: mockScreen() }));
