export class Predictor {
  constructor() {
    this.buffer = [];
    this.seq = 0;
    this.serverAck = 0;
  }
  nextInput(input) {
    const seq = ++this.seq;
    this.buffer.push({ seq, input, time: performance.now() });
    return { seq, input };
  }
  ack(seq) { this.serverAck = Math.max(this.serverAck, seq); this.buffer = this.buffer.filter(x => x.seq > this.serverAck); }
}
