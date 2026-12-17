"use client";

import { useEffect, useRef, useState } from "react";
import { FaCheck, FaChevronDown, FaDesktop, FaMoon, FaSun } from "react-icons/fa";

const STORAGE_KEY = "frigomark-theme";
const themes = [
  { value: "system", label: "Sistemska tema", Icon: FaDesktop },
  { value: "light", label: "Svetla tema", Icon: FaSun },
  { value: "dark", label: "Tamna tema", Icon: FaMoon },
];

export default function ThemeToggle({ onSolidHeader }) {
  const [storageError, setStorageError] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [checkedTheme, setCheckedTheme] = useState("system");
  const selectedTheme = useRef("system");
  const containerRef = useRef(null);
  const menuRef = useRef(null);
  const buttonRef = useRef(null);

  useEffect(() => {
    const systemTheme = window.matchMedia("(prefers-color-scheme: dark)");

    const updateFromSystem = () => {
      if (selectedTheme.current !== "system") return;
      document.documentElement.dataset.theme = systemTheme.matches
        ? "dark"
        : "light";
    };

    try {
      const savedTheme = localStorage.getItem(STORAGE_KEY);
      if (savedTheme === "light" || savedTheme === "dark") {
        selectedTheme.current = savedTheme;
      }
    } catch (error) {
      console.warn("Nije moguće pročitati sačuvanu temu.", error);
    }
    setCheckedTheme(selectedTheme.current);

    const updateFromStorage = (event) => {
      if (event.key !== STORAGE_KEY && event.key !== null) return;
      const nextTheme =
        event.newValue === "light" || event.newValue === "dark"
          ? event.newValue
          : "system";
      selectedTheme.current = nextTheme;
      setCheckedTheme(nextTheme);
      if (nextTheme === "system") {
        updateFromSystem();
      } else {
        document.documentElement.dataset.theme = nextTheme;
      }
    };

    systemTheme.addEventListener("change", updateFromSystem);
    window.addEventListener("storage", updateFromStorage);
    updateFromSystem();
    return () => {
      systemTheme.removeEventListener("change", updateFromSystem);
      window.removeEventListener("storage", updateFromStorage);
    };
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    menuRef.current.querySelector("input:checked").focus();
    const handlePointerDown = (event) => {
      if (!containerRef.current?.contains(event.target)) setIsOpen(false);
    };
    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [isOpen]);

  const changeTheme = (event) => {
    const nextTheme = event.target.value;
    selectedTheme.current = nextTheme;
    setCheckedTheme(nextTheme);
    document.documentElement.dataset.theme =
      nextTheme === "system"
        ? window.matchMedia("(prefers-color-scheme: dark)").matches
          ? "dark"
          : "light"
        : nextTheme;
    try {
      if (nextTheme === "system") {
        localStorage.removeItem(STORAGE_KEY);
      } else {
        localStorage.setItem(STORAGE_KEY, nextTheme);
      }
      setStorageError(false);
    } catch (error) {
      console.warn("Nije moguće sačuvati izabranu temu.", error);
      setStorageError(true);
    }
    setIsOpen(false);
    buttonRef.current.focus();
  };

  return (
    <div
      ref={containerRef}
      className="relative"
      onBlur={(event) => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setIsOpen(false);
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape" && isOpen) {
          setIsOpen(false);
          buttonRef.current.focus();
        }
      }}
    >
      <button
        ref={buttonRef}
        type="button"
        aria-label="Izaberite temu"
        aria-expanded={isOpen}
        aria-controls="theme-options"
        onClick={() => setIsOpen((open) => !open)}
        className={`theme-toggle relative flex h-10 w-10 cursor-pointer items-center justify-center gap-0.5 rounded-full border transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400 ${
          onSolidHeader
            ? "border-white/40 bg-white/10 text-white hover:bg-white/20 dark:border-white/15 dark:bg-white/5 dark:text-white dark:hover:bg-white/10"
            : "border-white/40 bg-slate-950/30 text-white hover:bg-slate-950/50"
        }`}
        title="Izaberite temu"
      >
        <span className="theme-to-dark" aria-hidden="true">
          <FaMoon aria-hidden="true" />
        </span>
        <span className="theme-to-light" aria-hidden="true">
          <FaSun aria-hidden="true" />
        </span>
        <FaChevronDown aria-hidden="true" className="text-[8px]" />
      </button>
      <div
        ref={menuRef}
        id="theme-options"
        hidden={!isOpen}
        role="radiogroup"
        aria-label="Izaberite temu"
        className="absolute right-0 top-full z-50 mt-2 w-52 rounded-xl border border-blue-100 bg-white p-2 text-sm shadow-xl dark:border-white/10 dark:bg-slate-900"
      >
        {themes.map(({ value, label, Icon }) => (
          <label key={value} className="relative block cursor-pointer">
            <input
              type="radio"
              name="theme"
              value={value}
              checked={value === checkedTheme}
              onChange={changeTheme}
              className="peer sr-only"
            />
            <span className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-slate-700 transition-colors hover:bg-blue-50 hover:text-blue-700 peer-checked:bg-blue-50 peer-checked:text-blue-800 peer-checked:[&_.theme-check]:block peer-focus-visible:outline-2 peer-focus-visible:outline-blue-400 dark:text-slate-200 dark:hover:bg-white/10 dark:hover:text-white dark:peer-checked:bg-sky-400/15 dark:peer-checked:text-sky-200">
              <Icon aria-hidden="true" className="shrink-0" />
              <span className="flex-1">{label}</span>
              <FaCheck aria-hidden="true" className="theme-check hidden text-xs" />
            </span>
          </label>
        ))}
      </div>
      {storageError && (
        <p
          role="status"
          className="absolute right-0 top-full mt-2 w-56 rounded-lg bg-white p-3 text-sm text-slate-900 shadow-lg"
        >
          Tema je promenjena, ali izbor nije moguće sačuvati.
        </p>
      )}
    </div>
  );
}
