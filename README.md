# Screen Vault

Search any movie by title or IMDb ID and get its ratings, cast, plot and awards. The home page has a 3D wheel of Best Picture winners: scroll, drag or use the arrow keys to spin it, and click a poster to open it.

Built with Express, EJS and Tailwind (CDN), using the [OMDb API](https://www.omdbapi.com/).

## Run locally

```bash
npm install
cp .env.example .env   # then put your OMDb key in .env
npm run dev            # http://localhost:3000
```

## Routes

| Route | What it does |
| --- | --- |
| `GET /` | Home page with the search bar and poster wheel |
| `GET /search?q=…&mode=title\|id` | Movie details. `q` can be a title, an IMDb ID (`tt0111161`) or an IMDb link |
| `POST /search` | Old form fields (`imdb`, `mtitle`), redirects to `GET /search` |
| `GET /surprise` | Opens a random Best Picture winner |
| `GET /api/posters` | JSON posters for the wheel, cached for 24 hours |
| `GET /healthz` | Health check |

The films on the wheel are listed in `data/featured.js`.

## Deploy to Render

`render.yaml` sets up a Node web service. Set `API_KEY` in the Render dashboard; the app reads `PORT` from the environment.

## Screenshots

`npm run screenshot -- http://localhost:3000/ 1440,390 home` saves full-page and per-section PNGs to `.tmp/screens/`. It needs `puppeteer` (a dev dependency) and uses an installed Chrome or Edge if Puppeteer's own browser isn't downloaded.
