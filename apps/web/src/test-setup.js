// Provide a minimal localStorage shim for node test environment.
// Tests that need specific values should set globalThis.localStorage themselves
// (auth-store.test.js already does this in beforeEach, overwriting this default).
if (typeof globalThis.localStorage === 'undefined') {
  const _store = {};
  globalThis.localStorage = {
    getItem: (k) => (k in _store ? _store[k] : null),
    setItem: (k, v) => { _store[k] = String(v); },
    removeItem: (k) => { delete _store[k]; },
    clear: () => { Object.keys(_store).forEach((k) => delete _store[k]); }
  };
}
