"use client";

import React, { useEffect, useState } from "react";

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
  const [hasError, setHasError] = useState(false);
  const [loaded, setLoaded] = useState(false);

  // Sync state whenever the src prop changes
  useEffect(() => {
    setHasError(false);
    setLoaded(false);
  }, [src]);

  const displaySrc = hasError ? fallbackSrc : (src || fallbackSrc);

  return (
    <img
      {...rest}
      src={displaySrc}
      alt={alt}
      loading={loading}
      decoding="async"
      onLoad={() => setLoaded(true)}
      onError={() => {
        setHasError(true);
        setLoaded(true);
      }}
      className={`${className} transition-opacity duration-200 ${
        loaded ? "opacity-100" : "opacity-90"
      }`}
    />
  );
}
