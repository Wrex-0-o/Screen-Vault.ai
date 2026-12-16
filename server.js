import "dotenv/config";
import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { FEATURED, WHEEL_COUNT } from "./data/featured.js";
const WHEEL = FEATURED.slice(0, WHEEL_COUNT);

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3000;
const API_KEY = process.env.API_KEY;
const OMDB_URL = process.env.OMDB_URL || "https://www.omdbapi.com/";
const IMDB_ID = /\b(tt\d{7,9})\b/i;

app.set("view engine", "ejs");
app.set("views", path.join(ROOT, "views"));
app.use(express.urlencoded({ extended: true }));
// Long caching only in production; locally the browser re-checks files on every load.
const isProd = process.env.NODE_ENV === "production";
app.use(express.static(path.join(ROOT, "public"), { maxAge: isProd ? "1h" : 0 }));
// Added to CSS/JS URLs so a restart or new deploy always makes browsers fetch fresh files.
// On Vercel, use the commit id so every server instance agrees on the same version.
app.locals.v = (process.env.VERCEL_GIT_COMMIT_SHA || "").slice(0, 7) || Date.now().toString(36);

app.locals.links = {
  api: "https://www.omdbapi.com/",
  repo: "https://github.com/Wrex-0-o/Movie-app",
  me: "https://github.com/Wrex-0-o",
};

async function omdb(params) {
  if (!API_KEY) throw new Error("The server has no OMDb API key. Set API_KEY in the environment.");
  const url = new URL(OMDB_URL);
  url.searchParams.set("apikey", API_KEY);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`OMDb responded with ${res.status}.`);
  return res.json();
}

// Accepts "tt0111161", an IMDb URL, or a plain title. Returns OMDb params or null.
function buildQuery({ q, mode, i, t, imdb, mtitle }) {
  const idSource = [i, imdb, q].find((v) => v && IMDB_ID.test(v));
  if (idSource) return { i: idSource.match(IMDB_ID)[1].toLowerCase(), plot: "full" };
  const title = (t || mtitle || (mode !== "id" ? q : "") || "").trim();
  if (title) return { t: title, plot: "full" };
  return null;
}

app.get("/", (req, res) => {
  res.render("index", { featured: WHEEL });
});

app.get("/search", async (req, res) => {
  const query = buildQuery(req.query);
  const q = (req.query.q || req.query.t || req.query.i || "").trim();
  const mode = req.query.mode === "id" ? "id" : "title";
  if (!query) {
    return res.status(400).render("movie", {
      q, mode, error: mode === "id"
        ? "That doesn't look like an IMDb ID. They look like tt0111161."
        : "Type a movie title to search.",
    });
  }
  try {
    const data = await omdb(query);
    if (data.Response === "False") {
      return res.status(404).render("movie", { q, mode, error: data.Error || "No match found." });
    }
    res.render("movie", { q, mode, movie: normalize(data) });
  } catch (err) {
    console.error("Search failed:", err.message);
    res.status(502).render("movie", { q, mode, heading: "Something went wrong", error: err.message });
  }
});

// The old form POSTed here; keep it working by redirecting to the GET route.
app.post("/search", (req, res) => {
  const { imdb = "", mtitle = "" } = req.body;
  const params = imdb.trim() ? { q: imdb.trim(), mode: "id" } : { q: mtitle.trim(), mode: "title" };
  res.redirect(303, "/search?" + new URLSearchParams(params));
});

// Posters for the 3D wheel. Cached in memory so OMDb is hit once per day, not per visit.
let posterCache = { at: 0, data: null };
app.get("/api/posters", async (req, res) => {
  const fresh = posterCache.data && Date.now() - posterCache.at < 24 * 3600 * 1000;
  if (!fresh) {
    const results = await Promise.allSettled(WHEEL.map((f) => omdb({ i: f.id })));
    const data = WHEEL.map((f, idx) => {
      const r = results[idx];
      const ok = r.status === "fulfilled" && r.value.Response === "True";
      const poster = ok && r.value.Poster && r.value.Poster !== "N/A" ? r.value.Poster : null;
      return { ...f, poster };
    });
    // Only cache if at least one poster came back, so a missing key or outage is retried.
    if (data.some((d) => d.poster)) posterCache = { at: Date.now(), data };
    else return res.json(data);
  }
  res.set("Cache-Control", "public, max-age=3600").json(posterCache.data);
});

app.get("/surprise", (req, res) => {
  const pick = FEATURED[Math.floor(Math.random() * FEATURED.length)];
  res.redirect(302, `/search?q=${pick.id}&mode=id`);
});

app.get("/healthz", (req, res) => res.send("ok"));

app.use((req, res) => res.status(404).render("movie", { q: "", mode: "title", heading: "Page not found", error: "That page doesn't exist." }));

function normalize(d) {
  const na = (v) => (v && v !== "N/A" ? v : null);
  const sources = { "Internet Movie Database": "IMDb", "Rotten Tomatoes": "Rotten Tomatoes", Metacritic: "Metacritic" };
  const ratings = (d.Ratings || []).map((r) => ({ source: sources[r.Source] || r.Source, value: r.Value }));
  if (!ratings.length && na(d.imdbRating)) ratings.push({ source: "IMDb", value: `${d.imdbRating}/10` });
  return {
    id: d.imdbID,
    title: d.Title,
    year: na(d.Year),
    rated: na(d.Rated),
    released: na(d.Released),
    runtime: na(d.Runtime),
    genres: na(d.Genre)?.split(",").map((g) => g.trim()) || [],
    director: na(d.Director),
    writer: na(d.Writer),
    actors: na(d.Actors),
    plot: na(d.Plot),
    language: na(d.Language),
    country: na(d.Country),
    awards: na(d.Awards),
    poster: na(d.Poster),
    votes: na(d.imdbVotes),
    type: na(d.Type),
    ratings,
  };
}

// Vercel runs the exported app itself; everywhere else (local, Render) start a normal server.
if (!process.env.VERCEL) {
  app.listen(PORT, () => console.log(`Screen Vault listening on http://localhost:${PORT}`));
}

export default app;
