# Ma Sói

A phone replacement for the physical Ma Sói (Werewolf) deck. Everyone still sits together and closes their eyes at night; the site deals the cards and helps the quản trò run the game.

- **Players** scan a QR code, type a name, and press and hold to see their card. Phones go dark at night.
- **Quản trò** sets the player count, deck, house rules and custom cards, then gets the night calls in order, with suggested deaths, voting, undo and win checks.
- 22 built-in roles, Vietnamese and English.

## Run locally

Needs Node.js 22 or newer. There is nothing to install.

```bash
npm run dev
```

Open the printed address. Phones on the same Wi-Fi can use the second address. Rooms are kept in memory, so they vanish when you stop it.

```bash
npm test
```

## Deploy to Vercel

1. In Vercel, choose **Add New → Project** and import this repository. Leave the framework as **Other** and every build setting empty.
2. In the project, open **Storage**, create an **Upstash for Redis** database and connect it to the project. This adds `KV_REST_API_URL` and `KV_REST_API_TOKEN`.
3. **Redeploy**, because new variables only reach new deployments.

Rooms are deleted automatically 12 hours after their last change.

## Where things are

| Path | What it does |
| --- | --- |
| `public/shared/roles.js` | Card texts, night calls and default house rules |
| `public/shared/engine.js` | Game rules |
| `public/shared/core.js` | Rooms, permissions and what each device may see |
| `public/app.js`, `public/style.css` | Interface |
| `public/shared/art.js`, `public/shared/i18n.js` | Illustrations and interface text |
| `api/` | Vercel function and Redis storage |
| `preview/` | Offline two-device preview, not deployed |

QR codes use [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) by Kazuhiko Arase (MIT).
