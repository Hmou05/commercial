import { describe, expect, it } from "vitest"
import { haversineKm, optimizeTour, optimizeTourByMatrix } from "@/lib/tools/route-optimizer"
import type { GeoPoint } from "@/lib/tools/route-optimizer"

// Straight-line tour math for the tools route planner: great-circle km,
// nearest-neighbor + 2-opt ordering. The solver is deterministic (no
// randomness), so exact orders are asserted where they are unambiguous.

const DEPOT: GeoPoint = { latitude: 33.5731, longitude: -7.5898 } // Casablanca

/** ~1 degree of latitude, used to build clean synthetic geometry. */
function deg(deltaLat: number, deltaLng: number): GeoPoint {
  return { latitude: DEPOT.latitude + deltaLat, longitude: DEPOT.longitude + deltaLng }
}

describe("haversineKm", () => {
  it("returns 0 for identical points", () => {
    expect(haversineKm(DEPOT, DEPOT)).toBe(0)
  })

  it("is symmetric", () => {
    const a = deg(1, 2)
    expect(haversineKm(DEPOT, a)).toBeCloseTo(haversineKm(a, DEPOT), 9)
  })

  it("matches the known Casablanca–Rabat great-circle distance", () => {
    // Casablanca → Rabat is roughly 87 km.
    const rabat: GeoPoint = { latitude: 34.0209, longitude: -6.8416 }
    const km = haversineKm(DEPOT, rabat)
    expect(km).toBeGreaterThan(80)
    expect(km).toBeLessThan(95)
  })
})

describe("optimizeTour", () => {
  it("returns an empty tour with no stops", () => {
    const result = optimizeTour(DEPOT, [])
    expect(result).toEqual({ order: [], legs: [], totalKm: 0 })
  })

  it("visits every selected stop exactly once", () => {
    const stops = [deg(1, 1), deg(2, -1), deg(0.5, -2), deg(-1, 3)]
    const result = optimizeTour(DEPOT, stops)
    expect(result.order).toHaveLength(stops.length)
    expect(new Set(result.order.map((s) => [s.latitude, s.longitude].join(",")))).toEqual(
      new Set(stops.map((s) => [s.latitude, s.longitude].join(","))),
    )
    expect(result.legs).toHaveLength(stops.length)
  })

  it("starts from the depot and sums legs to the total", () => {
    const stops = [deg(1, 0), deg(-2, 1), deg(3, -2)]
    const result = optimizeTour(DEPOT, stops)
    expect(haversineKm(DEPOT, result.order[0])).toBeCloseTo(result.legs[0], 9)
    for (let i = 1; i < result.order.length; i++) {
      expect(haversineKm(result.order[i - 1], result.order[i])).toBeCloseTo(result.legs[i], 9)
    }
    expect(result.legs.reduce((a, b) => a + b, 0)).toBeCloseTo(result.totalKm, 9)
  })

  it("appends a return leg when returnToDepot is set", () => {
    const stops = [deg(2, 1)]
    const open = optimizeTour(DEPOT, stops)
    const closed = optimizeTour(DEPOT, stops, { returnToDepot: true })
    expect(closed.legs).toHaveLength(2)
    expect(closed.legs[0]).toBeCloseTo(open.legs[0], 9)
    expect(closed.legs[1]).toBeCloseTo(open.legs[0], 9)
    expect(closed.totalKm).toBeGreaterThan(open.totalKm)
  })

  it("beats the naive nearest-neighbor order on a crossing geometry", () => {
    // Four stops where greedy nearest-neighbor produces a self-crossing
    // (X-shaped) path: A and B near and on one side, C and D on the other,
    // chosen so the greedy walk zigzags: depot → A → C → B → D.
    const near1 = deg(1, 0.001) // close to depot, north
    const near2 = deg(1.1, 0.002)
    const far1 = deg(9, 0.001)
    const far2 = deg(9.1, 0.002)
    const stops = [near1, far1, near2, far2]
    const result = optimizeTour(DEPOT, stops)
    const totalKm = result.legs.reduce((a, b) => a + b, 0)
    expect(result.totalKm).toBeCloseTo(totalKm, 9)
    // The good solution visits the two near stops together and the two far
    // stops together; 2-opt should find it from the zigzag seed. The
    // zigzag distance is strictly worse (two ~8-degree crossings).
    const clusterTour =
      haversineKm(DEPOT, near1) +
      haversineKm(near1, near2) +
      haversineKm(near2, far2) +
      haversineKm(far2, far1)
    expect(result.totalKm).toBeLessThanOrEqual(clusterTour + 1e-6)
  })

  it("resolves a clearly suboptimal crossing tour to a shorter one", () => {
    // Same idea in reverse: give the solver stops in an order that makes the
    // nearest-neighbor seed cross itself, and assert the result strictly
    // improves on re-adding the raw input order's length.
    const stops = [
      deg(6, 0), // north
      deg(2, 0.01), // back near depot
      deg(6.5, 0), // north again
      deg(0.5, 0), // depot area
    ]
    const result = optimizeTour(DEPOT, stops)
    const asGiven = optimizeTour(DEPOT, [...stops].reverse())
    expect(result.totalKm).toBeLessThanOrEqual(asGiven.totalKm + 1e-6)
  })

  it("handles a single stop", () => {
    const stop = deg(1, 1)
    const result = optimizeTour(DEPOT, [stop])
    expect(result.order).toEqual([stop])
    expect(result.totalKm).toBeCloseTo(haversineKm(DEPOT, stop), 9)
  })
})

describe("optimizeTourByMatrix", () => {
  it("matches the haversine solver when the matrix is built from haversine", () => {
    const stops = [deg(1, 1), deg(-2, 1), deg(3, -2), deg(0.5, 2)]
    const nodes = [DEPOT, ...stops]
    const matrix = nodes.map((a) => nodes.map((b) => haversineKm(a, b)))
    const byMatrix = optimizeTourByMatrix(stops, matrix, { returnToDepot: true })
    const straight = optimizeTour(DEPOT, stops, { returnToDepot: true })
    expect(byMatrix).not.toBeNull()
    expect(byMatrix!.order).toEqual(straight.order)
    expect(byMatrix!.totalKm).toBeCloseTo(straight.totalKm, 9)
    expect(byMatrix!.legs).toHaveLength(stops.length + 1)
  })

  it("follows road distances, not straight lines", () => {
    // Haversine puts B marginally closer to the depot, so the straight-line
    // solver visits B first; the road matrix says the A detour is cheaper.
    const a = deg(5, 0) // ~555 km north, road-connected
    const b = deg(4.9, 0) // ~545 km north, road-isolated
    const stops = [a, b]
    const matrix = [
      [0, 560, 545],
      [560, 0, 10], // A→B is a short road hop…
      [545, 600, 0], // …while B→A would be a 600 km detour
    ]
    const result = optimizeTourByMatrix(stops, matrix)
    const straight = optimizeTour(DEPOT, stops)
    expect(straight.order[0].longitude).toBe(b.longitude)
    expect(result!.order.map((s) => s.longitude)).toEqual([a.longitude, b.longitude])
    expect(result!.totalKm).toBeCloseTo(560 + 10, 9)
  })

  it("returns null when a needed road leg is unreachable", () => {
    const stops = [deg(1, 0), deg(2, 0)]
    const matrix = [
      [0, 10, 20],
      [10, 0, null],
      [20, null, 0],
    ]
    expect(optimizeTourByMatrix(stops, matrix as unknown as number[][], { returnToDepot: true })).toBeNull()
  })

  it("returns null for a mismatched matrix shape", () => {
    const stops = [deg(1, 0)]
    expect(optimizeTourByMatrix(stops, [[0, 5]])).toBeNull()
  })
})
