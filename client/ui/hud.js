export class Hud {
  constructor() {
    this.root = document.getElementById('overlay-root');
    this.root.innerHTML = '';

    this.hud = document.createElement('div');
    this.hud.className = 'hud';

    this.rowTop = document.createElement('div');
    this.rowTop.className = 'row';
    this.panelLeft = document.createElement('div');
    this.panelLeft.className = 'panel';
    this.panelRight = document.createElement('div');
    this.panelRight.className = 'panel';

    this.rowTop.appendChild(this.panelLeft);
    this.rowTop.appendChild(this.panelRight);
    this.hud.appendChild(this.rowTop);

    this.minimap = document.createElement('canvas');
    this.minimap.width = 220; this.minimap.height = 220; this.minimap.className = 'minimap';

    this.root.appendChild(this.hud);
    this.root.appendChild(this.minimap);
    this.ctx = this.minimap.getContext('2d');
  }

  update(state, netState) {
    const speedKt = (state.speed * 1.94384) | 0;
    const altFt = (state.altitude * 3.28084) | 0;
    const hdg = (((state.heading % 360) + 360) % 360) | 0;
    this.panelLeft.textContent = `SPD ${speedKt} KT  ALT ${altFt} FT  HDG ${hdg}°`;
    const throttle = Math.round(state.throttle * 100);
    this.panelRight.textContent = `WPN ${state.weapon}  THR ${throttle}%  HP ${state.health}`;

    // simple minimap placeholder + heading
    this.ctx.clearRect(0,0,this.minimap.width,this.minimap.height);
    this.ctx.strokeStyle = 'rgba(0,255,255,0.5)';
    this.ctx.strokeRect(10,10,this.minimap.width-20,this.minimap.height-20);
    this.ctx.fillStyle = 'rgba(0,255,255,0.9)';
    this.ctx.beginPath();
    this.ctx.arc(this.minimap.width/2, this.minimap.height/2, 4, 0, Math.PI*2);
    this.ctx.fill();
    // heading tick
    this.ctx.save();
    this.ctx.translate(this.minimap.width/2, this.minimap.height/2);
    this.ctx.rotate((state.heading*Math.PI)/180);
    this.ctx.strokeStyle='rgba(0,255,255,0.7)';
    this.ctx.beginPath(); this.ctx.moveTo(0,0); this.ctx.lineTo(14,0); this.ctx.stroke();
    this.ctx.restore();

    // draw remote players (very rough, centered view)
    if (netState && Array.isArray(netState.players)) {
      for (const p of netState.players) {
        const x = (p.pose.p[0] * 0.02) + this.minimap.width/2;
        const y = (p.pose.p[2] * 0.02) + this.minimap.height/2;
        this.ctx.fillStyle = 'rgba(255,80,80,0.9)';
        this.ctx.fillRect(x-2,y-2,4,4);
      }
    }
  }
}
