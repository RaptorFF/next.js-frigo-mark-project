"use client";

import { useState, useRef, useEffect } from "react";
import { usePathname } from "next/navigation";

export default function HeroBackdrop() {
  const [theme, setTheme] = useState(() =>
    typeof document !== "undefined" &&
    document.documentElement.dataset.theme === "dark"
      ? "dark"
      : "light",
  );
  const [showVideo, setShowVideo] = useState(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia("(min-width: 768px)").matches &&
      !window.matchMedia(
        "(orientation: landscape) and (max-height: 500px) and (max-width: 1024px)",
      ).matches,
  );
  const [readyVideoSource, setReadyVideoSource] = useState(null);
  const videoRef = useRef(null);
  const showVideoRef = useRef(showVideo);
  const pathname = usePathname();
  const videoSource = `/video/AirFlow1_${theme === "dark" ? "night" : "day"}.mp4`;
  const isVideoReady = readyVideoSource === videoSource;

  useEffect(() => {
    const desktopQuery = window.matchMedia("(min-width: 768px)");
    const landscapeQuery = window.matchMedia(
      "(orientation: landscape) and (max-height: 500px) and (max-width: 1024px)",
    );
    const updateViewport = () => {
      const nextShowVideo = desktopQuery.matches && !landscapeQuery.matches;
      if (showVideoRef.current !== nextShowVideo) {
        showVideoRef.current = nextShowVideo;
        setReadyVideoSource(null);
      }
      setShowVideo(nextShowVideo);
    };

    updateViewport();
    desktopQuery.addEventListener("change", updateViewport);
    landscapeQuery.addEventListener("change", updateViewport);

    return () => {
      desktopQuery.removeEventListener("change", updateViewport);
      landscapeQuery.removeEventListener("change", updateViewport);
    };
  }, []);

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
      if (!showVideo || !video || document.visibilityState === "hidden") {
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
  }, [showVideo, pathname, videoSource]);

  const markVideoReady = () => {
    setReadyVideoSource(videoSource);
  };

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-0 transition-opacity duration-500 opacity-100"
    >
      {showVideo && (
        <video
          key={videoSource}
          ref={videoRef}
          src={videoSource}
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
          poster="/images/living_room.webp"
          onLoadedData={markVideoReady}
          onCanPlay={markVideoReady}
          onPlaying={markVideoReady}
          className={`absolute inset-0 h-full w-full object-cover object-[38%_center] md:object-center transition-all duration-500 ${
            isVideoReady ? "blur-0 scale-100" : "blur-md scale-105"
          }`}
        />
      )}

      {showVideo && !isVideoReady && (
        <div className="absolute inset-0 bg-linear-to-b from-slate-900/90 via-blue-900/70 to-slate-900/90" />
      )}
    </div>
  );
}
