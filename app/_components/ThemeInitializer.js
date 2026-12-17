"use client";

import { useServerInsertedHTML } from "next/navigation";
import { useRef } from "react";

export default function ThemeInitializer() {
  const inserted = useRef(false);

  // Insert before rendering the page, without mounting a script during client refreshes.
  useServerInsertedHTML(() => {
    if (inserted.current) return null;
    inserted.current = true;

    return (
      <script
        dangerouslySetInnerHTML={{
          __html: `(function(){var theme;try{theme=localStorage.getItem("frigomark-theme")}catch(error){console.warn("Nije moguće pročitati sačuvanu temu.",error)}document.documentElement.dataset.theme=theme==="light"||theme==="dark"?theme:(window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light")})()`,
        }}
      />
    );
  });

  return null;
}
