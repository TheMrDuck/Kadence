# Test Suite for Daily Schedule App

This directory contains the comprehensive test suite for the daily-schedule-app, built with Vitest.

## Test Structure

```
tests/
├── setup.ts                    # Vitest setup file
├── vitest.config.ts            # Vitest configuration
├── mock-data.ts                # Mock data for tests
├── unit/                       # Unit tests
│   ├── auth.test.ts          # Authentication tests
│   ├── prisma.test.ts        # Prisma client and schema tests
│   ├── prayer-api.test.ts    # Prayer API tests
│   └── utils.test.ts         # Utility function tests
└── integration/               # Integration tests
    ├── login.test.ts         # Login flow tests
    ├── todos.test.ts         # Todo CRUD operations tests
    ├── goals.test.ts         # Goal management tests
    └── streaks.test.ts       # Habit streak calculation tests
```

## Running Tests

### Run all tests
```bash
npm test
```

### Run tests in watch mode
```bash
npm run test:watch
```

### Run tests with coverage
```bash
npm run test:coverage
```

### Run tests in UI mode
```bash
npm run test:ui
```

### Run specific test file
```bash
npm test auth.test.ts
```

### Run specific test suite
```bash
npm test unit/auth
```

## Test Configuration

The test suite is configured with:

- **Test Environment**: `jsdom` for browser-like DOM simulation
- **Test Timeout**: 10 seconds per test
- **Coverage**: Enabled with V8 provider
- **Mock Setup**: Automatic environment variable mocking and Next.js module mocking

## Environment Variables

The test suite uses the following environment variables from `.env.local`:

- `DATABASE_URL`: PostgreSQL database connection string
- `ACCESS_PIN`: Access PIN for authentication (default: 1234)
- `JWT_SECRET`: JWT secret for token generation
- `PRAYER_TIMES_CITY`: City for prayer time calculations
- `PRAYER_TIMES_COUNTRY`: Country for prayer time calculations
- `ALADHAN_API_URL`: Aladhan API URL

## Test Categories

### Unit Tests
Tests for individual functions and modules:
- **auth.test.ts**: Authentication logic, PIN validation, token verification
- **prisma.test.ts**: Prisma client generation, schema validation, database connectivity
- **prayer-api.test.ts**: Prayer time API calls, error handling, API configuration
- **utils.test.ts**: Utility functions (streak calculation, progress tracking, date formatting)

### Integration Tests
Tests for complete workflows and database operations:
- **login.test.ts**: Full authentication flow with database and session management
- **todos.test.ts**: Todo CRUD operations with database persistence
- **goals.test.ts**: Goal management with progress tracking
- **streaks.test.ts**: Habit streak calculation with streak records

## Mocking

The test suite uses:

- **vi.mock()**: For mocking dependencies and external APIs
- **mock-data.ts**: Pre-defined mock data for common scenarios
- **global.fetch**: Mocked fetch function for API calls
- **jsdom**: Browser-like DOM environment for client-side code

## Database Testing

Tests use a PostgreSQL database connection. For integration tests:

1. Database must be running
2. Test database must be configured in `DATABASE_URL`
3. Tests use transaction rollback for data isolation

## Best Practices

- Each test should be independent and isolated
- Use meaningful test names that describe what is being tested
- Test both success and error cases
- Mock external dependencies when appropriate
- Keep tests fast and focused

## Troubleshooting

### Database connection errors
- Ensure PostgreSQL is running
- Check `DATABASE_URL` is correct
- Test database should exist

### Module import errors
- Ensure all imports are relative to the test file
- Use correct path aliases in `vitest.config.ts`

### Timeout errors
- Increase test timeout in `vitest.config.ts`
- Simplify slow tests or mock external calls

## Coverage

Run tests with coverage to see which lines of code are tested:

```bash
npm run test:coverage
```

Coverage report will be generated in `coverage/` directory.
