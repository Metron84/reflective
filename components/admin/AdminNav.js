import Link from "next/link";
import { ULTIMA_ENABLED } from "@/lib/config";
import styles from "./AdminNav.module.css";

export default function AdminNav({ active, newCount = 0 }) {
  return (
    <nav className={styles.nav} aria-label="Admin">
      <Link
        href="/admin/tagging"
        className={active === "tagging" ? styles.active : styles.link}
      >
        Tagging
      </Link>
      <Link
        href="/admin/messages"
        className={active === "messages" ? styles.active : styles.link}
      >
        Messages
        {newCount > 0 ? (
          <span className={styles.badge} aria-label={`${newCount} new`}>
            {newCount > 99 ? "99+" : newCount}
          </span>
        ) : null}
      </Link>
      {ULTIMA_ENABLED ? (
        <Link
          href="/ultima/admin"
          className={active === "ultima" ? styles.active : styles.link}
        >
          Ultima
        </Link>
      ) : null}
      <Link
        href="/admin/kotb"
        className={active === "kotb" ? styles.active : styles.link}
      >
        Burgers
      </Link>
      <Link
        href="/admin/observatory"
        className={active === "observatory" ? styles.active : styles.link}
      >
        Observatory
      </Link>
      <Link
        href="/admin/watch-with/west-ham/report"
        className={active === "watch-with" ? styles.active : styles.link}
      >
        Watch-with
      </Link>
    </nav>
  );
}
