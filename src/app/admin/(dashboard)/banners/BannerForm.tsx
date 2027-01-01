"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "../../client";
import { ColorInput, Loading, PageHead, PhotoList, SaveBar, Switch, styles } from "../_ui/ui";

type Tone = "light" | "dark";

type Draft = {
  title: string;
  lines: string[];
  cta: string;
  href: string;
  image: string;
  imageWidth: number;
  imageHeight: number;
  focusMobile: string;
  focusDesktop: string;
  backdrop: string;
  toneMobile: Tone;
  toneDesktop: Tone;
  published: boolean;
};

const blank: Draft = {
  title: "",
  lines: ["", ""],
  cta: "Shop now",
  href: "/shop",
  image: "",
  imageWidth: 0,
  imageHeight: 0,
  focusMobile: "center",
  focusDesktop: "center",
  backdrop: "#242628",
  toneMobile: "light",
  toneDesktop: "light",
  published: true,
};

function ToneSelect({ value, onChange, label }: { value: Tone; onChange: (t: Tone) => void; label: string }) {
  return (
    <label className={styles.field}>
      {label}
      <select className={styles.select} value={value} onChange={(e) => onChange(e.target.value as Tone)}>
        <option value="light">White text (dark photo)</option>
        <option value="dark">Black text (light photo)</option>
      </select>
    </label>
  );
}

export function BannerForm({ id }: { id?: string }) {
  const router = useRouter();
  const [draft, setDraft] = useState<Draft | null>(id ? null : blank);
  const [loadError, setLoadError] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState("");

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    api<{ banner: Draft }>(`/api/admin/banners/${encodeURIComponent(id)}`).then((res) => {
      if (cancelled) return;
      if (!res.ok) return setLoadError(res.error);
      const b = res.data.banner;
      setDraft({ ...b, lines: [...b.lines, "", ""].slice(0, Math.max(2, b.lines.length)) });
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
    const res = await api<{ id: string }>(id ? `/api/admin/banners/${encodeURIComponent(id)}` : "/api/admin/banners", {
      method: id ? "PUT" : "POST",
      body: draft,
    });
    setSaving(false);
    if (!res.ok) return setError(res.error);
    if (!id) return router.replace(`/admin/banners/${res.data.id}`);
    setSaved("Saved. The home page shows the change now.");
  };

  const onDelete = async () => {
    if (!id || !window.confirm(`Delete the "${draft.title}" banner?`)) return;
    setSaving(true);
    const res = await api(`/api/admin/banners/${encodeURIComponent(id)}`, { method: "DELETE" });
    if (res.ok) router.replace("/admin/banners");
    else {
      setSaving(false);
      setError(res.error);
    }
  };

  return (
    <>
      <PageHead
        back={{ href: "/admin/banners", label: "All banners" }}
        lede={id ? "Edit banner" : "New banner"}
        title={draft.title || "Untitled banner"}
      />
      <form className={styles.form} onSubmit={onSubmit} noValidate>
        <section className={styles.card}>
          <h2 className={styles.cardTitle}>Photo</h2>
          <p className={styles.cardNote}>
            One wide photo for every screen (about 2600 × 1450 works well); phones show a tall crop of it.
          </p>
          <PhotoList
            label="Photo"
            folder="banners"
            max={1}
            wide
            photos={draft.image ? [draft.image] : []}
            onChange={(photos) => set("image", photos[0] ?? "")}
            onUploaded={(url, size) =>
              setDraft((d) => (d ? { ...d, image: url, imageWidth: size.width, imageHeight: size.height } : d))
            }
          />
          {draft.image && draft.imageWidth > 0 && (
            <p className={styles.hint} style={{ marginTop: 8 }}>
              {draft.imageWidth} × {draft.imageHeight} pixels
            </p>
          )}
        </section>

        <section className={styles.card}>
          <h2 className={styles.cardTitle}>Words</h2>
          <div className={styles.grid2}>
            <label className={`${styles.field} ${styles.span2}`}>
              Title
              <input className={styles.input} value={draft.title} maxLength={80} onChange={(e) => set("title", e.target.value)} />
            </label>
            {draft.lines.map((line, i) => (
              <label key={i} className={styles.field}>
                Line {i + 1}
                <span className={styles.hint}>One line on desktop.</span>
                <input
                  className={styles.input}
                  value={line}
                  maxLength={120}
                  onChange={(e) => set("lines", draft.lines.map((l, j) => (j === i ? e.target.value : l)))}
                />
              </label>
            ))}
            <label className={styles.field}>
              Button text
              <input className={styles.input} value={draft.cta} maxLength={30} onChange={(e) => set("cta", e.target.value)} />
            </label>
            <label className={styles.field}>
              Button link
              <input className={styles.input} value={draft.href} maxLength={300} onChange={(e) => set("href", e.target.value)} />
            </label>
            <div className={styles.span2}>
              <Switch
                label="Show on the home page"
                checked={draft.published}
                onChange={(v) => set("published", v)}
              />
            </div>
          </div>
        </section>

        <section className={styles.card}>
          <h2 className={styles.cardTitle}>Fit and colour</h2>
          <p className={styles.cardNote}>
            Crop positions keep the phone in view, e.g. &ldquo;center&rdquo;, &ldquo;30% center&rdquo; or &ldquo;center top&rdquo;.
          </p>
          <div className={styles.grid2}>
            <label className={styles.field}>
              Desktop crop
              <input
                className={styles.input}
                value={draft.focusDesktop}
                maxLength={40}
                onChange={(e) => set("focusDesktop", e.target.value)}
              />
            </label>
            <label className={styles.field}>
              Phone crop
              <input
                className={styles.input}
                value={draft.focusMobile}
                maxLength={40}
                onChange={(e) => set("focusMobile", e.target.value)}
              />
            </label>
            <ToneSelect label="Text on desktop" value={draft.toneDesktop} onChange={(t) => set("toneDesktop", t)} />
            <ToneSelect label="Text on phones" value={draft.toneMobile} onChange={(t) => set("toneMobile", t)} />
            <div className={styles.field}>
              Backdrop on phones
              <span className={styles.hint}>The colour the photo fades into behind the text. Pick one from the photo&apos;s edge.</span>
              <ColorInput label="Backdrop" value={draft.backdrop} onChange={(backdrop) => set("backdrop", backdrop)} />
            </div>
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
