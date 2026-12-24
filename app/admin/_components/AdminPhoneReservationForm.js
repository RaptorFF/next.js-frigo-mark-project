"use client";

import { useEffect, useRef, useState } from "react";
import {
  createAdminReservation,
  getAvailableTimes,
  updateAdminReservation,
} from "@/app/_actions/reservations";
import LocalizedDateInput from "@/app/_components/LocalizedDateInput";

const EMPTY_FORM = {
  serviceType: "",
  date: "",
  time: "",
  name: "",
  email: "",
  phone: "",
  address: "",
  notes: "",
};

const SERVICE_LABELS = {
  installation: "Instalacija klima uređaja",
  maintenance: "Održavanje HVAC sistema",
  repair: "Popravka električnih aparata",
  heatPump: "Instalacija i servis toplotnih pumpi",
  cleaning: "Čišćenje kanala",
  thermostat: "Instalacija termostata",
  emergency: "Hitna usluga",
};

function getBelgradeDateOffset(days) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Belgrade",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  })
    .formatToParts(new Date())
    .reduce((values, part) => {
      if (part.type !== "literal") values[part.type] = part.value;
      return values;
    }, {});
  const date = new Date(
    Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day)),
  );
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function getReservationForm(
  reservation,
  initialDate,
  initialServiceType,
  initialTime,
) {
  if (!reservation) {
    return {
      ...EMPTY_FORM,
      serviceType: initialServiceType,
      date: initialDate,
      time: initialTime,
    };
  }

  const dateParts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Belgrade",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  })
    .formatToParts(new Date(reservation.starts_at))
    .reduce((values, part) => {
      if (part.type !== "literal") values[part.type] = part.value;
      return values;
    }, {});
  const timeParts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Belgrade",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  })
    .formatToParts(new Date(reservation.starts_at))
    .reduce((values, part) => {
      if (part.type !== "literal") values[part.type] = part.value;
      return values;
    }, {});

  return {
    serviceType: reservation.service_type,
    date: `${dateParts.year}-${dateParts.month}-${dateParts.day}`,
    time: `${timeParts.hour}:${timeParts.minute}`,
    name: reservation.name,
    email: reservation.email ?? "",
    phone: reservation.phone,
    address: reservation.address,
    notes: reservation.notes ?? "",
  };
}

export default function AdminPhoneReservationForm({
  onClose,
  onCreated,
  reservation = null,
  initialDate = "",
  initialServiceType = "",
  initialTime = "",
}) {
  const [form, setForm] = useState(() =>
    getReservationForm(
      reservation,
      initialDate,
      initialServiceType,
      initialTime,
    ),
  );
  const initialSelection = useRef(
    initialServiceType && initialDate && initialTime
      ? {
          serviceType: initialServiceType,
          date: initialDate,
          time: initialTime,
        }
      : null,
  );
  const [availableTimes, setAvailableTimes] = useState([]);
  const [availabilityLoading, setAvailabilityLoading] = useState(
    Boolean(initialServiceType && initialDate),
  );
  const [availabilityError, setAvailabilityError] = useState("");
  const [availabilityRefresh, setAvailabilityRefresh] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  useEffect(() => {
    let active = true;

    if (!form.serviceType || !form.date) return;

    getAvailableTimes(form.serviceType, form.date, reservation?.id ?? null)
      .then((result) => {
        if (!active) return;
        if (result.success) {
          setAvailableTimes(result.times);
          const selectedSlot = initialSelection.current;
          if (
            selectedSlot?.serviceType === form.serviceType &&
            selectedSlot.date === form.date
          ) {
            initialSelection.current = null;
            if (
              !result.times.some(
                (slot) =>
                  slot.time === selectedSlot.time &&
                  slot.status === "available",
              )
            ) {
              setForm((previous) =>
                previous.time === selectedSlot.time
                  ? { ...previous, time: "" }
                  : previous,
              );
              setAvailabilityError(
                "Izabrani termin više nije slobodan. Izaberite drugi.",
              );
              return;
            }
          }
          setAvailabilityError("");
        } else {
          setAvailabilityError(result.error);
        }
      })
      .catch((availabilityRequestError) => {
        console.error(
          "Greška pri učitavanju termina za telefonsku rezervaciju:",
          availabilityRequestError,
        );
        if (active) {
          setAvailabilityError("Slobodne termine nije moguće učitati.");
        }
      })
      .finally(() => {
        if (active) setAvailabilityLoading(false);
      });

    return () => {
      active = false;
    };
  }, [form.serviceType, form.date, availabilityRefresh, reservation?.id]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    const nextService = name === "serviceType" ? value : form.serviceType;
    const nextDate = name === "date" ? value : form.date;

    setForm((previous) => ({
      ...previous,
      [name]: value,
      ...(name === "serviceType" || name === "date" ? { time: "" } : {}),
    }));

    if (name === "serviceType" || name === "date") {
      initialSelection.current = null;
      setAvailableTimes([]);
      setAvailabilityError("");
      setAvailabilityLoading(Boolean(nextService && nextDate));
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setError("");

    try {
      const reservationData = {
        ...form,
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        address: form.address.trim(),
        notes: form.notes.trim(),
      };
      const result = reservation
        ? await updateAdminReservation({
            ...reservationData,
            id: reservation.id,
          })
        : await createAdminReservation(reservationData);

      if (!result.success) {
        setError(result.error);
        setAvailabilityLoading(true);
        setAvailableTimes([]);
        setAvailabilityRefresh((previous) => previous + 1);
        return;
      }

      try {
        await onCreated(result.id);
      } catch (refreshError) {
        console.error(
          "Rezervacija je sačuvana, ali kalendar nije osvežen:",
          refreshError,
        );
        setError(
          "Rezervacija je sačuvana, ali kalendar nije osvežen. Osvežite stranicu.",
        );
      }
    } catch (submitError) {
      console.error("Greška pri unosu telefonske rezervacije:", submitError);
      setError("Rezervacija nije sačuvana. Pokušajte ponovo.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-x-0 top-14 bottom-0 z-50 m-0! flex items-center justify-center bg-black/50 sm:p-4 min-[924px]:top-15"
      role="dialog"
      aria-modal="true"
      aria-labelledby="phone-booking-title"
    >
      <form
        onSubmit={handleSubmit}
        className="admin-phone-reservation-form h-full w-full max-w-2xl space-y-5 overflow-y-auto overscroll-contain bg-white p-4 pb-[max(1rem,env(safe-area-inset-bottom))] text-gray-900 shadow-2xl dark:bg-slate-900 dark:text-slate-100 sm:my-auto sm:h-auto sm:max-h-[calc(100dvh-2rem)] sm:rounded-2xl sm:border sm:border-gray-200 sm:p-8 dark:sm:border-slate-700"
      >
        <div className="-mx-4 -mt-4 flex items-start justify-between gap-4 bg-white px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-4 dark:bg-slate-900 sm:mx-0 sm:mt-0 sm:bg-transparent sm:p-0 dark:sm:bg-transparent">
          <div>
            <h2
              id="phone-booking-title"
              className="text-2xl font-bold text-gray-900 dark:text-slate-100"
            >
              {reservation ? "Izmena rezervacije" : "Telefonska rezervacija"}
            </h2>
            <p className="mt-1 text-sm text-gray-600 dark:text-slate-400">
              {reservation
                ? "Izmena se proverava prema rasporedu i zauzetim terminima."
                : "Rezervacija se upisuje u isti kalendar kao i online zakazivanje."}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer text-2xl leading-none text-gray-500 hover:text-gray-800 dark:text-slate-400 dark:hover:text-slate-100"
            aria-label="Zatvori formu"
          >
            ×
          </button>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <label className="flex flex-col gap-3 text-sm font-semibold text-gray-700 dark:text-slate-200">
            Usluga *
            <select
              name="serviceType"
              value={form.serviceType}
              onChange={handleChange}
              required
              className="w-full rounded-lg border border-gray-300 px-4 py-3 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
            >
              <option value="">Izaberite uslugu</option>
              {Object.entries(SERVICE_LABELS).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <div className="flex flex-col gap-3 text-sm font-semibold text-gray-700 dark:text-slate-200">
            <label htmlFor="admin-phone-reservation-date">Datum *</label>
            <LocalizedDateInput
              id="admin-phone-reservation-date"
              name="date"
              value={form.date}
              onChange={handleChange}
              min={getBelgradeDateOffset(0)}
              max={getBelgradeDateOffset(90)}
              required
              className="rounded-lg border border-gray-300 px-4 py-3 text-gray-700 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>
          <label className="flex flex-col gap-3 text-sm font-semibold text-gray-700 dark:text-slate-200">
            Slobodan termin *
            <select
              name="time"
              value={form.time}
              onChange={handleChange}
              disabled={
                availabilityLoading ||
                !form.serviceType ||
                !form.date ||
                availableTimes.length === 0
              }
              required
              className="w-full rounded-lg border border-gray-300 px-4 py-3 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
            >
              <option value="">
                {availabilityLoading
                  ? "Učitavanje termina..."
                  : !form.serviceType || !form.date
                    ? "Izaberite uslugu i datum"
                    : availableTimes.length === 0
                      ? "Nema termina"
                      : "Izaberite termin"}
              </option>
              {availableTimes.map((slot) => (
                <option
                  key={slot.time}
                  value={slot.time}
                  disabled={slot.status !== "available"}
                >
                  {slot.time}
                  {slot.status === "busy"
                    ? " — Zauzeto"
                    : slot.status === "past"
                      ? " — Prošlo"
                      : ""}
                </option>
              ))}
            </select>
            {availabilityError && (
              <span
                role="alert"
                className="block font-normal text-red-700 dark:text-red-400"
              >
                {availabilityError}
              </span>
            )}
          </label>
          <label className="flex flex-col gap-3 text-sm font-semibold text-gray-700 dark:text-slate-200">
            Ime i prezime *
            <input
              name="name"
              value={form.name}
              onChange={handleChange}
              minLength={2}
              maxLength={255}
              required
              className="w-full rounded-lg border border-gray-300 px-4 py-3 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
            />
          </label>
          <label className="flex flex-col gap-3 text-sm font-semibold text-gray-700 dark:text-slate-200">
            Telefon *
            <input
              type="tel"
              name="phone"
              value={form.phone}
              onChange={handleChange}
              minLength={3}
              maxLength={50}
              required
              className="w-full rounded-lg border border-gray-300 px-4 py-3 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
            />
          </label>
          <label className="flex flex-col gap-3 text-sm font-semibold text-gray-700">
            Email (opciono)
            <input
              type="email"
              name="email"
              value={form.email}
              onChange={handleChange}
              maxLength={254}
              className="w-full rounded-lg border border-gray-300 px-4 py-3"
            />
          </label>
          <label className="flex flex-col gap-3 text-sm font-semibold text-gray-700 dark:text-slate-200 sm:col-span-2">
            Adresa usluge *
            <input
              name="address"
              value={form.address}
              onChange={handleChange}
              minLength={3}
              maxLength={500}
              required
              className="w-full rounded-lg border border-gray-300 px-4 py-3 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
            />
          </label>
          <label className="flex flex-col gap-3 text-sm font-semibold text-gray-700 dark:text-slate-200 sm:col-span-2">
            Napomene
            <textarea
              name="notes"
              value={form.notes}
              onChange={handleChange}
              maxLength={2000}
              rows={3}
              className="w-full resize-y rounded-lg border border-gray-300 px-4 py-3 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
            />
          </label>
        </div>

        {error && (
          <p
            role="alert"
            className="text-sm font-medium text-red-700 dark:text-red-400"
          >
            {error}
          </p>
        )}

        <div className="flex flex-col-reverse justify-end gap-3 sm:flex-row">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="cursor-pointer rounded-lg border border-gray-300 px-5 py-3 font-semibold text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            Otkaži
          </button>
          <button
            type="submit"
            disabled={submitting || availabilityLoading}
            className="cursor-pointer rounded-lg bg-blue-600 px-5 py-3 font-bold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting
              ? "Čuvanje..."
              : reservation
                ? "Sačuvaj izmene"
                : "Sačuvaj rezervaciju"}
          </button>
        </div>
      </form>
    </div>
  );
}
