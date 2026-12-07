# Podcast Clubs: frontend

React + Vite. Design follows the team's Canva mockups (colors in `src/styles.css`, top of file).

## Run it

Needs Node.js 20 or newer.

```bash
cd frontend
npm install
cp .env.example .env.local   # then edit if needed
npm run dev                  # http://localhost:5173
```

### Two switches in `.env.local`

| Setting | `true` | `false` |
|---|---|---|
| `VITE_MOCK_AUTH` | Fake log in, no Django needed. Demo account: `jasmine@example.com` / `Password1!` | Uses Django `/api/login/`, `/api/register/`, ... |
| `VITE_MOCK_DATA` | Clubs, search, episodes and comments use sample data (`src/api/mockData.js`) | Uses the Django endpoints in `docs/API_CONTRACT.md` |

To design without the backend, set both to `true`.
To test login with Django, run Django on port 8000 and set `VITE_MOCK_AUTH=false`.
Vite forwards `/api/...` to `http://localhost:8000`, so no CORS setup is needed while developing.

## Where things are

```
src/
  api/          client.js (fetch + JWT + auto refresh), auth.js, data.js (all backend calls), mockData.js
  context/      AuthContext.jsx (who is logged in)
  components/   Navbar, Layouts, Player (timeline + buttons), Comments (spoiler-free chat), ui.jsx
  pages/        Login, Register, ResetPassword, MyClubs, SearchPodcasts, ClubPlayer, ManageClub
  assets/       logo.png, playhead.png, play/pause/15s buttons (team designs), cover placeholder
  styles.css    all styling; color variables at the top
```

Routes: `/login`, `/register`, `/reset-password`, `/clubs`, `/clubs/:id`, `/clubs/:id/episodes/:episodeId`,
`/clubs/:id/manage`, `/search`, `/join/:code`.

## Not done yet

- Moderation screen (Community reports): planned for later.
- Reset Password: the page exists and collects an email; it needs a Django endpoint.
- Upload Podcast (FR-35): button shown but disabled, wish list item.
- Sample audio comes from soundhelix.com so the player works before Podcast Index is connected.
