// The phone in the penguin game: watch the screen, then choose a number.
import { pad } from "./pickpad.js?v=1798380721";
export default P => { const A = pad(P); return A.page({}); };
