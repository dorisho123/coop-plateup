# Co-op Restaurant — 3 Players

A small browser game prototype inspired by the teamwork loop of restaurant-management games. It is an original prototype, not an official PlateUp! game or asset pack.

## Run locally
1. Install Node.js 18+.
2. Open a terminal in this folder.
3. Run `npm install`
4. Run `npm start`
5. Open `index.html` in a browser. For local testing, leave the server address as `ws://localhost:8080`.
6. Open the same `index.html` in three browser windows/computers on the same network. For other computers on your LAN, replace `localhost` with the host computer's LAN IP.

## Play online over the Internet
The WebSocket server must be deployed to a public host that supports persistent WebSocket connections.
- Deploy `server.js` and `package.json` to a Node.js host.
- Configure the host to use its assigned `PORT`.
- Use the public secure WebSocket URL (`wss://...`) in the game's server field.
- Serve `index.html` from a static web host (or your own web server).
- All three players must use the same WSS server URL and room code.

Do not expose private server credentials. This prototype has no accounts, database persistence, matchmaking, or anti-cheat.

## Controls
- WASD: move
- E: interact with the nearest station
- Ingredient counter → cooking stove → serving counter
- Sink clears what the player is holding

## Prototype limitations
This is a playable networking prototype, not a finished commercial game. It has basic shared state and room capacity enforcement. It does not yet include polished pathfinding, full kitchen collisions, reconnect recovery, persistent save data, voice chat, or production-grade server validation.
