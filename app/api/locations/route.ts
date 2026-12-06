const PSGC_API_BASE_URL = "https://psgc.gitlab.io/api";

export async function GET() {
  try {
    const [provinceResponse, cityMunicipalityResponse] = await Promise.all([
      fetch(`${PSGC_API_BASE_URL}/provinces/`),
      fetch(`${PSGC_API_BASE_URL}/cities-municipalities/`),
    ]);

    if (!provinceResponse.ok || !cityMunicipalityResponse.ok) {
      throw new Error("The PSGC location service returned an unsuccessful response.");
    }

    const [provinces, cityMunicipalities] = await Promise.all([
      provinceResponse.json(),
      cityMunicipalityResponse.json(),
    ]);

    return Response.json({ provinces, cityMunicipalities });
  } catch (error) {
    const message = error instanceof Error ? error.message : "The location service is unavailable.";
    return Response.json(
      { error: `Unable to load Philippine locations: ${message}` },
      { status: 502 },
    );
  }
}
