"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import Icon from "./Icon";

const CommentsDisclosureContext = createContext<{
  open: boolean;
  toggle: () => void;
} | null>(null);

export function ReviewCommentsDisclosure({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <CommentsDisclosureContext.Provider value={{ open, toggle: () => setOpen((value) => !value) }}>
      {children}
    </CommentsDisclosureContext.Provider>
  );
}

export function ReviewCommentsToggle({
  count,
  label,
  panelId,
}: {
  count: number;
  label: string;
  panelId: string;
}) {
  const disclosure = useContext(CommentsDisclosureContext);
  if (!disclosure) throw new Error("ReviewCommentsToggle must be inside ReviewCommentsDisclosure");

  return (
    <button
      type="button"
      className="action"
      aria-label={label}
      title={label}
      aria-expanded={disclosure.open}
      aria-controls={panelId}
      onClick={disclosure.toggle}
    >
      <Icon name="comment" size={22} />
      <span className="action-count">{count}</span>
    </button>
  );
}

export function ReviewCommentsPanel({ id, children }: { id: string; children: ReactNode }) {
  const disclosure = useContext(CommentsDisclosureContext);
  if (!disclosure) throw new Error("ReviewCommentsPanel must be inside ReviewCommentsDisclosure");
  return (
    <div id={id} className="post-comments-disclosure" hidden={!disclosure.open}>
      {children}
    </div>
  );
}
