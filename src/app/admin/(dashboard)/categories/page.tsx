"use client";

import Link from "next/link";
import { Icon } from "../_ui/icons";
import { DragHandle, Empty, Loading, OrderButtons, PageHead, Thumb, styles, useLoad, useReorder, useRowDrag } from "../_ui/ui";

type Row = {
  id: string;
  name: string;
  blurb: string;
  href: string;
  wide: boolean;
  image: string | null;
  badge: string | null;
  published: boolean;
};

/** Rows of the home grid: four columns, wide tiles take two. */
function rowsAddUp(tiles: Row[]) {
  const total = tiles.filter((t) => t.published).reduce((sum, t) => sum + (t.wide ? 2 : 1), 0);
  return total % 4 === 0;
}

export default function CategoriesPage() {
  const { data, error, setData } = useLoad<{ categories: Row[] }>("/api/admin/categories");
  const { reorder, moveTo, error: orderError } = useReorder<Row>("categories");
  const tiles = data?.categories;
  const drag = useRowDrag((from, to) => {
    if (tiles) moveTo(tiles, from, to, (next) => setData({ categories: next }));
  });
  const shown = tiles?.filter((t) => t.published) ?? [];

  return (
    <>
      <PageHead
        title="Categories"
        lede="The “Shop by category” grid. It has four columns and wide tiles take two, so each row should add up to four."
      >
        <Link href="/admin/categories/new" className={styles.btn}>
          <Icon name="plus" size={18} />
          Add a tile
        </Link>
      </PageHead>

      {orderError && (
        <p className={styles.error} role="alert" style={{ marginBottom: 12 }}>
          {orderError}
        </p>
      )}

      {!tiles ? (
        <Loading error={error} />
      ) : tiles.length === 0 ? (
        <Empty icon="categories">
          <p>No category tiles yet. The home page hides the section until you add one.</p>
          <Link href="/admin/categories/new" className={styles.btn}>
            Add the first tile
          </Link>
        </Empty>
      ) : (
        <>
          <div className={styles.card} style={{ marginBottom: 16 }}>
            <h2 className={styles.cardTitle}>Grid preview</h2>
            <p className={styles.cardNote}>
              {rowsAddUp(tiles)
                ? "Every row is full."
                : "The last row has a gap. Add a tile or make one wide (or narrow) to fill it."}
            </p>
            <div className={styles.preview} aria-hidden="true">
              {shown.map((t) => (
                <span key={t.id} data-wide={t.wide} title={t.name} />
              ))}
            </div>
          </div>

          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">Order</th>
                  <th scope="col">Tile</th>
                  <th scope="col">Links to</th>
                  <th scope="col">Status</th>
                  <th scope="col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {tiles.map((t, i) => (
                  <tr key={t.id} {...drag.row(i, tiles.length)}>
                    <td>
                      <div className={styles.orderCell}>
                        <DragHandle {...drag.handle(i)} />
                        <OrderButtons
                          name={t.name}
                          first={i === 0}
                          last={i === tiles.length - 1}
                          onMove={(dir) => reorder(tiles, i, dir, (next) => setData({ categories: next }))}
                        />
                      </div>
                    </td>
                    <td>
                      <div className={styles.cellMain}>
                        <Thumb src={t.image} />
                        <div>
                          <Link href={`/admin/categories/${t.id}`} className={styles.rowTitle}>
                            {t.name}
                          </Link>
                          <small>{t.blurb}</small>
                        </div>
                      </div>
                    </td>
                    <td>{t.href}</td>
                    <td>
                      <div className={styles.pills}>
                        {t.published ? (
                          <span className={`${styles.pill} ${styles.pillLive}`}>Shown</span>
                        ) : (
                          <span className={styles.pill}>Hidden</span>
                        )}
                        {t.wide && <span className={styles.pill}>Wide</span>}
                        {t.badge && <span className={`${styles.pill} ${styles.pillDark}`}>{t.badge}</span>}
                      </div>
                    </td>
                    <td>
                      <div className={styles.rowActions}>
                        <Link
                          href={`/admin/categories/${t.id}`}
                          className={`${styles.btn} ${styles.ghost} ${styles.icon}`}
                          aria-label={`Edit ${t.name}`}
                          title="Edit"
                        >
                          <Icon name="edit" size={16} />
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </>
  );
}
