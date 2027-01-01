import Image from "next/image";
import type { Device, Finish } from "@/lib/catalog";
import { CaseArt } from "../CaseArt";
import styles from "./Cart.module.css";

/** The chosen colour's photo, or the drawn case while it has none. */
export function LinePhoto({ finish, device, src }: { finish: Finish; device?: Device; src?: string }) {
  return (
    <span className={styles.photo}>
      {src ? <Image src={src} alt="" fill sizes="112px" /> : <CaseArt finish={finish} camera={device?.camera} />}
    </span>
  );
}
