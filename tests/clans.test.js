import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SECTIONS, GRADES, levelInfo, initialState, allowed, task, canDonate, donate, addXP, DISCOVERY } from '../js/data/clans.js';

test('five main clan areas', () => {
    assert.deepEqual(SECTIONS.map(([route]) => route), ['tasks','shop','ranking','notices','conversation']);
});

test('twenty levels, five tiers and correct member limits', () => {
    assert.equal(new Set(Array.from({length:20}, (_,i) => levelInfo(i+1).label)).size, 20);
    assert.deepEqual([1,5,9,13,17].map(i => levelInfo(i).capacity), [25,30,35,40,45]);
    assert.equal(levelInfo(1).rate, 20);
    assert.equal(levelInfo(20).rate, 50);
    for (const c of DISCOVERY) assert.ok(c.members <= levelInfo(c.level).capacity);
});

test('three personal tasks and two team tasks, increasing difficulty', () => {
    const state = initialState();
    assert.equal(state.tasks.filter(t => t.kind === 'member').length, 3);
    assert.equal(state.tasks.filter(t => t.kind === 'team').length, 2);
    assert.deepEqual(GRADES.map(g => task('x',g,'member',0).target), [15,20,25,30]);
    assert.deepEqual(GRADES.map(g => task('x',g,'member',3).target), [40,50,60,70]);
});

test('permissions follow the role and membership', () => {
    const s = initialState();
    assert.equal(allowed(s,'roles'), true);
    s.role = 'Membro';
    assert.equal(allowed(s,'roles'), false);
    assert.equal(allowed(s,'personal'), true);
    s.clan = null;
    assert.equal(allowed(s,'donate'), false);
});

test('donations enforce the daily limit, balance and frozen state', () => {
    const s = initialState();
    const xp = s.clan.xp, tokens = s.tokens, balance = s.cubbies;
    const gain = 100 * levelInfo(s.clan.level).rate;
    for (const invalid of [0, -1, 1.5, 101, NaN]) assert.equal(canDonate(s, invalid), false);
    assert.equal(donate(s,100), true);
    assert.equal(s.cubbies,balance-100);
    assert.equal(s.clan.xp,xp+gain);
    assert.equal(s.tokens,tokens+gain);
    assert.equal(donate(s,1),false);
    s.donated=0;
    s.deletion=Date.now()+10000;
    assert.equal(canDonate(s,1),false);
});

test('rewards update the member, clan, periods and tokens consistently', () => {
    const s = initialState();
    const values = [s.clan.xp,s.clan.weekly,s.clan.monthly,s.tokens,s.members[0].xp];
    addXP(s,1200,'Tarefa');
    assert.deepEqual([s.clan.xp,s.clan.weekly,s.clan.monthly,s.tokens,s.members[0].xp],values.map(v=>v+1200));
    assert.equal(s.history[0].kind,'Tarefa');
});
