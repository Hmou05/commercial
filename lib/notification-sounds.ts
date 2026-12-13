// Synthesized notification sounds — no asset files, WebAudio only.
// Each sound is a short note sequence; playback is unlocked by user gestures
// (browsers require an interaction before audio is allowed in a session).

export interface SoundDef {
    key: string
    label: string
    description: string
}

export const NOTIFICATION_SOUNDS: SoundDef[] = [
    { key: "classic", label: "Bip classique", description: "Une note courte et claire" },
    { key: "chime", label: "Carillon", description: "Deux notes descendantes douces" },
    { key: "bell", label: "Cloche", description: "Résonance métallique longue" },
    { key: "ping", label: "Ping", description: "Double ping rapide et aigu" },
    { key: "alert", label: "Alerte urgente", description: "Triple bip grave insistants" },
    { key: "soft", label: "Doux", description: "Note grave presque feutrée" },
]

export const DEFAULT_SOUND = "classic"

export function resolveSoundLabel(key: string | undefined | null): string {
    return NOTIFICATION_SOUNDS.find((s) => s.key === key)?.label ?? NOTIFICATION_SOUNDS[0].label
}

export function isKnownSound(key: string | undefined | null): boolean {
    return !!key && NOTIFICATION_SOUNDS.some((s) => s.key === key)
}

interface Note {
    /** Frequency in Hz */
    freq: number
    type: OscillatorType
    /** Start offset from the sound's start, seconds */
    at: number
    /** Duration, seconds */
    dur: number
    /** Note-level gain (0..1), multiplied by the master volume */
    gain: number
}

const PROFILES: Record<string, Note[]> = {
    classic: [{ freq: 830, type: "sine", at: 0, dur: 0.18, gain: 0.9 }],
    chime: [
        { freq: 1046.5, type: "sine", at: 0, dur: 0.16, gain: 0.8 },
        { freq: 783.99, type: "sine", at: 0.13, dur: 0.24, gain: 0.8 },
    ],
    bell: [
        { freq: 1567.98, type: "triangle", at: 0, dur: 0.5, gain: 0.7 },
        { freq: 2093, type: "sine", at: 0.02, dur: 0.4, gain: 0.2 },
    ],
    ping: [
        { freq: 1174.66, type: "sine", at: 0, dur: 0.06, gain: 0.9 },
        { freq: 1174.66, type: "sine", at: 0.09, dur: 0.07, gain: 0.9 },
    ],
    alert: [
        { freq: 440, type: "square", at: 0, dur: 0.1, gain: 0.45 },
        { freq: 440, type: "square", at: 0.16, dur: 0.1, gain: 0.45 },
        { freq: 330, type: "square", at: 0.32, dur: 0.14, gain: 0.45 },
    ],
    soft: [{ freq: 523.25, type: "sine", at: 0, dur: 0.3, gain: 0.6 }],
}

export function playNotificationSound(key: string | undefined | null, volume = 0.5): void {
    if (typeof window === "undefined") return
    const profile = PROFILES[isKnownSound(key) ? key! : DEFAULT_SOUND] ?? PROFILES[DEFAULT_SOUND]
    const master = Math.max(0, Math.min(1, volume))

    try {
        const AudioContextCtor = window.AudioContext || (window as any).webkitAudioContext
        if (!AudioContextCtor) return
        const ctx = new AudioContextCtor()
        if (ctx.state === "suspended") void ctx.resume()

        const t0 = ctx.currentTime + 0.02
        for (const note of profile) {
            const osc = ctx.createOscillator()
            const gain = ctx.createGain()
            osc.connect(gain)
            gain.connect(ctx.destination)

            osc.type = note.type
            osc.frequency.value = note.freq

            const start = t0 + note.at
            const end = start + note.dur
            gain.gain.setValueAtTime(0, start)
            gain.gain.linearRampToValueAtTime(note.gain * master, start + Math.min(0.02, note.dur / 4))
            gain.gain.exponentialRampToValueAtTime(Math.max(0.0001, 0.001 * master), end)

            osc.start(start)
            osc.stop(end)
        }

        // Close the context once the sequence ends so repeated plays stay cheap.
        const total = Math.max(...profile.map((n) => n.at + n.dur))
        setTimeout(() => void ctx.close().catch(() => {}), (total + 0.1) * 1000)
    } catch (error) {
        console.error("Error playing notification sound:", error)
    }
}

/** Default sound per urgency when the user has not chosen a custom one. */
export function defaultSoundFor(kind: "info" | "warning" | "urgent"): string {
    if (kind === "urgent") return "alert"
    if (kind === "warning") return "ping"
    return DEFAULT_SOUND
}
