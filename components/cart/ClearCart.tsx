"use client";
import { useEffect } from "react";
import { cart } from "./store";

export function ClearCartOnSuccess() {
  useEffect(() => { cart.clear(); }, []);
  return null;
}
