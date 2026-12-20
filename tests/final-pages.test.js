import test from "node:test";
import assert from "node:assert/strict";
import { readFile, access } from "node:fs/promises";
import { routes } from "../js/routes.js";
import { RECHARGE_PACKS, filterRecipients, OWN_RECIPIENT, recipientLabel } from "../js/pages/final-pages.js";

const root = new URL("../",import.meta.url);
const read = path => readFile(new URL(path,root),"utf8");
const exists = path => access(new URL(path,root));

test("independent auth and recharge routes have matching HTML and navigation", async()=>{
  const names = ["auth","auth/register","auth/verify","auth/onboarding","auth/recover","auth/redefine","auth/totp","recharge"];
  for (const name of names) {
    const route=routes[name];
    assert.equal(route.nav,"standalone");
    const markup=await read(route.file);
    assert.ok(markup.includes('data-page="'+route.page+'"'));
    assert.ok(markup.includes('sb-standalone'));
    assert.ok(markup.includes('./privacy.html'));
    for(const match of markup.matchAll(/(?:src|href)="(\.\/[^"]+)"/g))await exists(match[1]);
  }
});
test("original recharge pack artwork and prices are present", async()=>{
  assert.deepEqual(RECHARGE_PACKS.map(([q,c])=>[q,c]),[[100,99],[500,499],[1000,999],[2750,2499],[6000,4999],[14000,9999]]);
  for (const [,,asset] of RECHARGE_PACKS) {
    const buffer=await readFile(new URL("./assets/recharge/"+asset,root));
    assert.equal(buffer.subarray(1,4).toString(),"PNG");
  }
  for(const name of ["CUBIX_Moeda.png","loader-v2.gif","loader-v2-static.png"])await exists("./assets/recharge/"+name);
});
test("public legal pages use local legal translations and link to each other", async()=>{
  for (const name of ["privacy","data-deletion"]) {
    const markup=await read("./"+name+".html");
    for (const lang of ["auto","pt","en","es","zh","fr","hi","it","ru"])assert.ok(markup.includes('value="'+lang+'"'));
    assert.ok(markup.includes("legal-language.js"));
    assert.ok(markup.includes("./privacy.html"));
    assert.ok(markup.includes("./data-deletion.html"));
    assert.ok(markup.includes("#auth"));
  }
  for (const locale of ["fr","it","zh","ru","hi"])await exists("./legal-locales/"+locale+".js");
});
test("all routes retain local fragments; prototype never makes authentication/payment requests", async()=>{
  const script=await read("./js/pages/final-pages.js");
  assert.doesNotMatch(script,/\b(fetch|XMLHttpRequest|sendBeacon|WebSocket)\s*\(/);
  assert.doesNotMatch(script,/localStorage\s*\./);
  const profile=await read("./pages/profile.html");
  assert.match(profile,/data-recharge-confirm/);
});

test("new star-coin artwork contains transparency and the seven expected PNG files", async()=>{
  for (const asset of ["CUBIX_Moeda.png",...RECHARGE_PACKS.map(pack=>pack[2])]) {
    const buffer=await readFile(new URL("./assets/recharge/"+asset,root));
    assert.equal(buffer[25],6,"RGBA PNG: "+asset);
    assert.ok(buffer.readUInt32BE(16)<=800);
    assert.ok(buffer.readUInt32BE(20)<=800);
  }
});

test("recharge recipient search includes only confirmed friends, not blocked players or pending requests",()=>{
  assert.equal(OWN_RECIPIENT.id,99);
  assert.equal(recipientLabel(OWN_RECIPIENT),"Minha conta · ID 99");
  assert.deepEqual(filterRecipients("1001").map(person=>person.id),[1001]);
  assert.deepEqual(filterRecipients("Player 02").map(person=>person.id),[1002]);
  for (const id of [1006,1008,1009,1010,9999]) assert.deepEqual(filterRecipients(String(id)),[]);
  assert.ok(filterRecipients("").length>0);
});
test("wallet displays the same stored Cubbies balance in every location", async()=>{
  const { refreshWallets }=await import("../js/wallet.js");
  const { initialState, STORAGE }=await import("../js/data/clans.js");
  const state=initialState();state.cubbies=1234;
  const previous=Object.getOwnPropertyDescriptor(globalThis,"localStorage");
  Object.defineProperty(globalThis,"localStorage",{configurable:true,value:{getItem:key=>key===STORAGE?JSON.stringify(state):null}});
  try {
    const fields=Array.from({length:3},()=>({textContent:"—",closest:()=>null}));
    refreshWallets({querySelectorAll:selector=>{assert.equal(selector,"[data-wallet-balance]");return fields;}});
    assert.deepEqual(fields.map(field=>field.textContent),["1.234","1.234","1.234"]);
    for(const path of ["./index.html","./pages/profile.html","./pages/recharge.html"])assert.match(await read(path),/data-wallet-balance/);
  } finally {
    if(previous)Object.defineProperty(globalThis,"localStorage",previous);else delete globalThis.localStorage;
  }
});
test("both legal pages retain their original language selector in an accessible compact menu",async()=>{
  for(const page of ["./privacy.html","./data-deletion.html"]){
    const markup=await read(page);
    assert.match(markup,/aria-controls="legal-public-nav"/);
    assert.match(markup,/id="legal-public-nav"/);
    assert.equal((markup.match(/<select\b/g)||[]).length,1);
  }
});
