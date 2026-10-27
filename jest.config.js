/** @type {import('jest').Config} */
const config = {
  testEnvironment: 'node',
  transform: {},
  roots: ['<rootDir>/src'],
  testMatch: ['**/*.spec.js', '**/*.test.js'],
  moduleFileExtensions: ['js', 'json', 'node'],

  collectCoverage: true,
  coverageDirectory: 'coverage',
  coverageReporters: ['text', 'text-summary', 'lcov', 'html'],

  collectCoverageFrom: [
    'src/modules/**/services/**/*.js',
    '!src/**/*.routes.js',
    '!src/**/index.js'
  ],

  // Requerimiento estricto: 70% exacto en todas las métricas
  coverageThreshold: {
    global: {
      branches: 70,
      functions: 70,
      lines: 70,
      statements: 70
    }
  },

  verbose: true,
  clearMocks: true
};

export default config;
