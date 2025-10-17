export class LobbyUI {
  constructor(net) {
    this.net = net;
    this.root = document.createElement('div');
    this.root.className = 'lobby';
    this.root.innerHTML = `<div class="card" style="background:#0b0b0bcc;padding:20px;border:1px solid #2aa9b6;border-radius:10px;text-align:center">
      <h2>SkyStrike Lobby</h2>
      <p>Select team and join.</p>
      <div style="display:flex;gap:10px;justify-content:center;margin:10px 0">
        <button class="button" id="teamA">Team A</button>
        <button class="button" id="teamB">Team B</button>
      </div>
      <button class="button" id="btnStart">Join Match</button>
    </div>`;
    document.getElementById('overlay-root').appendChild(this.root);
    this.team = 'A';
    this.root.querySelector('#teamA').addEventListener('click', ()=> { this.team='A'; });
    this.root.querySelector('#teamB').addEventListener('click', ()=> { this.team='B'; });
    this.root.querySelector('#btnStart').addEventListener('click', ()=> this.hide());
  }
  hide(){
    try { this.net.send('join', { team: this.team }); } catch {}
    this.root.remove();
  }
}
