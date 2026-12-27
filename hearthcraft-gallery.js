const featured = [
  ["115.webp", "1025529286934929409/1291052031573885030", "2024-10-02", "A path through the trees at sunset"],
  ["129.webp", "1025529286934929409/1292591260737081354", "2024-10-06", "Lanterns under a pink blossom canopy"],
  ["233.webp", "805875826356519022/1349461532395704390", "2025-03-12", "The checkered finish line on an ice track"],
  ["234.webp", "805875826356519022/1349461532395704390", "2025-03-12", "The ice track winding through the badlands"],
  ["57.webp", "805875826356519022/1232076410080858153", "2024-04-22", "A player-built ocean liner"],
  ["80.webp", "805875826356519022/1258512333760888882", "2024-07-04", "A Ferris wheel along the waterfront"],
  ["114.webp", "1025529286934929409/1290816189123264637", "2024-10-01", "A glowing ring between two purple towers"],
  ["25.webp", "805875826356519022/1198276970530750496", "2024-01-20", "A golden tree in a glass hall"],
  ["161.webp", "805875826356519022/1297417498605654037", "2024-10-20", "A hillside tower and beacon at sunrise"],
  ["206.webp", "1025529286934929409/1299574300956823627", "2024-10-26", "A moonlit street lined with shops"],
  ["240.webp", "503218510433091594/1358138141101391934", "2025-04-05", "The garden path at sunset"],
  ["294.webp", "503218510433091594/1364616868974821397", "2025-04-23", "Fireworks over the goodbye sign"],
];

const reviews = [
  ["814990656199983104", "2021-02-27", "the staff are always open to hear what the players have to say"],
  ["844213855395643444", "2021-05-18", "Chill and helpful playerbase, friendly staff, always something to do there."],
  ["700767938554364045", "2020-04-18", "The players that make up the community here on Hearth Craft are friendly, inviting, and always willing to help out other players."],
  ["739302905181634612", "2020-08-02", "Hearthcraft is my favorite server to play on."],
  ["767395474100977734", "2020-10-18", "This is a great server for meeting people and casually enjoying the beauty of Minecraft."],
  ["767413340884434965", "2020-10-18", "This is an amazing server and an amazing community"],
  ["801504937447129108", "2021-01-21", "The members, mods, and owner are very helpful when needed!"],
  ["802752457410347009", "2021-01-24", "The server rarely lags and has an amazing community."],
  ["811984979570851950", "2021-02-18", "There are many excellent plugins that add a great amount of non-vanilla fun to it."],
  ["811986089220636682", "2021-02-18", "I very much enjoy this server and all the work that's gone into it."],
  ["814260711470923796", "2021-02-25", "the addition of all the plugins like BetterEnd and mcMMO really spice up the experience itself."],
  ["814984207076032512", "2021-02-27", "This server is the best online community I’ve ever been in"],
];

const gallery = document.querySelector(".hc-gallery");
const album = gallery.querySelectorAll(".hc-photos a[data-source]");
const photos = album.length ? Array.from(album, link => [
  link.pathname, link.dataset.source, link.dataset.date, link.querySelector("img").alt
]) : featured;
const viewer = document.createElement("dialog");
viewer.className = "hc-viewer";
viewer.setAttribute("aria-label", "HearthCraft photos");
viewer.innerHTML = `
  <div class="hc-controls">
    <button aria-label="Previous" type="button">←</button>
    <span aria-live="polite"></span>
    <button aria-label="Next" type="button">→</button>
    <button type="button" autofocus>Close</button>
  </div>
  <a class="hc-original" target="_blank" rel="noopener"></a>
  <p></p>
  <a class="hc-source" target="_blank" rel="noopener"></a>`;
document.body.append(viewer);
const [previous, next, close] = viewer.querySelectorAll("button");
const picture = new Image();
const original = viewer.querySelector(".hc-original");
const source = viewer.querySelector(".hc-source");
let index;
let visible = photos.map((_,i) => i);

function show(position) {
  index = (position + visible.length) % visible.length;
  const photo = visible[index];
  const [file, post, date, description] = photos[photo];
  viewer.dataset.photo = photo;
  viewer.querySelector("span").textContent = "Photo " + (index + 1) + " of " + visible.length;
  original.href = picture.src = album.length ? file : "/img/hearthcraft/" + file;
  picture.alt = description;
  original.replaceChildren(picture);
  viewer.querySelector("p").textContent = album[photo]?.dataset.story || description;
  const archive = post.startsWith("https://hearthcraft.net/gallery/");
  source.href = archive ? post : "https://discord.com/channels/503217977634848769/" + post;
  source.textContent = (archive ? "HearthCraft screenshot, " : "Discord post, ") + date + " ↗";
  if (album[photo]?.dataset.id) {
    history.replaceState(history.state, "", "#photo-" + album[photo].dataset.id);
  }
  viewer.scrollTop = 0;
}

for (const link of album.length ? album : gallery.querySelectorAll(".hc-photos a")) {
  link.addEventListener("click", event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (album.length) visible = photos.map((_,i) => i).filter(i => !album[i].hidden);
    const selected = visible.findIndex(i => album.length ? album[i] === link : link.pathname.endsWith("/" + photos[i][0]));
    if (selected < 0) return;
    if (link.dataset.id && !location.hash.startsWith("#photo-")) {
      history.pushState({ fromGrid: true }, "", "#photo-" + link.dataset.id);
    }
    show(selected);
    viewer.showModal();
  });
}
if (album[0]?.dataset.id) {
  function openFromHash() {
    const selected = Array.from(album).findIndex(link => "#photo-" + link.dataset.id === location.hash);
    if (selected < 0) {
      if (viewer.open) viewer.close();
    } else if (!album[selected].hidden) {
      album[selected].click();
    }
  }
  viewer.addEventListener("close", () => {
    if (viewer.open || !location.hash.startsWith("#photo-")) return;
    if (history.state?.fromGrid) history.back();
    else history.replaceState(null, "", location.pathname + location.search);
  });
  window.addEventListener("hashchange", openFromHash);
  openFromHash();
}
previous.onclick = () => show(index - 1);
next.onclick = () => show(index + 1);
close.onclick = () => viewer.close();
viewer.onkeydown = event => {
  if (event.key === "ArrowRight") next.click();
  if (event.key === "ArrowLeft") previous.click();
};

const panel = gallery.querySelector(".hc-feedback");
const controls = panel.querySelector(".hc-controls");
let current = 0;
function changeReview(step) {
  current = (current + step + reviews.length) % reviews.length;
  const [post, date, excerpt] = reviews[current];
  panel.querySelector("blockquote").textContent = "“" + excerpt + "”";
  panel.querySelector("a").href = "https://discord.com/channels/503217977634848769/692915062242934844/" + post;
  panel.querySelector("a").textContent = "Discord, " + date + " ↗";
  controls.querySelector("span").textContent = (current + 1) + " of " + reviews.length;
}
controls.firstElementChild.onclick = () => changeReview(-1);
controls.lastElementChild.onclick = () => changeReview(1);
controls.hidden = false;
