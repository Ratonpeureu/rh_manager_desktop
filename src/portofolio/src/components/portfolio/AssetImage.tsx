import React, { useEffect, useState } from 'react';

type AssetImageProps = {
  src: string;
  alt: string;
  className?: string;
  fallbackSrc?: string;
};

export function AssetImage({ src, alt, className = '', fallbackSrc }: AssetImageProps) {
  const [current, setCurrent] = useState(src);

  useEffect(() => {
    setCurrent(src);
  }, [src]);

  return (
    <img
      src={current}
      alt={alt}
      loading="lazy"
      onError={() => {
        if (fallbackSrc && current !== fallbackSrc) setCurrent(fallbackSrc);
      }}
      className={className} />);


}