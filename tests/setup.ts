import { vi } from 'vitest';

// Mock environment variables
process.env.DATABASE_URL = 'postgresql://test:test@localhost:5432/test_db';
process.env.ACCESS_PIN = '1234';
process.env.JWT_SECRET = 'test_jwt_secret';
process.env.PRAYER_TIMES_CITY = 'Amman';
process.env.PRAYER_TIMES_COUNTRY = 'Jordan';
process.env.ALADHAN_API_URL = 'https://api.aladhan.com/v1';

// Mock Next.js modules
vi.mock('next/headers', () => ({
  cookies: () => ({
    get: vi.fn(() => ({ value: 'test-session' })),
    set: vi.fn(),
    delete: vi.fn(),
  }),
  headers: vi.fn(() => ({})),
}));

vi.mock('next-auth/react', () => ({
  useSession: vi.fn(() => ({ data: null, status: 'unauthenticated' })),
  getServerSession: vi.fn(() => null),
}));

// Global mocks
global.fetch = vi.fn();
global.Request = vi.fn();
global.Response = vi.fn();
global.Headers = vi.fn();
global.RequestInfo = vi.fn();
global.RequestInit = vi.fn();

// Reset all mocks before each test
beforeEach(() => {
  vi.clearAllMocks();
});

// Close all mocks after all tests
afterAll(() => {
  vi.restoreAllMocks();
});
