"use client"

import dynamic from "next/dynamic";

export const MotionDiv = dynamic(
    () => import("framer-motion").then(m => m.motion.div),
    {ssr: false}
)

export const AnimatePresence = dynamic(
    () => import("framer-motion").then(m => m.AnimatePresence),
    {ssr: false}
)