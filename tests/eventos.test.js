import test from "node:test";
import assert from "node:assert/strict";
import { publications, getPublication, getPublications } from "../js/data/eventos.js";
import { resolveRoute } from "../js/router.js";

test("every example opens its own address, template and matching content", () => {
  for (const [kind, entries] of Object.entries(publications)) {
    assert.equal(new Set(entries.map(item => item.id)).size, entries.length);
    for (const item of entries) {
      const result = resolveRoute("eventos/" + kind + "/" + item.id);
      assert.equal(result.params.kind, kind);
      assert.equal(getPublication(kind, result.params.id), item);
      assert.ok(item.body.length);
    }
  }
});

test("unknown publications are handled without interpreting IDs as paths", () => {
  assert.equal(getPublication("novidade", "nao-existe"), undefined);
  assert.deepEqual(getPublications("__proto__"), []);
});
