"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  getAvailableTimes,
  getPublicFirstAvailableTime,
  submitReservation,
} from "@/app/_actions/reservations";
import LocalizedDateInput, {
  formatDateForDisplay,
} from "@/app/_components/LocalizedDateInput";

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

function normalizePayload(data) {
  return {
    ...data,
    name: data.name.trim(),
    email: data.email.trim().toLowerCase(),
    phone: data.phone.trim(),
    address: data.address.trim(),
    notes: data.notes.trim(),
  };
}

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

export default function ServiceBooking() {
  const [bookingData, setBookingData] = useState(EMPTY_FORM);
  const [booked, setBooked] = useState(false);
  const [bookingSummary, setBookingSummary] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [availableTimes, setAvailableTimes] = useState([]);
  const [availabilityLoading, setAvailabilityLoading] = useState(false);
  const [availabilityError, setAvailabilityError] = useState("");
  const [availabilityRefresh, setAvailabilityRefresh] = useState(0);
  const [firstAvailable, setFirstAvailable] = useState(null);
  const [firstAvailabilityRequest, setFirstAvailabilityRequest] = useState(0);
  const [firstAvailableDismissed, setFirstAvailableDismissed] =
    useState(false);

  const firstAvailabilityIsCurrent =
    firstAvailable?.serviceType === bookingData.serviceType &&
    firstAvailable?.request === firstAvailabilityRequest &&
    firstAvailable?.refresh === availabilityRefresh;
  const firstAvailabilityLoading =
    Boolean(bookingData.serviceType) && !firstAvailabilityIsCurrent;
  const firstAvailabilityError = firstAvailabilityIsCurrent
    ? firstAvailable?.error
    : "";
  const firstAvailableTime = firstAvailabilityIsCurrent
    ? firstAvailable?.result
    : null;

  useEffect(() => {
    if (booked && bookingSummary) {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, [booked, bookingSummary]);

  useEffect(() => {
    let active = true;

    if (!bookingData.serviceType) {
      return;
    }

    const serviceType = bookingData.serviceType;
    const request = firstAvailabilityRequest;
    const refresh = availabilityRefresh;

    getPublicFirstAvailableTime(serviceType)
      .then((result) => {
        if (!active) return;
        setFirstAvailable({
          serviceType,
          request,
          refresh,
          ...(result.success ? { result } : { error: result.error }),
        });
      })
      .catch((availabilityRequestError) => {
        console.error(
          "Greška pri traženju prvog slobodnog termina:",
          availabilityRequestError,
        );
        if (active) {
          setFirstAvailable({
            serviceType,
            request,
            refresh,
            error: "Prvi slobodan termin trenutno nije moguće pronaći.",
          });
        }
      });

    return () => {
      active = false;
    };
  }, [
    bookingData.serviceType,
    firstAvailabilityRequest,
    availabilityRefresh,
  ]);

  useEffect(() => {
    let active = true;

    if (!bookingData.serviceType || !bookingData.date) return;

    getAvailableTimes(bookingData.serviceType, bookingData.date)
      .then((result) => {
        if (!active) return;
        if (result.success) {
          setAvailableTimes(result.times);
        } else {
          setAvailabilityError(result.error);
        }
      })
      .catch((availabilityRequestError) => {
        console.error("Greška pri učitavanju slobodnih termina:", availabilityRequestError);
        if (active) {
          setAvailabilityError(
            "Slobodne termine trenutno nije moguće učitati.",
          );
        }
      })
      .finally(() => {
        if (active) setAvailabilityLoading(false);
      });

    return () => {
      active = false;
    };
  }, [
    bookingData.serviceType,
    bookingData.date,
    availabilityRefresh,
  ]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    const nextServiceType =
      name === "serviceType" ? value : bookingData.serviceType;
    const nextDate = name === "date" ? value : bookingData.date;
    const nextTime =
      name === "time"
        ? value
        : name === "serviceType" || name === "date"
          ? ""
          : bookingData.time;

    setBookingData((prev) => ({
      ...prev,
      [name]: value,
      ...(name === "serviceType" || name === "date" ? { time: "" } : {}),
    }));

    if (name === "serviceType" || name === "date") {
      setAvailableTimes([]);
      setAvailabilityError("");
      setAvailabilityLoading(Boolean(nextServiceType && nextDate));
    }

    if (name === "serviceType") {
      setFirstAvailabilityRequest((previous) => previous + 1);
      setFirstAvailableDismissed(false);
    } else if (
      (name === "date" || name === "time") &&
      firstAvailableTime?.available &&
      nextDate &&
      nextTime &&
      (nextDate !== firstAvailableTime.date ||
        nextTime !== firstAvailableTime.time)
    ) {
      setFirstAvailableDismissed(true);
    }
  };

  const handleSelectFirstAvailable = () => {
    if (!firstAvailableTime?.available) return;

    setBookingData((previous) => ({
      ...previous,
      date: firstAvailableTime.date,
      time: firstAvailableTime.time,
    }));
    setAvailableTimes([
      { time: firstAvailableTime.time, status: "available" },
    ]);
    setAvailabilityError("");
    setAvailabilityLoading(true);
    setFirstAvailableDismissed(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setBooked(false);
    setBookingSummary(null);

    const payload = normalizePayload(bookingData);

    const result = await submitReservation(payload);

    setLoading(false);

    if (result.success) {
      setBookingSummary({
        id: result.id,
        serviceType: SERVICE_LABELS[payload.serviceType] ?? payload.serviceType,
        date: payload.date,
        time: payload.time,
      });
      setBooked(true);
      setBookingData(EMPTY_FORM);
    } else {
      setBooked(false);
      setBookingSummary(null);
      setAvailabilityLoading(true);
      setAvailabilityRefresh((previous) => previous + 1);
      setFirstAvailableDismissed(false);
      setError(
        result.error ??
          "Neuspešno slanje rezervacije. Proverite podatke i pokušajte ponovo.",
      );
      setTimeout(() => setError(""), 9000);
    }
  };

  const handleNewReservation = () => {
    setBooked(false);
    setBookingSummary(null);
    setBookingData(EMPTY_FORM);
    setAvailableTimes([]);
    setAvailabilityError("");
    setAvailabilityLoading(false);
    setFirstAvailableDismissed(false);
    setError("");
  };

  return (
    <section className="section-container bg-blue-100 flex flex-col items-center">
      <div className="max-w-4xl mx-auto px-6 sm:px-8 lg:px-10">
        <div className="text-center mb-16">
          <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-6 tracking-tight">
            {booked && bookingSummary
              ? "Rezervacija je uspešno poslata"
              : "Rezervišite svoju HVAC uslugu danas"}
          </h2>
          <p className="text-lg text-gray-600 leading-relaxed py-4">
            {booked && bookingSummary
              ? "Uskoro ćemo vas kontaktirati putem emaila ili telefona koji ste uneli."
              : "Rezervišite svoj termin brzo i jednostavno"}
          </p>
        </div>

        {booked && bookingSummary ? (
          <div
            role="status"
            aria-live="polite"
            className="rounded-xl border border-green-200 bg-white p-8 text-gray-900 shadow-lg dark:border-green-900 dark:bg-slate-900 dark:text-slate-100 sm:p-10"
          >
            <h3 className="text-2xl font-bold">Detalji rezervacije</h3>
            <div className="mt-5 space-y-3 border-t border-gray-200 pt-5 dark:border-slate-700">
              <p>
                <span className="font-semibold">Usluga:</span>{" "}
                {bookingSummary.serviceType}
              </p>
              <p>
                <span className="font-semibold">Termin:</span>{" "}
                {formatDateForDisplay(bookingSummary.date)} u {bookingSummary.time}
              </p>
              {bookingSummary.id && (
                <p>
                  <span className="font-semibold">Broj rezervacije:</span> #
                  {bookingSummary.id}
                </p>
              )}
            </div>
            <p className="mt-5 text-sm text-gray-600 dark:text-slate-300">
              Ako ne dobijete odgovor u roku od 24h, pozovite nas na{" "}
              <span className="font-semibold">064/286-9648</span>.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <button
                type="button"
                onClick={handleNewReservation}
                className="rounded-lg bg-blue-600 px-6 py-3 text-center font-bold text-white shadow-sm transition hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:ring-offset-2 dark:bg-blue-500 dark:text-slate-950 dark:hover:bg-blue-400 dark:focus:ring-offset-slate-900"
              >
                Nova rezervacija
              </button>
              <Link
                href="/"
                className="rounded-lg border border-gray-300 px-6 py-3 text-center font-semibold text-gray-700 transition hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:ring-offset-2 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800 dark:focus:ring-offset-slate-900"
              >
                Nazad na početnu stranu
              </Link>
            </div>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="bg-white rounded-xl shadow-lg p-12 space-y-8 border border-gray-100"
          >
          <div className="grid md:grid-cols-2 gap-8">
            <div>
              <label className="block text-gray-700 font-semibold mb-3">
                Tip usluge *
              </label>
              <select
                name="serviceType"
                value={bookingData.serviceType}
                onChange={handleChange}
                required
                className="w-full px-5 py-3 border border-gray-300 rounded-lg focus:outline-none focus:border-blue-600 transition"
              >
                <option value="">Izaberite uslugu</option>
                <option value="installation">Instalacija klima uređaja</option>
                <option value="maintenance">Održavanje HVAC sistema</option>
                <option value="repair">Popravka električnih aparata</option>
                <option value="heatPump">
                  Instalacija i servis toplotnih pumpi
                </option>
                <option value="cleaning">Čišćenje kanala</option>
                <option value="thermostat">Instalacija termostata</option>
                <option value="emergency">Hitna usluga</option>
              </select>
              {bookingData.serviceType && (
                <div className="mt-3 text-sm">
                  {firstAvailabilityLoading ? (
                    <p role="status" className="text-gray-600 dark:text-slate-300">
                      Tražimo prvi slobodan termin...
                    </p>
                  ) : firstAvailabilityError ? (
                    <p role="alert" className="text-red-700">
                      {firstAvailabilityError}
                    </p>
                  ) : firstAvailableTime?.available ? (
                    firstAvailableDismissed ? null : (
                      <div className="rounded-lg border border-blue-300 bg-blue-50 p-4 shadow-sm dark:border-blue-800 dark:bg-blue-950">
                        <p className="text-sm font-bold text-blue-900 dark:text-blue-100">
                          Prvi slobodan termin
                        </p>
                        <p
                          role="status"
                          className="mt-1 text-lg font-bold text-gray-900 dark:text-slate-100"
                        >
                          {formatDateForDisplay(firstAvailableTime.date)} u{" "}
                          {firstAvailableTime.time}
                        </p>
                        <button
                          type="button"
                          onClick={handleSelectFirstAvailable}
                          disabled={
                            bookingData.date === firstAvailableTime.date &&
                            bookingData.time === firstAvailableTime.time
                          }
                          className="mt-3 rounded-md bg-blue-600 px-4 py-2 font-semibold text-white shadow-sm transition hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:ring-offset-2 disabled:cursor-default disabled:bg-blue-800 dark:bg-blue-500 dark:text-slate-950 dark:hover:bg-blue-400 dark:focus:ring-blue-400 dark:focus:ring-offset-slate-900 dark:disabled:bg-blue-900 dark:disabled:text-slate-300"
                        >
                          {bookingData.date === firstAvailableTime.date &&
                          bookingData.time === firstAvailableTime.time
                            ? "Termin je izabran"
                            : "Izaberi ovaj termin"}
                        </button>
                        <p className="mt-2 text-sm text-gray-600 dark:text-slate-300">
                          Ako vam ovaj termin ne odgovara, izaberite drugi
                          datum i vreme u nastavku.
                        </p>
                      </div>
                    )
                  ) : (
                    <p role="status" className="text-gray-600 dark:text-slate-300">
                      Nema slobodnih termina u narednih 90 dana.
                    </p>
                  )}
                </div>
              )}
            </div>
            <div>
              <label
                htmlFor="service-booking-date"
                className="block text-gray-700 font-semibold"
              >
                Preferirani datum *
              </label>
              <LocalizedDateInput
                id="service-booking-date"
                name="date"
                value={bookingData.date}
                onChange={handleChange}
                min={getBelgradeDateOffset(0)}
                max={getBelgradeDateOffset(90)}
                required
                className="mt-3 rounded-lg border border-gray-300 px-5 py-3 text-gray-700 transition focus-within:border-blue-600 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-8">
            <div>
              <label className="block text-gray-700 font-semibold mb-3">
                Preferirano vreme *
              </label>
              <select
                name="time"
                value={bookingData.time}
                onChange={handleChange}
                required
                disabled={
                  availabilityLoading ||
                  !bookingData.serviceType ||
                  !bookingData.date ||
                  availableTimes.length === 0
                }
                className="w-full px-5 py-3 border border-gray-300 rounded-lg focus:outline-none focus:border-blue-600 transition"
              >
                <option value="">
                  {availabilityLoading
                    ? "Učitavanje termina..."
                    : !bookingData.serviceType || !bookingData.date
                      ? "Izaberite uslugu i datum"
                      : availableTimes.length === 0
                        ? "Nema slobodnih termina"
                        : "Izaberite slobodan termin"}
                </option>
                {availableTimes.map((availableTime) => (
                  <option
                    key={availableTime.time}
                    value={availableTime.time}
                    disabled={availableTime.status !== "available"}
                  >
                    {availableTime.time}
                    {availableTime.status === "busy"
                      ? " — Zauzeto"
                      : availableTime.status === "past"
                        ? " — Prošlo"
                        : ""}
                  </option>
                ))}
              </select>
              {availabilityError && (
                <p role="alert" className="mt-2 text-sm text-red-700">
                  {availabilityError}
                </p>
              )}
            </div>
            <div>
              <label className="block text-gray-700 font-semibold mb-3">
                Puno ime *
              </label>
              <input
                type="text"
                name="name"
                value={bookingData.name}
                onChange={handleChange}
                required
                className="w-full px-5 py-3 border border-gray-300 rounded-lg focus:outline-none focus:border-blue-600 transition"
                placeholder="Petar Petrović"
              />
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            <div>
              <label className="block text-gray-700 font-semibold mb-3">
                Email (opciono)
              </label>
              <input
                type="email"
                name="email"
                value={bookingData.email}
                onChange={handleChange}
                className="w-full px-5 py-3 border border-gray-300 rounded-lg focus:outline-none focus:border-blue-600 transition"
                placeholder="petar.petrovic@example.com"
              />
            </div>
            <div>
              <label className="block text-gray-700 font-semibold mb-3">
                Broj telefona *
              </label>
              <input
                type="tel"
                name="phone"
                value={bookingData.phone}
                onChange={handleChange}
                required
                className="w-full px-5 py-3 border border-gray-300 rounded-lg focus:outline-none focus:border-blue-600 transition"
                placeholder="060/123-4567"
              />
            </div>
          </div>

          <div>
            <label className="block text-gray-700 font-semibold mb-3">
              Adresa usluge *
            </label>
            <input
              type="text"
              name="address"
              value={bookingData.address}
              onChange={handleChange}
              required
              className="w-full px-5 py-3 border border-gray-300 rounded-lg focus:outline-none focus:border-blue-600 transition"
              placeholder="Ulica i broj, Grad"
            />
          </div>

          <div>
            <label className="block text-gray-700 font-semibold mb-3">
              Dodatne napomene
            </label>
            <textarea
              name="notes"
              value={bookingData.notes}
              onChange={handleChange}
              rows="5"
              className="w-full px-5 py-3 border border-gray-300 rounded-lg focus:outline-none focus:border-blue-600 transition resize-none"
              placeholder="Recite nam nešto o vašem HVAC sistemu ili bilo kojim posebnim zahtevima..."
            ></textarea>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-600 text-white py-4 rounded-lg font-bold hover:bg-blue-700 transition text-lg shadow-md hover:shadow-lg cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {loading ? "Slanje rezervacije..." : "Potvrdite rezervaciju"}
          </button>
          </form>
        )}
      </div>

      {error && (
        <div className="fixed z-50 left-4 right-4 bottom-4 sm:left-auto sm:right-6 sm:bottom-6 sm:w-full sm:max-w-md">
          <div
            role="alert"
            aria-live="assertive"
            className="toast-enter rounded-lg border border-red-400 bg-red-100 text-red-900 shadow-xl p-4"
          >
            <div className="flex items-start justify-between gap-4">
              <p className="text-sm font-medium">{error}</p>
              <button
                type="button"
                onClick={() => setError("")}
                className="text-red-900/80 hover:text-red-900 font-semibold"
                aria-label="Zatvori obaveštenje o grešci"
              >
                ✕
              </button>
            </div>
          </div>
        </div>
      )}

      <style jsx>{`
        .toast-enter {
          animation: toast-enter 180ms ease-out;
        }

        @keyframes toast-enter {
          from {
            opacity: 0;
            transform: translateY(10px) scale(0.98);
          }
          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .toast-enter {
            animation: none;
          }
        }
      `}</style>
    </section>
  );
}
