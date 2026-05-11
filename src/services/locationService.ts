type GeolocationState = {
  address: string;
  loading: boolean;
  error?: string;
  latitude?: number;
  longitude?: number;
};

export async function detectCurrentAddress(): Promise<GeolocationState> {
  if (!("geolocation" in navigator)) {
    return {
      address: "",
      loading: false,
      error: "Brauzeringiz lokatsiyani qo'llab-quvvatlamaydi",
    };
  }

  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        const fallbackAddress = `Koordinata: ${latitude.toFixed(6)}, ${longitude.toFixed(6)}`;
        try {
          const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}&accept-language=uz&zoom=16`;
          const res = await fetch(url, { headers: { "Accept-Language": "uz" } });
          if (!res.ok) throw new Error("xato");

          const data = await res.json();
          const addressInfo = data.address ?? {};
          const district =
            addressInfo.county ||
            addressInfo.city_district ||
            addressInfo.suburb ||
            addressInfo.district ||
            addressInfo.state_district ||
            "";
          const town =
            addressInfo.village ||
            addressInfo.hamlet ||
            addressInfo.neighbourhood ||
            addressInfo.suburb ||
            addressInfo.town ||
            addressInfo.city ||
            "";
          const parts = [district, town].filter(Boolean);
          const finalAddress =
            parts.length > 0 ? parts.join(", ") : data.display_name || "Manzil aniqlanmadi";

          resolve({
            address: finalAddress,
            loading: false,
            latitude,
            longitude,
          });
        } catch {
          resolve({
            address: fallbackAddress,
            loading: false,
            latitude,
            longitude,
            error:
              "Aniq manzilni topib bo'lmadi, lekin koordinata olindi va yuboriladi.",
          });
        }
      },
      (err) => {
        resolve({
          address: "",
          loading: false,
          error:
            err.code === err.PERMISSION_DENIED
              ? "Lokatsiyaga ruxsat berilmadi"
              : "Lokatsiyani olishda xatolik",
        });
      },
      { enableHighAccuracy: true, timeout: 15000 }
    );
  });
}
