import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { routes, normalizeRoute, resolveRoute, createRouter } from "../js/router.js";

const deferred = () => {
  let resolve;
  let reject;
  const promise = new Promise((yes, no) => { resolve = yes; reject = no; });
  return { promise, resolve, reject };
};

test("only known route names resolve to allowed local files", () => {
  assert.equal(normalizeRoute("#profile"), "profile");
  assert.equal(normalizeRoute("#Clans"), "chat/clans");
  for (const value of ["#../../admin", "#__proto__", "#constructor", "#https://example.com", "", null]) {
    assert.equal(normalizeRoute(value), "games");
  }
  assert.equal(routes["chat/clans"].nav, "chat");
});

test("every registered page exists, has the expected root and uses valid links", async () => {
  for (const [path, route] of Object.entries(routes)) {
    const html = await readFile(new URL("../" + route.file.slice(2), import.meta.url), "utf8");
    assert.match(html, new RegExp('data-page="' + route.page + '"'), path);
    for (const link of html.matchAll(/href="#([^"]+)"/g)) {
      assert.equal(normalizeRoute(link[1]), link[1], path + " -> " + link[1]);
    }
    assert.equal(resolveRoute(path).route, route);
  }
});

test("subpages preserve their main navigation and selected tab", () => {
  for (const [path, nav, tab] of [
    ["profile/account/connections/google", "profile", null],
    ["chat/friends/requests/received", "chat", "friends"],
    ["chat/clans/settings/permissions", "chat", "clans"],
    ["eventos/torneios", "eventos", "torneios"]
  ]) {
    const resolved = resolveRoute(path);
    assert.equal(resolved.route.nav, nav);
    assert.equal(resolved.route.tab, tab);
    assert.equal(resolved.path, path);
  }
});

test("dynamic routes keep IDs separate from local filenames", async () => {
  for (const [path, page, id] of [
    ["player/1001", "player", "1001"],
    ["chat/conversations/groups/1", "chat-conversations-detail", "1"],
    ["eventos/evento/evento-1", "eventos-evento", "evento-1"],
    ["eventos/novidade/novidade-2", "eventos-novidade", "novidade-2"],
    ["eventos/torneio/torneio-1", "eventos-torneio", "torneio-1"]
  ]) {
    const result = resolveRoute(path);
    assert.equal(result.route.page, page);
    assert.equal(result.params.id, id);
    const html = await readFile(new URL("../" + result.route.file.slice(2), import.meta.url), "utf8");
    assert.match(html, new RegExp('data-page="' + page + '"'));
    assert.equal(result.route.file.includes(".." + "/"), false);
  }
  for (const path of ["eventos/novidade/../../profile", "eventos/novidade/%2e%2e", "player/0", "chat/conversations/direct/-1"]) {
    assert.equal(normalizeRoute(path), "games");
  }
});

test("the latest publication ID wins even when the HTML file is shared", async () => {
  const first = deferred(), second = deferred(), results = [];
  let count = 0;
  const router = createRouter({
    loadPage() { return ++count === 1 ? first.promise : second.promise; },
    onPage(_html, _path, _route, context) { results.push(context.params.id); }
  });
  const a = router.go("eventos/novidade/novidade-1");
  const b = router.go("eventos/novidade/novidade-2");
  second.resolve("second");
  assert.equal(await b, true);
  first.resolve("first");
  assert.equal(await a, false);
  assert.deepEqual(results, ["novidade-2"]);
});

test("loading a route commits only its HTML", async () => {
  const events = [];
  const router = createRouter({
    loadPage: async (file) => file,
    onLoading: (id) => events.push(["loading", id]),
    onPage: (html, id) => events.push(["page", id, html]),
    onError: () => assert.fail("unexpected error")
  });
  assert.equal(await router.go("profile"), true);
  assert.deepEqual(events, [["loading", "profile"], ["page", "profile", "./pages/profile.html"]]);
});

test("rapid switching aborts the old request and stale results cannot replace current page", async () => {
  const first = deferred(), second = deferred();
  const commits = [];
  let firstSignal;
  const router = createRouter({
    loadPage(file, signal) {
      if (file.includes("games")) { firstSignal = signal; return first.promise; }
      return second.promise;
    },
    onPage: (_html, id) => commits.push(id),
    onError: () => assert.fail("cancelled requests should not show errors")
  });
  const a = router.go("games");
  const b = router.go("profile");
  assert.equal(firstSignal.aborted, true);
  second.resolve("profile");
  assert.equal(await b, true);
  first.resolve("late games");
  assert.equal(await a, false);
  assert.deepEqual(commits, ["profile"]);
});

test("a failed navigation can be retried successfully", async () => {
  let requests = 0;
  let errors = 0;
  let successful;
  const router = createRouter({
    async loadPage() {
      requests++;
      if (requests === 1) throw new Error("HTTP 404");
      return "html";
    },
    onPage: (_html, id) => { successful = id; },
    onError: (_error, id) => { assert.equal(id, "chat"); errors++; }
  });
  assert.equal(await router.go("chat"), false);
  assert.equal(await router.go("chat"), true);
  assert.equal(errors, 1);
  assert.equal(successful, "chat");
});

test("disposing cancels pending work without painting stale content", async () => {
  const pending = deferred();
  let signal;
  const router = createRouter({
    loadPage(_file, value) { signal = value; return pending.promise; },
    onPage: () => assert.fail("disposed router painted"),
    onError: () => assert.fail("disposed router showed error")
  });
  const result = router.go("skins");
  router.dispose();
  pending.resolve("late");
  assert.equal(signal.aborted, true);
  assert.equal(await result, false);
});
