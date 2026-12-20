import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ME, initialConversations, canPin, canSend, canEdit, preview, toggleReaction, routeOf, loadState, saveState } from '../js/data/conversations.js';
test('fixture has all three conversation types, with distinct routes',()=>{
  const data=initialConversations();
  assert.deepEqual(new Set(data.map(c=>c.kind)),new Set(['direct','groups','clan']));
  assert.equal(new Set(data.map(routeOf)).size,data.length);
});
test('pin permission follows conversation type and roles',()=>{
  const data=initialConversations();
  assert.equal(canPin(data.find(c=>c.kind==='direct')),true);
  assert.equal(canPin(data.find(c=>c.kind==='groups'&&c.owner===ME)),true);
  assert.equal(canPin(data.find(c=>c.kind==='groups'&&c.owner!==ME)),false);
  assert.equal(canPin({...data.find(c=>c.kind==='clan'),canModerate:false}),false);
});
test('blocked, removed, departed and read-only conversations cannot send',()=>{
  for(const key of ['blocked','removed','left'])assert.equal(canSend({[key]:true}),false);
  assert.equal(canSend({canSend:false}),false);
  assert.equal(canSend({}),true);
});
test('reactions toggle and deleted messages cannot be edited or reacted to',()=>{
  const m={author:ME,text:'Oi',reactions:{}};
  assert.equal(canEdit(m),true);
  toggleReaction(m,'👍');assert.deepEqual(m.reactions,{'👍':[ME]});
  toggleReaction(m,'👍');assert.deepEqual(m.reactions,{});
  m.deleted=true;toggleReaction(m,'👍');assert.deepEqual(m.reactions,{});
  assert.equal(canEdit(m),false);assert.equal(preview(m),'Mensagem excluída');
});
test('state is stored locally, including small attachments and drafts',()=>{
  let raw;const storage={getItem:()=>raw,setItem:(_,value)=>{raw=value;}};
  const state=loadState(storage);state.drafts['direct/1001']='rascunho';
  state.conversations[0].messages.push({image:'data:image/png;base64,AAAA',text:''});
  assert.equal(saveState(state,storage),true);
  assert.equal(loadState(storage).drafts['direct/1001'],'rascunho');
  assert.equal(loadState(storage).conversations[0].messages.at(-1).image,'data:image/png;base64,AAAA');
});
