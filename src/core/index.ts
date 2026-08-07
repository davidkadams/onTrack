/**
 * Public API of the logic core. This is the barrel a React Native / Expo
 * port would import from unchanged — everything reachable from here is
 * pure TypeScript with no React or browser dependency.
 */
export * from './models/user';
export * from './models/workout';
export * from './models/session';
export * from './templates/presets';
export * from './timing/pace';
export * from './timing/coaching';
export * from './analysis/summary';
export * from './stateMachine/types';
export * from './stateMachine/sessionMachine';
