const { categoryCards, selectedCategory, selectedCategoryLounges } = this._getDerivedCategoryData();

it('renders FlatList_Lounges and CommonHeader in normal loaded state', async () => {
      let tree;
      await act(async () => {
        tree = renderer.create(<LoungesScreen {...defaultProps} />);
      });

      const derived = tree.getInstance()._getDerivedCategoryData();
      expect(derived.selectedCategoryLounges).toHaveLength(1);
      expect(tree.root.findAllByType('CommonHeader')).toHaveLength(1);
    });
