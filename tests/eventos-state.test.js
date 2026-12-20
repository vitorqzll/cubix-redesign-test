import test from "node:test";
import assert from "node:assert/strict";
import { getPublication } from "../js/data/eventos.js";
import { createDemoState } from "../js/data/eventos-state.js";

const event = id => getPublication("evento", "evento-" + id);
const tournament = id => getPublication("torneio", "torneio-" + id);

test("one free spin, no duplicate reward and no cross-event action", () => {
  const state = createDemoState();
  assert.equal(state.eventAction(event(1), "spin"), true);
  const reward = state.eventState(event(1)).reward;
  assert.ok(reward >= 0 && reward < event(1).rewards.length);
  assert.equal(state.eventAction(event(1), "spin"), false);
  assert.equal(state.eventState(event(1)).reward, reward);
  assert.equal(state.eventAction(event(2), "spin"), false);
});
test("missions reward only complete tasks once", () => {
  const state = createDemoState(), item = event(2);
  assert.equal(state.eventAction(item, "claim-mission", "games"), false);
  assert.equal(state.eventAction(item, "claim-mission", "activities"), true);
  assert.equal(state.eventAction(item, "claim-mission", "activities"), false);
  assert.equal(state.eventAction(item, "claim-mission", "unknown"), false);
});
test("daily claim unlocks one reward, without advancing again", () => {
  const state = createDemoState(), item = event(3);
  assert.equal(state.eventState(item).days, 2);
  assert.equal(state.eventAction(item, "claim-daily"), true);
  assert.equal(state.eventState(item).days, 3);
  assert.equal(state.eventAction(item, "claim-daily"), false);
  assert.equal(state.eventState(item).days, 3);
});
test("exchange supports different items, checks balance and prevents duplicates", () => {
  const state = createDemoState(), item = event(4);
  assert.equal(state.eventAction(item, "exchange", "unknown"), false);
  assert.equal(state.eventAction(item, "exchange", "chest"), false);
  assert.equal(state.eventAction(item, "exchange", "frame"), true);
  assert.equal(state.eventState(item).fragments, 80);
  assert.equal(state.eventAction(item, "exchange", "frame"), false);
  assert.equal(state.eventAction(item, "exchange", "outfit"), false);
  assert.equal(state.eventAction(item, "exchange", "ticket"), true);
  assert.equal(state.eventState(item).fragments, 60);
});
test("collective goals grant unlocked rewards once and cap contribution", () => {
  const state = createDemoState(), item = event(5);
  assert.equal(state.eventAction(item, "claim-community", "final"), false);
  assert.equal(state.eventAction(item, "claim-community", "first"), true);
  assert.equal(state.eventAction(item, "claim-community", "first"), false);
  for (let n = 0; n < 20; n++) state.eventAction(item, "contribute");
  assert.equal(state.eventState(item).progress, item.goal);
  assert.equal(state.eventState(item).personal, 3000);
  assert.equal(state.eventAction(item, "contribute"), false);
  assert.equal(state.eventAction(item, "claim-community", "final"), true);
});
test("permanent journey only grants reached, unclaimed rewards", () => {
  const state = createDemoState(), item = event(6);
  assert.equal(state.eventAction(item, "claim-journey", "unknown"), false);
  assert.equal(state.eventAction(item, "claim-journey", "5"), false);
  assert.equal(state.eventAction(item, "claim-journey", "20"), false);
  assert.equal(state.eventAction(item, "claim-journey", "15"), true);
  assert.equal(state.eventAction(item, "claim-journey", "15"), false);
});
test("solo registration increases confirmed participants without duplication", () => {
  const state = createDemoState(), item = tournament(1);
  assert.equal(state.participants(item).length, 4);
  assert.equal(state.tournamentAction(item, "join-solo"), true);
  assert.equal(state.participants(item).length, 5);
  assert.equal(state.tournamentAction(item, "join-solo"), false);
  assert.equal(state.tournamentAction(item, "cancel-registration"), true);
  assert.equal(state.participants(item).length, 4);
});
test("duo signup requires accepted invite and approval before confirmed participant appears", () => {
  const state = createDemoState(), item = tournament(2);
  assert.equal(state.participants(item).length, 3);
  assert.equal(state.tournamentAction(item, "request-join"), false);
  assert.equal(state.tournamentAction(item, "join-solo"), false);
  assert.equal(state.tournamentAction(item, "open-invite"), true);
  assert.equal(state.tournamentAction(item, "send-invite", "unknown"), false);
  assert.equal(state.tournamentAction(item, "send-invite", "HenTz"), true);
  assert.equal(state.tournamentAction(item, "request-join"), false);
  assert.equal(state.tournamentAction(item, "accept-demo"), true);
  assert.equal(state.tournamentAction(item, "request-join"), true);
  assert.equal(state.participants(item).length, 3);
  assert.equal(state.tournamentAction(item, "remove-partner"), false);
  assert.equal(state.tournamentAction(item, "approve-demo"), true);
  assert.deepEqual(state.participants(item).at(-1).members, ["Arch", "HenTz"]);
  assert.equal(state.participants(item).length, 4);
  assert.equal(state.tournamentAction(item, "approve-demo"), false);
  assert.equal(state.tournamentAction(item, "cancel-registration"), true);
  assert.equal(state.participants(item).length, 3);
});
test("capacity and cancellation protect demo states", () => {
  const state = createDemoState(), item = {...tournament(1), capacity: 4};
  assert.equal(state.tournamentAction(item, "join-solo"), false);
  const duo = tournament(2);
  state.tournamentAction(duo, "open-invite");
  state.tournamentAction(duo, "send-invite", "Sun");
  assert.equal(state.tournamentAction(duo, "remove-partner"), true);
  assert.equal(state.tournamentAction(duo, "accept-demo"), false);
  assert.equal(state.tournamentState(duo).partner, "");
});
