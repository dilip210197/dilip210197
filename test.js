jest.mock('react-native/Libraries/Lists/FlatList', () => {
  const React = require('react');
  const { View } = require('react-native');
  const MockFlatList = ({ data = [], renderItem, ListHeaderComponent, ListEmptyComponent, ...props }) => (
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
  return {
    __esModule: true,
    default: MockFlatList,
  };
});






2. Fix line 655 (tree.getInstance()) in renders top bar when Priority Pass or BIN top bar flags are enabled
JavaScript
      const topBar = tree.getInstance()._renderTopBar();
      expect(topBar).toBeTruthy();
3. Replace the describe('conditional rendering states', ...) block with this version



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
            isLoading={false}
            homeScreenSelectedModule="LOUNGES_SCREEN"
            connectionState={true}
            updatedLocation={{ lat: 13.08, lon: 80.27 }}
          />
        );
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




