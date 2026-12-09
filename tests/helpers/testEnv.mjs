import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';

/**
 * In-memory Storage polyfill matching browser localStorage / sessionStorage.
 */
export function createMemoryStorage() {
  const store = new Map();
  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key) {
      return store.has(String(key)) ? store.get(String(key)) : null;
    },
    key(index) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key) {
      store.delete(String(key));
    },
    setItem(key, value) {
      store.set(String(key), String(value));
    },
  };
}

/**
 * Installs lightweight browser globals needed by React hooks & utils in Node.
 */
export function installBrowserGlobals(options = {}) {
  const localStorage = createMemoryStorage();
  const sessionStorage = createMemoryStorage();
  const classSet = new Set();

  globalThis.localStorage = localStorage;
  globalThis.sessionStorage = sessionStorage;
  globalThis.window = {
    localStorage,
    sessionStorage,
    atob: globalThis.atob,
    btoa: globalThis.btoa,
    addEventListener: () => {},
    removeEventListener: () => {},
    electronAPI: options.electronAPI,
  };
  globalThis.document = {
    documentElement: {
      classList: {
        add: c => classSet.add(c),
        remove: c => classSet.delete(c),
        contains: c => classSet.has(c),
      },
    },
    createElement: () => ({
      setAttribute: () => {},
      click: () => {},
      style: {},
    }),
    body: {
      appendChild: () => {},
      removeChild: () => {},
      contains: () => false,
    },
  };

  globalThis.FileReader = class MockFileReader {
    readAsText(file) {
      file
        .text()
        .then(text => {
          this.result = text;
          this.onload?.({ target: { result: text } });
        })
        .catch(err => {
          this.onerror?.(err);
        });
    }
  };

  Object.defineProperty(globalThis, 'navigator', {
    value: { onLine: options.onLine ?? true },
    configurable: true,
    writable: true,
  });

  return { localStorage, sessionStorage, classSet };
}

/**
 * Creates a headless Vite SSR server for importing TS/TSX modules directly in Node tests.
 */
export async function createViteTestServer() {
  return createServer({
    server: { middlewareMode: true },
    appType: 'custom',
    logLevel: 'silent',
  });
}

/**
 * Runs any React hook inside an official React render pass and returns its latest result.
 */
export function runHookOnce(hookFn) {
  let captured;
  function Harness() {
    captured = hookFn();
    return null;
  }
  renderToStaticMarkup(React.createElement(Harness));
  return captured;
}

/**
 * Full reactive Gym integration test harness executing the REAL domain hooks
 * (useMemberActions, useCheckInActions, useFinanceAndStoreActions, useOperationsActions)
 * with live status recomputation, toast capture, and change tracking.
 */
export async function createGymTestHarness(vite, initialOverrides = {}) {
  installBrowserGlobals();

  const [
    { DEFAULT_GYM_PROFILE },
    { calculateMemberStatus },
    { useMemberActions },
    { useCheckInActions },
    { useFinanceAndStoreActions },
    { useOperationsActions },
  ] = await Promise.all([
    vite.ssrLoadModule('/src/config/storageKeys.ts'),
    vite.ssrLoadModule('/src/utils/formatters.ts'),
    vite.ssrLoadModule('/src/context/gym/useMemberActions.ts'),
    vite.ssrLoadModule('/src/context/gym/useCheckInActions.ts'),
    vite.ssrLoadModule('/src/context/gym/useFinanceAndStoreActions.ts'),
    vite.ssrLoadModule('/src/context/gym/useOperationsActions.ts'),
  ]);

  const rawState = {
    members: initialOverrides.members ?? [],
    checkIns: initialOverrides.checkIns ?? [],
    products: initialOverrides.products ?? [],
    transactions: initialOverrides.transactions ?? [],
    anthropometry: initialOverrides.anthropometry ?? [],
    routines: initialOverrides.routines ?? [],
    classes: initialOverrides.classes ?? [],
    equipment: initialOverrides.equipment ?? [],
    gymProfile: { ...DEFAULT_GYM_PROFILE, ...(initialOverrides.gymProfile ?? {}) },
  };

  const toasts = [];
  let localChanges = 0;

  const computeMembers = () =>
    rawState.members.map(m => {
      const calc = calculateMemberStatus(m);
      return m.status === calc.status ? m : { ...m, status: calc.status };
    });

  const makeSetter = key => updater => {
    rawState[key] = typeof updater === 'function' ? updater(rawState[key]) : updater;
    rebuildActions();
  };

  const setMembers = makeSetter('members');
  const setCheckIns = makeSetter('checkIns');
  const setProducts = makeSetter('products');
  const setTransactions = makeSetter('transactions');
  const setAnthropometry = makeSetter('anthropometry');
  const setRoutines = makeSetter('routines');
  const setClasses = makeSetter('classes');
  const setEquipment = makeSetter('equipment');

  const showToast = (type, title, message) => {
    toasts.push({ type, title, message });
  };
  const recordLocalChange = () => {
    localChanges += 1;
  };

  let actions = {};

  function rebuildActions() {
    const members = computeMembers();
    actions = runHookOnce(() => {
      const memberActions = useMemberActions({
        members,
        setMembers,
        setCheckIns,
        setTransactions,
        setAnthropometry,
        gymProfile: rawState.gymProfile,
        showToast,
        recordLocalChange,
      });
      const checkInActions = useCheckInActions({
        members,
        setMembers,
        checkIns: rawState.checkIns,
        setCheckIns,
        setTransactions,
        gymProfile: rawState.gymProfile,
        showToast,
        recordLocalChange,
      });
      const financeActions = useFinanceAndStoreActions({
        transactions: rawState.transactions,
        setTransactions,
        setProducts,
        setMembers,
        setCheckIns,
        showToast,
        recordLocalChange,
      });
      const operationsActions = useOperationsActions({
        setRoutines,
        setClasses,
        setEquipment,
        showToast,
        recordLocalChange,
      });
      return {
        ...memberActions,
        ...checkInActions,
        ...financeActions,
        ...operationsActions,
      };
    });
  }

  rebuildActions();

  return {
    get members() {
      return computeMembers();
    },
    get checkIns() {
      return rawState.checkIns;
    },
    get products() {
      return rawState.products;
    },
    get transactions() {
      return rawState.transactions;
    },
    get anthropometry() {
      return rawState.anthropometry;
    },
    get routines() {
      return rawState.routines;
    },
    get classes() {
      return rawState.classes;
    },
    get equipment() {
      return rawState.equipment;
    },
    get gymProfile() {
      return rawState.gymProfile;
    },
    get toasts() {
      return toasts;
    },
    get localChanges() {
      return localChanges;
    },
    get actions() {
      return actions;
    },
    clearToasts() {
      toasts.length = 0;
    },
  };
}
