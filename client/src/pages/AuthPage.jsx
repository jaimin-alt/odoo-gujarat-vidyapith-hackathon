import { useState, useRef, useEffect, useCallback } from "react";
import "./AuthPage.css";

const ROLES = [
  { value: "manager", label: "Manager" },
  { value: "dispatcher", label: "Dispatcher" },
  { value: "safety_officer", label: "Safety Officer" },
  { value: "analyst", label: "Financial Analyst" },
];

/* "Welcome to" in various Indian languages */
const WELCOME_TEXTS = [
  "Welcome to",        // English
  "स्वागत है",           // Hindi
  "স্বাগতম",             // Bengali
  "స్వాగతం",             // Telugu
  "வரவேற்கிறோம்",        // Tamil
  "ಸ್ವಾಗತ",              // Kannada
  "സ്വാഗതം",            // Malayalam
  "સ્વાગત છે",           // Gujarati
  "स्वागत आहे",          // Marathi
  "ਸੁਆਗਤ ਹੈ",           // Punjabi
  "ସ୍ୱାଗତ",              // Odia
  "স্বাগতম",             // Assamese
  "خوش آمدید",          // Urdu
];

const CAROUSEL_INTERVAL = 2500; // ms

function WelcomeCarousel() {
  const [activeIdx, setActiveIdx] = useState(0);
  const [exitIdx, setExitIdx] = useState(-1);

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveIdx((prev) => {
        setExitIdx(prev);
        return (prev + 1) % WELCOME_TEXTS.length;
      });
    }, CAROUSEL_INTERVAL);

    return () => clearInterval(timer);
  }, []);

  // Clear exit class after transition completes
  useEffect(() => {
    if (exitIdx < 0) return;
    const t = setTimeout(() => setExitIdx(-1), 650);
    return () => clearTimeout(t);
  }, [exitIdx]);

  return (
    <span className="welcome-carousel" aria-live="polite">
      <span className="welcome-carousel__track">
        {WELCOME_TEXTS.map((text, i) => {
          let cls = "welcome-carousel__item";
          if (i === activeIdx) cls += " welcome-carousel__item--active";
          else if (i === exitIdx) cls += " welcome-carousel__item--exit-up";
          return (
            <span key={i} className={cls} aria-hidden={i !== activeIdx}>
              {text}
            </span>
          );
        })}
      </span>
    </span>
  );
}

export default function AuthPage({ onLoginSuccess }) {
  const [loginRole, setLoginRole] = useState("manager");
  const [regRole, setRegRole] = useState("dispatcher");
  const [message, setMessage] = useState(null);
  const [messageError, setMessageError] = useState(false);
  const [regPassword, setRegPassword] = useState("");
  const [passwordHint, setPasswordHint] = useState("Save it somewhere safe after generating.");
  const videoRef = useRef(null);
  const panelsRef = useRef(null);

  /* Autoplay video */
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const play = () => video.play().catch(() => { });
    video.addEventListener("loadeddata", play);
    play();
    return () => video.removeEventListener("loadeddata", play);
  }, []);

  /* Scroll-reveal: IntersectionObserver on auth panels */
  useEffect(() => {
    const panels = panelsRef.current;
    if (!panels) return;
    const targets = panels.querySelectorAll(".auth-panel");

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("visible");
            observer.unobserve(entry.target); // animate only once
          }
        });
      },
      { threshold: 0.15, rootMargin: "0px 0px -40px 0px" }
    );

    targets.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  const showMessage = useCallback((msg, isError) => {
    setMessage(msg);
    setMessageError(!!isError);
    setTimeout(() => setMessage(null), 4000);
  }, []);

  const validateEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

  const generatePassword = () => {
    const length = 14;
    const upper = "ABCDEFGHJKLMNPQRSTUVWXYZ";
    const lower = "abcdefghjkmnpqrstuvwxyz";
    const numbers = "23456789";
    const symbols = "!@#$%&*";
    const all = upper + lower + numbers + symbols;
    const result = [];
    result.push(upper[Math.floor(Math.random() * upper.length)]);
    result.push(lower[Math.floor(Math.random() * lower.length)]);
    result.push(numbers[Math.floor(Math.random() * numbers.length)]);
    result.push(symbols[Math.floor(Math.random() * symbols.length)]);
    for (let i = 4; i < length; i++) {
      result.push(all[Math.floor(Math.random() * all.length)]);
    }
    for (let j = result.length - 1; j > 0; j--) {
      const k = Math.floor(Math.random() * (j + 1));
      [result[j], result[k]] = [result[k], result[j]];
    }
    const password = result.join("");
    setRegPassword(password);
    setPasswordHint("Generated and copied to clipboard. Save it somewhere safe.");
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(password).catch(() => {
        setPasswordHint("Generated. Copy it manually and save somewhere safe.");
      });
    }
    setTimeout(() => setPasswordHint("Save it somewhere safe after generating."), 8000);
  };

  const copyPassword = () => {
    if (!regPassword) {
      setPasswordHint("Generate or enter a password first, then copy.");
      setTimeout(() => setPasswordHint("Save it somewhere safe after generating."), 2500);
      return;
    }
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(regPassword).then(() => {
        setPasswordHint("Copied to clipboard.");
        setTimeout(() => setPasswordHint("Save it somewhere safe after generating."), 2500);
      });
    }
  };

  const onLogin = async (e) => {
    e.preventDefault();
    const form = e.target;
    const email = form.email?.value?.trim() || "";
    const password = form.password?.value || "";
    if (!email) { showMessage("Please enter your email.", true); return; }
    if (!validateEmail(email)) { showMessage("Please enter a valid email address.", true); return; }
    if (!password) { showMessage("Please enter your password.", true); return; }

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        showMessage(data.error || "Login failed.", true);
        return;
      }
      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));
      showMessage(`Welcome back, ${data.user.name}! Redirecting...`);
      if (onLoginSuccess) setTimeout(() => onLoginSuccess(), 600);
    } catch (err) {
      showMessage("Network error. Please try again.", true);
    }
  };

  const onRegister = async (e) => {
    e.preventDefault();
    const form = e.target;
    const name = form.name?.value?.trim() || "";
    const email = form.email?.value?.trim() || "";
    const password = form.password?.value || "";
    const role = form.role?.value || "dispatcher";
    if (!name) { showMessage("Please enter your full name.", true); return; }
    if (!email) { showMessage("Please enter your email.", true); return; }
    if (!validateEmail(email)) { showMessage("Please enter a valid email address.", true); return; }
    if (!password || password.length < 8) { showMessage("Password must be at least 8 characters.", true); return; }

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password, role }),
      });
      const data = await res.json();
      if (!res.ok) {
        showMessage(data.error || "Registration failed.", true);
        return;
      }
      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));
      showMessage(`Account created! Welcome, ${data.user.name}!`);
      if (onLoginSuccess) setTimeout(() => onLoginSuccess(), 600);
    } catch (err) {
      showMessage("Network error. Please try again.", true);
    }
  };

  const scrollToContact = () => {
    document.getElementById("contact-section")?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div className="auth-page">
      {/* Fullscreen video background */}
      <div className="auth-page__video-wrap">
        <video
          ref={videoRef}
          className="auth-page__video"
          src="/Cinematic_Mountain_Road_Drone_Video.mp4"
          autoPlay
          muted
          loop
          playsInline
          aria-hidden
        />
        <div className="auth-page__video-overlay" aria-hidden />
      </div>

      {/* Contact Us button — fixed over the Veo watermark */}
      <button
        className="auth-page__contact-btn"
        onClick={scrollToContact}
        type="button"
      >
        Contact Us
      </button>

      {/* Welcome hero - first screen */}
      <section className="auth-page__welcome" aria-label="Welcome">
        <h1 className="auth-page__welcome-title">
          <span className="welcome-greeting">Welcome to</span>
          <span className="welcome-static">FleetFlow</span>
        </h1>
        <p className="auth-page__welcome-tagline">Modular Fleet &amp; Logistics</p>
        <p className="auth-page__welcome-scroll">↓ Scroll down to sign in or register</p>
      </section>

      {/* Login & Register - appear on scroll, transparent form panels */}
      <section className="auth-page__auth-section">
        <div className="auth-page__content">
          {message && (
            <p
              className={`auth-page__message ${messageError ? "auth-page__message--error" : "auth-page__message--success"}`}
              role="status"
            >
              {message}
            </p>
          )}

          <main className="auth-page__panels" ref={panelsRef}>
            {/* Login panel - translucent */}
            <section className="auth-panel auth-panel--login" aria-labelledby="login-heading">
              <div className="auth-panel__header">
                <div className="auth-panel__logo" aria-hidden>
                  <svg className="auth-panel__logo-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                    <path d="M9 17a2 2 0 11-4 0 2 2 0 014 0zM19 17a2 2 0 11-4 0 2 2 0 014 0z" />
                    <path d="M13 16V6a1 1 0 00-1-1H4a1 1 0 00-1 1v10a1 1 0 001 1h1m8-1a1 1 0 01-1 1h-1m-6-1a1 1 0 001 1h1m5-1V7a2 2 0 012-2h1a2 2 0 012 2v9m-6 0a1 1 0 001 1h1" />
                  </svg>
                </div>
                <div className="auth-panel__role-wrap">
                  <span className="auth-panel__role-label">Access as</span>
                  <select
                    className="auth-panel__role-select"
                    value={loginRole}
                    onChange={(e) => setLoginRole(e.target.value)}
                    aria-label="Select your role"
                  >
                    {ROLES.map((r) => (
                      <option key={r.value} value={r.value}>{r.label}</option>
                    ))}
                  </select>
                </div>
              </div>
              <h1 id="login-heading" className="auth-panel__title">Login</h1>
              <form className="auth-panel__form" onSubmit={onLogin}>
                <div className="auth-panel__field">
                  <label htmlFor="login-email">Email</label>
                  <input type="email" id="login-email" name="email" placeholder="you@company.com" autoComplete="email" required />
                </div>
                <div className="auth-panel__field">
                  <label htmlFor="login-password">Password</label>
                  <input type="password" id="login-password" name="password" placeholder="••••••••" autoComplete="current-password" required />
                </div>
                <button type="button" className="auth-panel__forgot" onClick={() => showMessage("Forgot password: connect your password reset flow here.")}>
                  Forgot password?
                </button>
                <button type="submit" className="auth-panel__btn auth-panel__btn--primary">Login</button>
              </form>
            </section>

            {/* Register panel - translucent */}
            <section className="auth-panel auth-panel--register" aria-labelledby="register-heading">
              <div className="auth-panel__header">
                <div className="auth-panel__logo" aria-hidden>
                  <svg className="auth-panel__logo-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                    <path d="M9 17a2 2 0 11-4 0 2 2 0 014 0zM19 17a2 2 0 11-4 0 2 2 0 014 0z" />
                    <path d="M13 16V6a1 1 0 00-1-1H4a1 1 0 00-1 1v10a1 1 0 001 1h1m8-1a1 1 0 01-1 1h-1m-6-1a1 1 0 001 1h1m5-1V7a2 2 0 012-2h1a2 2 0 012 2v9m-6 0a1 1 0 001 1h1" />
                  </svg>
                </div>
              </div>
              <h1 id="register-heading" className="auth-panel__title">Register</h1>
              <p className="auth-panel__intro">Take all the information required for registration below.</p>
              <form className="auth-panel__form" onSubmit={onRegister}>
                <div className="auth-panel__field">
                  <label htmlFor="reg-name">Full name</label>
                  <input type="text" id="reg-name" name="name" placeholder="John Doe" autoComplete="name" required />
                </div>
                <div className="auth-panel__field">
                  <label htmlFor="reg-email">Email</label>
                  <input type="email" id="reg-email" name="email" placeholder="you@company.com" autoComplete="email" required />
                </div>
                <div className="auth-panel__field">
                  <label htmlFor="reg-password">Password</label>
                  <div className="auth-panel__password-row">
                    <input
                      type="password"
                      id="reg-password"
                      name="password"
                      placeholder="••••••••"
                      autoComplete="new-password"
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      required
                      minLength={8}
                    />
                    <div className="auth-panel__password-actions">
                      <button type="button" className="auth-panel__btn auth-panel__btn--secondary" onClick={generatePassword} aria-label="Generate a strong password">
                        Generate
                      </button>
                      <button type="button" className="auth-panel__btn auth-panel__btn--ghost" onClick={copyPassword} aria-label="Copy password to clipboard">
                        Copy
                      </button>
                    </div>
                  </div>
                  <span className="auth-panel__password-hint">{passwordHint}</span>
                </div>
                <div className="auth-panel__field">
                  <label htmlFor="reg-role">Role</label>
                  <select id="reg-role" name="role" value={regRole} onChange={(e) => setRegRole(e.target.value)} aria-label="Select your role">
                    {ROLES.map((r) => (
                      <option key={r.value} value={r.value}>{r.label}</option>
                    ))}
                  </select>
                </div>
                <button type="submit" className="auth-panel__btn auth-panel__btn--primary">Register</button>
              </form>
            </section>
          </main>

          <footer className="auth-page__footer">
            <p>FleetFlow &copy; Odoo Gujarat Vidyapith Hackathon</p>
          </footer>
        </div>
      </section>

      {/* Contact info section */}
      <section id="contact-section" className="auth-page__contact-section">
        <h2 className="auth-page__contact-heading">Get in Touch</h2>
        <div className="auth-page__contact-details">
          <a href="tel:+919876543210" className="auth-page__contact-item">
            <span className="auth-page__contact-icon">📞</span>
            <span>+91 98765 43210</span>
          </a>
          <a href="mailto:fleetflow.support@gmail.com" className="auth-page__contact-item">
            <span className="auth-page__contact-icon">✉️</span>
            <span>fleetflow.support@gmail.com</span>
          </a>
        </div>
        <p className="auth-page__contact-copy">FleetFlow &copy; Odoo Gujarat Vidyapith Hackathon</p>
      </section>
    </div>
  );
}
