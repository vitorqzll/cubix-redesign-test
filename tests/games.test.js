import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { games, getGame } from "../js/data/games.js";
import { normalizeRoute, resolveRoute, routes } from "../js/router.js";

test("each demo game has a unique ID and an existing link", async () => {
  const html = await readFile(new URL("../pages/games.html", import.meta.url), "utf8");
  assert.equal(new Set(games.map(game => game.id)).size, games.length);
  for (const game of games) {
    assert.equal(getGame(game.id), game);
    assert.ok(html.includes('data-game-card="' + game.id + '"'));
    const result = resolveRoute("games/game/" + game.id);
    assert.equal(result.params.id, game.id);
    assert.equal(result.route.file, routes.games.file);
    assert.ok(game.media.length > 0);
    assert.ok(game.rating >= 0 && game.rating <= 100);
    for (const server of game.servers) assert.ok(server.players <= game.capacity);
    for (const event of game.events) assert.equal(normalizeRoute(event.href), event.href.slice(1));
  }
  assert.equal(getGame("unknown"), undefined);
});

test("game routes reject invalid and traversal IDs", () => {
  for (const id of ["../../profile", "%2e%2e", "hello/world", "__proto__", "x".repeat(81)]) {
    assert.equal(normalizeRoute("games/game/" + id), "games");
  }
});
