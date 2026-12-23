# Online Games

[Play on GitHub Pages](https://jtsingle.github.io/Online-Games/) · [Deployment status](https://github.com/jtsingle/Online-Games/actions/workflows/pages.yml)

Play 35 browser games in one touch-first arcade. On iPad, hold it upright for controls below the board, or turn it sideways for controls next to the board. Rotation keeps your current round. Choose **Share → Add to Home Screen** in Safari or **⋮ → Add to Home screen** on Android.

## Board games

You move first against the computer. **Two players** lets you share one screen. Undo takes back a full turn against the computer, or one move in a shared game. The computer searches on your device in a Web Worker. Pause, Undo and Restart cancel pending replies. No server, account or model download is required to play.

| Difficulty | What to expect |
| --- | --- |
| Easy | Spots immediate wins, but chooses among more alternatives and misses longer combinations. |
| Medium | Looks for tactical replies, exchanges and developing threats. |
| Hard | Searches further, follows forcing lines and chooses from a narrower set of top moves. |

Rematches can start differently. These are family playing strengths, not calibrated Elo ratings or human-trained opponents.

| Game | How to play |
| --- | --- |
| [Chess](https://jtsingle.github.io/Online-Games/#chess) | White starts. Tap a piece to see its legal destinations. Castling, en passant and a choice of four promotions are supported. |
| [Chinese Chess · 中国象棋](https://jtsingle.github.io/Online-Games/#xiangqi) | Red starts. Move on the intersections. Leaving the opponent without a legal move wins, even without check. |
| [Gomoku · 五子棋](https://jtsingle.github.io/Online-Games/#gomoku) | Black starts. Tap an intersection or slide to aim. Freestyle rules: five or more in a line wins. |

Chess uses [chess.js](https://github.com/jhlywa/chess.js) for legality and [js-chess-engine](https://github.com/josefjadrny/js-chess-engine) for move analysis. Both builds include their BSD and MIT notices. The arcade automatically draws a chess game after threefold repetition or fifty moves without a capture or pawn move. Chinese Chess uses casual repetition rules: perpetual check loses, other threefold repetitions draw. Tournament chase adjudication is not included.

The arcade uses its own Chinese Chess and Gomoku searches. They use alpha-beta pruning to skip unpromising lines, extend exchanges or forced defenses, and vary closely scored alternatives. Design references include [Stockfish's difficulty settings](https://official-stockfish.github.io/docs/stockfish-wiki/Stockfish-FAQ.html#how-do-skill-level-and-uci-elo-work), [Pikafish's search guide](https://www.pikafish.com/wiki/en/reference/search-algorithms.html) and [Rapfi](https://github.com/dotb1ue/rapfi). Those engines are not distributed with the arcade.

## [For two](https://jtsingle.github.io/Online-Games/#two)

Share one phone or tablet. The three board games above also appear here. The first two games below support simultaneous touch. The others are untimed, so you can pass the device between turns.

| Game | How to play |
| --- | --- |
| [Ready Set Wheels](https://jtsingle.github.io/Online-Games/#wheels) | Sit side by side. Each player taps a lane to get ready, then taps again on green. Ties replay the round. On a keyboard use A and L. |
| [Pocket Paddles](https://jtsingle.github.io/Online-Games/#paddles) | Place the phone between you. Drag on your own half to return the ball. Player 1 takes the bottom (A/D), Player 2 the top (left/right arrows). Press Serve or Space to begin each point. |
| [Sun & Moon](https://jtsingle.github.io/Online-Games/#three) | Line up three symbols on a 3×3 or 4×4 board, or four on a 5×5 board. |
| [Treasure Team](https://jtsingle.github.io/Online-Games/#treasure) | Take turns moving Fox and Bear across 12 maps. Get both keys to open the gates, then collect both stars. |
| [Picnic Pairs](https://jtsingle.github.io/Online-Games/#picnic) | Flip two cards. Match snacks to earn a point and another turn. Switch after a miss. |
| [Pebble Garden](https://jtsingle.github.io/Online-Games/#pebbles) | Pick a cup on your row. Stones move along the arrows, skipping the other basket. Finish in your basket to go again. Capture mode also rewards landing in an empty cup across from stones. |
| [Dots & Boxes](https://jtsingle.github.io/Online-Games/#dots) | Tap a line. Closing a box earns another turn. Play a friend or the computer. |
| [Four in a Row](https://jtsingle.github.io/Online-Games/#four) | Take turns on one phone or play against either computer difficulty. |

## Find the new levels

The first 18 games each have 12 more stages, for 216 additions without counting difficulty variants. Tap a game card and open the **Level** row. The new levels are listed first. No unlocks are required. For Four in a Row and Dots & Boxes, choose **Puzzles** instead of a regular match.

| Game | New levels |
| --- | --- |
| Orchard Snake, Brick Bounce | 25–36: two more orchards and 12 brick pictures |
| Maze Trail, Bubble Garden | 19–30: new entrances and exits, or double-value bubbles |
| Animal Pairs, Build a Car | 7–18: animal habitats or five-part kits with roof accessories |
| Number Merge, Car Wash | 9–20: one-tile puzzles without new tiles, or leaves, snow and paint |
| Delivery Van | 11–22: themed deliveries from the bakery to a party |
| Picture Puzzles, Word Hunt, Mini Sudoku, Cloud Hop | 13–24: vehicle pictures, new themes, unique boards and rolling clouds |
| Star Drive, Color Parking, Monster Truck Hills | 13–24: scenic roads, new lots and changing ramps |
| Four in a Row, Dots & Boxes | **Puzzles** 1–12: win in one or two moves, or claim a chain of boxes |

## [Car games](https://jtsingle.github.io/Online-Games/#cars)

All 14 car games have a mode that lets kids take their time. Parking School lets players try their own routes, undo moves and restart any lesson.

| Game | How to start |
| --- | --- |
| [Parking School](https://jtsingle.github.io/Online-Games/#school) | Practice forward, reverse and quarter turns across 12 lessons. Match the car's direction to the arrow in the green bay. |
| [Lot Escape](https://jtsingle.github.io/Online-Games/#escape) | Drag cars along their lanes, or tap a vehicle and an arrow. Clear a path for the red car in 12 puzzles. |
| [Pocket Racers](https://jtsingle.github.io/Online-Games/#race) | Race the red star car. Tap Boost at the lightning bolts. In Rookie, both cars wait for you. |
| [Road Builder](https://jtsingle.github.io/Online-Games/#road) | Turn the road pieces and watch your car drive the finished route. |
| [Tow Truck Rescue](https://jtsingle.github.io/Online-Games/#tow) | Use the arrows or tap a neighboring road square to find each car and tow it home. |
| [Horn Parade](https://jtsingle.github.io/Online-Games/#horns) | Repeat the lights and horn notes. Music pauses for this game; the lights work even when muted. |
| [Traffic Town](https://jtsingle.github.io/Online-Games/#traffic) | Match the light to the sign, or let the longest line go first in Busy town. |
| [Counting Bus](https://jtsingle.github.io/Online-Games/#bus) | Tap animals to fill the bus, then tap Go. Try Add with passengers already aboard. |
| [Star Drive](https://jtsingle.github.io/Online-Games/#drive) | Tap a lane or steer with the arrows. Cruise mode waits for the driver. |
| [Car Wash](https://jtsingle.github.io/Online-Games/#wash) | Rub the spots or tap them. Spray, soap, scrub and dry 20 cars. |
| [Build a Car](https://jtsingle.github.io/Online-Games/#garage) | Fit the wheels, windows and headlight, pick colors and a sticker, then take a test drive. |
| [Color Parking](https://jtsingle.github.io/Online-Games/#park) | Trace paths to the matching spaces in 24 parking lots. |
| [Monster Truck Hills](https://jtsingle.github.io/Online-Games/#truck) | Jump through the flags. Gentle mode waits at each ramp. |
| [Delivery Van](https://jtsingle.github.io/Online-Games/#delivery) | Match a parcel to a house. In Memory, the parcel appears only after the house pictures disappear. |

## Pick a game

| Game | How to start |
| --- | --- |
| [Animal Pairs](https://jtsingle.github.io/Online-Games/#pairs) | Start with the cards face down. Find 3 to 12 pairs on 18 boards. |
| [Orchard Snake](https://jtsingle.github.io/Online-Games/#snake) | Swipe or use the arrows. Play 36 orchards in Gentle or Classic, or try Endless. |
| [Brick Bounce](https://jtsingle.github.io/Online-Games/#bricks) | Launch, then slide the paddle. Stars widen it and hearts add lives. Clear 36 layouts. |
| [Block Party](https://jtsingle.github.io/Online-Games/#blocks) | Bounce the crystal ball through 24 colorful 3D-style block walls. Drag or use the arrows. |
| [Maze Trail](https://jtsingle.github.io/Online-Games/#maze) | Guide the fox to a star. Explorer marks your footprints; Scout leaves no trail. |
| [Bubble Garden](https://jtsingle.github.io/Online-Games/#bubbles) | Pop touching shapes with unlimited or limited moves. |
| [Picture Puzzles](https://jtsingle.github.io/Online-Games/#jigsaw) | Drag each piece or tap it and its space. Choose from 24 pictures and three sizes. |
| [Cloud Hop](https://jtsingle.github.io/Online-Games/#runner) | Jump or double jump for stars. Gentle mode has unlimited rescues. |
| [Number Merge](https://jtsingle.github.io/Online-Games/#numbers) | Combine equal tiles. Choose a target from 32 to 4096 or reduce a starting board to one tile. |
| [Mini Sudoku](https://jtsingle.github.io/Online-Games/#sudoku) | Start with fruit on a 4×4 board, or try 6×6 and 9×9 with notes. |
| [Word Hunt](https://jtsingle.github.io/Online-Games/#words) | Drag across a word or tap its ends. Choose from 24 themes and three difficulties. |

Select a game card to choose its mode. Tap the level row to pick a level. During play, the pause menu lets you restart, change options or return home. The speaker mutes everything; the gear controls music, effects and reduced motion separately. Sound starts after interaction, not on page load.

Games show the goal and let you choose your own moves. Parking School, Color Parking, Tow Truck Rescue, Treasure Team and Animal Pairs combine previously separate progress records, keeping completed levels from both modes.

### Optional accounts and saved progress

Play as a guest or use the **Sign in** button (person icon on phones) at the top of the game library. A parent can use **Sign in with Google** for one private save per account. Sign out from the account menu before handing the device to someone else. The sign-in lasts for the browser tab session.

- **Guests:** Progress stays on this browser and site. Signing in never uploads or replaces the guest save.
- **Signed in:** Selected game modes, completed levels, next levels and best scores sync at game start and finish. Use the same sign-in on another device. Select **Sync now** to refresh an already open tab. If offline, pending changes are kept on the device for that account and retried when the connection returns or the same account signs back in. Wait for **Progress saved** before clearing site data.
- **Always local:** Favorites, sound and motion settings are shared on this browser. Reloading starts a fresh round, not a half-played board.

Firebase Authentication handles the provider identity (including name and email when provided). The browser sends signed-in progress to the [Vercel backend](#vercel-backend), not directly to Firestore. The backend uses the verified Firebase user ID to identify a single progress document. The game does not put names, email addresses, device preferences or passwords in that document. The arcade does not use analytics, chat, ads or in-app purchases. Hosting and authentication providers may log requests.

## Run locally

Use Node.js 24 and the pnpm version in [package.json](./package.json).

```sh
pnpm install --frozen-lockfile
pnpm dev
```

```sh
pnpm lint
pnpm test
pnpm build:api
pnpm build
pnpm exec playwright install chromium webkit
pnpm test:browser
pnpm test:tablet
```

The browser checks open an isolated production preview. `test:tablet` checks WebKit in portrait and landscape at five iPad Air and Pro viewport sizes and runs playthroughs on two of them. These checks do not replace tests on physical devices. To test a deployment, set `ARCADE_URL` to its full HTTPS URL before running either browser script.

Run `pnpm offline` to generate a standalone `bundle.html` with all artwork and sounds embedded. Open it in a desktop browser without a network connection. It has its own local saves and does not include the Firebase client.

### Configuring cloud saves

With no Firebase settings, the build remains guest-only. Use a dedicated [Firebase Spark](https://firebase.google.com/pricing) project for an account-enabled deployment. The free Firestore Standard quota includes 1 GiB of data, 50,000 daily reads and 20,000 daily writes. No billing upgrade is required.

1. Register a Web app without Hosting. No Analytics SDK is needed. Enable [Google](https://firebase.google.com/docs/auth/web/google-signin) in Authentication and authorize the site's hostname (for this site, `jtsingle.github.io`). Use a pop-up opened directly by the sign-in tap because the hosting domain differs from Firebase's auth domain.
2. Create the **(default)** Firestore Standard database in **production** mode. Deploy the [Vercel backend](#vercel-backend) and publish [firestore.rules](./firestore.rules) to deny all direct client access. When migrating from a client-only version, switch the website first and verify a signed-in save **before** publishing the new rules. The document path `progress/{Firebase UID}` stays the same. Older open tabs should reload to use the new backend.
3. Supply the **Web app** identifiers and API origin below. Firebase [web keys are public project identifiers](https://firebase.google.com/docs/projects/api-keys) included in browser builds, not permission to read the database. Use a Firebase-only key. Never supply a service account or OAuth client secret to the site or build.

| Web setting | Local `.env.local` | GitHub Actions repository setting |
| --- | --- | --- |
| `projectId` | `VITE_FIREBASE_PROJECT_ID` | variable `FIREBASE_PROJECT_ID` |
| `appId` | `VITE_FIREBASE_APP_ID` | variable `FIREBASE_APP_ID` |
| `apiKey` | `VITE_FIREBASE_API_KEY` | secret `FIREBASE_WEB_API_KEY` |
| API origin (HTTPS, no trailing slash) | `VITE_PROGRESS_API_ORIGIN` | variable `PROGRESS_API_ORIGIN` |

**Optional Microsoft sign-in** (off by default): [register a web application](https://learn.microsoft.com/en-us/entra/identity-platform/quickstart-register-app) for personal Microsoft accounts. Use the exact Web redirect URI shown by [Firebase's Microsoft provider](https://firebase.google.com/docs/auth/web/microsoft-oauth), normally `https://PROJECT_ID.firebaseapp.com/__/auth/handler`. Enter the application ID and client secret in that provider's console only. Renew the secret before expiry. Once enabled, set the repository variable `FIREBASE_MICROSOFT=true` (locally `VITE_FIREBASE_MICROSOFT=true`) and rebuild. Players do not need to join the app owner's directory.

**Local account tests:** With the Firebase CLI, Java 21 or newer and Playwright browsers installed, run `pnpm test:accounts`. It runs the actual HTTP handlers with the Auth and Firestore emulators on loopback and a synthetic demo project, not the live database. It tests concurrent writes, denied direct access, two browsers, guest isolation and reconnects. Use `pnpm test` for HTTP contract and merge tests without emulators.

## Publishing

GitHub Pages is the primary host. In **Settings → Pages** the source is **GitHub Actions**. The [workflow](./.github/workflows/pages.yml) checks, builds and deploys `main`. Only the generated `dist` directory goes to the site. The relative Vite base also supports hosting at the root of a domain.

### Vercel backend

The [production health endpoint](https://online-games-api.vercel.app/v1/health) is served by Vercel Hobby. Import the repository root as an **Other** project. [vercel.json](./vercel.json) runs `pnpm build:api` and deploys only the Node functions and generated game limits in `dist-api`. The limits come from the actual arcade registry. The backend runs near the Oregon database; Vercel does not host a second copy of the UI.

| Method and path | Purpose |
| --- | --- |
| `GET /v1/health` | Public liveness check, no database operation |
| `GET /v1/me` | Verified Firebase UID and sign-in provider |
| `GET /v1/me/progress` | Load the current player's modes and stages |
| `PATCH /v1/me/progress` | Merge changed modes and stages in a Firestore transaction, retaining completed levels and high scores |

The account routes require an HTTPS bearer token issued by Firebase Authentication for this project. The server derives the document path from the verified identity. It never accepts a player ID in the JSON body. Send only `modes` and `stages` (maximum 32 KiB); errors use `application/problem+json`. Progress is self-reported, not proof of a competitive result.

Use [Vercel OIDC federation](https://vercel.com/docs/oidc/gcp) with a Google workload pool, not a private key. Set the **Production** variables `FIREBASE_PROJECT_ID` and `GOOGLE_WORKLOAD_PROVIDER` (format `projects/NUMBER/locations/global/workloadIdentityPools/POOL/providers/PROVIDER`). The provider uses the team issuer and default audience. Map `google.subject` to `assertion.project_id`, require the exact production `assertion.sub` and `assertion.environment == 'production'`, and bind only the immutable Vercel project ID. Grant that principal the Firestore transaction permissions `datastore.databases.get`, `datastore.entities.get`, `datastore.entities.create` and `datastore.entities.update`. Never grant access to previews or repository forks. The browser origin is restricted to `https://jtsingle.github.io` in [the API entry point](./api/arcade.ts).

The private [scheduled check](./api/check.ts) runs daily at 08:00 UTC within Vercel's scheduling window. It calls the production health route and reads `system/health` without touching player data. A missing document is fine; a failed read fails the check. Review outcomes in **Vercel → Schedules**. Request logs include status, duration and a request ID, not player profiles or credentials.

### Optional Cloudflare Pages setup

1. Sign into [Cloudflare Workers & Pages](https://dash.cloudflare.com/?to=/:account/workers-and-pages) on the free plan. Select **Create application → Pages → Import an existing Git repository**.
2. Connect GitHub and limit the app's access to **jtsingle/Online-Games**. Select that repository.
3. Set the production branch to `main`, build command to `pnpm build`, output directory to `dist`, and leave the root directory at the repository root. Use Node.js `24` and pnpm `10.34.9` if asked. For guest-only play, no API keys or backend are needed. For accounts, set the web identifiers and API origin, authorize the hostname in Firebase Auth and allow the new origin in the backend.
4. Select **Save and Deploy**. Test the assigned `pages.dev` address on your phone. GitHub Pages continues to work independently.

[Cloudflare setup guide](https://developers.cloudflare.com/pages/get-started/git-integration/) · [Free plan limits](https://developers.cloudflare.com/pages/platform/limits/)

## Adding another game

Implement a component with the [play props](./src/model.ts) under [src/games](./src/games). Respect `paused`, call `finish` once, and use the shared [audio](./src/audio.ts) cues. Register a local WebP cover in [art.ts](./src/art.ts) and add the game, instructions and modes to [library.ts](./src/library.ts). Keep the ID stable because saved progress and links use it.
