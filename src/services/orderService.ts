import type { User } from "../types/domain";

const BASE_URL = "https://api-zilolsamarqand.unicrm.org/api";
const BASIC_AUTH = `Basic ${btoa("admin:123456")}`;

type FindCustomerResponse = {
  data?: unknown;
};

type StoreCustomerResponse = {
  data?: {
    id?: number;
  };
};

type StoreOrderPayload = {
  customer_id: number;
  product_id: number;
  source_id: number;
  quantity: number;
  sum: number;
  date: string;
  address: string;
  latitude?: number;
  longitude?: number;
};

function onlyDigits(phone: string): string {
  return phone.replace(/\D/g, "");
}

function formatPhoneWithPlus(phone: string): string {
  const digits = onlyDigits(phone);
  return digits.startsWith("998") ? `+${digits}` : `+998${digits}`;
}

function formatPhoneForStore(phone: string): string {
  const digits = onlyDigits(phone);
  return digits.startsWith("998") ? digits : `998${digits}`;
}

function splitName(fullName: string): { firstName: string; lastName: string } {
  const [first, ...rest] = fullName.trim().split(/\s+/);
  return {
    firstName: first || "Mijoz",
    lastName: rest.join(" ") || " ",
  };
}

function parseId(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string") {
    const parsed = Number(value.trim());
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}

function extractCustomerId(data: unknown): number | null {
  if (!data) return null;

  if (Array.isArray(data) && data.length > 0) {
    return extractCustomerId(data[0]);
  }

  if (typeof data === "object" && data !== null) {
    const maybeData = data as {
      id?: unknown;
      customer_id?: unknown;
      customer?: unknown;
      data?: unknown;
    };

    const directId =
      parseId(maybeData.id) ??
      parseId(maybeData.customer_id) ??
      parseId((maybeData.customer as { id?: unknown } | undefined)?.id);
    if (directId) return directId;

    if (maybeData.data) {
      return extractCustomerId(maybeData.data);
    }
  }

  return null;
}

export async function findOrCreateCustomerId(user: User): Promise<number> {
  const phoneForFind = formatPhoneWithPlus(user.phone);
  const findUrl = `${BASE_URL}/customers/find-phone?phone=${encodeURIComponent(phoneForFind)}`;

  const findRes = await fetch(findUrl, {
    method: "GET",
    headers: {
      Authorization: BASIC_AUTH,
    },
  });
  if (!findRes.ok) {
    throw new Error("Mijozni tekshirishda xatolik.");
  }

  const findData = (await findRes.json()) as FindCustomerResponse;
  const existingId = extractCustomerId(findData.data);
  if (existingId) return existingId;

  const { firstName, lastName } = splitName(user.name);
  const createRes = await fetch(`${BASE_URL}/customers/store`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: BASIC_AUTH,
    },
    body: JSON.stringify({
      first_name: firstName,
      last_name: lastName,
      phone: formatPhoneForStore(user.phone),
      customer_detail: {
        home: user.homeAddress,
      },
    }),
  });

  if (!createRes.ok) {
    throw new Error("Yangi mijozni yaratishda xatolik.");
  }

  const created = (await createRes.json()) as StoreCustomerResponse;
  const customerId = parseId(created.data?.id);
  if (!customerId) {
    throw new Error("Mijoz ID qaytmadi.");
  }

  return customerId;
}

export async function createOrder(payload: StoreOrderPayload): Promise<void> {
  const body = new URLSearchParams({
    customer_id: String(payload.customer_id),
    product_id: String(payload.product_id),
    source_id: String(payload.source_id),
    quantity: String(payload.quantity),
    sum: String(payload.sum),
    date: payload.date,
    address: payload.address,
  });

  if (typeof payload.latitude === "number") {
    body.append("latitude", String(payload.latitude));
  }

  if (typeof payload.longitude === "number") {
    body.append("longitude", String(payload.longitude));
  }

  const res = await fetch(`${BASE_URL}/orders/store`, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Authorization: BASIC_AUTH,
    },
    body: body.toString(),
  });

  if (!res.ok) {
    const details = await res.text();
    throw new Error(details ? `Buyurtma yaratishda xatolik: ${details}` : "Buyurtma yaratishda xatolik.");
  }
}
