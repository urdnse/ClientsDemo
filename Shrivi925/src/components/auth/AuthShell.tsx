import React from "react";

interface AuthShellProps {
  image?: string;
  imageAlt?: string;
  headline?: string;
  children: React.ReactNode;
}

export function AuthShell({ image, imageAlt, headline, children }: AuthShellProps) {
  if (!image) {
    return (
      <div className="max-w-lg mx-auto px-md md:px-2xl py-2xl md:py-3xl">
        <div className="bg-surface-container border border-outline rounded-sm p-lg md:p-2xl">
          {children}
        </div>
      </div>
    );
  }

  return (
    <div className="shrivi-container py-xl md:py-2xl">
      <div className="grid grid-cols-1 lg:grid-cols-12 border border-outline rounded-sm overflow-hidden bg-surface-container">
        <div className="lg:col-span-6 relative bg-surface-container-low min-h-[260px] lg:min-h-[560px]">
          <img
            src={image}
            alt={imageAlt ?? "SHRIVI 925 Sterling Silver"}
            className="w-full h-full object-cover object-top"
          />
          {headline && (
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-charcoal/80 to-transparent p-lg md:p-2xl">
              <p className="font-display text-headline-md md:text-headline-lg text-on-primary">
                {headline}
              </p>
            </div>
          )}
        </div>
        <div className="lg:col-span-6 p-lg md:p-2xl flex flex-col justify-center">
          {children}
        </div>
      </div>
    </div>
  );
}
