const PLACE_DB_API_BASE_URL = "https://api.placedb.org/v1";
const LOCATION_CACHE_HEADERS = { "Cache-Control": "public, max-age=86400" };

type LocationCountry = {
  countryCode: string;
  countryName: string;
};

type LocationDivision = {
  id: string;
  name: string;
};

type LocationSettlement = {
  id: string;
  name: string;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

async function fetchPlaceDb(url: string, description: string): Promise<unknown> {
  const response = await fetch(url, { next: { revalidate: 86400 } });
  if (!response.ok) {
    throw new Error(`PlaceDB returned HTTP ${response.status} for ${description}.`);
  }

  return response.json();
}

async function fetchCountries(): Promise<LocationCountry[]> {
  const payload = await fetchPlaceDb(
    `${PLACE_DB_API_BASE_URL}/countries.json`,
    "countries",
  );
  if (!isRecord(payload) || !Array.isArray(payload.countries)) {
    throw new Error("PlaceDB returned an unexpected country list.");
  }

  const countries = payload.countries.map((country: unknown): LocationCountry => {
    if (
      !isRecord(country)
      || typeof country.code !== "string"
      || typeof country.name !== "string"
    ) {
      throw new Error("PlaceDB returned an invalid country record.");
    }

    return { countryCode: country.code, countryName: country.name };
  });

  countries.sort((a, b) => a.countryName.localeCompare(b.countryName));
  return countries;
}

async function fetchDivisions(countryCode: string): Promise<LocationDivision[]> {
  const payload = await fetchPlaceDb(
    `${PLACE_DB_API_BASE_URL}/regions/${countryCode}.json`,
    "administrative divisions",
  );
  if (
    !isRecord(payload)
    || payload.country !== countryCode
    || !Array.isArray(payload.regions)
  ) {
    throw new Error("PlaceDB returned an unexpected administrative division list.");
  }

  const divisions = payload.regions.map((division: unknown): LocationDivision => {
    if (
      !isRecord(division)
      || typeof division.id !== "number"
      || !Number.isSafeInteger(division.id)
      || typeof division.name !== "string"
    ) {
      throw new Error("PlaceDB returned an invalid administrative division.");
    }

    return { id: String(division.id), name: division.name };
  });

  divisions.sort((a, b) => a.name.localeCompare(b.name));
  return divisions;
}

async function fetchSettlements(
  countryCode: string,
  divisionId: string,
): Promise<LocationSettlement[]> {
  const payload = await fetchPlaceDb(
    `${PLACE_DB_API_BASE_URL}/cities/${countryCode}/${divisionId}.json`,
    "settlements",
  );
  if (
    !isRecord(payload)
    || payload.country !== countryCode
    || payload.region !== Number(divisionId)
    || !Array.isArray(payload.settlements)
  ) {
    throw new Error("PlaceDB returned an unexpected settlement list.");
  }

  const settlements = payload.settlements.map((settlement: unknown): LocationSettlement => {
    if (
      !isRecord(settlement)
      || typeof settlement.id !== "number"
      || !Number.isSafeInteger(settlement.id)
      || typeof settlement.name !== "string"
    ) {
      throw new Error("PlaceDB returned an invalid settlement.");
    }

    return { id: String(settlement.id), name: settlement.name };
  });

  settlements.sort((a, b) => a.name.localeCompare(b.name));
  return settlements;
}

export async function GET(request: Request) {
  const searchParams = new URL(request.url).searchParams;
  const type = searchParams.get("type") || "countries";

  try {
    if (type === "countries") {
      const countries = await fetchCountries();
      return Response.json({ countries }, { headers: LOCATION_CACHE_HEADERS });
    }

    if (type !== "provinces" && type !== "cities") {
      return Response.json({ error: "Select a valid location type." }, { status: 400 });
    }

    const countryCode = searchParams.get("country")?.trim().toUpperCase();
    if (!countryCode || !/^[A-Z]{2}$/.test(countryCode)) {
      return Response.json({ error: "Select a valid country." }, { status: 400 });
    }

    const countries = await fetchCountries();
    if (!countries.some((country) => country.countryCode === countryCode)) {
      return Response.json({ error: "Select a valid country." }, { status: 400 });
    }

    const divisions = await fetchDivisions(countryCode);
    if (type === "provinces") {
      return Response.json({ provinces: divisions }, { headers: LOCATION_CACHE_HEADERS });
    }

    const divisionId = searchParams.get("province")?.trim();
    if (!divisionId || !/^\d+$/.test(divisionId)) {
      return Response.json({ error: "Select a valid state, province, or region." }, { status: 400 });
    }
    if (!divisions.some((division) => division.id === divisionId)) {
      return Response.json({ error: "Select a state, province, or region in that country." }, { status: 400 });
    }

    const cities = await fetchSettlements(countryCode, divisionId);
    return Response.json({ cities }, { headers: LOCATION_CACHE_HEADERS });
  } catch (error) {
    console.error("Unable to load PlaceDB location data:", error);
    return Response.json(
      { error: "Unable to load country or city data right now." },
      { status: 502 },
    );
  }
}
