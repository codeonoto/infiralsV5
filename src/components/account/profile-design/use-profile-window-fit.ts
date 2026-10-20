"use client";

import { useEffect, useState } from "react";
import { profileWindowFit } from "./profile-window-fit-model";

export function useProfileWindowFit() {
  const [fit, setFit] = useState({ scale: 1, height: 900 });
  useEffect(() => {
    let frame = 0;
    const pointer = window.matchMedia("(pointer: coarse)");
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        setFit(profileWindowFit(window.innerWidth, window.innerHeight, pointer.matches));
      });
    };
    update();
    window.addEventListener("resize", update, { passive: true });
    pointer.addEventListener("change", update);
    return () => { cancelAnimationFrame(frame); window.removeEventListener("resize", update); pointer.removeEventListener("change", update); };
  }, []);
  return fit;
}
