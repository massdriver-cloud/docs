import React, { useEffect, useState } from "react";
import s from "./styles.module.css";

// A floating player keeps the video on screen while the reader uses the page.
export default function DemoPlayer({ id, label }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <button
        type="button"
        className="button button--outline button--primary button--sm"
        onClick={() => setOpen(true)}
        aria-expanded={open}
      >
        ▶ {label}
      </button>
      {open && (
        <div className={s.player} role="dialog" aria-label={label}>
          <div className={s.bar}>
            <span className={s.title}>{label}</span>
            <a className={s.action} href={`https://youtu.be/${id}`} target="_blank" rel="noopener noreferrer">
              YouTube ↗
            </a>
            <button type="button" className={s.action} onClick={() => setOpen(false)} aria-label="Close the video">
              ✕
            </button>
          </div>
          <div className={s.frame}>
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`}
              title={label}
              allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
              allowFullScreen
            />
          </div>
        </div>
      )}
    </>
  );
}
