import http from 'node:http';
import { WebSocketServer } from 'ws';

const server = http.createServer((req, res) => {
  res.writeHead(200);
  res.end('SkyStrike WS Server');
});

const wss = new WebSocketServer({ noServer: true });

// Lobby and match state (simple implementation)
const clients = new Map(); // ws -> { id, pose, name, team, matchId }
let nextId = 1;
const matches = new Map(); // matchId -> { id, mode, teams: {A: Set, B: Set}, scores: {A,B}, startedAt }
let nextMatchId = 1;

function createMatch(mode = 'deathmatch') {
  const id = String(nextMatchId++);
  const m = { id, mode, teams: { A: new Set(), B: new Set() }, scores: { A: 0, B: 0 }, startedAt: Date.now() };
  matches.set(id, m);
  return m;
}
const defaultMatch = createMatch('team');

wss.on('connection', (ws) => {
  const id = String(nextId++);
  const team = (nextId % 2) ? 'A' : 'B';
  clients.set(ws, { id, pose: { p:[0,5,0], q:[0,0,0,1], v:[0,0,0] }, team, name: `P${id}`, matchId: defaultMatch.id, score: 0, hp: 100 });
  defaultMatch.teams[team].add(id);

  ws.on('message', (data) => {
    try {
      const msg = JSON.parse(data.toString());
      if (msg.type === 'player_update' && msg.pose) {
        const c = clients.get(ws);
        if (c) c.pose = msg.pose;
      } else if (msg.type === 'hit' && msg.targetId) {
        // rudimentary damage model
        for (const [wsc, c] of clients.entries()) {
          if (c.id === msg.targetId) {
            c.hp = Math.max(0, (c.hp || 100) - (msg.damage || 10));
            if (c.hp === 0) {
              // score to attacker team if provided
              const attacker = clients.get(ws);
              if (attacker) {
                const m = matches.get(attacker.matchId);
                if (m) m.scores[attacker.team] += 1;
              }
              // respawn
              c.hp = 100; c.pose = { p:[0,5,0], q:[0,0,0,1], v:[0,0,0] };
            }
            break;
          }
        }
      } else if (msg.type === 'join') {
        const c = clients.get(ws);
        if (c) {
          // move player to requested team/match if provided
          const matchId = msg.matchId || c.matchId;
          const team = (msg.team === 'A' || msg.team === 'B') ? msg.team : c.team;
          const prevMatch = matches.get(c.matchId);
          if (prevMatch) prevMatch.teams[c.team].delete(c.id);
          c.matchId = matchId;
          c.team = team;
          const m = matches.get(matchId) || defaultMatch;
          m.teams[team].add(c.id);
        }
      }
    } catch {}
  });

  ws.on('close', () => {
    const c = clients.get(ws);
    if (c) {
      const m = matches.get(c.matchId);
      if (m) {
        m.teams[c.team].delete(c.id);
      }
    }
    clients.delete(ws);
  });
});

server.on('upgrade', (req, socket, head) => {
  if (req.url === '/ws') {
    wss.handleUpgrade(req, socket, head, (ws) => {
      wss.emit('connection', ws, req);
    });
  } else {
    socket.destroy();
  }
});

setInterval(() => {
  const snapshot = [];
  for (const c of clients.values()) {
    snapshot.push({ id: c.id, pose: c.pose, team: c.team, score: c.score, health: c.hp });
  }
  const matchesLite = [...matches.values()].map(m => ({ id: m.id, mode: m.mode, scores: m.scores }));
  for (const [ws, c] of clients.entries()) {
    if (ws.readyState === ws.OPEN) {
      const msg = JSON.stringify({ type: 'world_state', you: c.id, players: snapshot, matches: matchesLite });
      ws.send(msg);
    }
  }
}, 50);

const port = process.env.PORT || 8080;
server.listen(port, () => console.log('WS server listening on', port));
