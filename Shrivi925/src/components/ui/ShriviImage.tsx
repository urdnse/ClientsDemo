"use client";

import React, { useState } from "react";

interface ShriviImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  fallbackSrc?: string;
}

export function ShriviImage({
  src,
  alt,
  className = "",
  fallbackSrc = "/images/demo/editorial-craft.jpg",
  ...rest
}: ShriviImageProps) {
  const [imgSrc, setImgSrc] = useState(src);
  const [loaded, setLoaded] = useState(false);

  return (
    <img
      {...rest}
      src={imgSrc || fallbackSrc}
      alt={alt}
      onLoad={() => setLoaded(true)}
      onError={() => {
        if (imgSrc !== fallbackSrc) {
          setImgSrc(fallbackSrc);
        }
        setLoaded(true);
      }}
      className={`${className} transition-opacity duration-300 ${
        loaded ? "opacity-100" : "opacity-90"
      }`}
    />
  );
}
