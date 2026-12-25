"use client";

import { useState, useRef, useEffect } from "react";
import Image from "next/image";
import { usePathname } from "next/navigation";

export default function HeroBackdrop() {
  const [theme, setTheme] = useState(() =>
    typeof document !== "undefined" &&
    document.documentElement.dataset.theme === "dark"
      ? "dark"
      : "light",
  );
  const [isDesktop, setIsDesktop] = useState(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia("(min-width: 768px)").matches,
  );
  const [readyVideoSource, setReadyVideoSource] = useState(null);
  const videoRef = useRef(null);
  const desktopRef = useRef(isDesktop);
  const pathname = usePathname();
  const videoSource = `/video/AirFlow1_${theme === "dark" ? "night" : "day"}.mp4`;
  const imageSource = `/images/Livingroom_mobile_${theme === "dark" ? "night" : "day"}.jpg`;
  const isVideoReady = readyVideoSource === videoSource;

  useEffect(() => {
    const desktopQuery = window.matchMedia("(min-width: 768px)");
    const updateViewport = () => {
      const nextIsDesktop = desktopQuery.matches;
      if (desktopRef.current !== nextIsDesktop) {
        desktopRef.current = nextIsDesktop;
        setReadyVideoSource(null);
      }
      setIsDesktop(nextIsDesktop);
    };

    updateViewport();
    desktopQuery.addEventListener("change", updateViewport);

    return () => desktopQuery.removeEventListener("change", updateViewport);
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
      if (!isDesktop || !video || document.visibilityState === "hidden") {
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
  }, [isDesktop, pathname, videoSource]);

  const markVideoReady = () => {
    setReadyVideoSource(videoSource);
  };

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-0 transition-opacity duration-500 opacity-100"
    >
      {isDesktop ? (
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
      ) : (
        <Image
          src={imageSource}
          alt=""
          fill
          priority
          sizes="(max-width: 767px) 100vw, 0px"
          className="object-cover landscape:object-top"
        />
      )}

      {isDesktop && !isVideoReady && (
        <div className="absolute inset-0 bg-linear-to-b from-slate-900/90 via-blue-900/70 to-slate-900/90" />
      )}
    </div>
  );
}
