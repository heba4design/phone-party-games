// The phone in the kitchen: six dishes to choose from, and what an answer is worth right now.
import { pad } from "./pickpad.js?v=1798390882";
export default P => { const A = pad(P, ".pp .hd small{color:#b0401a;opacity:1!important;font-size:calc(var(--p)*4.6)!important}"); let now = ""; return A.page({ msg(m) { if (m.t === "now") { now = m.x; const s = A.mode === "ask" && A.$(".hd small"); if (s) s.textContent = now; } } }); };
