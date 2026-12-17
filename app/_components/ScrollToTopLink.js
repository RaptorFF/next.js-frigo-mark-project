"use client";

import Link from "next/link";

export default function ScrollToTopLink({
  children,
  className,
  ariaLabel,
  href = "#top",
}) {
  function handleClick(event) {
    event.preventDefault();
    window.scrollTo({ top: 0, left: 0, behavior: "smooth" });
  }

  return (
    <Link
      href={href}
      className={className}
      aria-label={ariaLabel}
      onClick={handleClick}
    >
      {children}
    </Link>
  );
}
