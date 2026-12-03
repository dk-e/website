import type { CSSProperties } from "react";
import { flag } from "../lib/travel/model";
import { travelLandmarks } from "./travel-landmarks";
import styles from "./travel-scene.module.css";

export default function TravelScene({ code }: { code: string }) {
  if (code === "CH") {
    return (
      <svg className={styles.alpinePrint} viewBox="0 0 180 88" aria-hidden="true">
        <path fill="#a3ad9e" d="M0 77 22 46 32 54 61 14 82 42 103 28 130 53 158 33 180 76 163 84 39 88Z" />
        <path fill="#dde4db" d="m40 35 21-21 16 21-14-9-5 5-3-4Z" />
        <path fill="#617369" d="m0 77 31-30 15 10 42-48 36 50 18-15 38 32-17 8-124 4Z" />
        <path fill="#f1efe0" d="m62 39 26-30 20 28-17-12-5 5-6-4Z" />
        <path fill="#839082" d="m88 9 3 16 17 12 16 22-12 10Z" />
        <path fill="#43584e" d="m0 77 27-11 31 11 25-5 23 2 34-16 40 18-17 8-124 4Z" />
        <path stroke="#e4decf" strokeWidth="1.3" d="M0 66 180 12" />
        <g className={styles.gondola}>
          <path d="M114 31.8v10" stroke="#eadbc7" strokeWidth="1.6" />
          <circle cx="114" cy="31.8" r="1.8" fill="#eadbc7" />
          <rect x="104" y="40" width="20" height="14" rx="3.5" fill="#ad4036" />
          <path fill="#efe6d4" d="M107 42h5.7v5H107zm7.6 0h6.4v5h-6.4z" />
          <path stroke="#7c332e" d="M106 51h16" />
        </g>
      </svg>
    );
  }

  const landmark = travelLandmarks[code];
  if (!landmark) {
    return <span aria-hidden="true" className={styles.flag}>{/^[A-Z]{2}$/.test(code) ? flag(code) : "✦"}</span>;
  }

  const [light, middle, ridge, ink] = landmark.palette;
  const palette = {
    "--light": light,
    "--middle": middle,
    "--ridge": ridge,
    "--land-ink": ink,
    "--silhouette": landmark.silhouette && `polygon(${landmark.silhouette})`,
  } as CSSProperties;
  return (
    <div aria-hidden="true" className={styles.object} style={palette}
      data-country-art={code} data-landscape={landmark.landscape}>
      <span className={styles.landmark} />
      <span className={styles.detail} />
    </div>
  );
}
