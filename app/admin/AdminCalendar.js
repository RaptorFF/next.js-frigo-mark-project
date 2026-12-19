"use client";

import { useState, useCallback } from "react";
import { Calendar, dateFnsLocalizer } from "react-big-calendar";
import { format, parse, startOfWeek, getDay } from "date-fns";
import { enUS } from "date-fns/locale/en-US";
import {
  deleteCancelledReservation,
  getReservations,
  updateReservationStatus,
} from "@/app/_actions/reservations";
import AdminPhoneReservationForm from "./_components/AdminPhoneReservationForm";
import "react-big-calendar/lib/css/react-big-calendar.css";

const locales = { "en-US": enUS };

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
  cleaning: "Čišćenje kanala",
  thermostat: "Termostat",
  emergency: "Hitna intervencija",
};

const SERVICE_COLORS = {
  installation: "#2563eb",
  maintenance: "#16a34a",
  repair: "#ea580c",
  heatPump: "#7c3aed",
  cleaning: "#0891b2",
  thermostat: "#0d9488",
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

function eventStyleGetter(event) {
  const color = SERVICE_COLORS[event.resource.service_type] ?? "#6b7280";
  return {
    style: {
      backgroundColor: color,
      border: "none",
      borderRadius: "6px",
      color: "#fff",
      fontSize: "0.78rem",
      padding: "2px 6px",
    },
  };
}

export default function AdminCalendar({ reservations: initial }) {
  const [reservations, setReservations] = useState(initial);
  const [selected, setSelected] = useState(null);
  const [updating, setUpdating] = useState(false);
  const [updateError, setUpdateError] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [addingReservation, setAddingReservation] = useState(false);
  const [editingReservation, setEditingReservation] = useState(null);
  const [showCancelled, setShowCancelled] = useState(false);
  const [view, setView] = useState("month");
  const [date, setDate] = useState(new Date());

  const visibleReservations = showCancelled
    ? reservations
    : reservations.filter((reservation) => reservation.status !== "cancelled");

  const events = visibleReservations.map((r) => {
    return {
      id: r.id,
      title: `${r.service_name} — ${r.name}`,
      start: new Date(r.starts_at),
      end: new Date(r.ends_at),
      resource: r,
    };
  });

  const handleSelectEvent = useCallback((event) => {
    setDeleteError("");
    setSelected(event.resource);
  }, []);

  const handleSelectReservation = (reservation) => {
    setDeleteError("");
    setSelected(reservation);
  };

  const handleStatusChange = async (id, status) => {
    setUpdating(true);
    setUpdateError("");
    try {
      await updateReservationStatus(id, status);
      setReservations((prev) =>
        prev.map((r) => (r.id === id ? { ...r, status } : r)),
      );
      setSelected((prev) => (prev?.id === id ? { ...prev, status } : prev));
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
    const refreshedReservations = await getReservations();
    setReservations(refreshedReservations);
    setAddingReservation(false);
    if (reservationId) {
      setSelected(
        refreshedReservations.find(
          (reservation) => reservation.id === reservationId,
        ) ?? null,
      );
    }
  };

  const handleReservationEdited = async (reservationId) => {
    const refreshedReservations = await getReservations();
    setReservations(refreshedReservations);
    setEditingReservation(null);
    setSelected(
      refreshedReservations.find(
        (reservation) => reservation.id === reservationId,
      ) ?? null,
    );
  };

  return (
    <div className="space-y-6">
      {/* Legenda */}
      <div className="flex flex-wrap gap-3">
        {Object.entries(SERVICE_LABELS).map(([key, label]) => (
          <span
            key={key}
            className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full text-white"
            style={{ backgroundColor: SERVICE_COLORS[key] }}
          >
            {label}
          </span>
        ))}
      </div>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => setAddingReservation(true)}
          className="rounded-lg bg-blue-600 px-5 py-3 font-bold text-white shadow-sm transition hover:bg-blue-700"
        >
          + Unesi telefonsku rezervaciju
        </button>
      </div>

      {addingReservation && (
        <AdminPhoneReservationForm
          onClose={() => setAddingReservation(false)}
          onCreated={handleReservationCreated}
        />
      )}

      {/* Kalendar */}
      <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-slate-200">
        <input
          type="checkbox"
          checked={showCancelled}
          onChange={(event) => setShowCancelled(event.target.checked)}
          className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
        />
        Prikaži otkazane rezervacije
      </label>
      <div className="bg-white text-gray-900 dark:bg-slate-900 dark:text-slate-100 rounded-xl shadow border border-gray-200 dark:border-slate-700 p-4">
        <Calendar
          localizer={localizer}
          events={events}
          startAccessor="start"
          endAccessor="end"
          style={{ height: 600 }}
          view={view}
          onView={setView}
          date={date}
          onNavigate={setDate}
          eventPropGetter={eventStyleGetter}
          onSelectEvent={handleSelectEvent}
          popup
          messages={{
            today: "Danas",
            previous: "Prethodni",
            next: "Sledeći",
            month: "Mesec",
            week: "Nedelja",
            day: "Dan",
            agenda: "Agenda",
            showMore: (total) => `+${total} više`,
          }}
        />
      </div>

      {/* Modal detalji */}
      {selected && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white text-gray-900 dark:bg-slate-900 dark:text-slate-100 rounded-2xl shadow-2xl max-w-lg w-full p-8 space-y-4">
            <div className="flex items-start justify-between">
              <h2 className="text-xl font-bold text-gray-900">
                Detalji rezervacije #{selected.id}
              </h2>
              <div className="flex items-center gap-3">
                {["pending", "confirmed"].includes(selected.status) && (
                  <button
                    type="button"
                    onClick={() => setEditingReservation(selected)}
                    className="text-sm font-semibold text-blue-600 hover:underline"
                  >
                    Izmeni
                  </button>
                )}
                <button
                  onClick={() => setSelected(null)}
                  className="text-gray-400 hover:text-gray-600 text-2xl leading-none"
                  aria-label="Zatvori detalje rezervacije"
                >
                  ×
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-sm">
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
                  {new Date(selected.starts_at).toLocaleDateString("sr-RS", {
                    timeZone: "Europe/Belgrade",
                  })}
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
                    className={`text-xs px-3 py-1.5 rounded-lg border font-medium transition disabled:opacity-50 disabled:cursor-not-allowed ${STATUS_COLORS[key]}`}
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
                  className="mt-4 rounded-lg border border-red-300 px-3 py-2 text-sm font-semibold text-red-700 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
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
          onClose={() => setEditingReservation(null)}
          onCreated={handleReservationEdited}
        />
      )}

      {/* Tabela svih rezervacija */}
      <div className="bg-white text-gray-900 dark:bg-slate-900 dark:text-slate-100 rounded-xl shadow border border-gray-200 dark:border-slate-700 overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-bold text-gray-900">
            Rezervacije ({visibleReservations.length})
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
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
              {visibleReservations.map((r) => (
                <tr
                  key={r.id}
                  className="hover:bg-gray-50 cursor-pointer"
                  onClick={() => handleSelectReservation(r)}
                >
                  <td className="px-4 py-3 text-gray-400">{r.id}</td>
                  <td className="px-4 py-3 font-medium">{r.name}</td>
                  <td className="px-4 py-3">
                    <span
                      className="inline-block text-xs text-white px-2 py-0.5 rounded-full"
                      style={{
                        backgroundColor:
                          SERVICE_COLORS[r.service_type] ?? "#6b7280",
                      }}
                    >
                      {r.service_name}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    {new Date(r.starts_at).toLocaleDateString("sr-RS", {
                      timeZone: "Europe/Belgrade",
                    })}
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
                      className={`text-xs font-semibold px-2 py-0.5 rounded border ${STATUS_COLORS[r.status]}`}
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
                      className="text-blue-600 hover:underline text-xs"
                    >
                      Detalji
                    </button>
                  </td>
                </tr>
              ))}
              {visibleReservations.length === 0 && (
                <tr>
                  <td
                    colSpan={7}
                    className="px-4 py-8 text-center text-gray-400"
                  >
                    Nema rezervacija za izabrani filter.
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
