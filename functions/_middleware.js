const GAMES = ["games", "terraria", "valheim", "zomboid", "rust",
  "palworld", "factorio", "satisfactory", "dontstarve", "corekeeper", "unturned", "gmod", "l4d2", "vintagestory", "hytale"];

export function onRequest({ request, env, next }) {
  const url = new URL(request.url);
  const page = url.pathname.slice(1);
  if (GAMES.includes(page) && url.hostname.endsWith(".stimmie.dev")) {
    return Response.redirect(`https://${page}.stimmie.dev/`, 301);
  }
  const game = GAMES.find((name) => url.hostname === `${name}.stimmie.dev`);
  if (game && page === "review") return Response.redirect("https://minecraft.stimmie.dev/review", 302);
  if (game && page === "") return env.ASSETS.fetch(new Request(new URL(`/${game}`, url), request));
  return next();
}
