/** @type {import('jest').Config} */
const config = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/src'],
  testMatch: ['**/*.spec.ts', '**/*.test.ts'],
  moduleFileExtensions: ['ts', 'js', 'json', 'node'],

  // Cobertura de pruebas
  collectCoverage: true,
  coverageDirectory: 'coverage',
  coverageReporters: ['text', 'text-summary', 'lcov', 'html'],

  // Archivos objetivo a auditar cobertura (Regla de negocio principal en Services)
  collectCoverageFrom: [
    'src/modules/**/services/**/*.ts',
    '!src/**/*.interface.ts',
    '!src/**/*.dto.ts',
    '!src/**/*.routes.ts',
    '!src/**/index.ts'
  ],

  // REQUERIMIENTO ESTRICTO: 70% global en todas las métricas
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

module.exports = config;
