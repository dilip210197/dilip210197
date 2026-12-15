it('renders HDFC_INDIA_MESSAGE when currentLocation and updatedLocation are empty and country is not selected', async () => {
      let tree;
      await act(async () => {
        tree = renderer.create(
          <LoungesScreen
            {...defaultProps}
            currentLocation={{}}
            updatedLocation={{}}
            isLocationEnabled={true}
            isCountrySelected={false}
            connectionState={false}
          />
        );
      });

      const instance = tree.getInstance();
      act(() => {
        instance.isLoading = false;
        instance.forceUpdate();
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
            updatedLocation={{ lat: 13.08, lon: 80.27 }}
            connectionState={false}
          />
        );
      });

      const instance = tree.getInstance();
      act(() => {
        instance.isLoading = false;
        instance.forceUpdate();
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
