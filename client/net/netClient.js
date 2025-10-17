export class NetClient {
  constructor() {
    this.socket = null;
    this.connected = false;
    this.lastSend = 0;
    this.outQueue = [];
    this.state = { players: new Map() };
    this.onWorld = null;
    this.onWorldFull = null;
    this.lastWorld = null;
    this._connect();
  }

  _connect() {
    const proto = location.protocol === 'https:' ? 'wss' : 'ws';
    const host = location.hostname && location.hostname.length ? location.hostname : 'localhost';
    const url = `${proto}://${host}:8080/ws`;
    try {
      this.socket = new WebSocket(url);
      this.socket.binaryType = 'arraybuffer';
    } catch (e) {
      console.warn('WebSocket not available', e);
      return;
    }

    this.socket.onopen = () => { this.connected = true; };
    this.socket.onclose = () => { this.connected = false; setTimeout(() => this._connect(), 1500); };
    this.socket.onerror = () => {};
    this.socket.onmessage = (ev) => {
      try {
        const msg = JSON.parse(ev.data);
        if (msg.type === 'world_state') {
          this._applyWorldState(msg);
        }
      } catch {}
    };
  }

  send(type, payload) {
    if (!this.connected) return;
    this.socket.send(JSON.stringify({ type, ...payload }));
  }

  update(dt) {
    // Throttle position updates
    this.lastSend += dt;
    if (this.lastSend > 0.05 && this.getLocalPose) {
      this.lastSend = 0;
      const pose = this.getLocalPose();
      if (this.connected && pose) this.send('player_update', { pose });
    }
  }

  onLocalPose(fn) { this.getLocalPose = fn; }

  _applyWorldState(msg) {
    // Store and forward snapshot
    this.lastWorld = msg;
    if (this.onWorld) this.onWorld(msg.players);
    if (this.onWorldFull) this.onWorldFull(msg);
  }

  onWorldState(fn) { this.onWorld = fn; }
  onWorldStateFull(fn) { this.onWorldFull = fn; }
}
