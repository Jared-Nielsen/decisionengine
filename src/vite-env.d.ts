/// <reference types="vite/client" />

declare module 'highs' {
  // Minimal ambient typing — the real package does not ship types.
  // We only use the load-and-solve LP entry point.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const highsLoader: (opts?: { locateFile?: (file: string) => string }) => Promise<any>;
  export default highsLoader;
}
