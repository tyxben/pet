import '@testing-library/jest-dom';
import { vi } from 'vitest';

// Mock process.env for tests
vi.stubGlobal('process', {
  env: {
    API_KEY: 'test-api-key',
  },
});

// Mock BroadcastChannel for network tests
class MockBroadcastChannel {
  name: string;
  onmessage: ((event: MessageEvent) => void) | null = null;

  constructor(name: string) {
    this.name = name;
  }

  postMessage(message: unknown) {
    // Simulate message broadcast
  }

  close() {
    // Cleanup
  }
}

vi.stubGlobal('BroadcastChannel', MockBroadcastChannel);

// Mock localStorage
const localStorageMock = (() => {
  let store: Record<string, string> = {};
  return {
    getItem: (key: string) => store[key] || null,
    setItem: (key: string, value: string) => {
      store[key] = value;
    },
    removeItem: (key: string) => {
      delete store[key];
    },
    clear: () => {
      store = {};
    },
  };
})();

vi.stubGlobal('localStorage', localStorageMock);
