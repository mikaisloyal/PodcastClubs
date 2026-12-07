# Podcast Clubs: API the frontend expects

All paths start with `/api/`. JSON in and out. Every endpoint except register/login/token refresh
needs `Authorization: Bearer <access token>`. Errors use normal DRF shapes:
`{"detail": "..."}` or `{"field": ["..."]}`. The frontend shows the first message it finds.

The frontend uses camelCase internally and converts Django's snake_case automatically,
so send snake_case (`display_name`, `member_count`, ...).

## 1. Accounts (needed now)

| Method | Path | Body | Success response |
|---|---|---|---|
| POST | `/api/register/` | `{"display_name", "email", "password"}` | `201` (any body). Frontend logs in right after. |
| POST | `/api/login/` | `{"email", "password"}` | `200 {"access", "refresh"}` (optionally also `"user": {...}`) |
| POST | `/api/token/refresh/` | `{"refresh"}` | `200 {"access"}` (or `{"access","refresh"}` if rotation is on) |
| POST | `/api/logout/` | `{"refresh"}` | `200` or `205`. Blacklists the refresh token. |
| GET | `/api/profile/` | | `200 {"id", "email", "display_name"}` |

Notes for the backend:

- **Log in with email (FR-03).** SimpleJWT logs in with `username` by default. Either set
  `USERNAME_FIELD = "email"` on a custom user model, or use a custom `TokenObtainPairSerializer`.
- **Wrong password:** return `401` (SimpleJWT default). The page shows "Incorrect email or password."
- **Lockout (FR-04, 5 attempts / 15 min):** return `429` (django-axes default) or `403` with a
  message containing "locked". The page shows "Too many failed attempts. Try again in 15 minutes."
- **Duplicate email:** return `400 {"email": ["user with this email already exists."]}`.
  Any message containing "exists" shows "An account with this email already exists."
- **Password rule:** at least 8 characters, one number, one special character. The frontend
  checks this too, but the backend must enforce it.
- **Token lifetimes (NFR-04):** e.g. `ACCESS_TOKEN_LIFETIME = 15 min`, `REFRESH_TOKEN_LIFETIME = 24 h`.
  When an access token expires, the frontend calls `/api/token/refresh/` once and retries.
- **`/api/logout/` with `TokenBlacklistView`** needs `rest_framework_simplejwt.token_blacklist`
  in `INSTALLED_APPS` and `python manage.py migrate`.
- **CORS:** not needed in development. Vite forwards `/api` to `http://localhost:8000`.
  For a deployed site on another domain, add `django-cors-headers`.

## 2. Clubs, search, episodes, comments (frontend uses sample data until these exist)

Turn them on one by one by setting `VITE_MOCK_DATA=false` once they all work.

### Clubs
| Method | Path | Body | Response |
|---|---|---|---|
| GET | `/api/clubs/` | | list of clubs the user is in (Community included) |
| POST | `/api/clubs/` | `{"name"}` (1–50 chars) | the new club; creator becomes admin |
| GET | `/api/clubs/{id}/` | | club with its `episodes` list |
| GET | `/api/clubs/{id}/invite/` | | `{"url", "expires_at"}` (admin only) |
| POST | `/api/invites/join/` | `{"code"}` | the club joined; `400` if invalid/expired |
| GET | `/api/clubs/{id}/members/` | | `[{"id", "display_name", "role"}]` |
| DELETE | `/api/clubs/{id}/members/{user_id}/` | | `204` (admin only) |

Club object:
```json
{
  "id": 3, "name": "History Buffs", "is_public": false,
  "role": "admin",                // the current user's role: "admin" | "member"
  "member_count": 6,
  "artwork_url": null,
  "now_listening": {"podcast_title": "Hardcore History", "number": 2},
  "episodes": [ /* club episode objects, newest first; only in GET /clubs/{id}/ */ ]
}
```

Invite links look like `https://<site>/join/<code>`. The frontend route `/join/<code>` posts the code.

### Podcast search (backend calls Podcast Index; keys stay on the server)
| Method | Path | Response |
|---|---|---|
| GET | `/api/podcasts/search/?q=history&page=1` | `{"count", "results": [{"id", "title", "author", "artwork_url"}]}` (4 per page) |
| GET | `/api/podcasts/{podcast_id}/episodes/` | `[{"id", "number", "title", "author", "published_at", "duration_sec", "audio_url", "artwork_url"}]` newest first |
| POST | `/api/clubs/{id}/episodes/` | body `{"episode_id"}` → the club episode; `400` if already added |

`audio_url` is the Podcast Index `enclosureUrl`. The browser streams it directly from the podcast host.

Club episode object:
```json
{
  "id": 12,                         // club-episode id (used for comments)
  "episode_id": 62205714343,
  "podcast_title": "Hardcore History", "author": "Goalhanger",
  "number": 2, "title": "The Silk Road. Part 2",
  "duration_sec": 2832, "audio_url": "https://...mp3", "artwork_url": "https://...jpg",
  "added_by": "Jasmine", "added_at": "2026-11-10T14:00:00Z"
}
```

### Comments
| Method | Path | Body | Response |
|---|---|---|---|
| GET | `/api/club-episodes/{id}/comments/` | | all top-level comments with `replies` |
| POST | `/api/club-episodes/{id}/comments/` | `{"text", "timestamp_sec", "parent_id"}` | the new comment |
| DELETE | `/api/comments/{id}/` | | `204` (author only) |

Comment object:
```json
{
  "id": 5, "author": {"id": 7, "display_name": "Aida"},
  "timestamp_sec": 194, "text": "This intro music is so good",
  "created_at": "2026-11-10T14:03:00Z",
  "replies": [ /* same shape, no nested replies */ ]
}
```

The frontend hides comments whose `timestamp_sec` is later than the listener's position
(spoiler-free), so the endpoint can return all of them. It checks for new comments every 15 seconds.
`text` max length: 500 characters.
