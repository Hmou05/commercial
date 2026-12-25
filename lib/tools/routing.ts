/* Road routing via OSRM for the route planner. Defaults to the public demo
 * server; point NEXT_PUBLIC_OSRM_URL at a self-hosted instance for
 * production use. Every function returns null on any failure (network,
 * timeout, OSRM "NoRoute") — callers fall back to straight-line planning
 * and must tell the user. No DB imports: client-safe. */

export const OSRM_BASE_URL =
    process.env.NEXT_PUBLIC_OSRM_URL ?? "https://router.project-osrm.org"

const FETCH_TIMEOUT_MATRIX_MS = 15000
const FETCH_TIMEOUT_ROUTE_MS = 20000
/** OSRM's /table caps at 100 points on the demo server; stay under it. */
export const MAX_MATRIX_POINTS = 90

export interface LonLat {
    lon: number
    lat: number
}

function toCoordsParam(points: LonLat[]): string {
    // 6 decimals ≈ 11 cm: enough for snapping, small URLs.
    return points.map((p) => `${p.lon.toFixed(6)},${p.lat.toFixed(6)}`).join(";")
}

async function getJson(path: string, timeoutMs: number): Promise<Record<string, unknown> | null> {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), timeoutMs)
    try {
        const response = await fetch(`${OSRM_BASE_URL}${path}`, {
            signal: controller.signal,
            headers: { Accept: "application/json" },
        })
        if (!response.ok) return null
        const body = (await response.json()) as { code?: string } | null
        if (!body || body.code !== "Ok") return null
        return body as Record<string, unknown>
    } catch {
        return null
    } finally {
        clearTimeout(timer)
    }
}

export interface RoadMatrix {
    /** kilometers, matrix over [depot, ...stops] */
    distancesKm: number[][]
    /** minutes over the same indexing, when OSRM returned them */
    durationsMin: number[][] | null
}

/** All-pairs driving distance/duration matrix. Null when the service is
 * unreachable or the request exceeds the server's table size. */
export async function fetchRoadMatrix(points: LonLat[]): Promise<RoadMatrix | null> {
    if (points.length < 2 || points.length > MAX_MATRIX_POINTS) return null
    const body = await getJson(
        `/table/v1/driving/${toCoordsParam(points)}?annotations=distance,duration`,
        FETCH_TIMEOUT_MATRIX_MS,
    )
    const distances = body?.distances as number[][] | undefined
    if (!Array.isArray(distances) || distances.length !== points.length) return null
    return {
        distancesKm: distances.map((row) =>
            row.map((meters) => (Number(meters) || 0) / 1000),
        ),
        durationsMin: Array.isArray(body?.durations)
            ? (body?.durations as number[][]).map((row) =>
                  row.map((seconds) => (Number(seconds) || 0) / 60),
              )
            : null,
    }
}

export interface RoadRoute {
    /** Full road-following polyline, [lng, lat] pairs for MapRoute. */
    geometry: [number, number][]
    /** One entry per requested leg (depot→s1, s1→s2, …). */
    legs: { distanceKm: number; durationMin: number }[]
    totalKm: number
    totalMin: number
}

/** Driven route through the points in the given order, with real geometry. */
export async function fetchRoadRoute(points: LonLat[]): Promise<RoadRoute | null> {
    if (points.length < 2) return null
    const body = await getJson(
        `/route/v1/driving/${toCoordsParam(points)}?overview=full&geometries=geojson`,
        FETCH_TIMEOUT_ROUTE_MS,
    )
    const routes = body?.routes as unknown[] | undefined
    const route = routes?.[0] as
        | {
              distance: number
              duration: number
              geometry?: { coordinates?: [number, number][] }
              legs?: { distance?: number; duration?: number }[]
          }
        | undefined
    const geometry = route?.geometry?.coordinates
    if (!Array.isArray(geometry) || geometry.length < 2) return null
    return {
        geometry,
        legs: (route?.legs ?? []).map((leg) => ({
            distanceKm: (Number(leg?.distance) || 0) / 1000,
            durationMin: (Number(leg?.duration) || 0) / 60,
        })),
        totalKm: (Number(route?.distance) || 0) / 1000,
        totalMin: (Number(route?.duration) || 0) / 60,
    }
}
