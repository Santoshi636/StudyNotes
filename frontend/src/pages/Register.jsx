
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import API_BASE_URL from "../config/api";
import "./Login.css";
import "./Register.css";

function Register() {
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleRegister = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/auth/register`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            name,
            email,
            password,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || "Registration failed. Please try again.");
        return;
      }

      navigate("/login", {
        state: { message: "Registration successful! Please sign in." },
      });
    } catch (error) {
      setError("Unable to connect to server. Please check your backend.");
      console.error("Registration error:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="auth-page register-page">
      <div className="auth-decoration auth-decoration-one" />
      <div className="auth-decoration auth-decoration-two" />

      <section className="auth-layout register-layout">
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
              Make space for
              <br />
              <span>every new idea.</span>
            </h1>

            <p>
              Create your account and bring your lecture notes,
              study material, and learning resources together.
            </p>

            <div className="welcome-features">
              <div className="welcome-feature">
                <span className="feature-icon">✎</span>
                <div>
                  <strong>Write your way</strong>
                  <small>Create and organize study notes</small>
                </div>
              </div>

              <div className="welcome-feature">
                <span className="feature-icon">▶</span>
                <div>
                  <strong>Save learning resources</strong>
                  <small>Keep YouTube notes in one place</small>
                </div>
              </div>

              <div className="welcome-feature">
                <span className="feature-icon">✦</span>
                <div>
                  <strong>Start fresh</strong>
                  <small>Build better study habits every day</small>
                </div>
              </div>
            </div>
          </div>

          <p className="welcome-footer">
            Your next chapter starts with one note.
          </p>
        </div>

        <div className="auth-form-side register-form-side">
          <div className="auth-card register-card">
            <div className="mobile-brand">
              <span className="auth-brand-icon">S</span>
              <span>StudyNote</span>
            </div>

            <div className="auth-heading">
              <div className="auth-heading-icon">✨</div>
              <h2>Create your account</h2>
              <p>Join StudyNote and organize your learning.</p>
            </div>

            {error && (
              <div className="auth-error" role="alert">
                <span>!</span>
                {error}
              </div>
            )}

            <form onSubmit={handleRegister} className="auth-form">
              <div className="auth-field">
                <label htmlFor="register-name">Full name</label>
                <input
                  id="register-name"
                  type="text"
                  placeholder="Enter your name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoComplete="name"
                  required
                />
              </div>

              <div className="auth-field">
                <label htmlFor="register-email">Email address</label>
                <input
                  id="register-email"
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                  required
                />
              </div>

              <div className="auth-field">
                <label htmlFor="register-password">Password</label>

                <div className="password-input-wrap">
                  <input
                    id="register-password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Create a password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="new-password"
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
                {loading ? "Creating account..." : "Create account"}
                {!loading && <span aria-hidden="true">→</span>}
              </button>
            </form>

            <div className="auth-divider">
              <span>YOUR LEARNING JOURNEY STARTS HERE</span>
            </div>

            <p className="auth-switch">
              Already have an account?{" "}
              <Link to="/login">Sign in</Link>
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

export default Register;