"use client";

import { useEffect, useState } from "react";
import { Mascot } from "./Mascot";

export const PASSING_SCORE = 75;

/**
 * Shows public/me/smile.png. With `winking`, it switches to public/me/wink.png every few seconds.
 * A missing smile photo falls back to the cat; a missing wink photo just keeps smiling.
 */
export function MyFace({ size = 120, winking = false }: { size?: number; winking?: boolean }) {
  const [closed, setClosed] = useState(false);
  const [noSmile, setNoSmile] = useState(false);
  const [noWink, setNoWink] = useState(false);

  useEffect(() => {
    if (!winking) return;
    let reopen: ReturnType<typeof setTimeout>;
    const timer = setInterval(() => {
      setClosed(true);
      reopen = setTimeout(() => setClosed(false), 700);
    }, 3500);
    return () => { clearInterval(timer); clearTimeout(reopen); };
  }, [winking]);

  if (noSmile) return <Mascot size={size} mood={closed ? "wink" : "happy"} />;

  const showWink = closed && !noWink;
  const photo = (name: "smile" | "wink", visible: boolean, onError: () => void) => (
    // eslint-disable-next-line @next/next/no-img-element -- a local photo that may not exist yet
    <img src={`/me/${name}.png`} alt="" onError={onError} className={`absolute inset-0 size-full object-cover ${visible ? "" : "opacity-0"}`} />
  );
  return (
    <span className="relative block shrink-0 overflow-hidden rounded-full border-4 border-primary bg-soft" style={{ width: size, height: size }}>
      {photo("smile", !showWink, () => setNoSmile(true))}
      {winking && !noWink && photo("wink", showWink, () => setNoWink(true))}
    </span>
  );
}
