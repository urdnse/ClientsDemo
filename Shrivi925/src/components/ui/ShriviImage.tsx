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
  loading = "lazy",
  ...rest
}: ShriviImageProps) {
  const [imgSrc, setImgSrc] = useState(src);
  const [loaded, setLoaded] = useState(false);

  return (
    <img
      {...rest}
      src={imgSrc || fallbackSrc}
      alt={alt}
      loading={loading}
      decoding="async"
      onLoad={() => setLoaded(true)}
      onError={() => {
        if (imgSrc !== fallbackSrc) {
          setImgSrc(fallbackSrc);
        }
        setLoaded(true);
      }}
      className={`${className} transition-opacity duration-200 ${
        loaded ? "opacity-100" : "opacity-90"
      }`}
    />
  );
}
