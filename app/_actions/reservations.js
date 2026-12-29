"use server";

import {
  sendReservationEmail,
  sendReservationStatusEmail,
} from "@/lib/email";
import { getOnlineBookingSettings } from "@/lib/booking-settings";
import { getAdminAccess } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";

function buildEmailPayload(id, data) {
  return {
    id,
    serviceType: data.serviceType,
    date: data.date,
    time: data.time,
    name: data.name,
    email: data.email,
    phone: data.phone,
    address: data.address,
    notes: data.notes ?? "",
  };
}

export async function submitReservation(data) {
  const settings = await getOnlineBookingSettings();
  if (!settings.enabled) {
    return {
      success: false,
      error: "Online zakazivanje trenutno nije dostupno. Kontaktirajte nas.",
    };
  }

  const { serviceType, date, time, name, email, phone, address, notes } = data;
  const normalizedEmail =
    typeof email === "string" && email.trim()
      ? email.trim().toLowerCase()
      : null;
  const supabase = await createSupabaseServerClient();
  const { data: reservationId, error } = await supabase.rpc(
    "create_reservation",
    {
      p_service_key: serviceType,
      p_date: date,
      p_time: time,
      p_name: name,
      p_email: normalizedEmail,
      p_phone: phone,
      p_address: address,
      p_notes: notes ?? "",
    },
  );

  if (error) {
    if (error.code === "P0001" && error.message === "online_booking_disabled") {
      return {
        success: false,
        error: "Online zakazivanje trenutno nije dostupno. Kontaktirajte nas.",
      };
    }
    if (error.code === "23P01") {
      return {
        success: false,
        error: "Izabrani termin je upravo zauzet. Izaberite drugi termin.",
      };
    }

    console.error("Greška pri čuvanju rezervacije u Supabase:", error);
    return {
      success: false,
      error:
        error.code === "22023"
          ? "Izabrana usluga ili termin trenutno nisu dostupni."
          : "Došlo je do greške pri čuvanju rezervacije. Pokušajte ponovo.",
    };
  }

  try {
    await sendReservationEmail(
      buildEmailPayload(reservationId, {
        serviceType,
        date,
        time,
        name,
        email: normalizedEmail,
        phone,
        address,
        notes,
      }),
    );
  } catch (emailError) {
    console.error("Greška pri slanju email obaveštenja:", emailError);
  }

  return { success: true, id: reservationId };
}

export async function createAdminReservation(data) {
  const { supabase, authorized } = await getAdminAccess();
  if (!authorized) {
    throw new Error("Prijavite se kao admin da biste dodali rezervaciju.");
  }

  const { data: reservationId, error } = await supabase.rpc(
    "create_reservation",
    {
      p_service_key: data.serviceType,
      p_date: data.date,
      p_time: data.time,
      p_name: data.name,
      p_email: data.email || null,
      p_phone: data.phone,
      p_address: data.address,
      p_notes: data.notes ?? "",
    },
  );

  if (error?.code === "23P01") {
    return {
      success: false,
      error: "Izabrani termin je zauzet. Izaberite drugi termin.",
    };
  }

  if (error) {
    if (error.code !== "22023") {
      console.error("Greška pri unosu telefonske rezervacije:", error);
    }
    return {
      success: false,
      error:
        error.code === "22023"
          ? "Podaci ili termin nisu ispravni. Proverite unos."
          : "Rezervacija nije sačuvana. Pokušajte ponovo.",
    };
  }

  return { success: true, id: reservationId };
}

export async function updateAdminReservation(data) {
  if (!data || !Number.isSafeInteger(data.id)) {
    return {
      success: false,
      error: "Izabrana rezervacija nije ispravna.",
    };
  }

  const { supabase, authorized } = await getAdminAccess();
  if (!authorized) {
    throw new Error("Prijavite se kao admin da biste menjali rezervaciju.");
  }

  const email =
    typeof data.email === "string" && data.email.trim()
      ? data.email.trim().toLowerCase()
      : null;
  const { data: updated, error } = await supabase.rpc(
    "update_reservation",
    {
      p_reservation_id: data.id,
      p_service_key: data.serviceType,
      p_date: data.date,
      p_time: data.time,
      p_name: data.name,
      p_email: email,
      p_phone: data.phone,
      p_address: data.address,
      p_notes: data.notes ?? "",
    },
  );

  if (error?.code === "23P01") {
    return {
      success: false,
      error: "Izabrani termin je zauzet. Izaberite drugi termin.",
    };
  }

  if (error || updated !== true) {
    if (error && error.code !== "22023") {
      console.error("Greška pri izmeni rezervacije:", error);
    }
    return {
      success: false,
      error:
        error?.code === "22023"
          ? "Rezervacija ili izabrani podaci nisu dostupni."
          : "Rezervacija nije izmenjena. Pokušajte ponovo.",
    };
  }

  return { success: true, id: data.id };
}

export async function getAvailableTimes(
  serviceType,
  date,
  excludeReservationId = null,
) {
  if (
    typeof serviceType !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(date ?? "") ||
    (excludeReservationId !== null &&
      !Number.isSafeInteger(excludeReservationId))
  ) {
    return { success: true, times: [] };
  }

  let supabase;
  if (excludeReservationId !== null) {
    const access = await getAdminAccess();
    if (!access.authorized) {
      return {
        success: false,
        error: "Prijavite se kao admin da biste proverili termin.",
      };
    }
    supabase = access.supabase;
  } else {
    supabase = await createSupabaseServerClient();
  }

  const { data, error } = await supabase.rpc("get_available_times", {
    p_service_key: serviceType,
    p_date: date,
    p_exclude_reservation_id: excludeReservationId,
  });

  if (error) {
    console.error("Greška pri proveri slobodnih termina:", error);
    return {
      success: false,
      error: "Slobodne termine trenutno nije moguće učitati.",
    };
  }

  return {
    success: true,
    times: data.map(({ available_time, availability_status }) => ({
      time: available_time.slice(0, 5),
      status: availability_status,
    })),
  };
}

export async function getPublicFirstAvailableTime(serviceType) {
  if (typeof serviceType !== "string" || !serviceType.trim()) {
    return {
      success: false,
      error: "Izaberite vrstu usluge.",
    };
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc(
    "get_public_first_available_time",
    {
      p_service_key: serviceType,
    },
  );

  if (error) {
    console.error("Greška pri traženju prvog slobodnog termina:", error);
    return {
      success: false,
      error: "Prvi slobodan termin trenutno nije moguće pronaći.",
    };
  }

  const firstAvailableTime = data?.[0];
  if (!firstAvailableTime) {
    return { success: true, available: false };
  }

  return {
    success: true,
    available: true,
    date: firstAvailableTime.available_date,
    time: firstAvailableTime.available_time.slice(0, 5),
  };
}

export async function getFirstAvailableTime(serviceType) {
  if (typeof serviceType !== "string" || !serviceType.trim()) {
    return {
      success: false,
      error: "Izaberite vrstu usluge.",
    };
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("get_first_available_time", {
    p_service_key: serviceType,
  });

  if (error) {
    if (error.code === "42501") {
      return {
        success: false,
        error: "Prijavite se kao admin da biste proverili slobodan termin.",
      };
    }
    console.error("Greška pri traženju prvog slobodnog termina:", error);
    return {
      success: false,
      error: "Prvi slobodan termin trenutno nije moguće pronaći.",
    };
  }

  const firstAvailableTime = data?.[0];
  if (!firstAvailableTime) {
    return { success: true, available: false };
  }

  return {
    success: true,
    available: true,
    date: firstAvailableTime.available_date,
    time: firstAvailableTime.available_time.slice(0, 5),
  };
}

export async function getReservations() {
  const { supabase, authorized } = await getAdminAccess();
  if (!authorized) {
    throw new Error("Prijavite se kao admin da biste videli rezervacije.");
  }

  const { data, error } = await supabase
    .from("reservations")
    .select("*, service:services(service_key)")
    .order("starts_at", { ascending: true });

  if (error) {
    console.error("Greška pri učitavanju rezervacija iz Supabase:", error);
    throw new Error("Rezervacije trenutno nije moguće učitati.");
  }

  return data.map((reservation) => ({
    ...reservation,
    service_type:
      reservation.service?.service_key ?? reservation.service_name,
  }));
}

export async function updateReservationStatus(id, status) {
  if (!Number.isSafeInteger(id) || id < 1) {
    throw new Error("Izabrana rezervacija nije ispravna.");
  }

  if (!["pending", "confirmed", "completed", "cancelled"].includes(status)) {
    throw new Error("Neispravan status rezervacije.");
  }

  const { supabase, authorized } = await getAdminAccess();
  if (!authorized) {
    throw new Error("Prijavite se kao admin da biste menjali rezervacije.");
  }

  const { data: reservation, error: reservationError } = await supabase
    .from("reservations")
    .select("id,status,name,email,phone,starts_at,service_name")
    .eq("id", id)
    .maybeSingle();

  if (reservationError || !reservation) {
    if (reservationError) {
      console.error("Greška pri učitavanju rezervacije za promenu statusa:", reservationError);
    }
    throw new Error("Rezervaciju nije moguće pronaći.");
  }

  if (reservation.status === status) {
    return { success: true, notification: null };
  }

  const { data, error } = await supabase
    .from("reservations")
    .update({ status })
    .eq("id", id)
    .eq("status", reservation.status)
    .select("id")
    .maybeSingle();

  if (error || !data) {
    if (error) {
      console.error("Greška pri izmeni statusa rezervacije:", error);
    }
    throw new Error(
      error
        ? "Rezervaciju nije moguće izmeniti."
        : "Status rezervacije je u međuvremenu promenjen. Osvežite stranicu.",
    );
  }

  if (status !== "confirmed") {
    return { success: true, notification: null };
  }

  if (!reservation.email?.trim()) {
    return {
      success: true,
      notification: { sent: false, channel: "manual" },
    };
  }

  try {
    await sendReservationStatusEmail({
      id: reservation.id,
      name: reservation.name,
      email: reservation.email,
      serviceName: reservation.service_name,
      startsAt: reservation.starts_at,
    });
    return { success: true, notification: { sent: true, channel: "email" } };
  } catch (notificationError) {
    console.error("Greška pri slanju potvrde rezervacije e-mailom:", notificationError);
    return {
      success: true,
      notification: {
        sent: false,
        channel: "email",
        error: "E-mail nije poslat. Proverite SMTP podešavanja.",
      },
    };
  }
}

export async function deleteCancelledReservation(id) {
  if (!Number.isSafeInteger(id) || id < 1) {
    throw new Error("Izabrana rezervacija nije ispravna.");
  }

  const { supabase, authorized } = await getAdminAccess();
  if (!authorized) {
    throw new Error("Prijavite se kao admin da biste brisali rezervacije.");
  }

  const { data, error } = await supabase.rpc(
    "delete_cancelled_reservation",
    { p_reservation_id: id },
  );

  if (error || data !== true) {
    if (error) {
      console.error("Greška pri brisanju otkazane rezervacije:", error);
    }
    throw new Error(
      "Otkazanu rezervaciju nije moguće obrisati. Proverite da li je i dalje otkazana.",
    );
  }

  return { success: true };
}
