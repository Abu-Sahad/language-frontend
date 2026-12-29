"use client";

import type { ReactNode } from "react";
import { useLearner } from "../LearnerProvider";
import { LearnerHome } from "./LearnerHome";

/**
 * The learner's page for someone with a profile, the visitor's for everyone
 * else. Until the browser has said which, both are there, and the mark that
 * LEARNER_SCRIPT leaves on <html> hides the wrong one (globals.css): so
 * neither flashes, and the visitor's page is in the HTML.
 */
export function HomeSwitch({ children }: { children: ReactNode }) {
  const { user, loading } = useLearner();
  if (user) return <LearnerHome key={user.id} user={user} />;
  return (
    <>
      <div className={loading ? "for-visitors" : undefined}>{children}</div>
      {loading ? <div className="for-learners h-[60vh] animate-pulse bg-paper" aria-busy="true" /> : null}
    </>
  );
}

/** A part of the home page only for someone without a profile. */
export function Visitors({ children }: { children: ReactNode }) {
  const { user, loading } = useLearner();
  return user ? null : <div className={loading ? "for-visitors" : undefined}>{children}</div>;
}
