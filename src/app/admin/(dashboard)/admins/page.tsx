"use client";

import { useState } from "react";
import { api } from "../../client";
import { useAdmin } from "../_ui/AdminContext";
import { Loading, PageHead, styles, useLoad } from "../_ui/ui";

type Role = "ADMIN" | "SUPER_ADMIN";
type User = { id: string; email: string; name: string; role: Role; lastLoginAt: string | null; createdAt: string };

const when = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Dhaka" });
const roleLabel = (r: Role) => (r === "SUPER_ADMIN" ? "Super admin" : "Admin");

/** Super admins only: the one place admin accounts are created. There is no public sign-up. */
export default function AdminsPage() {
  const { admin } = useAdmin();
  const { data, error, reload } = useLoad<{ users: User[] }>(admin.role === "SUPER_ADMIN" ? "/api/admin/users" : null);
  const [form, setForm] = useState({ name: "", email: "", password: "", role: "ADMIN" as Role });
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  if (admin.role !== "SUPER_ADMIN") {
    return (
      <>
        <PageHead title="Admins" />
        <p className={styles.error}>Only a super admin can manage admin accounts.</p>
      </>
    );
  }

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    const res = await api("/api/admin/users", { method: "POST", body: form });
    setSaving(false);
    if (!res.ok) return setMessage({ ok: false, text: res.error });
    setMessage({
      ok: true,
      text: `Created ${form.email}. Send them the password privately; they can change it under My account.`,
    });
    setForm({ name: "", email: "", password: "", role: "ADMIN" });
    reload();
  };

  const update = async (user: User, body: Record<string, unknown>, done: string) => {
    setMessage(null);
    const res = await api(`/api/admin/users/${user.id}`, { method: "PATCH", body });
    if (!res.ok) return setMessage({ ok: false, text: res.error });
    setMessage({ ok: true, text: done });
    reload();
  };

  const resetPassword = (user: User) => {
    const password = window.prompt(`New password for ${user.email} (at least 10 characters). They'll be signed out.`);
    if (password) update(user, { password }, `Password for ${user.email} changed.`);
  };

  const remove = async (user: User) => {
    if (!window.confirm(`Delete ${user.email}? They'll be signed out and can't sign in again.`)) return;
    setMessage(null);
    const res = await api(`/api/admin/users/${user.id}`, { method: "DELETE" });
    if (!res.ok) return setMessage({ ok: false, text: res.error });
    reload();
  };

  const btn = `${styles.btn} ${styles.ghost} ${styles.small}`;

  return (
    <>
      <PageHead
        title="Admins"
        lede="People who can sign in to this dashboard. Admins manage the store; super admins can also manage accounts."
      />

      {message && (
        <p className={message.ok ? styles.ok : styles.error} role={message.ok ? "status" : "alert"} style={{ marginBottom: 16 }}>
          {message.text}
        </p>
      )}

      {!data ? (
        <Loading error={error} />
      ) : (
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th scope="col">User</th>
                <th scope="col">Role</th>
                <th scope="col">Last signed in</th>
                <th scope="col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {data.users.map((u) => (
                <tr key={u.id}>
                  <td>
                    <span className={styles.rowTitle}>{u.name}</span>
                    {u.id === admin.id && <span className={styles.muted}> (you)</span>}
                    <span className={styles.cellSub}>{u.email}</span>
                  </td>
                  <td>
                    <span className={`${styles.pill} ${u.role === "SUPER_ADMIN" ? styles.pillDark : ""}`}>
                      {roleLabel(u.role)}
                    </span>
                  </td>
                  <td className={styles.nowrap}>{u.lastLoginAt ? when.format(new Date(u.lastLoginAt)) : "Never"}</td>
                  <td>
                    {u.id !== admin.id && (
                      <div className={styles.rowActions}>
                        <button
                          type="button"
                          className={btn}
                          onClick={() =>
                            update(
                              u,
                              { role: u.role === "SUPER_ADMIN" ? "ADMIN" : "SUPER_ADMIN" },
                              `${u.email} is now ${u.role === "SUPER_ADMIN" ? "an admin" : "a super admin"}.`,
                            )
                          }
                        >
                          Make {u.role === "SUPER_ADMIN" ? "admin" : "super admin"}
                        </button>
                        <button type="button" className={btn} onClick={() => resetPassword(u)}>
                          Reset password
                        </button>
                        <button
                          type="button"
                          className={`${styles.btn} ${styles.danger} ${styles.small}`}
                          onClick={() => remove(u)}
                        >
                          Delete
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <form className={styles.card} onSubmit={create} noValidate style={{ maxWidth: 720, marginTop: 20 }}>
        <h2 className={styles.cardTitle}>Add an admin</h2>
        <p className={styles.cardNote}>Pick a starting password and share it with them privately.</p>
        <div className={styles.grid2}>
          <label className={styles.field}>
            Name
            <input
              className={styles.input}
              value={form.name}
              maxLength={80}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              autoComplete="off"
            />
          </label>
          <label className={styles.field}>
            Email
            <input
              className={styles.input}
              type="email"
              value={form.email}
              maxLength={254}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              autoComplete="off"
            />
          </label>
          <label className={styles.field}>
            Starting password
            <span className={styles.hint}>At least 10 characters.</span>
            <input
              className={styles.input}
              type="text"
              value={form.password}
              maxLength={200}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              autoComplete="new-password"
              spellCheck={false}
            />
          </label>
          <label className={styles.field}>
            Role
            <span className={styles.hint}>Super admins can also manage accounts.</span>
            <select
              className={styles.select}
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value as Role })}
            >
              <option value="ADMIN">Admin</option>
              <option value="SUPER_ADMIN">Super admin</option>
            </select>
          </label>
        </div>
        <div className={styles.actions} style={{ marginTop: 16 }}>
          <button type="submit" className={styles.btn} disabled={saving}>
            {saving ? "Creating…" : "Create account"}
          </button>
        </div>
      </form>
    </>
  );
}
