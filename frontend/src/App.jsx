import {
  BrowserRouter,
  Routes,
  Route,
  Navigate
} from "react-router-dom";

import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import NoteEditor from "./components/NoteEditor";
import YouTubeNoteEditor from "./components/YouTubeNoteEditor";

function App() {
  return (
    <BrowserRouter>
      <Routes>

        <Route
          path="/"
          element={<Navigate to="/login" />}
        />

        <Route
          path="/login"
          element={<Login />}
        />

        <Route
          path="/register"
          element={<Register />}
        />

        <Route
          path="/dashboard"
          element={<Dashboard />}
        />

        {/* Regular notes editor — unchanged */}
        <Route
          path="/notes/new"
          element={<NoteEditor />}
        />

        <Route
          path="/notes/:id"
          element={<NoteEditor />}
        />

        {/* Separate YouTube notes editor */}
        <Route
          path="/youtube-notes/:id"
          element={<YouTubeNoteEditor />}
        />

      </Routes>
    </BrowserRouter>
  );
}

export default App;