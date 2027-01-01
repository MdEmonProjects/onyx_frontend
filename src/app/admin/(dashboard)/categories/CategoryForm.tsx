"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { categoryArts, categoryTones } from "@/lib/catalog";
import { api } from "../../client";
import { Loading, PageHead, PhotoList, SaveBar, Switch, styles } from "../_ui/ui";

type Draft = {
  id: string;
  name: string;
  blurb: string;
  href: string;
  wide: boolean;
  tone: string;
  art: string;
  image: string | null;
  imageTone: "light" | "dark";
  imagePosition: string;
  badge: string;
  published: boolean;
};

const blank: Draft = {
  id: "",
  name: "",
  blurb: "",
  href: "/category/",
  wide: false,
  tone: "honed",
  art: "cases",
  image: null,
  imageTone: "light",
  imagePosition: "",
  badge: "",
  published: true,
};

const toneLabels: Record<string, string> = { onyx: "Onyx (dark)", sard: "Sardonyx (red)", honed: "Honed (grey)", white: "White" };

const slugify = (value: string) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/[\s-]+/g, "-")
    .slice(0, 80);

export function CategoryForm({ id }: { id?: string }) {
  const router = useRouter();
  const [draft, setDraft] = useState<Draft | null>(id ? null : blank);
  const [loadError, setLoadError] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState("");

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    api<{ category: Draft & { imageTone: "light" | "dark" | null; imagePosition: string | null; badge: string | null } }>(
      `/api/admin/categories/${encodeURIComponent(id)}`,
    ).then((res) => {
      if (cancelled) return;
      if (!res.ok) return setLoadError(res.error);
      const c = res.data.category;
      setDraft({ ...c, imageTone: c.imageTone ?? "light", imagePosition: c.imagePosition ?? "", badge: c.badge ?? "" });
    });
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (!draft) return <Loading error={loadError} />;

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => {
    setDraft((d) => (d ? { ...d, [key]: value } : d));
    setSaved("");
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    const res = await api<{ id: string }>(id ? `/api/admin/categories/${encodeURIComponent(id)}` : "/api/admin/categories", {
      method: id ? "PUT" : "POST",
      body: draft,
    });
    setSaving(false);
    if (!res.ok) return setError(res.error);
    if (res.data.id !== id) return router.replace(`/admin/categories/${res.data.id}`);
    setSaved("Saved. The home page shows the change now.");
  };

  const onDelete = async () => {
    if (!id || !window.confirm(`Delete the ${draft.name} tile?`)) return;
    setSaving(true);
    const res = await api(`/api/admin/categories/${encodeURIComponent(id)}`, { method: "DELETE" });
    if (res.ok) router.replace("/admin/categories");
    else {
      setSaving(false);
      setError(res.error);
    }
  };

  return (
    <>
      <PageHead
        back={{ href: "/admin/categories", label: "All categories" }}
        lede={id ? "Edit tile" : "New tile"}
        title={draft.name || "Untitled tile"}
      />
      <form className={styles.form} onSubmit={onSubmit} noValidate>
        <section className={styles.card}>
          <div className={styles.grid2}>
            <label className={styles.field}>
              Name
              <input
                className={styles.input}
                value={draft.name}
                maxLength={60}
                onChange={(e) =>
                  setDraft((d) =>
                    d ? { ...d, name: e.target.value, ...(id ? {} : { id: slugify(e.target.value), href: `/category/${slugify(e.target.value)}` }) } : d,
                  )
                }
              />
            </label>
            <label className={styles.field}>
              Id
              <span className={styles.hint}>Lowercase letters, numbers and dashes.</span>
              <input
                className={styles.input}
                value={draft.id}
                maxLength={80}
                spellCheck={false}
                onChange={(e) => set("id", e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-"))}
              />
            </label>
            <label className={styles.field}>
              Short line
              <input className={styles.input} value={draft.blurb} maxLength={120} onChange={(e) => set("blurb", e.target.value)} />
            </label>
            <label className={styles.field}>
              Link
              <span className={styles.hint}>A page on this site (/shop) or a full https:// address.</span>
              <input className={styles.input} value={draft.href} maxLength={300} onChange={(e) => set("href", e.target.value)} />
            </label>
            <label className={styles.field}>
              Badge
              <span className={styles.hint}>Optional tag in the corner, e.g. &ldquo;11.11 Sale&rdquo;.</span>
              <input className={styles.input} value={draft.badge} maxLength={30} onChange={(e) => set("badge", e.target.value)} />
            </label>
            <label className={styles.field}>
              Background
              <span className={styles.hint}>Shows behind the drawing when there is no photo.</span>
              <select className={styles.select} value={draft.tone} onChange={(e) => set("tone", e.target.value)}>
                {categoryTones.map((t) => (
                  <option key={t} value={t}>
                    {toneLabels[t]}
                  </option>
                ))}
              </select>
            </label>
            <div className={styles.span2}>
              <Switch
                label="Show on the home page"
                checked={draft.published}
                onChange={(v) => set("published", v)}
              />
              <Switch
                label="Wide tile"
                hint="Spans two of the grid's four columns."
                checked={draft.wide}
                onChange={(v) => set("wide", v)}
              />
            </div>
          </div>
        </section>

        <section className={styles.card}>
          <h2 className={styles.cardTitle}>Photo</h2>
          <p className={styles.cardNote}>Covers the whole tile. Without one, the tile shows a drawing instead.</p>
          <div className={styles.grid2}>
            <div className={styles.span2}>
              <PhotoList
                label="Photo"
                folder="categories"
                max={1}
                wide={draft.wide}
                photos={draft.image ? [draft.image] : []}
                onChange={(photos) => set("image", photos[0] ?? null)}
              />
            </div>
            {draft.image ? (
              <>
                <label className={styles.field}>
                  Text colour
                  <select
                    className={styles.select}
                    value={draft.imageTone}
                    onChange={(e) => set("imageTone", e.target.value as "light" | "dark")}
                  >
                    <option value="light">Dark text (for a bright photo)</option>
                    <option value="dark">Light text over a shadow (for a dark photo)</option>
                  </select>
                </label>
                <label className={styles.field}>
                  Photo position
                  <span className={styles.hint}>Which part stays in view when cropped, e.g. &ldquo;65% center&rdquo;.</span>
                  <input
                    className={styles.input}
                    value={draft.imagePosition}
                    placeholder="center"
                    maxLength={40}
                    onChange={(e) => set("imagePosition", e.target.value)}
                  />
                </label>
              </>
            ) : (
              <label className={styles.field}>
                Drawing
                <select className={styles.select} value={draft.art} onChange={(e) => set("art", e.target.value)}>
                  {categoryArts.map((a) => (
                    <option key={a} value={a}>
                      {a[0].toUpperCase() + a.slice(1)}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>
        </section>

        <SaveBar saving={saving} error={error} saved={saved}>
          {id && (
            <button type="button" className={`${styles.btn} ${styles.danger}`} onClick={onDelete} disabled={saving}>
              Delete
            </button>
          )}
        </SaveBar>
      </form>
    </>
  );
}
