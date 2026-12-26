# Last Run

A pocket ski game. Hold the left or right side of the screen to carve down an endless mountain that runs from morning to sunset to night.

**Play:** https://iand74.github.io/last-run/

- **Ski**: solo, for a high score and 12 badges.
- **Race live**: up to 12 people, each on their own phone. One person starts a race; the others scan the QR code, open the invite link or type the five-character code. No accounts. First down the 1,500 m course wins.
- **Pass the phone**: 2 to 6 people take turns on one phone, on the same mountain.

Keyboard: left and right arrows to carve, P to pause.

## How it works

Plain HTML, canvas and JavaScript, with no build step.

- `index.html`: the whole game.
- `net.js`: live races. GitHub Pages has no server, so phones exchange positions through three free public MQTT relays (EMQX, HiveMQ and shiftr.io). Anyone who knows a race code can see that race, so use nicknames.
- `sw.js`: keeps a copy on the phone, so everything except live races works offline. A new version shows up the second time the game is opened. If you add files, list them there and change the cache name.

Third-party: [MQTT.js](https://github.com/mqttjs/MQTT.js) (MIT), [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) (MIT), Paytone One and Figtree (SIL Open Font License).
