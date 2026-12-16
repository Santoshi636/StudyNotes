
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import API_BASE_URL from "../config/api";
import "./Dashboard.css";

const API_URL = `${API_BASE_URL}/api/notes`;

function getUser() {
  try {
    return JSON.parse(localStorage.getItem("user") || "null");
  } catch {
    return null;
  }
}

function stripHtml(value = "") {
  return String(value)
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();
}

function isYouTubeNote(note) {
  return Boolean(note.youtubeUrl?.trim());
}

function getFirstImageSrc(...htmlValues) {
  for (const value of htmlValues) {
    if (!value) continue;

    const original = String(value);
    const candidates = [original];

    // Some note content can be stored as escaped HTML (for example, &lt;img...).
    // Decode it for detection only; never inject the HTML into the page.
    try {
      const decoder = document.createElement("textarea");
      decoder.innerHTML = original;
      if (decoder.value && decoder.value !== original) {
        candidates.push(decoder.value);
      }
    } catch {
      // Keep checking the original content if HTML decoding is unavailable.
    }

    // Handle strings that contain escaped quotes or escaped angle brackets.
    candidates.push(
      original
        .replace(/\\(["'])/g, "$1")
        .replace(/\\u003c/gi, "<")
        .replace(/\\u003e/gi, ">")
    );

    for (const candidate of candidates) {
      const match = candidate.match(
        /<img\b[^>]*?\bsrc\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))[^>]*>/i
      );
      const src = match ? (match[1] || match[2] || match[3] || "") : "";
      if (src && /^(data:image\/|https?:\/\/|blob:)/i.test(src.trim())) {
        return src.trim().replace(/&amp;/g, "&");
      }

      // Recover a screenshot data URL if the stored <img> tag is malformed.
      const dataUrl = candidate.match(/data:image\/(?:png|jpe?g|gif|webp);base64,[a-z0-9+/=]+/i);
      if (dataUrl && /<img\b/i.test(candidate)) return dataUrl[0];
    }
  }

  return "";
}

function getNoteDate(note) {
  const value = note.updatedAt || note.createdAt;
  const date = value ? new Date(value) : null;
  return date && !Number.isNaN(date.getTime()) ? date : null;
}

function formatDate(note) {
  const date = getNoteDate(note);
  return date
    ? date.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "Date unavailable";
}

function Dashboard() {
  const navigate = useNavigate();
  const user = getUser();

  const [darkMode, setDarkMode] = useState(
    () => localStorage.getItem("studynote-theme") === "dark"
  );
  const [search, setSearch] = useState("");
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeView, setActiveView] = useState("all");
  const [selectedSubject, setSelectedSubject] = useState("all");
  const [sortBy, setSortBy] = useState("recent");
  const [viewMode, setViewMode] = useState("grid");
  const [favoriteUpdating, setFavoriteUpdating] = useState([]);

  useEffect(() => {
    document.body.classList.toggle("dark-mode", darkMode);
    localStorage.setItem("studynote-theme", darkMode ? "dark" : "light");

    return () => {
      document.body.classList.remove("dark-mode");
    };
  }, [darkMode]);

  useEffect(() => {
    let cancelled = false;

    async function loadNotes() {
      setLoading(true);
      setError("");

      try {
        const response = await fetch(API_URL, {
          headers: {
            ...(localStorage.getItem("token")
              ? {
                  Authorization: `Bearer ${localStorage.getItem("token")}`,
                }
              : {}),
          },
        });

        if (!response.ok) {
          throw new Error(`Could not load notes (${response.status}).`);
        }

        const data = await response.json();
        const noteList = Array.isArray(data) ? data : data.notes;

        if (!cancelled) {
          setNotes(Array.isArray(noteList) ? noteList : []);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            "We couldn't load your notes. Check that your backend is running."
          );
          console.error("Error loading notes:", err);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadNotes();

    return () => {
      cancelled = true;
    };
  }, []);

  const subjects = useMemo(() => {
    return [...new Set(notes.map((note) => note.subject?.trim()).filter(Boolean))]
      .sort((a, b) => a.localeCompare(b));
  }, [notes]);

  const matchesSearch = (note) => {
    const searchableText = [
      note.title,
      note.subject,
      note.content,
      note.description,
      ...(Array.isArray(note.tags) ? note.tags : []),
    ]
      .map((value) => stripHtml(value || ""))
      .join(" ")
      .toLowerCase();

    return searchableText.includes(search.trim().toLowerCase());
  };

  const matchesSubject = (note) =>
    selectedSubject === "all" || note.subject === selectedSubject;

  const sortNotes = (items) => {
    return [...items].sort((a, b) => {
      const dateA = getNoteDate(a)?.getTime() || 0;
      const dateB = getNoteDate(b)?.getTime() || 0;

      if (sortBy === "oldest") return dateA - dateB;
      if (sortBy === "title") {
        return (a.title || "Untitled").localeCompare(
          b.title || "Untitled"
        );
      }

      return dateB - dateA;
    });
  };

  const filteredNotes = useMemo(() => {
    let result = notes.filter(
      (note) => matchesSearch(note) && matchesSubject(note)
    );

    if (activeView === "youtube") {
      result = result.filter(isYouTubeNote);
    } else if (activeView === "web") {
      result = result.filter((note) => !isYouTubeNote(note));
    } else if (activeView === "favorites") {
      result = result.filter((note) => note.isFavorite);
    } else if (activeView === "recent") {
      result = sortNotes(result).slice(0, 10);
    }

    return sortNotes(result);
  }, [notes, search, selectedSubject, activeView, sortBy]);

  const webNotes = filteredNotes.filter((note) => !isYouTubeNote(note));
  const youtubeNotes = filteredNotes.filter(isYouTubeNote);

  const recentNotes = useMemo(
    () =>
      sortNotes(
        notes.filter(
          (note) => matchesSearch(note) && matchesSubject(note)
        )
      ).slice(0, 4),
    [notes, search, selectedSubject]
  );

  const favoriteCount = notes.filter((note) => note.isFavorite).length;
  const youtubeCount = notes.filter(isYouTubeNote).length;
  const webCount = notes.length - youtubeCount;

  const openNote = (note) => {
    const id = note._id || note.id;
    if (!id) return;
      if (isYouTubeNote(note)) {navigate(`/youtube-notes/${id}`);}
      else {navigate(`/notes/${id}`);}
  };

  const createNote = () => navigate("/notes/new");

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  };

  const changeView = (view) => {
    setActiveView(view);
    setSelectedSubject("all");
  };

  async function toggleFavorite(note) {
    const id = note._id || note.id;
    if (!id || favoriteUpdating.includes(id)) return;

    const previousValue = Boolean(note.isFavorite);
    const updatedValue = !previousValue;

    setFavoriteUpdating((current) => [...current, id]);
    setNotes((current) =>
      current.map((item) =>
        (item._id || item.id) === id
          ? { ...item, isFavorite: updatedValue }
          : item
      )
    );

    try {
      const response = await fetch(`${API_URL}/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          ...(localStorage.getItem("token")
            ? {
                Authorization: `Bearer ${localStorage.getItem("token")}`,
              }
            : {}),
        },
        body: JSON.stringify({ isFavorite: updatedValue }),
      });

      if (!response.ok) {
        throw new Error("Favorite update failed.");
      }
    } catch (err) {
      setNotes((current) =>
        current.map((item) =>
          (item._id || item.id) === id
            ? { ...item, isFavorite: previousValue }
            : item
        )
      );
      console.error("Could not update favorite:", err);
      window.alert(
        "Couldn't update the favorite. Check your backend and try again."
      );
    } finally {
      setFavoriteUpdating((current) => current.filter((item) => item !== id));
    }
  }

  const headingMap = {
    all: "All Notes",
    web: "Web Notes",
    youtube: "YouTube Notes",
    favorites: "Favorite Notes",
    recent: "Recent Notes",
  };

  const showAllSections = activeView === "all";

  function NoteCard({ note }) {
    const id = note._id || note.id;
    const youtube = isYouTubeNote(note);
    const preview = stripHtml(
      note.description || note.content || "Your study note is ready to edit."
    );
    const screenshotPreview = getFirstImageSrc(note.content, note.description);
    const isUpdating = favoriteUpdating.includes(id);

    return (
      <article
        className={`note-card ${youtube ? "youtube-note-card" : "web-note-card"}`}
        key={id}
      >
        <div className="note-card-top">
          <span className="subject-badge">
            {note.subject || "General"}
          </span>

          <button
            type="button"
            className={`favorite-button ${note.isFavorite ? "is-favorite" : ""}`}
            onClick={() => toggleFavorite(note)}
            disabled={isUpdating}
            title={note.isFavorite ? "Remove from favorites" : "Add to favorites"}
            aria-label={note.isFavorite ? "Remove from favorites" : "Add to favorites"}
          >
            {note.isFavorite ? "★" : "☆"}
          </button>
        </div>

        <button
          type="button"
          className="note-card-main"
          onClick={() => openNote(note)}
        >
          <span className={`note-type-icon ${youtube ? "video-icon" : "document-icon"}`}>
            {youtube ? "▶" : "▤"}
          </span>

          {screenshotPreview && (
            <img
              className="note-screenshot-preview"
              src={screenshotPreview}
              alt="Screenshot from this lecture note"
              loading="lazy"
            />
          )}

          <h3>{note.title || "Untitled Note"}</h3>

          <p className="note-description">
            {preview || "Your study note is ready to edit."}
          </p>
        </button>

        <div className="note-card-bottom">
          <span className="note-date">◷ {formatDate(note)}</span>
          <button
            type="button"
            className="open-note-button"
            onClick={() => openNote(note)}
          >
            Open note <span aria-hidden="true">→</span>
          </button>
        </div>
      </article>
    );
  }

  function NoteSection({ title, subtitle, items, type, emptyMessage }) {
    return (
      <section className="notes-section">
        <div className="section-heading">
          <div className="section-heading-title">
            <span className={`section-icon ${type === "youtube" ? "section-youtube" : "section-web"}`}>
              {type === "youtube" ? "▶" : "▤"}
            </span>
            <div>
              <h2>{title}</h2>
              <p>{subtitle}</p>
            </div>
          </div>
          <span className="section-count">{items.length}</span>
        </div>

        {items.length > 0 ? (
          <div className={`notes-grid ${viewMode === "list" ? "list-view" : ""}`}>
            {items.map((note) => (
              <NoteCard note={note} key={note._id || note.id} />
            ))}
          </div>
        ) : (
          <div className="section-empty">
            <span>{type === "youtube" ? "▶" : "📝"}</span>
            <div>
              <h3>{emptyMessage}</h3>
              <p>
                {type === "youtube"
                  ? "Add a YouTube link to a note to have it appear here."
                  : "Create a note in the editor to keep your study material organized."}
              </p>
            </div>
            <button type="button" className="secondary-button" onClick={createNote}>
              + Create note
            </button>
          </div>
        )}
      </section>
    );
  }

  return (
    <div className={`dashboard ${darkMode ? "dashboard-dark" : ""}`}>
      <header className="top-navbar">
        <button
          type="button"
          className="site-brand"
          onClick={() => changeView("all")}
          aria-label="StudyNote home"
        >
         <span className="brand-icon" aria-hidden="true">
          <svg
            viewBox="0 0 48 48"
            width="30"
            height="30"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M9 10.5C15 8 20 9.5 24 13V38C20 34.5 15 33 9 35V10.5Z"
              fill="white"
              fillOpacity=".96"
            />
            <path
              d="M39 10.5C33 8 28 9.5 24 13V38C28 34.5 33 33 39 35V10.5Z"
              fill="white"
              fillOpacity=".7"
            />
            <path
              d="M24 13V38"
              stroke="#7654DF"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <path
              d="M13 16L19 17.5M13 21L19 22.5M29 17.5L35 16M29 22.5L35 21"
              stroke="#7654DF"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </svg>
        </span>
          <span className="brand-copy">
            <strong>StudyNote</strong>
            <small>Lecture Notes Made Simple</small>
          </span>
        </button>

        <div className="welcome-text">
          <span className="welcome-eyebrow">YOUR LEARNING SPACE</span>
          <h1>Welcome, {user?.name || "Santoshi"}! <span>👋</span></h1>
        </div>

        <div className="navbar-actions">
          <label className="search-box">
            <span aria-hidden="true">⌕</span>
            <input
              type="search"
              placeholder="Search titles, subjects, content..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="Search notes"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label="Clear search"
              >
                ×
              </button>
            )}
          </label>

          <button
            type="button"
            className="theme-button"
            onClick={() => setDarkMode((value) => !value)}
            title={darkMode ? "Switch to light mode" : "Switch to dark mode"}
            aria-label="Toggle theme"
          >
            {darkMode ? "☀" : "☾"}
          </button>

          <button type="button" className="create-note-button" onClick={createNote}>
            <span>＋</span> Create New Note
          </button>

          <div className="user-profile">
            <span className="user-avatar">
              {(user?.name || "S").charAt(0).toUpperCase()}
            </span>
            <span className="user-info">
              <strong>{user?.name || "Santoshi"}</strong>
              <small>Student</small>
            </span>
            <button
              type="button"
              className="logout-button"
              onClick={logout}
              title="Logout"
            >
              ↪
            </button>
          </div>
        </div>
      </header>

      <div className="dashboard-layout">
        <aside className="sidebar">
          <div className="sidebar-main">
            <p className="sidebar-title">WORKSPACE</p>

            <button
              type="button"
              className={`sidebar-item ${activeView === "all" ? "active" : ""}`}
              onClick={() => changeView("all")}
            >
              <span className="sidebar-item-icon">▦</span>
              <span>All Notes</span>
              <small>{notes.length}</small>
            </button>

            <button
              type="button"
              className={`sidebar-item ${activeView === "web" ? "active" : ""}`}
              onClick={() => changeView("web")}
            >
              <span className="sidebar-item-icon">▤</span>
              <span>Web Notes</span>
              <small>{webCount}</small>
            </button>

            <button
              type="button"
              className={`sidebar-item ${activeView === "youtube" ? "active" : ""}`}
              onClick={() => changeView("youtube")}
            >
              <span className="sidebar-item-icon youtube-sidebar-icon">▶</span>
              <span>YouTube Notes</span>
              <small>{youtubeCount}</small>
            </button>

            <button
              type="button"
              className={`sidebar-item ${activeView === "recent" ? "active" : ""}`}
              onClick={() => changeView("recent")}
            >
              <span className="sidebar-item-icon">◷</span>
              <span>Recent Notes</span>
            </button>

            <button
              type="button"
              className={`sidebar-item ${activeView === "favorites" ? "active" : ""}`}
              onClick={() => changeView("favorites")}
            >
              <span className="sidebar-item-icon favorite-sidebar-icon">★</span>
              <span>Favorites</span>
              <small>{favoriteCount}</small>
            </button>

            <div className="sidebar-divider" />

            <p className="sidebar-title">SUBJECTS</p>

            <button
              type="button"
              className={`subject-item ${selectedSubject === "all" ? "subject-active" : ""}`}
              onClick={() => setSelectedSubject("all")}
            >
              <span className="subject-dot subject-dot-all" />
              All subjects
            </button>

            {subjects.map((subject, index) => (
              <button
                type="button"
                key={subject}
                className={`subject-item ${selectedSubject === subject ? "subject-active" : ""}`}
                onClick={() => setSelectedSubject(subject)}
              >
                <span className={`subject-dot subject-dot-${index % 5}`} />
                <span>{subject}</span>
                <small>
                  {notes.filter((note) => note.subject === subject).length}
                </small>
              </button>
            ))}
          </div>

          <div className="sidebar-help">
            <span className="help-icon">✦</span>
            <strong>Study smarter</strong>
            <p>Keep your lectures, ideas and revision notes together.</p>
            <button type="button" onClick={createNote}>
              Create a note →
            </button>
          </div>
        </aside>

        <main className="main-content">
          <div className="content-header">
            <div>
              <span className="content-eyebrow">YOUR PERSONAL LIBRARY</span>
              <h2>{headingMap[activeView]}</h2>
              <p>All your study material, organized in one place.</p>
            </div>

            <div className="content-header-actions">
              <label className="sort-control">
                <span>Sort:</span>
                <select value={sortBy} onChange={(event) => setSortBy(event.target.value)}>
                  <option value="recent">Most recent</option>
                  <option value="oldest">Oldest first</option>
                  <option value="title">Title A–Z</option>
                </select>
              </label>

              <div className="view-switch" aria-label="Note layout">
                <button
                  type="button"
                  className={viewMode === "grid" ? "selected" : ""}
                  onClick={() => setViewMode("grid")}
                  title="Grid view"
                >
                  ▦
                </button>
                <button
                  type="button"
                  className={viewMode === "list" ? "selected" : ""}
                  onClick={() => setViewMode("list")}
                  title="List view"
                >
                  ☷
                </button>
              </div>
            </div>
          </div>

          <div className="stats-row">
            <div className="stat-card">
              <span className="stat-icon stat-purple">▤</span>
              <div><small>Total notes</small><strong>{notes.length}</strong></div>
            </div>
            <div className="stat-card">
              <span className="stat-icon stat-orange">▶</span>
              <div><small>YouTube notes</small><strong>{youtubeCount}</strong></div>
            </div>
            <div className="stat-card">
              <span className="stat-icon stat-green">▣</span>
              <div><small>Web notes</small><strong>{webCount}</strong></div>
            </div>
            <div className="stat-card">
              <span className="stat-icon stat-yellow">★</span>
              <div><small>Favorites</small><strong>{favoriteCount}</strong></div>
            </div>
          </div>

          {(search || selectedSubject !== "all") && (
            <div className="active-filters">
              <span>Showing filtered results</span>
              {search && <button type="button" onClick={() => setSearch("")}>Search: “{search}” ×</button>}
              {selectedSubject !== "all" && (
                <button type="button" onClick={() => setSelectedSubject("all")}>
                  {selectedSubject} ×
                </button>
              )}
              <button
                type="button"
                className="clear-filters"
                onClick={() => {
                  setSearch("");
                  setSelectedSubject("all");
                }}
              >
                Clear filters
              </button>
            </div>
          )}

          {loading ? (
            <div className="dashboard-state">
              <span className="state-icon">📚</span>
              <h3>Loading your notes...</h3>
              <p>Your study library will be ready in a moment.</p>
            </div>
          ) : error ? (
            <div className="dashboard-state error-state">
              <span className="state-icon">!</span>
              <h3>Couldn't load your notes</h3>
              <p>{error}</p>
              <button type="button" className="create-note-button" onClick={() => window.location.reload()}>
                Try again
              </button>
            </div>
          ) : notes.length === 0 ? (
            <div className="dashboard-state">
              <span className="state-icon">📝</span>
              <h3>Your study space is ready</h3>
              <p>Create your first note to start organizing your learning.</p>
              <button type="button" className="create-note-button" onClick={createNote}>
                ＋ Create your first note
              </button>
            </div>
          ) : filteredNotes.length === 0 ? (
            <div className="dashboard-state">
              <span className="state-icon">⌕</span>
              <h3>No notes found</h3>
              <p>Try another search, subject or section.</p>
              <button
                type="button"
                className="secondary-button"
                onClick={() => {
                  setSearch("");
                  setSelectedSubject("all");
                  setActiveView("all");
                }}
              >
                Reset filters
              </button>
            </div>
          ) : showAllSections ? (
            <>
              <NoteSection
                title="Web Notes"
                subtitle="Your notes created directly in the editor"
                items={webNotes}
                type="web"
                emptyMessage="No web notes yet"
              />

              {recentNotes.length > 0 && (
                <section className="notes-section recent-section">
                  <div className="section-heading">
                    <div className="section-heading-title">
                      <span className="section-icon section-recent">◷</span>
                      <div>
                        <h2>Recent Notes</h2>
                        <p>Pick up where you left off</p>
                      </div>
                    </div>
                    <button type="button" className="text-link" onClick={() => changeView("recent")}>
                      View all →
                    </button>
                  </div>
                  <div className={`notes-grid ${viewMode === "list" ? "list-view" : ""}`}>
                    {recentNotes.slice(0, 4).map((note) => (
                      <NoteCard note={note} key={note._id || note.id} />
                    ))}
                  </div>
                </section>
              )}

              <NoteSection
                title="YouTube Notes"
                subtitle="Study notes linked to your video lectures"
                items={youtubeNotes}
                type="youtube"
                emptyMessage="No YouTube notes yet"
              />
            </>
          ) : (
            <NoteSection
              title={headingMap[activeView]}
              subtitle={
                activeView === "youtube"
                  ? "Notes linked to your video lectures"
                  : activeView === "web"
                  ? "Notes created directly in the editor"
                  : activeView === "favorites"
                  ? "Notes you've marked with a star"
                  : "Your latest study notes"
              }
              items={filteredNotes}
              type={activeView === "youtube" ? "youtube" : "web"}
              emptyMessage="No notes in this section"
            />
          )}

          <footer className="dashboard-footer">
            <span>Made for focused learning <span className="footer-heart">♥</span></span>
            <span>StudyNote · Your notes, your way</span>
          </footer>
        </main>
      </div>
    </div>
  );
}

export default Dashboard;