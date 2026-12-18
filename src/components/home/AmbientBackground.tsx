"use client";

import React from "react";

export function AmbientBackground() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 overflow-hidden z-0"
    >
      <div
        className="ambient-sphere-1 absolute -top-24 left-[12%] w-[420px] h-[420px] rounded-full opacity-[0.045]"
        style={{
          background: "radial-gradient(circle, #F9C74F 0%, transparent 70%)",
          filter: "blur(90px)",
        }}
      />
      <div
        className="ambient-sphere-2 absolute top-[38%] -right-24 w-[480px] h-[480px] rounded-full opacity-[0.035]"
        style={{
          background: "radial-gradient(circle, #F8E89C 0%, transparent 70%)",
          filter: "blur(110px)",
        }}
      />
      <div
        className="ambient-sphere-1 absolute bottom-[-10%] left-[35%] w-[360px] h-[360px] rounded-full opacity-[0.03]"
        style={{
          background: "radial-gradient(circle, #FBE0A0 0%, transparent 70%)",
          filter: "blur(100px)",
        }}
      />
    </div>
  );
}
