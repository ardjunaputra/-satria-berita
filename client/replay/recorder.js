export class ReplayRecorder {
  constructor() { this.events = []; this.start = performance.now(); }
  record(type, payload) { this.events.push({ t: performance.now() - this.start, type, payload }); }
  export() { return JSON.stringify({ v:1, events: this.events }); }
}

export class ReplayPlayer {
  constructor(data, onEvent) { this.data = data; this.onEvent = onEvent; this.idx=0; this.start=0; this.playing=false; }
  startPlay(){ this.idx=0; this.start=performance.now(); this.playing=true; }
  update(){ if(!this.playing) return; const t=performance.now()-this.start; while(this.idx<this.data.events.length && this.data.events[this.idx].t <= t){ const e=this.data.events[this.idx++]; this.onEvent(e);} if(this.idx>=this.data.events.length) this.playing=false; }
}
