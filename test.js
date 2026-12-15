jest.mock('react-native', () => {
  const RN = jest.requireActual('react-native');
  const React = require('react');
  const { View } = RN;

  Object.defineProperty(RN, 'SectionList', {
    configurable: true,
    enumerable: true,
    value: ({ sections = [], renderItem, renderSectionHeader, keyExtractor, ...props }) => (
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
    ),
  });

  return RN;
});
