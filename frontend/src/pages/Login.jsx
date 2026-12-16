
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import API_BASE_URL from "../config/api";
import "./Login.css";

function Login() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/auth/login`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            email,
            password,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || "Login failed. Please try again.");
        return;
      }

      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));

      navigate("/dashboard");
    } catch (error) {
      setError("Unable to connect to server. Please check your backend.");
      console.error("Login error:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="auth-page">
      <div className="auth-decoration auth-decoration-one" />
      <div className="auth-decoration auth-decoration-two" />

      <section className="auth-layout">
        <div className="auth-welcome">
          <Link to="/login" className="auth-brand">
            <span className="auth-brand-icon">S</span>
            <span>StudyNote</span>
          </Link>

          <div className="welcome-content">
            <span className="welcome-badge">
              YOUR PERSONAL STUDY SPACE
            </span>

            <h1>
              Your ideas deserve
              <br />
              <span>a beautiful home.</span>
            </h1>

            <p>
              Keep your lecture notes organized, save useful
              learning resources, and make every study session count.
            </p>

            <div className="welcome-features">
              <div className="welcome-feature">
                <span className="feature-icon">✎</span>
                <div>
                  <strong>Smart note-taking</strong>
                  <small>Write and organize your notes</small>
                </div>
              </div>

              <div className="welcome-feature">
                <span className="feature-icon">▶</span>
                <div>
                  <strong>YouTube notes</strong>
                  <small>Keep learning resources together</small>
                </div>
              </div>

              <div className="welcome-feature">
                <span className="feature-icon">✓</span>
                <div>
                  <strong>One organized space</strong>
                  <small>Find your study material easily</small>
                </div>
              </div>
            </div>
          </div>

          <p className="welcome-footer">
            Learn at your pace. Grow every day.
          </p>
        </div>

        <div className="auth-form-side">
          <div className="auth-card">
            <div className="mobile-brand">
              <span className="auth-brand-icon">S</span>
              <span>StudyNote</span>
            </div>

            <div className="auth-heading">
              <div className="auth-heading-icon">👋</div>
              <h2>Welcome back!</h2>
              <p>Sign in to continue your learning journey.</p>
            </div>

            {error && (
              <div className="auth-error" role="alert">
                <span>!</span>
                {error}
              </div>
            )}

            <form onSubmit={handleLogin} className="auth-form">
              <div className="auth-field">
                <label htmlFor="login-email">Email address</label>
                <input
                  id="login-email"
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                  required
                />
              </div>

              <div className="auth-field">
                <label htmlFor="login-password">Password</label>

                <div className="password-input-wrap">
                  <input
                    id="login-password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="current-password"
                    required
                  />

                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="auth-submit"
                disabled={loading}
              >
                {loading ? "Signing in..." : "Sign in"}
                {!loading && <span aria-hidden="true">→</span>}
              </button>
            </form>

            <div className="auth-divider">
              <span>YOUR LEARNING JOURNEY STARTS HERE</span>
            </div>

            <p className="auth-switch">
              Don't have an account?{" "}
              <Link to="/register">Create account</Link>
            </p>
          </div>

          <p className="auth-legal">
            Made for learners, one note at a time.
          </p>
        </div>
      </section>
    </main>
  );
}

export default Login;