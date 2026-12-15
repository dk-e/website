import type { CSSProperties } from "react";
import type { Stamp } from "../lib/travel/passport";

/** One passport stamp, drawn in its shape and ink. */
export default function StampMark({ stamp }: { stamp: Stamp }) {
  const { live, shape } = stamp;
  const rotate = `${stamp.tilt}deg`;
  const code = <span className="stamp-code">{stamp.code}</span>;
  const date = stamp.date && <span className="stamp-sub">{stamp.date}</span>;

  if (live) {
    const pending = live.status === "new";
    return (
      <div
        className="stamp"
        data-shape="live"
        data-pending={pending || undefined}
        data-stale={live.stale || undefined}
        style={{ rotate }}
      >
        <span className="stamp-top">{live.stale ? "Last seen" : "Now in"}</span>
        {code}
        <span className="stamp-sub">{stamp.detail}</span>
        <span className="stamp-sub">{pending ? "Pending" : stamp.date}</span>
      </div>
    );
  }
  if (stamp.upcoming) {
    return (
      <div
        className="stamp"
        data-shape="upcoming"
        style={{ rotate }}
        title={`Upcoming · ${stamp.name}`}
      >
        <span className="stamp-top">Upcoming</span>
        {code}
        {stamp.detail && <span className="stamp-sub">{stamp.detail}</span>}
        {date}
      </div>
    );
  }
  if (stamp.home) {
    return (
      <div
        className="stamp"
        data-shape="home"
        style={{ rotate }}
        title={`Home · ${stamp.detail}`}
      >
        <svg className="roof" viewBox="0 0 26 9" aria-hidden="true">
          <path d="M1 8.5 13 1l12 7.5" />
        </svg>
        <span className="stamp-top">Home</span>
        {code}
        <span className="stamp-sub">{stamp.detail}</span>
      </div>
    );
  }

  const props = {
    className: "stamp",
    "data-shape": shape,
    title: stamp.name,
    style: { rotate, "--ink": `var(--ink-${stamp.ink})` } as CSSProperties,
  };
  if (shape === "block") {
    return (
      <div {...props}>
        <span className="block-top">{code}</span>
        <span className="stamp-sub">
          {stamp.name}
          {stamp.date && <br />}
          {stamp.date}
        </span>
      </div>
    );
  }
  if (shape === "seal") {
    return (
      <div {...props}>
        <span className="seal-inner">
          <span className="stamp-top">{stamp.name}</span>
          {code}
          {date}
        </span>
      </div>
    );
  }
  const inner = (
    <>
      <span className="stamp-top">
        {shape === "arrived" ? (
          <>
            Arrived <span aria-hidden="true">→</span>
          </>
        ) : (
          stamp.name
        )}
      </span>
      {code}
      {stamp.detail && <span className="stamp-sub">{stamp.detail}</span>}
      {date}
    </>
  );
  return (
    <div {...props}>
      {shape === "ring" ? <span className="stamp-ring">{inner}</span> : inner}
    </div>
  );
}
