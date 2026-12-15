store.get.mockImplementation(() => ({
      then: (cb) => {
        cb('');
        return { catch: jest.fn() };
      },
    }));
