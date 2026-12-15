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
