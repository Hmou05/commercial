/* Tour-planning math for the tools page route planner.
 * Nodes are indexed 0 = depot, 1…n = stops, over a caller-supplied distance
 * function: great-circle (haversine) for the offline fallback, an OSRM road
 * matrix for the real-roads mode. No DB or network imports here. */

export interface GeoPoint {
  latitude: number
  longitude: number
}

const EARTH_RADIUS_KM = 6371

/** Great-circle distance between two coordinates, in kilometers. */
export function haversineKm(a: GeoPoint, b: GeoPoint): number {
  const toRad = Math.PI / 180
  const dLat = (b.latitude - a.latitude) * toRad
  const dLng = (b.longitude - a.longitude) * toRad
  const lat1 = a.latitude * toRad
  const lat2 = b.latitude * toRad
  const sinDLat = Math.sin(dLat / 2)
  const sinDLng = Math.sin(dLng / 2)
  const h = sinDLat * sinDLat + Math.cos(lat1) * Math.cos(lat2) * sinDLng * sinDLng
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)))
}

export interface TourStep<T extends GeoPoint> {
  stop: T
  /** Distance in km from the previous point (depot for the first stop). */
  legKm: number
  /** Distance in km from the depot up to and including this stop. */
  cumulativeKm: number
}

export interface TourResult<T extends GeoPoint> {
  /** Selected stops in visit order. */
  order: T[]
  /** Per-leg distances in km: depot→1, 1→2, …, (n→depot when round trip). */
  legs: number[]
  /** Sum of all legs, in km. */
  totalKm: number
}

interface SolveOptions {
  /** Route back to the depot after the last stop (default: false). */
  returnToDepot?: boolean
}

/* Nearest-neighbor seed, then a bounded 2-opt improvement loop.
 * Good enough for the few dozen stops a single vehicle visits in a day,
 * and deterministic: no randomness, same input → same tour. */
const MAX_TWO_OPT_PASSES = 50
const IMPROVEMENT_EPSILON_KM = 1e-9

type DistanceFn = (i: number, j: number) => number

function nearestNeighborOrder(n: number, dist: DistanceFn): number[] {
  const remaining = new Set(Array.from({ length: n }, (_, index) => index))
  const order: number[] = []
  let current = 0 // depot
  while (remaining.size > 0) {
    let bestIndex = -1
    let bestDistance = Number.POSITIVE_INFINITY
    for (const index of remaining) {
      const distance = dist(current, index + 1)
      if (distance < bestDistance) {
        bestDistance = distance
        bestIndex = index
      }
    }
    order.push(bestIndex)
    remaining.delete(bestIndex)
    current = bestIndex
  }
  return order
}

/** 2-opt segment reversal, evaluated exactly against the closed or open
 * path. Road matrices are asymmetric (one-way streets), so the gain must
 * include the reversed internal segment edges, not only the two boundary
 * edges. Order indices are 0-based over the stops; node indices are 1-based
 * in dist (0 is the depot). */
function twoOptImprove(
  n: number,
  dist: DistanceFn,
  initialOrder: number[],
  returnToDepot: boolean,
): number[] {
  const order = [...initialOrder]
  const node = (stopIndex: number): number => stopIndex + 1
  for (let pass = 0; pass < MAX_TWO_OPT_PASSES; pass++) {
    let improvedInPass = false
    for (let i = 0; i < order.length - 1; i++) {
      for (let j = i + 1; j < order.length; j++) {
        const prevNode = i === 0 ? 0 : node(order[i - 1])
        const nextNode = j + 1 < n ? node(order[j + 1]) : returnToDepot ? 0 : null

        // Cost of the path through the segment, then cost with the segment
        // reversed: d(prev→seg) + internal edges (reversed) + d(seg→next).
        let before = dist(prevNode, node(order[i]))
        let after = dist(prevNode, node(order[j]))
        for (let k = i; k < j; k++) {
          before += dist(node(order[k]), node(order[k + 1]))
          after += dist(node(order[k + 1]), node(order[k]))
        }
        if (nextNode !== null) {
          before += dist(node(order[j]), nextNode)
          after += dist(node(order[i]), nextNode)
        }

        if (before - after > IMPROVEMENT_EPSILON_KM) {
          const segment = order.slice(i, j + 1).reverse()
          for (let k = 0; k < segment.length; k++) {
            order[i + k] = segment[k]
          }
          improvedInPass = true
        }
      }
    }
    if (!improvedInPass) break
  }
  return order
}

/** Straight-line tour: nearest neighbor + 2-opt over haversine distances. */
export function optimizeTour<T extends GeoPoint>(
  depot: GeoPoint,
  stops: T[],
  options: SolveOptions = {},
): TourResult<T> {
  const returnToDepot = options.returnToDepot ?? false
  if (stops.length === 0) {
    return { order: [], legs: [], totalKm: 0 }
  }

  const n = stops.length
  const dist: DistanceFn = (i, j) => {
    const a = i === 0 ? depot : stops[i - 1]
    const b = j === 0 ? depot : stops[j - 1]
    return haversineKm(a, b)
  }
  const order = twoOptImprove(n, dist, nearestNeighborOrder(n, dist), returnToDepot)

  const legs: number[] = []
  let current = 0
  for (const index of order) {
    legs.push(dist(current, index + 1))
    current = index + 1
  }
  if (returnToDepot) {
    legs.push(dist(current, 0))
  }
  const totalKm = legs.reduce((sum, leg) => sum + leg, 0)

  return { order: order.map((index) => stops[index]), legs, totalKm }
}

/** Tour over a precomputed road-distance matrix (km) over [depot, ...stops]
 * (index 0 = depot). Returns null when any pair of nodes is unreachable
 * (OSRM reports null / Infinity), so the caller can fall back to
 * straight-line planning. */
export function optimizeTourByMatrix<T extends GeoPoint>(
  stops: T[],
  matrix: number[][],
  options: SolveOptions = {},
): TourResult<T> | null {
  if (stops.length === 0) {
    return { order: [], legs: [], totalKm: 0 }
  }
  if (matrix.length !== stops.length + 1) {
    return null
  }
  for (let i = 0; i < matrix.length; i++) {
    if (!Array.isArray(matrix[i]) || matrix[i].length !== matrix.length) {
      return null
    }
  }

  const n = stops.length
  const dist: DistanceFn = (i, j) => {
    const value = matrix[i][j]
    if (value === null || value === undefined || !Number.isFinite(value)) {
      return Number.POSITIVE_INFINITY
    }
    return value
  }

  const order = twoOptImprove(n, dist, nearestNeighborOrder(n, dist), options.returnToDepot ?? false)

  // Any Infinity on the visited path (or the return leg) means the road
  // network cannot connect this tour: reject and let the caller fall back.
  const legs: number[] = []
  let current = 0
  for (const index of order) {
    const leg = dist(current, index + 1)
    if (!Number.isFinite(leg)) return null
    legs.push(leg)
    current = index + 1
  }
  if (options.returnToDepot) {
    const back = dist(current, 0)
    if (!Number.isFinite(back)) return null
    legs.push(back)
  }
  const totalKm = legs.reduce((sum, leg) => sum + leg, 0)

  return { order: order.map((index) => stops[index]), legs, totalKm }
}
