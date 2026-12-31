"use client";

import Image from "next/image";
import { useState, useEffect } from "react";

const PLACEHOLDER_SRC = "/images/placeholder-jewelry.svg";

export interface JewelryImageProps {
  src: string | null | undefined;
  alt: string;
  aspect?: "portrait" | "square";
  sizes: string;
  priority?: boolean;
  className?: string;
  imgClassName?: string;
}

export function JewelryImage({
  src,
  alt,
  aspect = "portrait",
  sizes,
  priority = false,
  className = "",
  imgClassName = "",
}: JewelryImageProps) {
  const safeInitial = src && src.trim().length > 0 ? src.trim() : PLACEHOLDER_SRC;
  const [currentSrc, setCurrentSrc] = useState<string>(safeInitial);

  useEffect(() => {
    setCurrentSrc(src && src.trim().length > 0 ? src.trim() : PLACEHOLDER_SRC);
  }, [src]);

  const aspectClass = aspect === "square" ? "aspect-square" : "aspect-[4/5]";

  return (
    <div
      className={`relative w-full ${aspectClass} overflow-hidden bg-[#13161D] ${className}`}
    >
      <Image
        src={currentSrc}
        alt={alt}
        fill
        sizes={sizes}
        priority={priority}
        unoptimized={currentSrc.endsWith(".svg")}
        className={`object-cover ${imgClassName}`}
        onError={() => {
          if (currentSrc !== PLACEHOLDER_SRC) {
            setCurrentSrc(PLACEHOLDER_SRC);
          }
        }}
      />
    </div>
  );
}
