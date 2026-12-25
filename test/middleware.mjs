import assert from "node:assert";
import { onRequest } from "../functions/_middleware.js";

const go = (url) => onRequest({
  request: new Request(url),
  env: { ASSETS: { fetch: (r) => `asset ${new URL(r.url).pathname}` } },
  next: () => "next",
});
assert.equal(go("https://minecraft.stimmie.dev/"), "next");
assert.equal(go("https://minecraft.stimmie.dev/review"), "next");
assert.equal(go("https://terraria.stimmie.dev/"), "asset /terraria");
assert.equal(go("https://games.stimmie.dev/"), "asset /games");
assert.equal(go("https://rust.stimmie.dev/review").headers.get("location"), "https://minecraft.stimmie.dev/review");
assert.equal(go("https://minecraft.stimmie.dev/rust").headers.get("location"), "https://rust.stimmie.dev/");
assert.equal(go("https://x.minecraft-portfolio.pages.dev/rust"), "next");
assert.equal(go("https://l4d2.stimmie.dev/"), "asset /l4d2");
assert.equal(go("https://games.stimmie.dev/palworld").headers.get("location"), "https://palworld.stimmie.dev/");
console.log("ok");
