"use client";

import { createContext, useContext } from "react";
import type { CourseLevel } from "@/lib/types";

const CourseContext = createContext<CourseLevel[]>([]);

/** Gives every page the course outline, which the layout loads once on the server. */
export function CourseProvider({ levels, children }: { levels: CourseLevel[]; children: React.ReactNode }) {
  return <CourseContext value={levels}>{children}</CourseContext>;
}

/** The levels with their chapters and lessons (empty only when the server couldn't be reached). */
export const useLevels = () => useContext(CourseContext);
