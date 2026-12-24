"use client";

import { useState, useRef, useEffect } from "react";
import { usePathname } from "next/navigation";

export default function HeroBackdrop() {
  const [isVideoReady, setIsVideoReady] = useState(false);
  const videoRef = useRef(null);
  const pathname = usePathname();

  useEffect(() => {
    const resumeVideo = () => {
      const video = videoRef.current;
      if (!video || document.visibilityState === "hidden") return;

      if (video.readyState >= video.HAVE_CURRENT_DATA) {
        setIsVideoReady(true);
      }

      if (!video.paused) return;

      const playPromise = video.play();
      if (playPromise !== undefined) {
        playPromise.catch((error) => {
          if (error.name !== "NotAllowedError") {
            console.error("Hero video could not resume playback:", error);
          }
        });
      }
    };

    resumeVideo();
    document.addEventListener("visibilitychange", resumeVideo);
    window.addEventListener("pageshow", resumeVideo);

    return () => {
      document.removeEventListener("visibilitychange", resumeVideo);
      window.removeEventListener("pageshow", resumeVideo);
    };
  }, [pathname]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-0 transition-opacity duration-500 opacity-100"
    >
      <video
        ref={videoRef}
        autoPlay
        muted
        loop
        playsInline
        preload="auto"
        poster="/images/living_room.webp"
        onLoadedData={() => setIsVideoReady(true)}
        onCanPlay={() => setIsVideoReady(true)}
        onPlaying={() => setIsVideoReady(true)}
        className={`absolute inset-0 h-full w-full object-cover object-[38%_center] md:object-center transition-all duration-500 ${
          isVideoReady ? "blur-0 scale-100" : "blur-md scale-105"
        }`}
      >
        <source src="/video/AirFlow1-optimized.mp4" type="video/mp4" />
      </video>

      {!isVideoReady && (
        <div className="absolute inset-0 bg-linear-to-b from-slate-900/90 via-blue-900/70 to-slate-900/90" />
      )}
    </div>
  );
}
