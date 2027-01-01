"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { fetchMe, postJson } from "../client";
import styles from "../admin.module.css";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  // Already signed in? Skip the form.
  // A "cancelled" flag instead of AbortController: aborting in cleanup (which
  // Strict Mode does on every dev mount) shows up as an AbortError in the
  // Next dev overlay even when caught. A stale answer is simply ignored.
  useEffect(() => {
    let cancelled = false;
    fetchMe()
      .then((admin) => {
        if (admin && !cancelled) router.replace("/admin");
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [router]);

  const onSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!email.trim() || !password) {
      setError("Enter your email and password.");
      return;
    }
    setPending(true);
    setError("");
    try {
      const res = await postJson("/api/admin/login", { email, password });
      if (res.ok) {
        router.replace("/admin");
        return;
      }
      setError(res.data.error ?? "Couldn't sign in. Try again.");
    } catch {
      setError("Couldn't reach the server. Check your connection and try again.");
    }
    setPending(false);
    setPassword("");
  };

  return (
    <div className={styles.page}>
      <div className={styles.card}>
        <div className={styles.mark} aria-hidden="true">
          ✦
        </div>
        <h1 className={styles.title}>Sign in</h1>
        <p className={styles.subtitle}>Sign in with your Onyx Q admin account.</p>

        <form onSubmit={onSubmit} className={styles.form} noValidate>
          {error && (
            <p className={styles.error} role="alert">
              {error}
            </p>
          )}

          <label className={styles.field}>
            Email
            <input
              className={styles.input}
              type="email"
              name="email"
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoFocus
            />
          </label>

          <label className={styles.field}>
            Password
            <input
              className={styles.input}
              type="password"
              name="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </label>

          <button type="submit" className={styles.button} disabled={pending}>
            {pending ? "Signing in…" : "Continue"}
          </button>
        </form>

        <Link href="/" className={styles.note}>
          ← Back to the store
        </Link>
      </div>
    </div>
  );
}
