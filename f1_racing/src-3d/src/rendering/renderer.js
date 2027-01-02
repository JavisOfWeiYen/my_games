// Picks the picture: 3D where WebGL works, else the 2D view. If 3D fails while running, 2D takes over from the next frame.
import { create3D } from './three/scene.js';
import { render as render2D } from './canvas2d/index.js';
function fallBack(msg, e) { console.error(msg, e); graphics.three = null; document.getElementById('gl')?.remove(); }
export const graphics = {
  three: null,
  init() { try { this.three = create3D(); this.three.start(); } catch (e) { fallBack('3D unavailable, using 2D', e); } },
  render() {
    if (this.three) try { return this.three.frame(); } catch (e) { fallBack('3D stopped, using 2D', e); }
    render2D();
  },
  /** is the 3D view still preparing the circuit it was last given? */
  get pending() { return !!this.three?.pending(); },
};
