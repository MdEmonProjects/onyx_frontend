"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { brands, collections, patterns, type Pattern } from "@/lib/catalog";
import { api } from "../../client";
import { ColorInput, Loading, PageHead, PhotoList, SaveBar, Switch, move, styles } from "../_ui/ui";

type FinishDraft = { key?: string; name: string; pattern: Pattern; base: string; tone: string; photos: string[] };
type CaseTypeDraft = { id?: string; name: string; note: string; extra: string };

type Draft = {
  id: string;
  name: string;
  collection: string;
  material: string;
  price: string;
  isNew: boolean;
  soldOut: boolean;
  published: boolean;
  description: string;
  specs: [string, string][];
  devices: string[];
  gallery: string[];
  caseTypes: CaseTypeDraft[];
  finishes: FinishDraft[];
};

/** What GET /api/admin/products/[id] returns. */
type Saved = Omit<Draft, "price" | "description" | "specs" | "caseTypes"> & {
  price: number;
  description: string | null;
  specs: [string, string][] | null;
  caseTypes: { id: string; name: string; note: string; extra: number }[] | null;
};

const blankFinish = (): FinishDraft => ({ name: "", pattern: "matte", base: "#353839", tone: "#B9BDBC", photos: [] });

const blank: Draft = {
  id: "",
  name: "",
  collection: "everyday",
  material: "",
  price: "",
  isNew: true,
  soldOut: false,
  published: false,
  description: "",
  specs: [],
  devices: [],
  gallery: [],
  caseTypes: [],
  finishes: [blankFinish()],
};

const patternLabels: Record<Pattern, string> = {
  banded: "Banded stone",
  weave: "Aramid weave",
  leather: "Leather",
  clear: "Clear",
  matte: "Plain colour",
};

function toDraft(p: Saved): Draft {
  return {
    ...p,
    price: String(p.price),
    description: p.description ?? "",
    specs: p.specs ?? [],
    caseTypes: (p.caseTypes ?? []).map((c) => ({ ...c, extra: String(c.extra) })),
    finishes: p.finishes.map(({ key, name, pattern, base, tone, photos }) => ({
      key,
      name,
      pattern,
      base,
      tone,
      photos,
    })),
  };
}

const slugify = (value: string) =>
  value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/[\s_-]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80);

/** Create (no id) or edit a product. */
export function ProductForm({ id }: { id?: string }) {
  const router = useRouter();
  const [draft, setDraft] = useState<Draft | null>(id ? null : blank);
  const [loadError, setLoadError] = useState("");
  const [slugTouched, setSlugTouched] = useState(Boolean(id));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState("");

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    api<{ product: Saved }>(`/api/admin/products/${encodeURIComponent(id)}`).then((res) => {
      if (cancelled) return;
      if (res.ok) setDraft(toDraft(res.data.product));
      else setLoadError(res.error);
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
  const setFinish = (i: number, patch: Partial<FinishDraft>) =>
    set(
      "finishes",
      draft.finishes.map((f, j) => (j === i ? { ...f, ...patch } : f)),
    );

  const allDevices = draft.devices.length === 0;
  const toggleDevice = (deviceId: string, on: boolean) =>
    set("devices", on ? [...draft.devices, deviceId] : draft.devices.filter((d) => d !== deviceId));

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    setSaved("");
    const body = {
      ...draft,
      price: Number(draft.price),
      specs: draft.specs.filter(([k, v]) => k.trim() || v.trim()),
      caseTypes: draft.caseTypes.filter((c) => c.name.trim()).map((c) => ({ ...c, extra: Number(c.extra || 0) })),
    };
    const res = await api<{ id: string }>(
      id ? `/api/admin/products/${encodeURIComponent(id)}` : "/api/admin/products",
      {
        method: id ? "PUT" : "POST",
        body,
      },
    );
    setSaving(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    if (res.data.id !== id) {
      router.replace(`/admin/products/${res.data.id}`);
      return;
    }
    setSaved(
      draft.published ? "Saved. The shop shows the change now." : "Saved. This product is hidden from the shop.",
    );
  };

  const onDelete = async () => {
    if (!id || !window.confirm(`Delete ${draft.name}? Its colours and reviews are deleted too. This can't be undone.`))
      return;
    setSaving(true);
    const res = await api(`/api/admin/products/${encodeURIComponent(id)}`, { method: "DELETE" });
    if (res.ok) router.replace("/admin/products");
    else {
      setSaving(false);
      setError(res.error);
    }
  };

  return (
    <>
      <PageHead
        back={{ href: "/admin/products", label: "All products" }}
        lede={id ? "Edit product" : "New product"}
        title={draft.name || "Untitled product"}
      >
        {id && draft.published && (
          <a href={`/products/${id}`} target="_blank" rel="noopener" className={`${styles.btn} ${styles.ghost}`}>
            View in shop ↗
          </a>
        )}
      </PageHead>

      <form className={styles.form} onSubmit={onSubmit} noValidate>
        <div className={styles.formLayout}>
          <div className={styles.formMain}>
            {/* ---------- Basics ---------- */}
            <section className={styles.card}>
              <h2 className={styles.cardTitle}>Basics</h2>
              <p className={styles.cardNote}>
                What shoppers see on the product card and at the top of the product page.
              </p>
              <div className={styles.grid2}>
                <label className={styles.field}>
                  Name
                  <input
                    className={styles.input}
                    value={draft.name}
                    onChange={(e) => {
                      set("name", e.target.value);
                      if (!slugTouched)
                        setDraft((d) => (d ? { ...d, name: e.target.value, id: slugify(e.target.value) } : d));
                    }}
                    required
                    maxLength={120}
                  />
                </label>
                <label className={styles.field}>
                  Web address
                  <span className={styles.prefix}>
                    <span>/products/</span>
                    <input
                      className={styles.input}
                      value={draft.id}
                      onChange={(e) => {
                        setSlugTouched(true);
                        set("id", e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-"));
                      }}
                      required
                      maxLength={80}
                      spellCheck={false}
                    />
                  </span>
                  {id && draft.id !== id && (
                    <span className={styles.hint}>
                      Changing this moves the page. Old links to /products/{id} will stop working.
                    </span>
                  )}
                </label>
                <label className={`${styles.field} ${styles.span2}`}>
                  Material line
                  <span className={styles.hint}>
                    One short line under the name, e.g. &ldquo;Ultra-thin MagSafe case, aluminium lens frame&rdquo;.
                  </span>
                  <input
                    className={styles.input}
                    value={draft.material}
                    onChange={(e) => set("material", e.target.value)}
                    maxLength={160}
                  />
                </label>
                <label className={`${styles.field} ${styles.span2}`}>
                  Description
                  <span className={styles.hint}>Leave empty to use the collection&apos;s standard text.</span>
                  <textarea
                    className={styles.textarea}
                    value={draft.description}
                    onChange={(e) => set("description", e.target.value)}
                    maxLength={4000}
                  />
                </label>
              </div>
            </section>

            {/* ---------- Colours ---------- */}
            <section className={styles.card}>
              <div className={styles.subHead}>
                <div>
                  <h2 className={styles.cardTitle}>Colours</h2>
                  <p className={styles.cardNote}>
                    Each colour has its own photos. The first colour&apos;s first photo is the card photo.
                  </p>
                </div>
                <button
                  type="button"
                  className={`${styles.btn} ${styles.ghost} ${styles.small}`}
                  onClick={() => set("finishes", [...draft.finishes, blankFinish()])}
                >
                  Add colour
                </button>
              </div>
              <div className={styles.form}>
                {draft.finishes.map((f, i) => (
                  <div key={f.key ?? `new-${i}`} className={styles.sub}>
                    <div className={styles.subHead}>
                      <h3 className={styles.subTitle}>
                        <span
                          className={styles.dot}
                          style={{ display: "inline-block", background: f.base, marginRight: 8 }}
                        />
                        {f.name || `Colour ${i + 1}`}
                      </h3>
                      <div className={styles.actions}>
                        <button
                          type="button"
                          className={`${styles.btn} ${styles.ghost} ${styles.icon}`}
                          onClick={() => set("finishes", move(draft.finishes, i, -1))}
                          disabled={i === 0}
                          aria-label="Move colour up"
                        >
                          ↑
                        </button>
                        <button
                          type="button"
                          className={`${styles.btn} ${styles.ghost} ${styles.icon}`}
                          onClick={() => set("finishes", move(draft.finishes, i, 1))}
                          disabled={i === draft.finishes.length - 1}
                          aria-label="Move colour down"
                        >
                          ↓
                        </button>
                        <button
                          type="button"
                          className={`${styles.btn} ${styles.danger} ${styles.small}`}
                          onClick={() =>
                            set(
                              "finishes",
                              draft.finishes.filter((_, j) => j !== i),
                            )
                          }
                          disabled={draft.finishes.length === 1}
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                    <div className={styles.grid2}>
                      <label className={styles.field}>
                        Colour name
                        <input
                          className={styles.input}
                          value={f.name}
                          onChange={(e) => setFinish(i, { name: e.target.value })}
                          maxLength={60}
                          placeholder="e.g. Midnight"
                        />
                      </label>
                      <label className={styles.field}>
                        Pattern
                        <select
                          className={styles.select}
                          value={f.pattern}
                          onChange={(e) => setFinish(i, { pattern: e.target.value as Pattern })}
                        >
                          {patterns.map((p) => (
                            <option key={p} value={p}>
                              {patternLabels[p]}
                            </option>
                          ))}
                        </select>
                      </label>
                      <div className={styles.field}>
                        Main colour
                        <ColorInput label="Main colour" value={f.base} onChange={(base) => setFinish(i, { base })} />
                      </div>
                      <div className={styles.field}>
                        Second colour
                        <span className={styles.hint}>Bands, weave thread or stitching on the swatch.</span>
                        <ColorInput label="Second colour" value={f.tone} onChange={(tone) => setFinish(i, { tone })} />
                      </div>
                      <div className={styles.span2}>
                        <PhotoList
                          label="Photos"
                          folder="products"
                          photos={f.photos}
                          onChange={(photos) => setFinish(i, { photos })}
                          firstBadge={i === 0 ? "Card photo" : undefined}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className={styles.card}>
              <h2 className={styles.cardTitle}>Shared photos</h2>
              <p className={styles.cardNote}>
                Shown after the chosen colour&apos;s photos: details, packaging, size charts.
              </p>
              <PhotoList
                label="Photos"
                folder="products"
                photos={draft.gallery}
                onChange={(gallery) => set("gallery", gallery)}
              />
            </section>

            {/* ---------- Specs ---------- */}
            <section className={styles.card}>
              <div className={styles.subHead}>
                <div>
                  <h2 className={styles.cardTitle}>Specifications</h2>
                  <p className={styles.cardNote}>Leave empty to use the collection&apos;s standard rows.</p>
                </div>
                <button
                  type="button"
                  className={`${styles.btn} ${styles.ghost} ${styles.small}`}
                  onClick={() => set("specs", [...draft.specs, ["", ""]])}
                >
                  Add row
                </button>
              </div>
              {draft.specs.length > 0 && (
                <div className={styles.pairs}>
                  {draft.specs.map(([label, value], i) => (
                    <div key={i} className={styles.pair}>
                      <input
                        className={styles.input}
                        value={label}
                        placeholder="Label, e.g. Weight"
                        aria-label={`Row ${i + 1} label`}
                        onChange={(e) =>
                          set(
                            "specs",
                            draft.specs.map((r, j) => (j === i ? [e.target.value, r[1]] : r)),
                          )
                        }
                      />
                      <input
                        className={styles.input}
                        value={value}
                        placeholder="Value, e.g. About 27g"
                        aria-label={`Row ${i + 1} value`}
                        onChange={(e) =>
                          set(
                            "specs",
                            draft.specs.map((r, j) => (j === i ? [r[0], e.target.value] : r)),
                          )
                        }
                      />
                      <button
                        type="button"
                        className={`${styles.btn} ${styles.ghost} ${styles.icon}`}
                        onClick={() =>
                          set(
                            "specs",
                            draft.specs.filter((_, j) => j !== i),
                          )
                        }
                        aria-label={`Remove row ${i + 1}`}
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* ---------- Case types ---------- */}
            <section className={styles.card}>
              <div className={styles.subHead}>
                <div>
                  <h2 className={styles.cardTitle}>Builds</h2>
                  <p className={styles.cardNote}>
                    Optional choices such as &ldquo;Slim&rdquo; or &ldquo;Impact&rdquo;. The extra is added to the
                    price.
                  </p>
                </div>
                <button
                  type="button"
                  className={`${styles.btn} ${styles.ghost} ${styles.small}`}
                  onClick={() => set("caseTypes", [...draft.caseTypes, { name: "", note: "", extra: "0" }])}
                >
                  Add build
                </button>
              </div>
              {draft.caseTypes.length > 0 && (
                <div className={styles.pairs}>
                  {draft.caseTypes.map((c, i) => (
                    <div key={c.id ?? `new-${i}`} className={`${styles.pair} ${styles.triple}`}>
                      <input
                        className={styles.input}
                        value={c.name}
                        placeholder="Name, e.g. Impact"
                        aria-label={`Build ${i + 1} name`}
                        onChange={(e) =>
                          set(
                            "caseTypes",
                            draft.caseTypes.map((r, j) => (j === i ? { ...r, name: e.target.value } : r)),
                          )
                        }
                      />
                      <input
                        className={styles.input}
                        value={c.note}
                        placeholder="Note, e.g. Raised corners, 3m drops"
                        aria-label={`Build ${i + 1} note`}
                        onChange={(e) =>
                          set(
                            "caseTypes",
                            draft.caseTypes.map((r, j) => (j === i ? { ...r, note: e.target.value } : r)),
                          )
                        }
                      />
                      <span className={styles.prefix}>
                        <span>+৳</span>
                        <input
                          className={styles.input}
                          inputMode="numeric"
                          value={c.extra}
                          aria-label={`Build ${i + 1} extra price`}
                          onChange={(e) =>
                            set(
                              "caseTypes",
                              draft.caseTypes.map((r, j) =>
                                j === i ? { ...r, extra: e.target.value.replace(/\D/g, "") } : r,
                              ),
                            )
                          }
                        />
                      </span>
                      <button
                        type="button"
                        className={`${styles.btn} ${styles.ghost} ${styles.icon}`}
                        onClick={() =>
                          set(
                            "caseTypes",
                            draft.caseTypes.filter((_, j) => j !== i),
                          )
                        }
                        aria-label={`Remove build ${i + 1}`}
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          <aside className={styles.formAside}>
            <section className={styles.card}>
              <h2 className={styles.cardTitle}>Status</h2>
              <Switch
                label="Show in the shop"
                hint={draft.published ? "Shoppers can find and buy it." : "Saved, but hidden from shoppers."}
                checked={draft.published}
                onChange={(v) => set("published", v)}
              />
              <Switch
                label="“New” tag"
                hint="A small tag on the product card."
                checked={draft.isNew}
                onChange={(v) => set("isNew", v)}
              />
              <Switch
                label="Sold out"
                hint="Turns off the add-to-cart button."
                checked={draft.soldOut}
                onChange={(v) => set("soldOut", v)}
              />
            </section>

            <section className={styles.card}>
              <h2 className={styles.cardTitle}>Price and collection</h2>
              <div className={styles.form} style={{ marginTop: 14 }}>
                <label className={styles.field}>
                  Price
                  <span className={styles.prefix}>
                    <span>৳</span>
                    <input
                      className={styles.input}
                      inputMode="numeric"
                      value={draft.price}
                      onChange={(e) => set("price", e.target.value.replace(/\D/g, ""))}
                      required
                    />
                  </span>
                </label>
                <label className={styles.field}>
                  Collection
                  <select
                    className={styles.select}
                    value={draft.collection}
                    onChange={(e) => set("collection", e.target.value)}
                  >
                    {collections.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                    <option value="everyday">Everyday</option>
                  </select>
                </label>
              </div>
            </section>

            {/* ---------- Devices ---------- */}
            <section className={styles.card}>
              <h2 className={styles.cardTitle}>Made for</h2>
              <p className={styles.cardNote}>The phones shoppers can pick on the product page.</p>
              <div className={styles.checks} style={{ marginBottom: 14 }}>
                <label className={styles.check}>
                  <input type="radio" name="devices" checked={allDevices} onChange={() => set("devices", [])} />
                  Every phone in the list
                </label>
                <label className={styles.check}>
                  <input
                    type="radio"
                    name="devices"
                    checked={!allDevices}
                    onChange={() => allDevices && set("devices", [brands[0].devices[0].id])}
                  />
                  Only some phones
                </label>
              </div>
              {!allDevices &&
                brands.map((b) => (
                  <div key={b.id} className={styles.brandGroup}>
                    <span className={styles.brandName}>{b.name}</span>
                    <div className={styles.checks}>
                      {b.devices.map((d) => (
                        <label key={d.id} className={styles.check}>
                          <input
                            type="checkbox"
                            checked={draft.devices.includes(d.id)}
                            onChange={(e) => toggleDevice(d.id, e.target.checked)}
                          />
                          {d.name}
                        </label>
                      ))}
                    </div>
                  </div>
                ))}
            </section>
          </aside>
        </div>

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
