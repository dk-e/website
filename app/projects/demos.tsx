"use client";

import { useEffect, useState } from "react";
import {
  BatteryFull,
  Check,
  CloudUpload,
  FileText,
  Highlighter,
  Link2,
  Lock,
  Moon,
  Phone,
  Terminal,
  Undo2,
  Wifi,
} from "lucide-react";
import { TramSide } from "../../components/tram";
import styles from "./demos.module.css";

const lines = [
  "The rain stopped.",
  "A yellow tram rolled by.",
  "The square fell quiet.",
];
const inks = ["yellow", "lilac", "mint"];

export function Paperline() {
  const [ink, setInk] = useState("yellow");
  const [marks, setMarks] = useState(["", "yellow", ""]);

  return (
    <>
      <div className={`${styles.stage} ${styles.desk}`}>
        <div className={styles.paper}>
          <p>
            Manchester · Field notes <span>01</span>
          </p>
          {lines.map((line, index) => (
            <button
              key={line}
              aria-pressed={!!marks[index]}
              onClick={() =>
                setMarks(
                  marks.map((mark, i) =>
                    i !== index ? mark : mark === ink ? "" : ink,
                  ),
                )
              }
            >
              <span className={styles.stroke} key={marks[index]}>
                {marks[index] && <i className={styles[marks[index]]} />}
                {line}
              </span>
            </button>
          ))}
          <div className={styles.track}>
            <TramSide key={marks.join()} />
          </div>
        </div>
        <div
          className={styles.palette}
          role="group"
          aria-label="Highlighter colour"
        >
          <Highlighter aria-hidden size={16} />
          {inks.map((color) => (
            <button
              key={color}
              aria-label={color}
              aria-pressed={ink === color}
              onClick={() => setInk(color)}
            >
              <span className={styles[color]}>
                {ink === color && <Check aria-hidden size={14} />}
              </span>
            </button>
          ))}
          <button
            aria-label="Clear highlights"
            onClick={() => setMarks(lines.map(() => ""))}
          >
            <Undo2 size={15} />
          </button>
        </div>
      </div>
      <span className={styles.help}>Tap a line to mark it</span>
    </>
  );
}

const files = ["Tram.png", "Notes.pdf"];

export function Loft() {
  const [file, setFile] = useState("");
  const [ready, setReady] = useState(false);
  const [over, setOver] = useState(false);

  useEffect(() => {
    if (!file) return;
    const timer = setTimeout(() => setReady(true), 1450);
    return () => clearTimeout(timer);
  }, [file]);

  return (
    <>
      <div className={`${styles.stage} ${styles.cloud}`}>
        <div className={styles.menu}>
          <b>Finder</b>
          <span>File</span>
          <span>Edit</span>
          <div
            className={styles.drop}
            data-over={over}
            onDragOver={(e) => {
              e.preventDefault();
              setOver(true);
            }}
            onDragLeave={() => setOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setOver(false);
              const sample = e.dataTransfer.getData("text/plain");
              if (files.includes(sample)) setFile(sample);
            }}
          >
            {ready ? <Check /> : <CloudUpload />} Loft
          </div>
          <Wifi />
          <BatteryFull />
        </div>
        {file ? (
          <div className={styles.upload} role="status">
            {ready ? <Link2 /> : <CloudUpload />}
            <div>
              <strong>{ready ? "Link ready" : "Uploading…"}</strong>
              <p>{ready ? `files.example/${file}` : file}</p>
            </div>
            {!ready && <span />}
          </div>
        ) : (
          <span className={styles.dropHint}>Drop here ↑</span>
        )}
        <div className={styles.files}>
          {files.map((name, i) => (
            <button
              key={name}
              draggable
              disabled={!!file}
              data-flying={file === name}
              onDragStart={(e) => e.dataTransfer.setData("text/plain", name)}
              onClick={() => setFile(name)}
            >
              {i === 0 ? <TramSide /> : <FileText />} {name}
            </button>
          ))}
        </div>
      </div>
      {file ? (
        <button
          className={styles.action}
          onClick={() => {
            setFile("");
            setReady(false);
          }}
        >
          <Undo2 /> Reset demo
        </button>
      ) : (
        <span className={styles.help}>Drag or tap a sample file</span>
      )}
    </>
  );
}

const statuses = [
  { label: "Working", detail: "Online · in Ghostty", icon: Terminal },
  { label: "On a call", detail: "Online · in a call", icon: Phone },
  { label: "Away", detail: "Away · screen locked", icon: Moon },
];

export function Presence() {
  const [status, setStatus] = useState(statuses[0]!);
  return (
    <>
      <div className={`${styles.stage} ${styles.radar}`}>
        <div className={styles.mac} key={status.label}>
          {status.icon === Terminal ? (
            <div className={styles.terminal}>
              <span>❯ bun run dev</span>
              <small>✓ Ready on localhost</small>
            </div>
          ) : status.icon === Phone ? (
            <div className={styles.call}>
              <Phone size={16} />
              {Array.from({ length: 19 }, (_, i) => (
                <i key={i} style={{ animationDelay: `-${i * 0.17}s` }} />
              ))}
            </div>
          ) : (
            <div className={styles.lock}>
              <Lock size={18} /> Screen locked
            </div>
          )}
        </div>
        <div className={styles.readout} role="status" key={status.detail}>
          <span
            className={status.icon === Moon ? "bg-amber-400" : "bg-emerald-400"}
          />
          {status.detail}
        </div>
        <div
          className={styles.modes}
          role="group"
          aria-label="Preview a status"
        >
          {statuses.map((mode) => (
            <button
              key={mode.label}
              aria-pressed={mode === status}
              onClick={() => setStatus(mode)}
            >
              <mode.icon /> {mode.label}
            </button>
          ))}
        </div>
      </div>
      <span className={styles.help}>Status preview</span>
    </>
  );
}
