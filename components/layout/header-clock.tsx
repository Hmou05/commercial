"use client"

import { useEffect, useState } from "react"
import { format } from "date-fns"
import { fr } from "date-fns/locale"

const CLOCK_FORMAT = "EEEE dd MMMM yyyy HH:mm:ss"

/**
 * Horloge temps réel affichée dans la barre globale du header.
 * Rend un espace réservé de même largeur côté serveur afin d'éviter
 * tout décalage de mise en page lors de l'hydratation.
 */
export function HeaderClock() {
  const [now, setNow] = useState<Date | null>(null)

  useEffect(() => {
    setNow(new Date())
    const interval = setInterval(() => setNow(new Date()), 1_000)
    return () => clearInterval(interval)
  }, [])

  return (
    <span
      aria-hidden={!now}
      className={`mr-1 hidden shrink-0 text-sm tabular-nums text-muted-foreground lg:block ${
        now ? "" : "invisible"
      }`}
    >
      {now ? format(now, CLOCK_FORMAT, { locale: fr }) : "**** 00 ******** 0000 00:00:00"}
    </span>
  )
}
