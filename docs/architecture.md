# OctoFit Tracker architecture

OctoFit Tracker is a three-tier application for a school fitness program. The starter code includes API contracts and intentionally incomplete implementation points so you can use GitHub Copilot agent mode in a test-driven loop.

![Three-tier OctoFit architecture](../.github/images/octofit-architecture.svg)

## Tier boundaries

- **Presentation tier**: React 19, Vite, React Router, Bootstrap, and a shared API client in `octofit-tracker/frontend/src`.
- **Logic tier**: Express and TypeScript routes/services in `octofit-tracker/backend/src` expose `/api/*` behavior on port `8000`.
- **Data tier**: Mongoose models and seed data in `octofit-tracker/backend/src/models` and `src/scripts/seed.ts` persist to MongoDB on port `27017`.

## Ports and environment rules

- MongoDB: `27017`
- Express API: `8000`
- Vite frontend: `5173`
- The browser calls relative `/api` paths. Vite proxies them to `http://localhost:8000`, so the unauthenticated API port stays private in Codespaces. `VITE_API_BASE_URL` can override the base URL.

## API contract

| Capability | Method and path | Expected behavior |
| --- | --- | --- |
| Activity tracking | `GET /api/activities`, `POST /api/activities` | List and create valid activity records. POST accepts `userId`, `teamId`, `type`, and `minutes`; `userId` and `teamId` must be well-formed IDs for an existing user and team; otherwise respond with a deliberate 4xx (never a 500 from a cast error). A created activity stores the submitted `user`, `team`, `type`, and `minutes` plus computed `points` and `occurredAt`. |
| Teams | `GET /api/teams`, `POST /api/teams` | List and create teams with members. Created and listed teams keep the submitted `name` and `mascot`. Reject a team without a name with `400`. |
| Leaderboard | `GET /api/leaderboard` | Return teams ordered by the sum of their activity points, highest first. Each entry has `teamName`, `totalPoints`, and a 1-based `rank`. |
| Workout suggestions | `GET /api/workouts/suggestions/:userEmail` | Recommend workouts from recent activity patterns for the matching seeded user's email address. The first suggestion's `focus` matches that user's goal or recent activity, with a `reason` explaining why. An email with no matching user returns a deliberate 4xx (for example, `404`). |

## Implementation decisions

Record your plan here before editing code.
 
- Presentation tier decision: Use one reusable capability card that calls the shared API client and presents accessible loading, error, empty, and result states; keep route components responsible for their API path and result rendering.
- Logic tier decision: Keep request validation and persistence/aggregation in explicit service functions, with routes returning the existing response envelopes and deliberate 4xx errors.
- Data tier decision: Enforce required fields and sensible numeric bounds in Mongoose schemas; keep team members defaulted to an empty array.
- Activity tracking approach: Validate activity input and existing user/team IDs, store the references and submitted activity values, award one point per minute, and timestamp the record.
- Team management approach: Require a non-empty name, preserve mascot and member references, and reject malformed or missing member IDs as client errors.
- Leaderboard approach: Sum activity points by team, sort highest first with deterministic name ordering for ties, and assign 1-based ranks.
- Workout suggestions approach: Find the user by email, prefer a workout matching their goal and otherwise use their recent activity type, and include a reason; return 404 for an unknown user.

## Test plan

Run the focused contract suites before the builds; a failure points to a gap in that tier's contract, while a build failure indicates a TypeScript or production-bundling issue.

- Data-tier command: `npm run test:data --prefix octofit-tracker/backend` — passed (5 tests).
- API command: `npm run test:api --prefix octofit-tracker/backend` — passed (4 tests).
- Frontend command: `npm test --prefix octofit-tracker/frontend` — passed (15 tests).
- Backend build command: `npm run build --prefix octofit-tracker/backend` — passed.
- Frontend build command: `npm run build --prefix octofit-tracker/frontend` — passed.
