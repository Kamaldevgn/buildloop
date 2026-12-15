# Buildloop

Buildloop is a social workspace for programmers who want to share both the projects they make and the process behind them. It brings together a project portfolio and a developer activity feed: project pages show what is being built, while short progress, launch, and question posts make the work between releases visible.

The audience is students, indie developers, and early-career programmers building side projects or learning in public. The distinct feature is a **project-linked build log**: an update can attach to a project, so a portfolio tells the story of how the work changed instead of showing only a finished result.

This is a staged B.Tech CSE portfolio project. The current release includes seeded sign-in, registration, editable profiles with photo uploads, a personal dashboard, a searchable developer directory, follow-based feeds, project showcases, project-linked build-log posts, project file sharing, reactions, comments, bookmarks, notifications, and block/report tools. A database-backed administrator panel supports account suspension, post and project removal, and report review. Owners can edit or delete their own posts and projects. All community reads require a signed-in account.

## Stack

### Technologies used

| Area                  | Technologies                                      | What they do in Buildloop                                                                      |
| --------------------- | ------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| Frontend              | React 19, JavaScript ES modules                   | Build the interactive interface and feature components                                         |
| Frontend tooling      | Vite 8, `@vitejs/plugin-react`                    | Run the frontend in development and create production builds                                   |
| Styling               | Tailwind CSS v4, `@tailwindcss/vite`, project CSS | Style responsive layouts and custom visual details                                             |
| Icons                 | `lucide-react`                                    | Provide consistent interface icons                                                             |
| Backend               | Node.js, Express 5                                | Run the JavaScript API and HTTP routes                                                         |
| Database              | MongoDB Atlas, MongoDB Node.js driver, Mongoose   | Store accounts, projects, posts, social actions, and GridFS project files                      |
| Authentication        | `bcryptjs`, `jsonwebtoken`                        | Hash passwords and protect signed-in API requests                                              |
| Uploads and downloads | `multer`, GridFS, `yazl`                          | Receive project files, store them in Atlas, and stream ZIP bundles                             |
| API protection        | `express-rate-limit`                              | Limit repeated sign-in and write requests                                                      |
| Development           | Nodemon, `concurrently`, npm workspaces           | Run both development servers; restart the API on server edits and Vite when its config changes |
| Verification          | Vitest, Supertest, Prettier                       | Test API behavior, check endpoints, and keep formatting consistent                             |

The project uses JavaScript throughout; it does not use TypeScript.

## Requirements

- Node.js 20.19+ (developed with Node 24)
- npm
- A MongoDB Atlas cluster (and a local MongoDB server for tests if you use the default test URI)

No paid services or external APIs are needed.

## Run locally

1. Create a MongoDB Atlas cluster, add a database user, and allow your current IP in Atlas Network Access.
2. If you do not already have a root `.env`, copy `.env.example` to `.env`. Otherwise, edit the existing file and change only `MONGODB_URI`. Replace its placeholders with the connection string shown by Atlas and set `JWT_SECRET` to a random value at least 24 characters long.
3. Install dependencies: `npm install`.
4. Add sample developer profiles, projects, and updates: `npm run seed`.
5. Start the API and frontend: `npm run dev`. Nodemon starts both processes, restarts the API when server files change, and restarts Vite when its config changes. Vite hot updates normal frontend edits.
6. Open [http://localhost:5173](http://localhost:5173). The API health route is [http://localhost:4000/api/health](http://localhost:4000/api/health).

Demo sign-in:

```text
Email:    mira@example.com
Password: buildloop-demo
```

Seed data uses fictional demo developers and projects. The seed command is safe to re-run: it adds missing sample records and updates the reserved demo profiles, without deleting other database records.

## Demo flow

1. Sign in with Mira's seeded account, or use the account creation form.
2. Browse the developer feed and search updates by person, project, or topic.
3. Open the project board to explore developer portfolios and technology stacks.
4. Add a project with a short pitch, description, technologies, status, and optional repository/demo links.
5. Open the project card. As its owner, upload source files, assets, or a zip (any file type, 25 MB per file, 100 MB per project).
6. Download one file or use **Download all** to retrieve a ZIP bundle. Other signed-in developers can download shared files too.
7. Share a progress, launch, or question update and attach one of your projects.
8. Refresh to confirm the project, files, and post were saved in MongoDB Atlas.
9. Search for another developer, follow them, and switch the feed from **Newest** to **Following**. Try a reaction or comment and check the notification bell.
10. Open **Dashboard** to review your projects, posts, followers, and following. Click the top-bar profile icon to upload a JPEG, PNG, or WebP profile photo (up to 2 MB).
11. Sign in as the configured administrator to open **Admin panel**. Review the overview, suspend or reinstate a user, moderate a post or project, and update report status.

### Administrator setup

After registering the account that should administer the community, run `npm run admin:grant --workspace=server -- <username>` from the repository root. The command changes that account's `accountType` in MongoDB Atlas. Reload the app or sign out and back in so the interface refreshes the admin role. Admin API routes check that database role on every request; registration cannot grant admin access.

## API outline

| Method   | Route                                      | Purpose                                      | Access               |
| -------- | ------------------------------------------ | -------------------------------------------- | -------------------- |
| `GET`    | `/api/health`                              | Check the API                                | Public               |
| `POST`   | `/api/auth/register`                       | Create an account                            | Public, rate-limited |
| `POST`   | `/api/auth/login`                          | Start a session                              | Public, rate-limited |
| `GET`    | `/api/auth/me`                             | Read the signed-in profile                   | Signed in            |
| `POST`   | `/api/auth/me/avatar`                      | Upload a 2 MB profile image                  | Signed in            |
| `GET`    | `/api/dashboard`                           | Read account statistics and recent activity  | Signed in            |
| `GET`    | `/api/projects?page=1`                     | Browse projects, 12 per page                 | Signed in            |
| `POST`   | `/api/projects`                            | Add a project owned by the signed-in account | Signed in            |
| `GET`    | `/api/projects/:id/files`                  | List project file metadata                   | Signed in            |
| `POST`   | `/api/projects/:id/files`                  | Upload up to 10 files (owner only)           | Signed in            |
| `GET`    | `/api/projects/:id/files/:fileId/download` | Download one file                            | Signed in            |
| `GET`    | `/api/projects/:id/download`               | Download project files as a ZIP              | Signed in            |
| `GET`    | `/api/posts?page=1`                        | Browse build logs, 12 per page               | Signed in            |
| `POST`   | `/api/posts`                               | Share a build-log update                     | Signed in            |
| `PUT`    | `/api/posts/:id/reaction`                  | Add or change a reaction                     | Signed in            |
| `GET`    | `/api/posts/:id/comments`                  | Read comments                                | Signed in            |
| `POST`   | `/api/posts/:id/comments`                  | Add a comment                                | Signed in            |
| `PUT`    | `/api/posts/:id/bookmark`                  | Save a post                                  | Signed in            |
| `GET`    | `/api/users/search?q=...`                  | Search developers                            | Signed in            |
| `POST`   | `/api/users/:id/follow`                    | Follow a developer                           | Signed in            |
| `POST`   | `/api/users/:id/block`                     | Block a developer                            | Signed in            |
| `POST`   | `/api/reports`                             | Report an account, post, or project          | Signed in            |
| `GET`    | `/api/notifications`                       | View recent notifications                    | Signed in            |
| `PATCH`  | `/api/auth/me`                             | Edit the signed-in developer profile         | Signed in            |
| `PATCH`  | `/api/projects/:id`                        | Edit an owned project                        | Owner                |
| `DELETE` | `/api/projects/:id`                        | Delete an owned project and its files        | Owner                |
| `PATCH`  | `/api/posts/:id`                           | Edit an owned update                         | Owner                |
| `DELETE` | `/api/posts/:id`                           | Delete an owned update                       | Owner                |
| `GET`    | `/api/admin/overview`                      | Read moderation totals                       | Administrator        |
| `GET`    | `/api/admin/users`                         | Browse accounts                              | Administrator        |
| `PATCH`  | `/api/admin/users/:id/suspension`          | Suspend or reinstate a regular account       | Administrator        |
| `GET`    | `/api/admin/posts`                         | Browse posts                                 | Administrator        |
| `DELETE` | `/api/admin/posts/:id`                     | Remove a post and its interactions           | Administrator        |
| `GET`    | `/api/admin/projects`                      | Browse projects                              | Administrator        |
| `DELETE` | `/api/admin/projects/:id`                  | Remove project, files, and linked posts      | Administrator        |
| `GET`    | `/api/admin/reports`                       | Browse community reports                     | Administrator        |
| `PATCH`  | `/api/admin/reports/:id`                   | Mark a report reviewed or closed             | Administrator        |

## Configuration

| Variable        | Purpose                                 | Example                                                   |
| --------------- | --------------------------------------- | --------------------------------------------------------- |
| `PORT`          | API port                                | `4000`                                                    |
| `MONGODB_URI`   | MongoDB Atlas connection string         | `mongodb+srv://<user>:<password>@<cluster>/buildloop?...` |
| `JWT_SECRET`    | Signing key for sessions                | Use a long random value; never commit it                  |
| `CLIENT_ORIGIN` | Reserved for a deployed frontend origin | `http://localhost:5173`                                   |

Keep `.env` private. `.env.example` contains placeholders only.

Use the Atlas **database user** and connection string from the Atlas Connect dialog. Atlas account API keys manage Atlas itself; they do not connect this app to database records. Atlas may provide an `mongodb+srv://` or `mongodb://` connection string; keep the one that already connects in your local `.env` and never commit or post it. If the database password includes reserved URL characters, URL-encode them before putting them in the URI. Atlas requires an allowed client IP and a database user with access to the target database. See [Atlas connection setup](https://www.mongodb.com/docs/atlas/connect-to-database-deployment/) and [Node.js connection targets](https://www.mongodb.com/docs/drivers/node/current/connect/connection-targets/).

## Checks

```sh
npm run build
npm test
npm run format:check
```

Run `npm run format` after editing to apply the shared Prettier style.

API tests use the `buildloop_test` database. If `TEST_MONGODB_URI` is set, its database name must end in `_test`; tests clear only that test database.

To run only one side, use `npm run dev --workspace=server` for the API or `npm run dev --workspace=frontend` for the frontend. Both scripts use Nodemon to start the service.

## Structure

```text
frontend/              React application and Vite config
  src/App.jsx           Connects feature screens and shared state
  src/features/         Auth, dashboard, feed, profile, projects
  src/components/       Shared interface pieces
  src/lib/              API client and small shared helpers
  src/styles.css        Responsive Buildloop design
server/                 Express API and Mongoose data models
  src/config/            Environment loading
  src/db/                Atlas connection and Mongoose models
  src/features/          Auth, dashboard, admin, project, and post routes
  src/middleware/        Authentication, rate limits, errors
  src/utils/              Shared validation helpers
  src/seed-demo.js        Repeatable demo data setup
  test/app.test.js       Focused API tests
docs/                    Product brief, architecture, and milestones
```

## Current limitations

- Private profiles and approval-based follow requests are out of scope for this release.
- Profile photos accept JPEG, PNG, or WebP files up to 2 MB. Project files have separate 25 MB per-file and 100 MB per-project limits.
- The admin panel supports regular-account suspension, post/project removal, and report review. It does not support account deletion or changing administrator roles in the browser; administrator roles are assigned with the server-side CLI command above.
- Sessions use browser local storage for a simple local demo. Review the session model before any public deployment.
- Project uploads are restricted to the owner; downloads are available to signed-in users. Files are stored in MongoDB Atlas GridFS. Each file is limited to 25 MB, and each project to 100 MB total.
- External repository and demo links are optional user-entered URLs; the app does not verify their contents.
