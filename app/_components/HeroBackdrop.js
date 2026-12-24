"use client";

import { useState, useRef, useEffect } from "react";
import { usePathname } from "next/navigation";

export default function HeroBackdrop() {
  const [theme, setTheme] = useState(null);
  const [readyVideoSource, setReadyVideoSource] = useState(null);
  const videoRef = useRef(null);
  const pathname = usePathname();
  const videoSource = theme
    ? `/video/AirFlow1_${theme === "dark" ? "night" : "day"}.mp4`
    : null;
  const isVideoReady = Boolean(
    videoSource && readyVideoSource === videoSource,
  );

  useEffect(() => {
    const updateTheme = () => {
      setTheme(
        document.documentElement.dataset.theme === "dark" ? "dark" : "light",
      );
    };
    const observer = new MutationObserver(updateTheme);

    updateTheme();
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });

    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const resumeVideo = () => {
      const video = videoRef.current;
      if (!video || !videoSource || document.visibilityState === "hidden") {
        return;
      }

      if (video.readyState >= video.HAVE_CURRENT_DATA) {
        setReadyVideoSource(videoSource);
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
  }, [pathname, videoSource]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-0 transition-opacity duration-500 opacity-100"
    >
      <video
        key={videoSource ?? "no-theme"}
        ref={videoRef}
        src={videoSource ?? undefined}
        autoPlay
        muted
        loop
        playsInline
        preload="auto"
        poster="/images/living_room.webp"
        onLoadedData={() => setReadyVideoSource(videoSource)}
        onCanPlay={() => setReadyVideoSource(videoSource)}
        onPlaying={() => setReadyVideoSource(videoSource)}
        className={`absolute inset-0 h-full w-full object-cover object-[38%_center] md:object-center transition-all duration-500 ${
          isVideoReady ? "blur-0 scale-100" : "blur-md scale-105"
        }`}
      />

      {!isVideoReady && (
        <div className="absolute inset-0 bg-linear-to-b from-slate-900/90 via-blue-900/70 to-slate-900/90" />
      )}
    </div>
  );
}
