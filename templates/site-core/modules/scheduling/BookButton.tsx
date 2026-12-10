"use client";
import { useState } from "react";

const IFRAME_SANDBOX = "allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox";

/** "Book a time" button. The scheduling iframe (a third-party page) is not created until the visitor clicks. */
export function BookButton({ url }: { url: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="ck-scheduling-body">
      {open ? (
        <iframe className="ck-scheduling-frame" src={url} title="Book a time" sandbox={IFRAME_SANDBOX} referrerPolicy="strict-origin-when-cross-origin" />
      ) : (
        <button type="button" className="ck-scheduling-button" onClick={() => setOpen(true)}>
          Book a time
        </button>
      )}
      <p className="ck-scheduling-note">
        Opens a scheduling page hosted by {new URL(url).hostname}. <a href={url} rel="noopener noreferrer">Open it in a new page</a> instead.
      </p>
    </div>
  );
}
