"use client";

import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

export function SplashScreen() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const seen = sessionStorage.getItem("toe_splash_seen");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (seen || reduced) return;

    setVisible(true);
    const timer = setTimeout(() => {
      setVisible(false);
      sessionStorage.setItem("toe_splash_seen", "1");
    }, 1900);

    return () => clearTimeout(timer);
  }, []);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="toe-splash"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.45, ease: "easeOut" }}
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#090909] pointer-events-none select-none"
        >
          {/* Thin butter-yellow light beam in centre */}
          <motion.div
            initial={{ scaleX: 0, opacity: 0 }}
            animate={{ scaleX: [0, 1, 1.15, 0], opacity: [0, 0.9, 0.4, 0] }}
            transition={{ duration: 1.5, times: [0, 0.3, 0.7, 1], ease: "easeInOut" }}
            className="absolute w-64 h-[2px] bg-gradient-to-r from-transparent via-[#F9C74F] to-transparent blur-[1px]"
          />

          {/* Soft ambient glow */}
          <motion.div
            initial={{ opacity: 0, scale: 0.6 }}
            animate={{ opacity: [0, 0.35, 0], scale: [0.6, 1.2, 1.4] }}
            transition={{ duration: 1.7, ease: "easeOut" }}
            className="absolute w-72 h-72 rounded-full bg-[#F8E89C] blur-[90px]"
          />

          {/* TOE wordmark */}
          <motion.div
            initial={{ opacity: 0, letterSpacing: "0.35em", y: 6 }}
            animate={{ opacity: 1, letterSpacing: "0.18em", y: 0 }}
            transition={{ duration: 0.7, delay: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="relative font-display font-extrabold text-5xl md:text-6xl text-[#F8F8F8]"
          >
            T<span className="text-[#F9C74F]">O</span>E
          </motion.div>

          {/* CINEMA underneath */}
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.55, ease: "easeOut" }}
            className="relative mt-2 font-display text-xs md:text-sm tracking-[0.55em] text-[#F7E2BC] uppercase"
          >
            CINEMA
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
