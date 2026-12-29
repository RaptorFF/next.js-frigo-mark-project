"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import { Calendar, dateFnsLocalizer } from "react-big-calendar";
import {
  format,
  parse,
  startOfWeek,
  getDay,
  isSameDay,
  isBefore,
  startOfDay,
} from "date-fns";
import { srLatn } from "date-fns/locale/sr-Latn";
import {
  deleteCancelledReservation,
  getFirstAvailableTime,
  getReservations,
  updateReservationStatus,
} from "@/app/_actions/reservations";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import AdminPhoneReservationForm from "./_components/AdminPhoneReservationForm";
import "react-big-calendar/lib/css/react-big-calendar.css";

const locales = { "sr-Latn": srLatn };

const localizer = dateFnsLocalizer({
  format,
  parse,
  startOfWeek,
  getDay,
  locales,
});

const SERVICE_LABELS = {
  installation: "Instalacija klime",
  maintenance: "Održavanje HVAC",
  repair: "Popravka aparata",
  heatPump: "Toplotna pumpa",
  emergency: "Hitna intervencija",
};

const SERVICE_COLORS = {
  installation: "#2563eb",
  maintenance: "#16a34a",
  repair: "#ea580c",
  heatPump: "#7c3aed",
  emergency: "#dc2626",
};

const STATUS_LABELS = {
  pending: "Na čekanju",
  confirmed: "Potvrđeno",
  completed: "Završeno",
  cancelled: "Otkazano",
};

const STATUS_COLORS = {
  pending: "bg-yellow-100 text-yellow-800 border-yellow-300",
  confirmed: "bg-blue-100 text-blue-800 border-blue-300",
  completed: "bg-green-100 text-green-800 border-green-300",
  cancelled: "bg-red-100 text-red-800 border-red-300",
};

const DESKTOP_CALENDAR_VIEWS = ["month", "week", "day", "agenda"];
const MOBILE_CALENDAR_VIEWS = ["month", "day", "agenda"];
const PHONE_RESERVATION_HISTORY_KEY = "__adminPhoneReservation";

const reservationDateFormatter = new Intl.DateTimeFormat("sr-Latn-RS", {
  timeZone: "Europe/Belgrade",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

function formatReservationDate(value) {
  const parts = reservationDateFormatter.formatToParts(new Date(value));
  const day = parts.find((part) => part.type === "day").value;
  const month = parts.find((part) => part.type === "month").value;
  const year = parts.find((part) => part.type === "year").value;

  return `${day}.${month}.${year}.`;
}

function eventStyleGetter(event) {
  const color = SERVICE_COLORS[event.resource.service_type] ?? "#6b7280";
  return {
    style: {
      backgroundColor: color,
      border: "none",
      borderRadius: "6px",
      color: "#fff",
      fontSize: "0.72rem",
      padding: "1px 5px",
    },
  };
}

function parseCalendarDate(dateString) {
  const [year, month, day] = dateString.split("-").map(Number);
  return new Date(year, month - 1, day, 12);
}

export default function AdminCalendar({ reservations: initial }) {
  const [reservations, setReservations] = useState(initial);
  const [selected, setSelected] = useState(null);
  const [updating, setUpdating] = useState(false);
  const [updateError, setUpdateError] = useState("");
  const [notificationMessage, setNotificationMessage] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [realtimeError, setRealtimeError] = useState("");
  const [refreshError, setRefreshError] = useState("");
  const [addingReservation, setAddingReservation] = useState(false);
  const [newReservationPrefill, setNewReservationPrefill] = useState({
    date: "",
    serviceType: "",
    time: "",
  });
  const [createdReservation, setCreatedReservation] = useState(null);
  const [editingReservation, setEditingReservation] = useState(null);
  const [showCancelled, setShowCancelled] = useState(false);
  const [showMoreDay, setShowMoreDay] = useState(null);
  const [availabilitySearch, setAvailabilitySearch] = useState(null);
  const availabilitySearchRequest = useRef(0);
  const [view, setView] = useState("month");
  const [isMobile, setIsMobile] = useState(false);
  const [date, setDate] = useState(new Date());
  const today = new Date();

  const openPhoneReservationModal = (modal) => {
    window.history.pushState(
      {
        ...(window.history.state ?? {}),
        [PHONE_RESERVATION_HISTORY_KEY]: modal,
      },
      "",
      window.location.href,
    );
  };

  const closePhoneReservationModal = () => {
    if (window.history.state?.[PHONE_RESERVATION_HISTORY_KEY]) {
      window.history.back();
      return;
    }

    setAddingReservation(false);
    setNewReservationPrefill({ date: "", serviceType: "", time: "" });
    setEditingReservation(null);
  };

  useEffect(() => {
    const handlePopState = (event) => {
      const modal = event.state?.[PHONE_RESERVATION_HISTORY_KEY];

      if (!modal) {
        setAddingReservation(false);
        setNewReservationPrefill({ date: "", serviceType: "", time: "" });
        setEditingReservation(null);
        return;
      }

      if (modal.type === "new") {
        setAddingReservation(true);
        setNewReservationPrefill({
          date: modal.initialDate ?? "",
          serviceType: modal.initialServiceType ?? "",
          time: modal.initialTime ?? "",
        });
        setEditingReservation(null);
      } else if (modal.type === "edit") {
        setAddingReservation(false);
        setEditingReservation(
          reservations.find(
            (reservation) => reservation.id === modal.reservationId,
          ) ?? null,
        );
      }
    };

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [reservations]);

  useEffect(() => {
    const mobileViewport = window.matchMedia("(max-width: 639px)");
    const updateCalendarLayout = () => {
      setIsMobile(mobileViewport.matches);
      if (mobileViewport.matches) {
        setView((currentView) =>
          currentView === "week" ? "month" : currentView,
        );
      }
    };

    updateCalendarLayout();
    mobileViewport.addEventListener("change", updateCalendarLayout);
    return () =>
      mobileViewport.removeEventListener("change", updateCalendarLayout);
  }, []);

  useEffect(() => {
    let active = true;
    let refreshTimeout;
    const supabase = createSupabaseBrowserClient();
    const scheduleRefresh = () => {
      if (!active) return;
      availabilitySearchRequest.current += 1;
      setAvailabilitySearch(null);
      window.clearTimeout(refreshTimeout);
      refreshTimeout = window.setTimeout(async () => {
        try {
          const refreshedReservations = await getReservations();
          if (active) {
            setReservations(refreshedReservations);
            setRefreshError("");
          }
        } catch (error) {
          console.error("Greška pri automatskom osvežavanju rezervacija:", error);
          if (active) {
            setRefreshError(
              "Rezervacije nije moguće automatski osvežiti. Pokušajte ponovo.",
            );
          }
        }
      }, 150);
    };

    const channel = supabase
      .channel("admin-reservations")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "frigomark",
          table: "reservations",
        },
        scheduleRefresh,
      )
      .subscribe((status, error) => {
        if (!active) return;
        if (status === "SUBSCRIBED") {
          setRealtimeError("");
          scheduleRefresh();
        } else if (
          status === "CHANNEL_ERROR" ||
          status === "TIMED_OUT" ||
          status === "CLOSED"
        ) {
          console.error(
            "Greška pri povezivanju sa promenama rezervacija:",
            error ?? status,
          );
          setRealtimeError(
            "Automatsko osvežavanje nije dostupno. Osvežite ručno.",
          );
        }
      });

    return () => {
      active = false;
      window.clearTimeout(refreshTimeout);
      void supabase.removeChannel(channel);
    };
  }, []);

  const handleManualRefresh = async () => {
    setRefreshError("");
    try {
      setReservations(await getReservations());
      availabilitySearchRequest.current += 1;
      setAvailabilitySearch(null);
    } catch (error) {
      console.error("Greška pri ručnom osvežavanju rezervacija:", error);
      setRefreshError("Rezervacije nije moguće osvežiti. Pokušajte ponovo.");
    }
  };

  const visibleReservations = showCancelled
    ? reservations
    : reservations.filter((reservation) => reservation.status !== "cancelled");

  const dayReservations = visibleReservations
    .filter((reservation) =>
      isSameDay(new Date(reservation.starts_at), today),
    )
    .sort(
      (first, second) =>
        new Date(first.starts_at) - new Date(second.starts_at),
    );

  const events = visibleReservations.map((r) => {
    return {
      id: r.id,
      title: `${r.service_name} — ${r.name}`,
      start: new Date(r.starts_at),
      end: new Date(r.ends_at),
      resource: r,
    };
  });

  const reservationCounts = visibleReservations.reduce(
    (counts, reservation) => {
      const day = format(new Date(reservation.starts_at), "yyyy-MM-dd");
      counts[day] = (counts[day] ?? 0) + 1;
      return counts;
    },
    {},
  );

  const mobileMonthComponents = {
    month: {
      dateHeader: ({ date: day, label, onDrillDown }) => {
        const count = reservationCounts[format(day, "yyyy-MM-dd")] ?? 0;
        const isFirstAvailableDate =
          availabilitySearch?.status === "found" &&
          format(day, "yyyy-MM-dd") === availabilitySearch.date;
        return (
          <button
            type="button"
            className={`admin-calendar-day${isFirstAvailableDate ? " admin-calendar-day--first-available" : ""}`}
            onClick={onDrillDown}
            aria-label={`${format(day, "EEEE, d. MMMM yyyy.", { locale: srLatn })}, broj rezervacija: ${count}${isFirstAvailableDate ? `, prvi slobodan termin u ${availabilitySearch.time}` : ""}`}
          >
            <span>{label}</span>
            {count > 0 && (
              <span className="admin-calendar-day-count" aria-hidden="true">
                {count}
              </span>
            )}
          </button>
        );
      },
    },
  };

  const handleSelectEvent = useCallback((event) => {
    setDeleteError("");
    setSelected(event.resource);
  }, []);

  const handleSelectReservation = (reservation) => {
    setDeleteError("");
    setSelected(reservation);
  };

  const handleOpenDay = (day, dayEvents) => {
    setDate(day);
    setShowMoreDay({
      date: day,
      reservations: dayEvents
        ? dayEvents.map((event) => event.resource)
        : visibleReservations.filter((reservation) =>
            isSameDay(new Date(reservation.starts_at), day),
          ),
    });
  };

  const handleAddReservation = (
    initialDate = "",
    initialServiceType = "",
    initialTime = "",
  ) => {
    openPhoneReservationModal({
      type: "new",
      initialDate,
      initialServiceType,
      initialTime,
    });
    setCreatedReservation(null);
    setNewReservationPrefill({
      date: initialDate,
      serviceType: initialServiceType,
      time: initialTime,
    });
    setAddingReservation(true);
    setShowMoreDay(null);
  };

  const handleFindFirstAvailability = async (serviceType) => {
    if (
      availabilitySearch?.serviceType === serviceType &&
      availabilitySearch.status !== "loading"
    ) {
      availabilitySearchRequest.current += 1;
      setAvailabilitySearch(null);
      return;
    }

    const requestId = ++availabilitySearchRequest.current;
    setAvailabilitySearch({ serviceType, status: "loading" });

    try {
      const result = await getFirstAvailableTime(serviceType);
      if (requestId !== availabilitySearchRequest.current) return;

      if (!result.success) {
        setAvailabilitySearch({
          serviceType,
          status: "error",
          message: result.error,
        });
        return;
      }

      if (!result.available) {
        setAvailabilitySearch({ serviceType, status: "unavailable" });
        return;
      }

      setDate(parseCalendarDate(result.date));
      setAvailabilitySearch({
        serviceType,
        status: "found",
        date: result.date,
        time: result.time,
      });
    } catch (error) {
      if (requestId !== availabilitySearchRequest.current) return;
      console.error("Greška pri traženju prvog slobodnog termina:", error);
      setAvailabilitySearch({
        serviceType,
        status: "error",
        message: "Prvi slobodan termin trenutno nije moguće pronaći.",
      });
    }
  };

  const handleShowMore = (dayEvents, day) => {
    handleOpenDay(day, dayEvents);
  };

  const handleSelectSlot = (slotInfo) => {
    if (view === "month" && slotInfo.action === "click") {
      handleOpenDay(slotInfo.start);
    }
  };

  const handleCalendarDrillDown = (day, targetView) => {
    if (view === "month") {
      handleOpenDay(day);
      return;
    }

    setDate(day);
    if (targetView) setView(targetView);
  };

  const handleStatusChange = async (id, status) => {
    setUpdating(true);
    setUpdateError("");
    setNotificationMessage(null);
    try {
      const result = await updateReservationStatus(id, status);
      availabilitySearchRequest.current += 1;
      setAvailabilitySearch(null);
      setReservations((prev) =>
        prev.map((r) => (r.id === id ? { ...r, status } : r)),
      );
      setSelected((prev) => (prev?.id === id ? { ...prev, status } : prev));
      if (result.notification) {
        setNotificationMessage({
          failed: !result.notification.sent,
          text: result.notification.sent
            ? "Potvrda je poslata korisniku putem e-maila."
            : result.notification.channel === "manual"
              ? `Status je promenjen. E-mail nije unet — pozovite korisnika na ${selected.phone}.`
              : `Status je promenjen, ali obaveštenje nije poslato: ${result.notification.error}`,
        });
      }
    } catch (error) {
      console.error("Greška pri promeni statusa rezervacije:", error);
      setUpdateError("Status rezervacije nije promenjen. Pokušajte ponovo.");
    } finally {
      setUpdating(false);
    }
  };

  const handleDeleteReservation = async () => {
    if (!selected || selected.status !== "cancelled") return;
    if (
      !window.confirm(
        `Da li ste sigurni da želite trajno da obrišete otkazanu rezervaciju #${selected.id}? Ova radnja se ne može poništiti.`,
      )
    ) {
      return;
    }

    setDeleting(true);
    setDeleteError("");
    try {
      await deleteCancelledReservation(selected.id);
      setReservations((previous) =>
        previous.filter((reservation) => reservation.id !== selected.id),
      );
      setSelected(null);
    } catch (error) {
      console.error("Greška pri brisanju otkazane rezervacije:", error);
      setDeleteError(
        "Rezervacija nije obrisana. Proverite da li je i dalje otkazana i pokušajte ponovo.",
      );
    } finally {
      setDeleting(false);
    }
  };

  const handleReservationCreated = async (reservationId) => {
    closePhoneReservationModal();
    availabilitySearchRequest.current += 1;
    setAvailabilitySearch(null);
    setRefreshError("");
    try {
      const refreshedReservations = await getReservations();
      setReservations(refreshedReservations);
      setCreatedReservation(
        refreshedReservations.find(
          (reservation) => reservation.id === reservationId,
        ) ?? null,
      );
    } catch (error) {
      console.error("Greška pri osvežavanju nakon telefonske rezervacije:", error);
      setRefreshError(
        "Rezervacija je sačuvana, ali kalendar nije osvežen. Osvežite stranicu.",
      );
    }
  };

  const handleReservationEdited = async () => {
    closePhoneReservationModal();
    setShowMoreDay(null);
    availabilitySearchRequest.current += 1;
    setAvailabilitySearch(null);
    setSelected(null);
    setRefreshError("");
    try {
      setReservations(await getReservations());
    } catch (error) {
      console.error("Greška pri osvežavanju nakon izmene rezervacije:", error);
      setRefreshError(
        "Rezervacija je sačuvana, ali kalendar nije osvežen. Osvežite stranicu.",
      );
    }
  };

  const isShowMoreDayPast =
    showMoreDay &&
    isBefore(startOfDay(showMoreDay.date), startOfDay(new Date()));

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <div>
          <h2 className="text-sm font-bold text-gray-800 dark:text-slate-100">
            Pronađite prvi slobodan termin
          </h2>
          <p className="text-xs text-gray-600 dark:text-slate-400">
            Kliknite na vrstu usluge da pokrenete pretragu.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:flex sm:flex-wrap">
          {Object.entries(SERVICE_LABELS).map(([key, label]) => (
            <button
              key={key}
              type="button"
              aria-pressed={availabilitySearch?.serviceType === key}
              disabled={availabilitySearch?.status === "loading"}
              onClick={() => handleFindFirstAvailability(key)}
              className={`inline-flex min-h-10 w-full cursor-pointer items-center justify-between gap-2 rounded-xl border-2 border-white/80 px-3.5 py-2 text-left text-sm font-semibold text-white shadow-sm transition-all duration-150 hover:-translate-y-0.5 hover:brightness-110 hover:shadow-md active:translate-y-0 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-wait disabled:opacity-70 disabled:hover:translate-y-0 disabled:hover:shadow-sm sm:w-auto sm:justify-start sm:text-left ${
                availabilitySearch?.serviceType === key
                  ? "ring-2 ring-gray-900 ring-offset-2 dark:ring-cyan-200 dark:ring-offset-slate-900 dark:shadow-[0_0_20px_rgba(34,211,238,0.9)]"
                  : ""
              }`}
              style={{ backgroundColor: SERVICE_COLORS[key] }}
            >
              <span className="min-w-0 flex-1">{label}</span>
              <svg
                aria-hidden="true"
                viewBox="0 0 20 20"
                className="h-4 w-4 shrink-0"
                fill="none"
              >
                <circle
                  cx="8.5"
                  cy="8.5"
                  r="5.5"
                  stroke="currentColor"
                  strokeWidth="2"
                />
                <path
                  d="m13 13 4 4"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeWidth="2"
                />
              </svg>
            </button>
          ))}
        </div>
      </div>

    {availabilitySearch && (
      <div
        role={
          availabilitySearch.status === "error" ? "alert" : "status"
        }
        className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-900 dark:border-blue-800 dark:bg-blue-950 dark:text-blue-100"
      >
        <span>
          {availabilitySearch.status === "loading" &&
            `Tražim prvi slobodan termin za ${SERVICE_LABELS[availabilitySearch.serviceType]}...`}
          {availabilitySearch.status === "found" &&
            `Prvi slobodan termin za ${SERVICE_LABELS[availabilitySearch.serviceType]}: ${format(parseCalendarDate(availabilitySearch.date), "d. MMMM yyyy.", { locale: srLatn })} u ${availabilitySearch.time}.`}
          {availabilitySearch.status === "unavailable" &&
            `Nema slobodnih termina za ${SERVICE_LABELS[availabilitySearch.serviceType]} u narednih 90 dana.`}
          {availabilitySearch.status === "error" &&
            availabilitySearch.message}
        </span>
        {availabilitySearch.status !== "loading" && (
          <div className="flex flex-wrap items-center gap-3">
            {availabilitySearch.status === "found" && (
              <button
                type="button"
                onClick={() =>
                  handleAddReservation(
                    availabilitySearch.date,
                    availabilitySearch.serviceType,
                    availabilitySearch.time,
                  )
                }
                className="cursor-pointer rounded-lg bg-blue-600 px-4 py-2 font-semibold text-white shadow-sm transition hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
              >
                Izaberi ovaj termin
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                availabilitySearchRequest.current += 1;
                setAvailabilitySearch(null);
              }}
              className="cursor-pointer font-semibold underline underline-offset-2"
            >
              Očisti pretragu
            </button>
          </div>
        )}
      </div>
    )}

      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => handleAddReservation()}
          className="w-full cursor-pointer rounded-lg bg-blue-600 px-5 py-3 font-bold text-white shadow-sm transition hover:bg-blue-700 sm:w-auto"
        >
          + Unesi telefonsku rezervaciju
        </button>
      </div>

      {createdReservation && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-900 dark:border-green-800 dark:bg-green-950 dark:text-green-100"
        >
          <span>Rezervacija je uspešno sačuvana.</span>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setSelected(createdReservation);
                setCreatedReservation(null);
              }}
              className="cursor-pointer font-semibold underline underline-offset-2"
            >
              Prikaži detalje
            </button>
            <button
              type="button"
              onClick={() => setCreatedReservation(null)}
              className="cursor-pointer text-green-800 dark:text-green-200"
              aria-label="Zatvori obaveštenje"
            >
              ×
            </button>
          </div>
        </div>
      )}

      {(realtimeError || refreshError) && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-100"
        >
          <span>{refreshError || realtimeError}</span>
          <button
            type="button"
            onClick={handleManualRefresh}
            className="cursor-pointer font-semibold underline underline-offset-2"
          >
            Osveži rezervacije
          </button>
        </div>
      )}

      {addingReservation && (
        <AdminPhoneReservationForm
          initialDate={newReservationPrefill.date}
          initialServiceType={newReservationPrefill.serviceType}
          initialTime={newReservationPrefill.time}
          onClose={closePhoneReservationModal}
          onCreated={handleReservationCreated}
        />
      )}

      {/* Kalendar */}
      <label className="flex cursor-pointer items-center gap-2 text-sm text-gray-700 dark:text-slate-200">
        <input
          type="checkbox"
          checked={showCancelled}
          onChange={(event) => setShowCancelled(event.target.checked)}
          className="h-4 w-4 cursor-pointer rounded border-gray-300 text-blue-600 focus:ring-blue-500"
        />
        Prikaži otkazane rezervacije
      </label>
      <div className="min-w-0 rounded-xl border border-gray-200 bg-white p-2 text-gray-900 shadow dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 sm:p-4">
        {view === "month" && (
          <p className="mb-2 text-xs text-gray-500 dark:text-slate-400 sm:hidden">
            Izaberite datum za pregled rezervacija.
          </p>
        )}
        <Calendar
          className={`admin-calendar--${view}`}
          localizer={localizer}
          culture="sr-Latn"
          events={isMobile && view === "month" ? [] : events}
          startAccessor="start"
          endAccessor="end"
          style={{ height: isMobile ? "max(480px, 70dvh)" : 600 }}
          selectable={view === "month" && !isMobile ? "ignoreEvents" : false}
          view={view}
          views={isMobile ? MOBILE_CALENDAR_VIEWS : DESKTOP_CALENDAR_VIEWS}
          components={isMobile ? mobileMonthComponents : undefined}
          length={isMobile ? 7 : 30}
          onView={setView}
          date={date}
          onNavigate={setDate}
          onDrillDown={handleCalendarDrillDown}
          onSelectSlot={handleSelectSlot}
          dayPropGetter={(day) => {
            const isFirstAvailableDate =
              availabilitySearch?.status === "found" &&
              format(day, "yyyy-MM-dd") === availabilitySearch.date;
            return {
              style: {
                ...(view === "month" ? { cursor: "pointer" } : {}),
                ...(isFirstAvailableDate
                  ? {
                      backgroundColor: "rgb(34 197 94 / 0.12)",
                      boxShadow: "inset 0 0 0 3px #16a34a",
                    }
                  : {}),
              },
            };
          }}
          eventPropGetter={eventStyleGetter}
          onSelectEvent={handleSelectEvent}
          onShowMore={handleShowMore}
          doShowMoreDrillDown={false}
          messages={{
            date: "Datum",
            time: "Vreme",
            event: "Događaj",
            allDay: "Ceo dan",
            today: "Danas",
            previous: "Prethodni",
            next: "Sledeći",
            yesterday: "Juče",
            tomorrow: "Sutra",
            month: "Mesec",
            week: "Nedelja",
            work_week: "Radna nedelja",
            day: "Dan",
            agenda: "Agenda",
            noEventsInRange: "Nema rezervacija u ovom periodu.",
            showMore: (total) => `+${total} još`,
          }}
        />
      </div>

      {showMoreDay && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          onClick={() => setShowMoreDay(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="more-reservations-title"
            className="max-h-[85vh] w-full max-w-lg space-y-4 overflow-y-auto rounded-2xl bg-white p-6 text-gray-900 shadow-2xl dark:bg-slate-900 dark:text-slate-100"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="more-reservations-title" className="text-xl font-bold">
                  Rezervacije za{" "}
                  {format(showMoreDay.date, "d. MMMM yyyy.", {
                    locale: srLatn,
                  })}
                </h2>
                <p className="mt-1 text-sm text-gray-500 dark:text-slate-400">
                  Izaberite rezervaciju za detalje.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowMoreDay(null)}
                className="cursor-pointer text-2xl leading-none text-gray-400 hover:text-gray-600 dark:hover:text-slate-200"
                aria-label="Zatvori listu rezervacija"
              >
                ×
              </button>
            </div>
            {!isShowMoreDayPast && (
              <button
                type="button"
                onClick={() =>
                  handleAddReservation(format(showMoreDay.date, "yyyy-MM-dd"))
                }
                className="w-full cursor-pointer rounded-lg bg-blue-600 px-4 py-3 text-left font-semibold text-white transition hover:bg-blue-700"
              >
                + Unesi rezervaciju za ovaj dan
              </button>
            )}
            {showMoreDay.reservations.length === 0 ? (
              <p className="rounded-lg bg-gray-50 px-4 py-6 text-center text-sm text-gray-500 dark:bg-slate-800 dark:text-slate-400">
                Nema rezervacija za izabrani dan.
              </p>
            ) : (
              <div className="space-y-2">
                {[...showMoreDay.reservations]
                  .sort(
                    (a, b) =>
                      new Date(a.starts_at).getTime() -
                      new Date(b.starts_at).getTime(),
                  )
                  .map((reservation) => (
                    <button
                      key={reservation.id}
                      type="button"
                      onClick={() => {
                        setShowMoreDay(null);
                        handleSelectReservation(reservation);
                      }}
                      className="flex w-full cursor-pointer items-center gap-3 rounded-lg border border-gray-200 p-3 text-left transition hover:bg-gray-50 dark:border-slate-700 dark:hover:bg-slate-800"
                    >
                      <span className="w-12 shrink-0 text-sm font-bold tabular-nums text-gray-700 dark:text-slate-200">
                        {new Date(reservation.starts_at).toLocaleTimeString(
                          "sr-RS",
                          {
                            timeZone: "Europe/Belgrade",
                            hour: "2-digit",
                            minute: "2-digit",
                          },
                        )}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-semibold">
                          {reservation.name}
                        </span>
                        <span className="block truncate text-sm text-gray-500 dark:text-slate-400">
                          {reservation.service_name}
                        </span>
                      </span>
                      <span
                        className={`shrink-0 rounded border px-2 py-0.5 text-xs font-semibold ${STATUS_COLORS[reservation.status]}`}
                      >
                        {STATUS_LABELS[reservation.status]}
                      </span>
                    </button>
                  ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal detalji */}
      {selected && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="reservation-details-title"
            className="max-h-[calc(100dvh-2rem)] w-full max-w-lg space-y-4 overflow-y-auto rounded-2xl bg-white p-5 text-gray-900 shadow-2xl dark:bg-slate-900 dark:text-slate-100 sm:p-8"
          >
            <div className="flex items-start justify-between gap-3">
              <h2
                id="reservation-details-title"
                className="min-w-0 wrap-break-word text-xl font-bold text-gray-900"
              >
                Detalji rezervacije #{selected.id}
              </h2>
              <div className="flex items-center gap-3">
                {["pending", "confirmed"].includes(selected.status) && (
                  <button
                    type="button"
                    onClick={() => {
                      openPhoneReservationModal({
                        type: "edit",
                        reservationId: selected.id,
                      });
                      setEditingReservation(selected);
                    }}
                    className="cursor-pointer text-sm font-semibold text-blue-600 hover:underline"
                  >
                    Izmeni
                  </button>
                )}
                <button
                  onClick={() => setSelected(null)}
                  className="cursor-pointer text-gray-400 hover:text-gray-600 text-2xl leading-none"
                  aria-label="Zatvori detalje rezervacije"
                >
                  ×
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 wrap-break-word text-sm">
              <div>
                <p className="text-gray-500 font-medium">Usluga</p>
                <p className="font-semibold">
                  {SERVICE_LABELS[selected.service_type] ??
                    selected.service_type}
                </p>
              </div>
              <div>
                <p className="text-gray-500 font-medium">Status</p>
                <span
                  className={`inline-block text-xs font-semibold px-2 py-0.5 rounded border ${STATUS_COLORS[selected.status]}`}
                >
                  {STATUS_LABELS[selected.status]}
                </span>
              </div>
              <div>
                <p className="text-gray-500 font-medium">Datum</p>
                <p className="font-semibold">
                  {formatReservationDate(selected.starts_at)}
                </p>
              </div>
              <div>
                <p className="text-gray-500 font-medium">Vreme</p>
                <p className="font-semibold">
                  {new Date(selected.starts_at).toLocaleTimeString("sr-RS", {
                    timeZone: "Europe/Belgrade",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </p>
              </div>
              <div>
                <p className="text-gray-500 font-medium">Klijent</p>
                <p className="font-semibold">{selected.name}</p>
              </div>
              <div>
                <p className="text-gray-500 font-medium">Telefon</p>
                <p className="font-semibold">{selected.phone}</p>
              </div>
              <div className="col-span-2">
                <p className="text-gray-500 font-medium">Email</p>
                <p className="font-semibold">
                  {selected.email || "Nije naveden"}
                </p>
              </div>
              <div className="col-span-2">
                <p className="text-gray-500 font-medium">Adresa</p>
                <p className="font-semibold">{selected.address}</p>
              </div>
              {selected.notes && (
                <div className="col-span-2">
                  <p className="text-gray-500 font-medium">Napomene</p>
                  <p className="text-gray-700">{selected.notes}</p>
                </div>
              )}
            </div>

            {/* Promena statusa */}
            <div className="border-t pt-4">
              {updateError && (
                <p role="alert" className="mb-3 text-sm text-red-700">
                  {updateError}
                </p>
              )}
              {notificationMessage && (
                <p
                  role={notificationMessage.failed ? "alert" : "status"}
                  className={`mb-3 text-sm ${notificationMessage.failed ? "text-amber-700" : "text-green-700"}`}
                >
                  {notificationMessage.text}
                </p>
              )}
              {deleteError && (
                <p role="alert" className="mb-3 text-sm text-red-700">
                  {deleteError}
                </p>
              )}
              <p className="text-sm font-semibold text-gray-700 mb-2">
                Promeni status:
              </p>
              <div className="flex flex-wrap gap-2">
                {Object.entries(STATUS_LABELS).map(([key, label]) => (
                  <button
                    key={key}
                    disabled={updating || selected.status === key}
                    onClick={() => handleStatusChange(selected.id, key)}
                    className={`cursor-pointer text-xs px-3 py-1.5 rounded-lg border font-medium transition disabled:cursor-not-allowed disabled:opacity-50 ${STATUS_COLORS[key]}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              {selected.status === "cancelled" && (
                <button
                  type="button"
                  disabled={deleting}
                  onClick={handleDeleteReservation}
                  className="mt-4 cursor-pointer rounded-lg border border-red-300 px-3 py-2 text-sm font-semibold text-red-700 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {deleting ? "Brisanje..." : "Obriši otkazanu rezervaciju"}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {editingReservation && (
        <AdminPhoneReservationForm
          reservation={editingReservation}
          onClose={closePhoneReservationModal}
          onCreated={handleReservationEdited}
        />
      )}

      {/* Rezervacije za izabrani dan */}
      <div className="bg-white text-gray-900 dark:bg-slate-900 dark:text-slate-100 rounded-xl shadow border border-gray-200 dark:border-slate-700 overflow-hidden">
        <div className="border-b border-gray-200 px-4 py-4 sm:px-6">
          <h2 className="text-lg font-bold text-gray-900">
            Rezervacije za danas ({dayReservations.length})
          </h2>
          <p className="mt-1 text-xs text-gray-500 dark:text-slate-400 sm:hidden">
            Prevucite tabelu levo ili desno za sve podatke.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-175 text-sm">
            <thead className="bg-gray-50 text-gray-600 uppercase text-xs">
              <tr>
                <th className="px-4 py-3 text-left">#</th>
                <th className="px-4 py-3 text-left">Klijent</th>
                <th className="px-4 py-3 text-left">Usluga</th>
                <th className="px-4 py-3 text-left">Datum</th>
                <th className="px-4 py-3 text-left">Vreme</th>
                <th className="px-4 py-3 text-left">Status</th>
                <th className="px-4 py-3 text-left">Akcija</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {dayReservations.map((r, index) => (
                <tr
                  key={r.id}
                  className="hover:bg-gray-50 cursor-pointer"
                  onClick={() => handleSelectReservation(r)}
                >
                  <td className="px-4 py-3 text-gray-400">{index + 1}</td>
                  <td className="px-4 py-3 font-medium">{r.name}</td>
                  <td className="px-4 py-3">
                    <span
                      className="inline-block whitespace-nowrap text-xs text-white px-2 py-0.5 rounded-full"
                      style={{
                        backgroundColor:
                          SERVICE_COLORS[r.service_type] ?? "#6b7280",
                      }}
                    >
                      {r.service_name}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    {formatReservationDate(r.starts_at)}
                  </td>
                  <td className="px-4 py-3">
                    {new Date(r.starts_at).toLocaleTimeString("sr-RS", {
                      timeZone: "Europe/Belgrade",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-block whitespace-nowrap text-xs font-semibold px-2 py-0.5 rounded border ${STATUS_COLORS[r.status]}`}
                    >
                      {STATUS_LABELS[r.status]}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleSelectReservation(r);
                      }}
                      className="cursor-pointer text-blue-600 hover:underline text-xs"
                    >
                      Detalji
                    </button>
                  </td>
                </tr>
              ))}
              {dayReservations.length === 0 && (
                <tr>
                  <td
                    colSpan={7}
                    className="px-4 py-8 text-center text-gray-400"
                  >
                    Nema rezervacija za danas.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
