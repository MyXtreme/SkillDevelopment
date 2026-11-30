import type { CSSProperties } from "react";
import type { FillTexture } from "../accuracy/mistakeMeta";
import textures from "./textures.module.css";

export const textureClass: Record<FillTexture, string> = {
  solid: textures.solid,
  hatch45: textures.hatch45,
  hatch135: textures.hatch135,
  cross: textures.cross,
  outline: textures.outline,
};

/** Hands a data color to a mark through the --c custom property. */
export const markColor = (colorVar: string) =>
  ({ "--c": colorVar }) as CSSProperties;
