// The one game of this page, connected to the browser's storage. BUILD comes from build.js.
import { Game } from './core/Game.js';
import { Saves, createStore } from './core/Storage.js';
import { TRACKS } from './tracks/circuits.js';
/* global BUILD */
export const saves = new Saves(createStore(() => window.localStorage), { prefix: BUILD.savePrefix, rivals: BUILD.rivals, quali: BUILD.quali, trackCount: TRACKS.length });
export const game = new Game({ saves });
