// The search page (templates/search.html). Pagefind's files sit on this site; nothing is sent anywhere.
// The words go behind a # in the address, so the back button works and they never reach a server or the visitor counter.
const site = new URL("..", import.meta.url).href;
const box = document.querySelector("#q"), state = document.querySelector(".search-state");
const list = document.querySelector(".found"), more = document.querySelector(".more");
const STEP = 15;
let engine, results = [], shown = 0, turn = 0;

const load = () => engine ??= import(`${site}pagefind/pagefind.js`).then(async (pagefind) => {
  await pagefind.options({ baseUrl: new URL(site).pathname, excerptLength: 28 });
  return pagefind;
});

async function show(mine) {
  const next = await Promise.all(results.slice(shown, shown + STEP).map((r) => r.data()));
  if (mine !== turn) return;
  for (const page of next) {
    const item = document.createElement("li"), link = document.createElement("a"), text = document.createElement("p");
    link.href = page.url;
    link.textContent = page.meta.title;
    text.innerHTML = page.excerpt; // from our own index: plain text with <mark> around the words found
    if (page.meta.lang) link.lang = text.lang = page.meta.lang;
    if (page.meta.topic) item.dataset.topic = page.meta.topic; // the colour of its leaf
    item.append(link);
    if (page.meta.date) item.append(Object.assign(document.createElement("time"), { textContent: page.meta.date }));
    item.append(text);
    list.append(item);
  }
  shown += next.length;
  more.hidden = shown >= results.length;
}

async function search() {
  const mine = ++turn, words = box.value.trim();
  history.replaceState(null, "", words ? `#q=${encodeURIComponent(words)}` : location.pathname);
  if (!words) { list.replaceChildren(); state.textContent = ""; more.hidden = true; return; }
  try {
    const found = await (await load()).search(words);
    if (mine !== turn) return; // more was typed meanwhile
    results = found.results;
    shown = 0;
    list.replaceChildren();
    state.textContent = results.length ? `${results.length} ${results.length === 1 ? "note" : "notes"} found` : `Nothing found for ${words}.`;
    await show(mine);
  } catch (error) {
    console.error(error);
    engine = undefined;
    state.textContent = "The search didn't load. Please try again.";
  }
}

const fromAddress = () => {
  box.value = decodeURIComponent((location.hash.match(/^#q=(.*)/) ?? ["", ""])[1]);
  search();
};
let wait;
box.addEventListener("input", () => { clearTimeout(wait); wait = setTimeout(search, 200); });
box.form.addEventListener("submit", (event) => { event.preventDefault(); clearTimeout(wait); search(); });
more.addEventListener("click", () => show(turn));
addEventListener("hashchange", fromAddress);
fromAddress();
if (matchMedia("(hover: hover)").matches) box.focus(); // no keyboard popping up on a phone
