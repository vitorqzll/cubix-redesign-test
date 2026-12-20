/* Estado exclusivamente local do protótipo. Nunca usar como autorização real. */
export const demoFriends = ["HenTz", "Sun", "Vega", "Iris"];

export function createDemoState() {
  const events = new Map();
  const tournaments = new Map();

  function eventState(item) {
    if (!events.has(item.id)) {
      events.set(item.id, {
        reward: null,
        claimed: new Set((item.missions || item.rewards || []).filter(entry => entry.claimed).map(entry => entry.id)),
        daily: false,
        days: item.claimedDays || 0,
        fragments: item.fragments || 0,
        exchanged: new Set(),
        progress: item.progress || 0,
        personal: item.personal || 0
      });
    }
    return events.get(item.id);
  }

  function tournamentState(item) {
    if (!tournaments.has(item.id)) {
      tournaments.set(item.id, { status: "idle", partner: "", invite: "none", choosing: false });
    }
    return tournaments.get(item.id);
  }

  function participants(item) {
    const rows = item.participants.slice();
    const state = tournamentState(item);
    if (state.status === "confirmed") {
      rows.push(item.mode === "duo"
        ? { name: "Arch & " + state.partner, members: ["Arch", state.partner] }
        : { name: "Arch", members: ["Arch"] });
    }
    return rows;
  }

  function eventAction(item, action, value) {
    const state = eventState(item);
    if (action === "spin" && item.eventType === "wheel" && state.reward === null) {
      if (!item.rewards?.length) return false;
      state.reward = Math.floor(Math.random() * item.rewards.length);
      return true;
    }
    if (action === "claim-mission" && item.eventType === "missions") {
      const mission = item.missions.find(entry => entry.id === value);
      if (!mission || mission.progress < mission.total || state.claimed.has(mission.id)) return false;
      state.claimed.add(mission.id);
      return true;
    }
    if (action === "claim-daily" && item.eventType === "daily" && !state.daily) {
      if (state.days >= item.rewards.length) return false;
      state.daily = true;
      state.days += 1;
      return true;
    }
    if (action === "exchange" && item.eventType === "exchange") {
      const reward = item.rewards.find(entry => entry.id === value);
      if (!reward || state.exchanged.has(value) || state.fragments < reward.cost) return false;
      state.fragments -= reward.cost;
      state.exchanged.add(value);
      return true;
    }
    if (action === "contribute" && item.eventType === "community" && state.progress < item.goal) {
      const amount = Math.min(item.contribution, item.goal - state.progress);
      state.progress += amount;
      state.personal += amount;
      return true;
    }
    if (action === "claim-community" && item.eventType === "community") {
      const reward = item.rewards.find(entry => entry.id === value);
      if (!reward || state.progress < reward.points || state.claimed.has(value)) return false;
      state.claimed.add(value);
      return true;
    }
    if (action === "claim-journey" && item.eventType === "journey") {
      const reward = item.rewards.find(entry => entry.id === value);
      if (!reward || item.level < reward.level || state.claimed.has(value)) return false;
      state.claimed.add(value);
      return true;
    }
    return false;
  }

  function tournamentAction(item, action, value) {
    const state = tournamentState(item);
    const available = participants(item).length < item.capacity;
    const duo = item.mode === "duo";
    if (action === "cancel-registration" && state.status !== "idle") {
      state.status = "idle";
      return true;
    }
    if (action === "join-solo" && !duo && state.status === "idle" && available) {
      state.status = "confirmed";
      return true;
    }
    if (!duo) return false;
    if (action === "approve-demo" && state.status === "pending" && available) {
      state.status = "confirmed";
      return true;
    }
    if (state.status !== "idle") return false;
    if (action === "open-invite" && state.invite === "none") {
      state.choosing = true;
      return true;
    }
    if (action === "close-invite" && state.choosing) {
      state.choosing = false;
      return true;
    }
    if (action === "send-invite" && state.choosing && demoFriends.includes(value) && !item.participants.some(row => row.members.includes(value))) {
      state.partner = value;
      state.invite = "pending";
      state.choosing = false;
      return true;
    }
    if (action === "accept-demo" && state.invite === "pending") {
      state.invite = "accepted";
      return true;
    }
    if (action === "remove-partner" && state.partner) {
      state.partner = "";
      state.invite = "none";
      state.choosing = false;
      return true;
    }
    if (action === "request-join" && state.invite === "accepted" && available) {
      state.status = "pending";
      return true;
    }
    return false;
  }

  return { eventState, tournamentState, participants, eventAction, tournamentAction };
}
