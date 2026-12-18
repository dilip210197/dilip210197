it('renders NoLocationSelected when updatedLocation is nil and location is disabled', () => {
      let tree;
      act(() => {
        tree = renderer.create(
          <ATMFinderScreen
            {...defaultProps}
            currentLocation={undefined}
            updatedLocation={undefined}
            isLocationEnabled={false}
            atmLocations={undefined}
            locationName={undefined}
          />
        );
      });

      expect(tree.root.findAllByType('NoLocationSelected')).toHaveLength(1);
    });
