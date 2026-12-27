'use client';
import { useEffect } from 'react';

/** Tells Rewind, the yearly recap on the same server, that the app was opened: its name and the time, nothing else.
 *  Counts again after half an hour away. Rewind only counts its owner. */
function countOpen() {
  if (!location.hostname.endsWith('.ts.net')) return;
  const send = () => navigator.sendBeacon(`https://${location.hostname}:8480/api/opened`);
  let left = 0;
  const onChange = () => {
    if (document.hidden) left = Date.now();
    else if (left && Date.now() - left > 30 * 60_000) send();
  };
  send();
  document.addEventListener('visibilitychange', onChange);
  return () => document.removeEventListener('visibilitychange', onChange);
}

export default function Opened() {
  useEffect(countOpen, []);
  return null;
}
