"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import {
    Map,
    MapControls,
    MapMarker,
    MapRoute,
    MarkerContent,
    useMap,
} from "@/components/ui/map"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Card } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Separator } from "@/components/ui/separator"
import { toast } from "sonner"
import { formatCurrency } from "@/lib/utils"
import { optimizeTour, optimizeTourByMatrix, type TourResult } from "@/lib/tools/route-optimizer"
import { fetchRoadMatrix, fetchRoadRoute, MAX_MATRIX_POINTS, type LonLat } from "@/lib/tools/routing"
import { updatePartnerCoordinates } from "./actions"
import { Building2, Loader2, MapPin, Route as RouteIcon, User, Warehouse, X } from "lucide-react"
import { cn } from "@/lib/utils"

export interface PartnerStop {
    kind: "customer" | "supplier"
    id: string
    name: string
    address: string
    phone: string
    latitude: number | null
    longitude: number | null
    unpaidInvoices: number
    outstanding: number
    openOrders: number
}

interface Point {
    latitude: number
    longitude: number
}

/** A partner with its map pin placed; the only kind of tour stop. */
type TourStop = PartnerStop & { latitude: number; longitude: number }

/**
 * A computed tour: the visit order with per-leg distances, the road geometry
 * when OSRM answered, and whether distances came from the road network.
 */
interface TourState {
    result: TourResult<TourStop>
    roadDistances: boolean
    roadGeometry: [number, number][] | null
    legMinutes: number[] | null
    totalMin: number | null
}

/** Marker data for the optimizer map, order-aware once a tour exists. */
interface MappedStop {
    id: string
    name: string
    kind: "customer" | "supplier"
    point: Point
}

type Mode = "place" | "optimize"

const INITIAL_CENTER: [number, number] = [-7.5898, 33.5731] // Casablanca
const ROUTE_COLOR = "#0176d3"

function fmtKm(km: number): string {
    return km.toLocaleString("fr-FR", { maximumFractionDigits: 1 })
}

function fmtMin(minutes: number): string {
    if (minutes < 1) return "<1 min"
    const rounded = Math.round(minutes)
    if (rounded < 60) return `${rounded} min`
    return `${Math.floor(rounded / 60)} h${String(rounded % 60).padStart(2, "0")}`
}

function hasCoords(stop: PartnerStop): stop is PartnerStop & { latitude: number; longitude: number } {
    return (
        stop.latitude !== null &&
        stop.longitude !== null &&
        Number.isFinite(stop.latitude) &&
        Number.isFinite(stop.longitude)
    )
}

function stopMarkerClass(kind: "customer" | "supplier"): string {
    return kind === "customer" ? "bg-blue-600 text-white" : "bg-amber-500 text-white"
}

function StopIcon({ kind }: { kind: "customer" | "supplier" }) {
    return kind === "customer" ? <User className="size-3.5" /> : <Building2 className="size-3.5" />
}

function initialCenter(depot: Point | null, partners: PartnerStop[]): [number, number] {
    if (depot) return [depot.longitude, depot.latitude]
    const placed = partners.find(hasCoords)
    return placed ? [placed.longitude, placed.latitude] : INITIAL_CENTER
}

/** Map click needs the map instance, so it lives in a child of <Map>. */
function MapSurface({ mapClick, fitKey, fitPoints, highlight }: {
    mapClick: (point: Point) => void
    fitKey: number
    fitPoints: Point[]
    highlight: Point | null
}) {
    const { map } = useMap()
    const mapClickRef = useRef(mapClick)
    useEffect(() => {
        mapClickRef.current = mapClick
    }, [mapClick])

    useEffect(() => {
        if (!map) return
        const handler = (event: { lngLat: { lng: number; lat: number } }) => {
            mapClickRef.current({ latitude: event.lngLat.lat, longitude: event.lngLat.lng })
        }
        map.on("click", handler)
        return () => {
            map.off("click", handler)
        }
    }, [map])

    useEffect(() => {
        if (!map || fitPoints.length === 0) return
        const lngs = fitPoints.map((p) => p.longitude)
        const lats = fitPoints.map((p) => p.latitude)
        map.fitBounds(
            [
                [Math.min(...lngs), Math.min(...lats)],
                [Math.max(...lngs), Math.max(...lats)],
            ],
            { padding: 70, maxZoom: 13, duration: 500 },
        )
        // Refits whenever the fitted set changes (i.e., on a new tour).
    }, [fitKey, map, fitPoints])

    useEffect(() => {
        if (!map || !highlight) return
        map.flyTo({ center: [highlight.longitude, highlight.latitude], zoom: Math.max(map.getZoom(), 11) })
        // Only recenters when a list row is clicked, not on every render.
    }, [highlight, map])

    return null
}

interface RoutePlannerProps {
    partners: PartnerStop[]
    /** Route depot start point, saved per user under settings('tools'). */
    initialDepot: Point | null
}

export function RoutePlanner({ partners, initialDepot }: RoutePlannerProps) {
    const [mode, setMode] = useState<Mode>("place")
    const [search, setSearch] = useState("")
    const [kindFilter, setKindFilter] = useState<"all" | "customer" | "supplier">("all")

    // Placement state
    const [placingId, setPlacingId] = useState<string | null>(null)
    const [pendingPoint, setPendingPoint] = useState<Point | null>(null)
    const [savingId, setSavingId] = useState<string | null>(null)

    // Route state
    const [depot, setDepot] = useState<Point | null>(initialDepot)
    const [armingDepot, setArmingDepot] = useState(false)
    const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
    const [returnToDepot, setReturnToDepot] = useState(true)
    const [tour, setTour] = useState<TourState | null>(null)
    const [routing, setRouting] = useState(false)
    const [highlightId, setHighlightId] = useState<string | null>(null)
    const [fitKey, setFitKey] = useState(0)

    const visiblePartners = useMemo(() => {
        const needle = search.trim().toLowerCase()
        return partners.filter(
            (p) =>
                (kindFilter === "all" || p.kind === kindFilter) &&
                (needle.length === 0 ||
                    p.name.toLowerCase().includes(needle) ||
                    p.address.toLowerCase().includes(needle)),
        )
    }, [partners, search, kindFilter])

    const placing = useMemo(
        () => (placingId ? partners.find((p) => p.id === placingId) ?? null : null),
        [placingId, partners],
    )

    const beginPlacement = useCallback((stop: PartnerStop) => {
        setPlacingId(stop.id)
        setPendingPoint(hasCoords(stop) ? { latitude: stop.latitude, longitude: stop.longitude } : null)
    }, [])

    const cancelPlacement = useCallback(() => {
        setPlacingId(null)
        setPendingPoint(null)
    }, [])

    const savePlacement = useCallback(async () => {
        if (!placing || !pendingPoint) return
        setSavingId(placing.id)
        try {
            const result = await updatePartnerCoordinates(placing.kind, placing.id, pendingPoint.latitude, pendingPoint.longitude)
            if (result.success) {
                toast.success(`Position enregistrée pour ${placing.name}.`)
                setPlacingId(null)
                setPendingPoint(null)
            } else {
                toast.error(result.error ?? "Échec de l'enregistrement.")
            }
        } catch {
            toast.error("Échec de l'enregistrement du point.")
        } finally {
            setSavingId(null)
        }
    }, [placing, pendingPoint])

    // Depot changes persist right away: the point is small, and a drag should
    // never leave a dirty, unsaved start point behind.
    const handleDepotMove = useCallback(async (next: Point) => {
        setDepot(next)
        try {
            const response = await fetch("/api/settings", {
                method: "POST",
                headers: { "content-type": "application/json" },
                body: JSON.stringify({ category: "tools", settings: { depot: next } }),
            })
            if (!response.ok) {
                toast.error("Impossible d'enregistrer le dépôt.")
            }
        } catch {
            toast.error("Impossible d'enregistrer le dépôt.")
        }
    }, [])

    const toggleSelected = useCallback((id: string) => {
        setSelectedIds((previous) => {
            const next = new Set(previous)
            if (next.has(id)) {
                next.delete(id)
            } else {
                next.add(id)
            }
            return next
        })
    }, [])

    const computeTour = useCallback(async () => {
        if (!depot) {
            toast.error("Définissez d'abord le dépôt sur la carte.")
            return
        }
        const stops = partners.filter((p) => selectedIds.has(p.id)).filter(hasCoords)
        if (stops.length === 0) {
            toast.error("Sélectionnez au moins un arrêt placé sur la carte.")
            return
        }
        setRouting(true)
        try {
            const points: LonLat[] = [
                { lon: depot.longitude, lat: depot.latitude },
                ...stops.map((s) => ({ lon: s.longitude, lat: s.latitude })),
            ]
            const matrix = points.length <= MAX_MATRIX_POINTS ? await fetchRoadMatrix(points) : null
            let result = matrix ? optimizeTourByMatrix(stops, matrix.distancesKm, { returnToDepot }) : null
            let roadGeometry: [number, number][] | null = null
            let legMinutes: number[] | null = null
            let totalMin: number | null = null
            if (result) {
                const ordered: LonLat[] = [
                    { lon: depot.longitude, lat: depot.latitude },
                    ...result.order.map((s) => ({ lon: s.longitude, lat: s.latitude })),
                ]
                if (returnToDepot) {
                    ordered.push({ lon: depot.longitude, lat: depot.latitude })
                }
                const road = await fetchRoadRoute(ordered)
                if (road) {
                    roadGeometry = road.geometry
                    legMinutes = road.legs.map((leg) => leg.durationMin)
                    totalMin = road.totalMin
                }
            } else {
                // No road matrix (server down, too many stops, or road network
                // unable to link every stop): fall back to great-circle math.
                result = optimizeTour(depot, stops, { returnToDepot })
                toast.warning("Serveur OSRM injoignable — tournée calculée à vol d'oiseau.")
            }
            const roadDistances = result !== null && matrix !== null
            setTour({ result, roadDistances, roadGeometry, legMinutes, totalMin })
            setFitKey((k) => k + 1)
        } finally {
            setRouting(false)
        }
    }, [depot, partners, selectedIds, returnToDepot])

    // Refs let effects below call the latest computeTour without re-firing
    // whenever a selection changes.
    const computeTourRef = useRef(computeTour)
    const tourRef = useRef(tour)
    useEffect(() => {
        computeTourRef.current = computeTour
        tourRef.current = tour
    }, [computeTour, tour])

    // Re-solve when the depot moves or the round-trip preference flips while
    // a tour is already displayed, so the line never disagrees with the list.
    useEffect(() => {
        if (tourRef.current) {
            void computeTourRef.current?.()
        }
        // Only the two planning inputs matter here.
    }, [depot, returnToDepot])

    const selectAllVisible = useCallback(
        (predicate: (p: PartnerStop) => boolean) => {
            setSelectedIds((previous) => {
                const next = new Set(previous)
                for (const stop of visiblePartners) {
                    if (hasCoords(stop) && predicate(stop)) {
                        next.add(stop.id)
                    }
                }
                return next
            })
        },
        [visiblePartners],
    )

    const unpaidCount = partners.filter((p) => p.unpaidInvoices > 0).length
    const openOrderCount = partners.filter((p) => p.openOrders > 0).length
    const placedCount = partners.filter(hasCoords).length
    const mapArmed = placingId !== null || armingDepot

    // Road geometry when OSRM answered; straight legs as the fallback.
    const tourCoordinates: [number, number][] = useMemo(() => {
        if (!tour || !depot) return []
        if (tour.roadGeometry && tour.roadGeometry.length > 1) {
            return tour.roadGeometry
        }
        const points: [number, number][] = [
            [depot.longitude, depot.latitude],
            ...tour.result.order.map((stop) => [stop.longitude, stop.latitude] as [number, number]),
        ]
        if (returnToDepot) {
            points.push([depot.longitude, depot.latitude])
        }
        return points
    }, [tour, depot, returnToDepot])

    const markersOnMap = useMemo<MappedStop[]>(() => {
        if (tour) {
            // Tour stops were selected among placed partners, so their
            // coordinates are set; Number() just reasserts the shape.
            return tour.result.order.map((stop, index) => ({
                id: stop.id,
                name: `${index + 1}. ${stop.name}`,
                kind: stop.kind,
                point: { latitude: Number(stop.latitude), longitude: Number(stop.longitude) },
            }))
        }
        return partners
            .filter(hasCoords)
            .filter((stop) => selectedIds.has(stop.id))
            .map((stop) => ({
                id: stop.id,
                name: stop.name,
                kind: stop.kind,
                point: { latitude: stop.latitude, longitude: stop.longitude },
            }))
    }, [tour, partners, selectedIds])

    const fitPoints: Point[] = useMemo(() => {
        if (!tour || !depot) return []
        return [depot, ...markersOnMap.map((m) => m.point)]
    }, [tour, depot, markersOnMap])

    const highlight = useMemo(() => {
        if (!highlightId) return null
        const stop = partners.find((p) => p.id === highlightId)
        return stop && hasCoords(stop) ? { latitude: stop.latitude, longitude: stop.longitude } : null
    }, [partners, highlightId])

    const handleMapClick = useCallback(
        (point: Point) => {
            if (placingId) {
                setPendingPoint(point)
            } else if (armingDepot) {
                setArmingDepot(false)
                void handleDepotMove(point)
            }
        },
        [placingId, armingDepot, handleDepotMove],
    )

    return (
        <div className="flex flex-col gap-4 lg:flex-row">
            <div className="flex w-full flex-col gap-3 lg:w-96">
                <Tabs value={mode} onValueChange={(value) => setMode(value as Mode)}>
                    <TabsList className="w-full">
                        <TabsTrigger value="place" className="flex-1 gap-1.5">
                            <MapPin className="size-4" />
                            Placer les points
                        </TabsTrigger>
                        <TabsTrigger value="optimize" className="flex-1 gap-1.5">
                            <RouteIcon className="size-4" />
                            Optimiser
                        </TabsTrigger>
                    </TabsList>
                </Tabs>

                <Input
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Rechercher un client ou un fournisseur…"
                    aria-label="Rechercher un partenaire"
                />

                {mode === "place" ? (
                    <PlacePanel
                        partners={visiblePartners}
                        kindFilter={kindFilter}
                        onKindFilter={setKindFilter}
                        armed={placing}
                        pendingPoint={pendingPoint}
                        savingId={savingId}
                        placedCount={placedCount}
                        onArmPlacement={beginPlacement}
                        onCancel={cancelPlacement}
                        onSave={savePlacement}
                    />
                ) : (
                    <OptimizePanel
                        partners={visiblePartners}
                        selectedIds={selectedIds}
                        depot={depot}
                        armingDepot={armingDepot}
                        returnToDepot={returnToDepot}
                        tour={tour}
                        highlightId={highlightId}
                        unpaidCount={unpaidCount}
                        openOrderCount={openOrderCount}
                        toggleSelected={toggleSelected}
                        selectAllVisible={selectAllVisible}
                        clearSelection={() => setSelectedIds(new Set())}
                        armDepot={() => setArmingDepot((v) => !v)}
                        setReturnToDepot={setReturnToDepot}
                        optimize={() => void computeTour()}
                        routing={routing}
                        clearTour={() => {
                            setTour(null)
                            setHighlightId(null)
                        }}
                        highlight={(id) => setHighlightId(id)}
                    />
                )}
            </div>

            <Card className="relative h-[520px] flex-1 overflow-hidden p-0 lg:h-[calc(100vh-260px)] lg:min-h-[520px]">
                <Map
                    className={cn("h-full w-full", mapArmed && "cursor-crosshair")}
                    center={initialCenter(depot, partners)}
                    zoom={depot || partners.some(hasCoords) ? 9 : 6}
                >
                    <MapControls position="bottom-right" />

                    {mode === "place" && (
                        <>
                            {partners
                                .filter(hasCoords)
                                .filter((stop) => stop.id !== placingId)
                                .map((stop) => (
                                    <MapMarker
                                        key={stop.id}
                                        latitude={stop.latitude}
                                        longitude={stop.longitude}
                                        onClick={() => beginPlacement(stop)}
                                    >
                                        <MarkerContent>
                                            <span
                                                title={stop.name}
                                                className={cn(
                                                    "flex size-6 cursor-pointer items-center justify-center rounded-full border-2 border-white shadow-md transition-transform hover:scale-110",
                                                    stopMarkerClass(stop.kind),
                                                )}
                                            >
                                                <StopIcon kind={stop.kind} />
                                            </span>
                                        </MarkerContent>
                                    </MapMarker>
                                ))}
                            {placing && pendingPoint && (
                                <MapMarker
                                    latitude={pendingPoint.latitude}
                                    longitude={pendingPoint.longitude}
                                    draggable
                                    onDrag={(lngLat) => setPendingPoint({ latitude: lngLat.lat, longitude: lngLat.lng })}
                                    onDragEnd={(lngLat) => setPendingPoint({ latitude: lngLat.lat, longitude: lngLat.lng })}
                                >
                                    <MarkerContent>
                                        <span className="flex size-7 items-center justify-center rounded-full border-2 border-white bg-blue-600 text-white shadow-lg ring-2 ring-blue-300 ring-offset-2">
                                            <MapPin className="size-4" />
                                        </span>
                                    </MarkerContent>
                                </MapMarker>
                            )}
                        </>
                    )}

                    {mode === "optimize" && (
                        <>
                            {depot && (
                                <MapMarker
                                    latitude={depot.latitude}
                                    longitude={depot.longitude}
                                    draggable
                                    onDragEnd={(lngLat) => void handleDepotMove({ latitude: lngLat.lat, longitude: lngLat.lng })}
                                >
                                    <MarkerContent>
                                        <span
                                            title="Dépôt (départ)"
                                            className="flex size-7 cursor-grab items-center justify-center rounded-full border-2 border-white bg-emerald-600 text-white shadow-lg"
                                        >
                                            <Warehouse className="size-4" />
                                        </span>
                                    </MarkerContent>
                                </MapMarker>
                            )}
                            {markersOnMap.map((entry) => (
                                <MapMarker
                                    key={entry.id}
                                    latitude={entry.point.latitude}
                                    longitude={entry.point.longitude}
                                    onClick={tour ? () => setHighlightId(entry.id) : undefined}
                                >
                                    <MarkerContent>
                                        <span
                                            title={entry.name}
                                            className={cn(
                                                "flex size-6 items-center justify-center rounded-full border-2 border-white shadow-md transition-transform",
                                                stopMarkerClass(entry.kind),
                                                tour && highlightId === entry.id && "scale-125 ring-2 ring-primary ring-offset-2",
                                            )}
                                        >
                                            {entry.kind === "customer" ? <User className="size-3.5" /> : <Building2 className="size-3.5" />}
                                        </span>
                                    </MarkerContent>
                                </MapMarker>
                            ))}
                            {tourCoordinates.length > 1 && (
                                <MapRoute coordinates={tourCoordinates} color={ROUTE_COLOR} width={4} opacity={0.85} />
                            )}
                        </>
                    )}

                    <MapSurface
                        mapClick={handleMapClick}
                        fitKey={fitKey}
                        fitPoints={fitPoints}
                        highlight={highlight}
                    />
                </Map>

                {placingId && pendingPoint === null && placing && (
                    <div className="pointer-events-none absolute inset-x-0 top-3 z-10 flex justify-center">
                        <span className="rounded-md border border-border bg-background/90 px-3 py-1.5 text-sm shadow-sm">
                            Cliquez sur la carte pour placer {placing.name}
                        </span>
                    </div>
                )}
                {armingDepot && (
                    <div className="pointer-events-none absolute inset-x-0 top-3 z-10 flex justify-center">
                        <span className="rounded-md border border-border bg-background/90 px-3 py-1.5 text-sm shadow-sm">
                            Cliquez sur la carte pour définir le dépôt
                        </span>
                    </div>
                )}
            </Card>
        </div>
    )
}

/* ── Panels ─────────────────────────────────────────────────────────────── */

function PartnerKindTabs({
    kindFilter,
    onChange,
}: {
    kindFilter: "all" | "customer" | "supplier"
    onChange: (value: "all" | "customer" | "supplier") => void
}) {
    return (
        <Tabs value={kindFilter} onValueChange={(value) => onChange(value as typeof kindFilter)}>
            <TabsList className="w-full">
                <TabsTrigger value="all" className="flex-1">Tous</TabsTrigger>
                <TabsTrigger value="customer" className="flex-1">Clients</TabsTrigger>
                <TabsTrigger value="supplier" className="flex-1">Fournisseurs</TabsTrigger>
            </TabsList>
        </Tabs>
    )
}

function PlacePanel({
    partners,
    kindFilter,
    onKindFilter,
    armed,
    pendingPoint,
    savingId,
    placedCount,
    onArmPlacement,
    onCancel,
    onSave,
}: {
    partners: PartnerStop[]
    kindFilter: "all" | "customer" | "supplier"
    onKindFilter: (value: "all" | "customer" | "supplier") => void
    armed: PartnerStop | null
    pendingPoint: Point | null
    savingId: string | null
    placedCount: number
    onArmPlacement: (stop: PartnerStop) => void
    onCancel: () => void
    onSave: () => void
}) {
    return (
        <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-3">
            {armed ? (
                <div className="flex flex-col gap-2">
                    <p className="text-sm font-semibold">
                        {armed.name}
                        <span className="ml-2 font-normal text-muted-foreground">
                            {armed.kind === "customer" ? "client" : "fournisseur"}
                        </span>
                    </p>
                    <p className="text-sm text-muted-foreground">
                        {pendingPoint
                            ? `Lat ${pendingPoint.latitude.toFixed(5)} — Lng ${pendingPoint.longitude.toFixed(5)}. Déplacez le pin si besoin.`
                            : "Aucune position : cliquez sur la carte pour la définir."}
                    </p>
                    <div className="flex items-center gap-2">
                        <Button size="sm" onClick={onSave} disabled={!pendingPoint || savingId !== null}>
                            {savingId !== null ? <Loader2 className="size-4 animate-spin" /> : <MapPin className="size-4" />}
                            Enregistrer
                        </Button>
                        <Button size="sm" variant="ghost" onClick={onCancel} disabled={savingId !== null}>
                            <X className="size-4" />
                            Annuler
                        </Button>
                    </div>
                </div>
            ) : (
                <div className="flex items-center justify-between text-sm">
                    <span className="font-semibold">Partenaires</span>
                    <Badge variant="secondary">{placedCount} placé{placedCount > 1 ? "s" : ""}</Badge>
                </div>
            )}
            <PartnerKindTabs kindFilter={kindFilter} onChange={onKindFilter} />
            <PartnerList partners={partners} onRowClick={onArmPlacement} />
        </div>
    )
}

function OptimizePanel({
    partners,
    selectedIds,
    depot,
    armingDepot,
    returnToDepot,
    tour,
    routing,
    highlightId,
    unpaidCount,
    openOrderCount,
    toggleSelected,
    selectAllVisible,
    clearSelection,
    armDepot,
    setReturnToDepot,
    optimize,
    clearTour,
    highlight,
}: {
    partners: PartnerStop[]
    selectedIds: Set<string>
    depot: Point | null
    armingDepot: boolean
    returnToDepot: boolean
    tour: TourState | null
    routing: boolean
    highlightId: string | null
    unpaidCount: number
    openOrderCount: number
    toggleSelected: (id: string) => void
    selectAllVisible: (predicate: (p: PartnerStop) => boolean) => void
    clearSelection: () => void
    armDepot: () => void
    setReturnToDepot: (value: boolean) => void
    optimize: () => void
    clearTour: () => void
    highlight: (id: string) => void
}) {
    const selectedCount = selectedIds.size
    const cumulativeFor = (index: number): number => {
        if (!tour) return 0
        return tour.result.legs.slice(0, index + 1).reduce((a, b) => a + b, 0)
    }

    return (
        <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-3">
            <div className="flex flex-wrap items-center gap-2">
                <Button
                    size="sm"
                    variant={depot && !armingDepot ? "outline" : "default"}
                    onClick={armDepot}
                    disabled={armingDepot}
                >
                    <Warehouse className="size-4" />
                    { depot ? "Déplacer le dépôt" : "Placer le dépôt" }
                </Button>
                <div className="flex items-center gap-2">
                    <Switch id="round-trip" checked={returnToDepot} onCheckedChange={setReturnToDepot} />
                    <Label htmlFor="round-trip" className="text-sm">Retour au dépôt</Label>
                </div>
            </div>

            <div className="flex flex-wrap gap-2">
                <Button
                    size="sm"
                    variant="secondary"
                    disabled={unpaidCount === 0}
                    onClick={() => selectAllVisible((p) => p.unpaidInvoices > 0)}
                >
                    Impayés ({unpaidCount})
                </Button>
                <Button
                    size="sm"
                    variant="secondary"
                    disabled={openOrderCount === 0}
                    onClick={() => selectAllVisible((p) => p.openOrders > 0)}
                >
                    Commandes ouvertes ({openOrderCount})
                </Button>
                <Button size="sm" variant="secondary" onClick={() => selectAllVisible(() => true)}>
                    Tout sélectionner
                </Button>
                <Button size="sm" variant="ghost" disabled={selectedCount === 0} onClick={clearSelection}>
                    Vider la sélection
                </Button>
            </div>

            <PartnerList
                partners={partners}
                selectedIds={selectedIds}
                onToggle={toggleSelected}
            />

            <Separator />

            <div className="flex items-center gap-2">
                <Button
                    size="sm"
                    onClick={optimize}
                    disabled={selectedCount === 0 || !depot || routing}
                >
                    {routing ? <Loader2 className="size-4 animate-spin" /> : <RouteIcon className="size-4" />}
                    {routing ? "Calcul de la route…" : `Optimiser (${selectedCount} arrêts)`}
                </Button>
                {tour && (
                    <Button size="sm" variant="ghost" onClick={clearTour}>
                        Effacer la tournée
                    </Button>
                )}
            </div>

            {tour && (
                <div className="flex flex-col gap-1.5 rounded-md border border-border bg-muted/30 p-2">
                    <p className="flex flex-wrap items-center gap-2 text-sm font-semibold">
                        <span>
                            Itinéraire — {tour.result.order.length + (returnToDepot ? 1 : 0)} tronçons,{" "}
                            {fmtKm(tour.result.totalKm)} km
                            {tour.totalMin !== null && ` · ${fmtMin(tour.totalMin)}`} au total
                        </span>
                        {tour.roadDistances ? (
                            <Badge variant="secondary" className="px-1.5 py-0 text-[10px]">routes réelles</Badge>
                        ) : (
                            <Badge variant="outline" className="px-1.5 py-0 text-[10px]">à vol d&apos;oiseau</Badge>
                        )}
                    </p>
                    <p className="text-xs text-muted-foreground">
                        {tour.roadDistances
                            ? tour.roadGeometry
                                ? "Distances et durées via le réseau routier (OSRM)."
                                : "Ordre et distances routières (OSRM) ; tracé en lignes droites."
                            : "Serveur OSRM injoignable — ordre et distances à vol d'oiseau."}
                    </p>
                    <ScrollArea className="max-h-64">
                        <ol className="flex flex-col gap-1 text-sm">
                            {tour.result.order.map((stop, index) => (
                                <li
                                    key={stop.id}
                                    className={cn(
                                        "flex cursor-pointer items-center gap-2 rounded px-1.5 py-1 transition-colors hover:bg-accent",
                                        highlightId === stop.id && "bg-accent",
                                    )}
                                    onClick={() => highlight(stop.id)}
                                >
                                    <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-primary text-[11px] font-semibold text-primary-foreground">
                                        {index + 1}
                                    </span>
                                    <span className="min-w-0 flex-1 truncate">{stop.name}</span>
                                    <span className="shrink-0 text-xs text-muted-foreground">
                                        +{fmtKm(tour.result.legs[index])} km
                                        {tour.legMinutes?.[index] !== undefined && ` · ${fmtMin(tour.legMinutes[index])}`}
                                        {" · "}
                                        {fmtKm(cumulativeFor(index))} km
                                    </span>
                                </li>
                            ))}
                            {returnToDepot && (
                                <li className="flex items-center gap-2 rounded px-1.5 py-1 text-muted-foreground">
                                    <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-[11px] font-semibold text-white">
                                        <Warehouse className="size-3" />
                                    </span>
                                    <span className="min-w-0 flex-1 truncate">Retour au dépôt</span>
                                    <span className="shrink-0 text-xs">
                                        +{fmtKm(tour.result.legs[tour.result.legs.length - 1])} km
                                        {tour.legMinutes?.[tour.result.legs.length - 1] !== undefined &&
                                            ` · ${fmtMin(tour.legMinutes[tour.result.legs.length - 1])}`}
                                    </span>
                                </li>
                            )}
                        </ol>
                    </ScrollArea>
                </div>
            )}
        </div>
    )
}

function PartnerList(props: {
    partners: PartnerStop[]
    onRowClick?: (stop: PartnerStop) => void
    selectedIds?: Set<string>
    onToggle?: (id: string) => void
}) {
    return (
        <ScrollArea className="h-72 rounded border border-border">
            <ul className="flex flex-col text-sm">
                {props.partners.length === 0 && (
                    <li className="px-2 py-6 text-center text-muted-foreground">Aucun partenaire trouvé.</li>
                )}
                {props.partners.map((stop) => {
                    const selectable = hasCoords(stop)
                    const selected = props.selectedIds?.has(stop.id) ?? false
                    return (
                        <li
                            key={stop.id}
                            className={cn(
                                "flex items-center gap-2 border-b border-border/60 px-2 py-1.5 last:border-b-0",
                                props.onRowClick && "cursor-pointer transition-colors hover:bg-accent",
                                props.selectedIds && !selectable && "opacity-50",
                            )}
                            onClick={() => {
                                if (props.onRowClick) props.onRowClick(stop)
                                else if (props.onToggle && selectable) props.onToggle(stop.id)
                            }}
                        >
                            {props.selectedIds && (
                                <Checkbox checked={selected} disabled={!selectable} className="shrink-0" />
                            )}
                            <span
                                className={cn(
                                    "flex size-5 shrink-0 items-center justify-center rounded-full text-[10px] text-white",
                                    stopMarkerClass(stop.kind),
                                )}
                            >
                                {stop.kind === "customer" ? <User className="size-3" /> : <Building2 className="size-3" />}
                            </span>
                            <div className="min-w-0 flex-1">
                                <p className="truncate font-medium">{stop.name}</p>
                                {stop.address && <p className="truncate text-xs text-muted-foreground">{stop.address}</p>}
                            </div>
                            <div className="flex shrink-0 flex-col items-end gap-0.5">
                                {stop.unpaidInvoices > 0 && (
                                    <Badge
                                        variant="destructive"
                                        className="px-1.5 py-0 text-[10px]"
                                        title={`${formatCurrency(stop.outstanding)} restants`}
                                    >
                                        {stop.unpaidInvoices} impayé{stop.unpaidInvoices > 1 ? "s" : ""}
                                    </Badge>
                                )}
                                {stop.openOrders > 0 && (
                                    <Badge variant="outline" className="px-1.5 py-0 text-[10px]">
                                        {stop.openOrders} commande{stop.openOrders > 1 ? "s" : ""}
                                    </Badge>
                                )}
                                {!selectable && <span className="text-[10px] text-muted-foreground">sans position</span>}
                            </div>
                        </li>
                    )
                })}
            </ul>
        </ScrollArea>
    )
}
