import type {
  LocationDivision,
  LocationSettlement,
} from "@/app/components/client/forms/enrollment-request/types";
import type { LocationCountry } from "@/lib/enrollment-request/schema";
import { isRecord, readJsonResponse } from "@/lib/utils";

const provinceListRequests = new Map<string, Promise<LocationDivision[]>>();
const cityListRequests = new Map<string, Promise<LocationSettlement[]>>();

async function fetchLocationList<T>(
  url: string,
  payloadKey: "provinces" | "cities",
  errorLabel: string,
  itemLabel: string,
): Promise<T[]> {
  const response = await fetch(url);
  const payload = await readJsonResponse<Record<string, unknown>>(response);

  if (!response.ok) {
    const message = payload && typeof payload.error === "string"
      ? payload.error
      : `The ${errorLabel} list could not be loaded.`;
    throw new Error(message);
  }

  const list = payload?.[payloadKey];
  if (!Array.isArray(list)) {
    throw new Error(`The ${itemLabel} list returned an unexpected response.`);
  }

  return list.map((item: unknown) => {
    if (!isRecord(item) || typeof item.id !== "string" || typeof item.name !== "string") {
      throw new Error(`The ${itemLabel} list returned an invalid item.`);
    }
    return { id: item.id, name: item.name } as T;
  });
}

export async function getLocationCountries(): Promise<LocationCountry[]> {
  const response = await fetch("/api/locations");
  const payload = await readJsonResponse<Record<string, unknown>>(response);
  if (!response.ok) {
    const message = payload && typeof payload.error === "string"
      ? payload.error
      : "The country list could not be loaded.";
    throw new Error(message);
  }

  const countryItems = payload?.countries;
  if (!Array.isArray(countryItems)) {
    throw new Error("The country list returned an unexpected response.");
  }

  const countries = countryItems.filter(
    (value): value is LocationCountry =>
      isRecord(value) && typeof value.countryCode === "string" && typeof value.countryName === "string",
  );
  if (countries.length !== countryItems.length) {
    throw new Error("The country list returned an unexpected response.");
  }
  return countries;
}

export function getLocationProvinces(countryCode: string) {
  const cachedRequest = provinceListRequests.get(countryCode);
  if (cachedRequest) return cachedRequest;

  const searchParams = new URLSearchParams({ type: "provinces", country: countryCode });
  const request = fetchLocationList<LocationDivision>(
    `/api/locations?${searchParams.toString()}`,
    "provinces",
    "location",
    "province",
  ).catch((error: unknown) => {
    provinceListRequests.delete(countryCode);
    throw error;
  });

  provinceListRequests.set(countryCode, request);
  return request;
}

export function getLocationCities(countryCode: string, provinceId: string) {
  const cacheKey = `${countryCode}\u0000${provinceId}`;
  const cachedRequest = cityListRequests.get(cacheKey);
  if (cachedRequest) return cachedRequest;

  const searchParams = new URLSearchParams({
    type: "cities",
    country: countryCode,
    province: provinceId,
  });
  const request = fetchLocationList<LocationSettlement>(
    `/api/locations?${searchParams.toString()}`,
    "cities",
    "city",
    "city",
  ).catch((error: unknown) => {
    cityListRequests.delete(cacheKey);
    throw error;
  });

  cityListRequests.set(cacheKey, request);
  return request;
}
