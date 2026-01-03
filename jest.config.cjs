/**
 * Jest Configuration for AnythingLLM
 *
 * Note: Frontend tests use Vitest and are excluded from this Jest configuration.
 * To run frontend tests, use `cd frontend && npm run test` with Vitest configured.
 */

module.exports = {
  // Only test server and collector directories
  testMatch: [
    "<rootDir>/server/**/*.test.js",
    "<rootDir>/collector/**/*.test.js",
  ],

  // Ignore frontend tests (they use Vitest)
  testPathIgnorePatterns: [
    "/node_modules/",
    "<rootDir>/frontend/",
  ],

  // Module resolution for server tests
  moduleDirectories: ["node_modules", "server/node_modules", "collector/node_modules"],

  // Test environment
  testEnvironment: "node",

  // Collect coverage from server code
  collectCoverageFrom: [
    "server/**/*.js",
    "!server/node_modules/**",
    "!server/prisma/**",
    "!server/swagger/**",
    "!server/storage/**",
  ],

  // Verbose output
  verbose: true,

  // Clear mocks between tests
  clearMocks: true,

  // Timeout for long-running tests
  testTimeout: 10000,
};
