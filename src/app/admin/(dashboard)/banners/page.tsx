"use client";

import Link from "next/link";
import { Icon } from "../_ui/icons";
import { DragHandle, Empty, Loading, PageHead, Thumb, styles, useLoad, useReorder, useRowDrag } from "../_ui/ui";

type Row = { id: string; title: string; cta: string; href: string; image: string; published: boolean };

export default function BannersPage() {
  const { data, error, setData } = useLoad<{ banners: Row[] }>("/api/admin/banners");
  const { reorder, moveTo, error: orderError } = useReorder<Row>("banners");
  const banners = data?.banners;
  const drag = useRowDrag((from, to) => {
    if (banners) moveTo(banners, from, to, (next) => setData({ banners: next }));
  });

  return (
    <>
      <PageHead
        title="Hero banners"
        lede="The slides at the top of the home page, in this order. With none shown, the home page starts at the categories."
      >
        <Link href="/admin/banners/new" className={styles.btn}>
          <Icon name="plus" size={18} />
          Add a banner
        </Link>
      </PageHead>

      {orderError && (
        <p className={styles.error} role="alert" style={{ marginBottom: 12 }}>
          {orderError}
        </p>
      )}

      {!banners ? (
        <Loading error={error} />
      ) : banners.length === 0 ? (
        <Empty icon="banners">
          <p>No banners yet.</p>
          <Link href="/admin/banners/new" className={styles.btn}>
            Add the first banner
          </Link>
        </Empty>
      ) : (
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th scope="col">Order</th>
                <th scope="col">Slide</th>
                <th scope="col">Button</th>
                <th scope="col">Status</th>
                <th scope="col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {banners.map((b, i) => (
                <tr key={b.id} {...drag.row(i, banners.length)}>
                  <td>
                    <DragHandle
                      {...drag.handle(i)}
                      keys={{
                        label: `${b.title}, position ${i + 1} of ${banners.length}`,
                        onMove: (dir) => reorder(banners, i, dir, (next) => setData({ banners: next })),
                      }}
                    />
                  </td>
                  <td>
                    <div className={styles.cellMain}>
                      <Thumb src={b.image} wide />
                      <Link href={`/admin/banners/${b.id}`} className={styles.rowTitle}>
                        {b.title}
                      </Link>
                    </div>
                  </td>
                  <td>
                    {b.cta}
                    <span className={styles.cellSub}>{b.href}</span>
                  </td>
                  <td>
                    {b.published ? (
                      <span className={`${styles.pill} ${styles.pillLive}`}>Shown</span>
                    ) : (
                      <span className={styles.pill}>Hidden</span>
                    )}
                  </td>
                  <td>
                    <div className={styles.rowActions}>
                      <Link
                        href={`/admin/banners/${b.id}`}
                        className={`${styles.btn} ${styles.ghost} ${styles.icon}`}
                        aria-label={`Edit ${b.title}`}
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
      )}
    </>
  );
}
