// Visitor counter (GoatCounter) with an on/off switch, "Count my visits". The same as the work site's.
// In every page: <script src="…/js/visits.js" data-code="SITECODE"></script>. Leave data-code out to count nothing.
// In the text:   <div class="count-switch"></div> becomes the switch.
// Switched off is GoatCounter's own mark, skipgc, kept in the visitor's browser. A marked browser asks GoatCounter for nothing.
(() => {
  const KEY = "skipgc";
  const code = document.currentScript.dataset.code;
  // true: left out. false: counted. null: the browser lets this site remember nothing, so it isn't counted either.
  const leftOut = () => { try { return localStorage.getItem(KEY) === "t"; } catch { return null; } };

  if (code && leftOut() === false) {
    const script = document.createElement("script");
    script.async = true;
    script.crossOrigin = "anonymous";
    // a fixed version with its fingerprint, so the script can't change unnoticed: goatcounter.com/help/countjs-versions
    script.integrity = "sha384-atnOLvQb9t+jTSipvd75X2yginT4PjVbqDdlJAmxMm+wYElFmeR6EmLP5bYeoRVQ";
    script.src = "https://gc.zgo.at/count.v5.js";
    script.dataset.goatcounter = `https://${code}.goatcounter.com/count`;
    document.head.append(script);
  }

  const spot = document.querySelector(".count-switch");
  if (!spot) return;
  const state = document.createElement("p");
  state.setAttribute("role", "status");
  state.className = "count-state";
  if (leftOut() === null) {
    state.textContent = "Your browser doesn't let this site remember anything, so you aren't counted.";
    spot.append(state);
    return;
  }

  const button = Object.assign(document.createElement("button"), { type: "button", className: "toggle" });
  button.setAttribute("role", "switch");
  button.innerHTML = 'Count my visits <span class="track" aria-hidden="true"></span><span class="word" aria-hidden="true"></span>';
  const show = () => {
    const out = leftOut();
    button.setAttribute("aria-checked", !out);
    button.lastChild.textContent = out ? "Off" : "On";
    state.textContent = out ? "Your visits from this browser aren't counted." : "Your visits from this browser are counted.";
  };
  button.addEventListener("click", () => {
    try { leftOut() ? localStorage.removeItem(KEY) : localStorage.setItem(KEY, "t"); }
    catch { state.textContent = "Your browser didn't save that. Nothing has changed."; return; }
    show();
  });
  spot.append(button, state);
  show();
  addEventListener("storage", show);    // changed in another tab
  addEventListener("pageshow", show);   // back button
})();
