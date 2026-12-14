jest.mock('react-redux', () => ({
  Provider: ({ children }) => children,
  connect: () => (Component) => Component,
  useSelector: jest.fn(),
  useDispatch: () => jest.fn(),
}));
