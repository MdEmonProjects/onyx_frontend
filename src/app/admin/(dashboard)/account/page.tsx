"use client";

import { useState } from "react";
import { api } from "../../client";
import { useAdmin } from "../_ui/AdminContext";
import { PageHead, styles } from "../_ui/ui";

const when = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Dhaka" });

export default function AccountPage() {
  const { admin } = useAdmin();
  const [current, setCurrent] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirm) return setMessage({ ok: false, text: "The two new passwords don't match." });
    setSaving(true);
    setMessage(null);
    const res = await api("/api/admin/account/password", { method: "POST", body: { current, password } });
    setSaving(false);
    if (!res.ok) return setMessage({ ok: false, text: res.error });
    setCurrent("");
    setPassword("");
    setConfirm("");
    setMessage({ ok: true, text: "Password changed. Any other browsers signed in as you have been signed out." });
  };

  return (
    <>
      <PageHead title="My account" lede="Your details and password for this dashboard." />

      <section className={styles.card} style={{ maxWidth: 720 }}>
        <dl className={styles.grid2} style={{ margin: 0 }}>
          <div>
            <dt className={styles.hint}>Name</dt>
            <dd style={{ margin: 0 }}>{admin.name}</dd>
          </div>
          <div>
            <dt className={styles.hint}>Email</dt>
            <dd style={{ margin: 0, overflowWrap: "anywhere" }}>{admin.email}</dd>
          </div>
          <div>
            <dt className={styles.hint}>Role</dt>
            <dd style={{ margin: 0 }}>{admin.role === "SUPER_ADMIN" ? "Super admin" : "Admin"}</dd>
          </div>
          <div>
            <dt className={styles.hint}>This session ends</dt>
            <dd style={{ margin: 0 }}>{when.format(new Date(admin.sessionExpiresAt))}</dd>
          </div>
        </dl>
      </section>

      <form className={styles.card} onSubmit={onSubmit} noValidate style={{ maxWidth: 720 }}>
        <h2 className={styles.cardTitle}>Change password</h2>
        <p className={styles.cardNote}>If your account came from the setup script, change its password here first.</p>
        {message && (
          <p className={message.ok ? styles.ok : styles.error} role={message.ok ? "status" : "alert"} style={{ marginBottom: 16 }}>
            {message.text}
          </p>
        )}
        <div className={styles.grid2}>
          <label className={`${styles.field} ${styles.span2}`}>
            Current password
            <input
              className={styles.input}
              type="password"
              autoComplete="current-password"
              value={current}
              onChange={(e) => setCurrent(e.target.value)}
            />
          </label>
          <label className={styles.field}>
            New password
            <span className={styles.hint}>At least 10 characters.</span>
            <input
              className={styles.input}
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>
          <label className={styles.field}>
            New password again
            <span className={styles.hint}>&nbsp;</span>
            <input
              className={styles.input}
              type="password"
              autoComplete="new-password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
            />
          </label>
        </div>
        <div className={styles.actions} style={{ marginTop: 16 }}>
          <button type="submit" className={styles.btn} disabled={saving}>
            {saving ? "Saving…" : "Change password"}
          </button>
        </div>
      </form>
    </>
  );
}
