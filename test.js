import { encryptDataWithCBCMode } from '../../js/common/utils/crypto';

it('renders FlatList_Lounges and CommonHeader in normal loaded state', async () => {
      let tree;
      await act(async () => {
        tree = renderer.create(<LoungesScreen {...defaultProps} />);
      });

      expect(tree.root.findAllByType('LoungesCard').length).toBeGreaterThan(0);
      expect(tree.root.findAllByType('CommonHeader')).toHaveLength(1);
    });
