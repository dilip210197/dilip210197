describe('modal interactions & currency item selection', () => {
    it('opens modal with selectedField "From" or "To" and toggles it closed', () => {
      let tree;
      act(() => {
        tree = renderer.create(<CurrencyConverter {...defaultProps} />);
      });
      const instance = tree.getInstance();

      act(() => {
        instance._loadCurrencyList(true);
      });
      expect(instance.state.showCurrencyModal).toBe(true);
      expect(instance.state.selectedField).toBe('From');

      act(() => {
        instance._onToggleCurrencyModal();
      });
      expect(instance.state.showCurrencyModal).toBe(false);

      act(() => {
        instance._loadCurrencyList(false);
      });
      expect(instance.state.showCurrencyModal).toBe(true);
      expect(instance.state.selectedField).toBe('To');
    });

    it('handles _onItemSelected for both "From" and "To" selections and saves recent currency', () => {
      const propsWithSelected = {
        ...defaultProps,
        selectedCurrency: {
          fromCurrencyItem: usdCurrency,
          toCurrencyItem: eurCurrency,
        },
      };

      let tree;
      act(() => {
        tree = renderer.create(<CurrencyConverter {...propsWithSelected} />);
      });
      const instance = tree.getInstance();

      // Select "From" currency
      act(() => {
        instance._loadCurrencyList(true);
      });
      act(() => {
        instance._onItemSelected(usdCurrency);
      });

      expect(instance.state.showCurrencyModal).toBe(false);
      expect(mockCurrencyActions.saveSelectedCurrencies).toHaveBeenCalledWith({
        fromCurrencyItem: usdCurrency,
      });
      expect(mockCurrencyActions.saveRecentCurrencyList).toHaveBeenCalledWith(usdCurrency);

      // Select "To" currency
      act(() => {
        instance._loadCurrencyList(false);
      });
      act(() => {
        instance._onItemSelected(eurCurrency);
      });

      expect(instance.state.showCurrencyModal).toBe(false);
      expect(mockCurrencyActions.saveSelectedCurrencies).toHaveBeenCalledWith({
        toCurrencyItem: eurCurrency,
      });
      expect(mockCurrencyActions.saveRecentCurrencyList).toHaveBeenCalledWith(eurCurrency);
    });
  });
