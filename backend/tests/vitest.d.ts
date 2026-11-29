import 'vitest';

declare module 'vitest' {
  export interface ProvidedContext {
    /** Connection string for the in-memory replica set started by globalSetup. */
    mongoUri: string;
  }
}
