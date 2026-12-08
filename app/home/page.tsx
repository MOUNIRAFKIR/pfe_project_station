'use client'
import { useState, useEffect, useRef } from "react";
import { Map, MapControls,MapMarker,MarkerContent,MarkerPopup,MarkerLabel, type MapRef} from "@/components/ui/map";
import Image from "next/image";
import { Navigation } from "lucide-react";
import { MapPin } from "lucide-react";
import { User } from "lucide-react";
import { X, ChevronRight, Printer } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import Link from "next/link";
import carIcon from "@/pictures/icons8-car-96.png";
import { GetLocalisation, logout } from "@/app/actions/auth";
import ParkingMap from "../../components/ParkingMap";
//import { Card } from "../../components/ui/map";

const styles = {
    default: undefined,
    openstreetmap: "https://tiles.openfreemap.org/styles/bright",
    openstreetmap3d: "https://tiles.openfreemap.org/styles/liberty",
};
type StyleKey = keyof typeof styles;

const USER_POSITION = { longitude: -7.978, latitude: 31.629 };

type Parking = {
    id: string;
    name: string;
    address: string;
    totalSpots: number;
    pricePerHour: number;
    latitude: number | null;
    longitude: number | null;
};

type ReservationTicket = {
    id: string;
    parkingName: string;
    address: string;
    spot: string;
    plate: string;
    start: string;
    end: string;
    issuedAt: string;
    rate: number;
    total: number;
};

export default function HomePage() {
    const mapRef = useRef<MapRef>(null);
    const [style, setStyle] = useState<StyleKey>("default");
    const selectedStyle = styles[style];
    const is3D = style === "openstreetmap3d";
    const [isExpanded , setisExpanded] = useState(false);
    const [isProfileExpanded , setIsProfileExpanded] = useState(false);
    const [parkings, setParkings] = useState<Parking[]>([]);
    const [selectedParking,setSelectedParking] = useState<(typeof parkings)[number] | null>(null);
    const [selectedSpot, setSelectedSpot] = useState<string | null>(null);
    const [reservedSpots, setReservedSpots] = useState<string[]>([]);
    const [carPlate, setCarPlate] = useState("");
    const [startTime, setStartTime] = useState("");
    const [endTime, setEndTime] = useState("");
    const [ticket, setTicket] = useState<ReservationTicket | null>(null);

    const handleReserve = () => {
        if (!selectedSpot || !selectedParking) return;
        const issued = new Date();
        const startMs = startTime ? new Date(startTime).getTime() : NaN;
        const endMs = endTime ? new Date(endTime).getTime() : NaN;
        const hours = startMs && endMs && endMs > startMs ? (endMs - startMs) / 3600000 : 0;
        const total = hours > 0 ? Math.round(hours * selectedParking.pricePerHour * 100) / 100 : selectedParking.pricePerHour;
        setReservedSpots((prev) => (prev.includes(selectedSpot) ? prev : [...prev, selectedSpot]));
        setTicket({
            id: "PK-" + issued.getTime().toString(36).toUpperCase().slice(-6),
            parkingName: selectedParking.name,
            address: selectedParking.address,
            spot: selectedSpot,
            plate: carPlate.trim() || "—",
            start: startTime,
            end: endTime,
            issuedAt: issued.toISOString(),
            rate: selectedParking.pricePerHour,
            total,
        });
    };

    const handleselectedParking = (parking: (typeof parkings)[number]) => {
        setSelectedParking(parking);
        setSelectedSpot(null);
    }
    useEffect(() => {
        GetLocalisation()
            .then(setParkings)
            .catch((err) => console.error("Failed to load parkings", err));
    }, []);

    useEffect(() => {
        mapRef.current?.easeTo({ pitch: is3D ? 60 : 0, duration: 500 });
    }, [is3D]);

    const TOTAL_SPOTS = 30;
    const trackedSpots = TOTAL_SPOTS;
    const availableSpots = Math.max(trackedSpots - reservedSpots.length, 0);
    const occupancyPct = Math.round((availableSpots / trackedSpots) * 100);
    const occupancyLegend: [string, string][] = [
        ["#ffffff", "Free"],
        ["#ffedd5", "Reserved"],
    ];

    const formatDateTime = (value: string) =>
        value
            ? new Date(value).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })
            : "—";
    const ticketHours =
        ticket && ticket.start && ticket.end
            ? (new Date(ticket.end).getTime() - new Date(ticket.start).getTime()) / 3600000
            : 0;
    const ticketQr = ticket
        ? [
              "PARKING RECEIPT",
              "Ticket: " + ticket.id,
              "Parking: " + ticket.parkingName,
              "Address: " + ticket.address,
              "Spot: " + ticket.spot,
              "Car: " + ticket.plate,
              "Start: " + (ticket.start || "—"),
              "End: " + (ticket.end || "—"),
              "Rate: " + ticket.rate + " DH/h",
              "Total: " + ticket.total + " DH",
              "Issued: " + new Date(ticket.issuedAt).toLocaleString(),
              "Status: RESERVED",
          ].join("\n")
        : "";

    return (
        <div>
            <div style={{ position: "relative", height: "100vh", zIndex: 1 }}>
                <Map ref={mapRef}
                    center={[-7.978, 31.629]}
                    zoom={14}
                    styles={
                        selectedStyle
                            ? { light: selectedStyle, dark: selectedStyle }
                            : undefined
                }>
                    <MapControls
                        position="center-right"
                        showZoom
                        showCompass
                        showLocate
                        showFullscreen
                    />
                    {parkings.map((p) => p.latitude !== null && p.longitude !== null ? (
                        <MapMarker key={p.id} longitude={p.longitude} latitude={p.latitude}>
                            <MarkerContent>
                                <div style={{
                                        width: "20px",
                                        height: "20px",
                                        cursor: "pointer",
                                        borderRadius: "9999px",
                                        border: "2px solid #ffffff",
                                        background: "#ff6600",
                                        boxShadow: "0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -4px rgba(0, 0, 0, 0.1)",
                                        transition: "transform 150ms ease",
                                    }}
                                    onMouseEnter={(e) => { e.currentTarget.style.transform = "scale(1.1)"; }}
                                    onMouseLeave={(e) => { e.currentTarget.style.transform = "scale(1)"; }}
                                    onClick={()=>{
                                        setisExpanded(true);
                                        setIsProfileExpanded(false);
                                        handleselectedParking(p);
                                    }}
                                />
                            </MarkerContent>
                            <MarkerPopup className="bg-transparent border-transparent p-0 shadow-none"
                                         // anchor="center"
                                         offset={0}>
                                <div className="cursor-move">
                                    <MapPin
                                        className="fill-red-700 stroke-white dark:fill-white"
                                        size={38}
                                    />
                                </div>
                            </MarkerPopup>
                        </MapMarker>
                    ) : null)}
                    <MapMarker longitude={USER_POSITION.longitude} latitude={USER_POSITION.latitude}>
                        <MarkerContent>
                            <div style={{ position: "relative", display: "flex", alignItems: "center", justifyContent: "center" }}>
                                <span style={{
                                    position: "absolute",
                                    width: "42px",
                                    height: "42px",
                                    borderRadius: "9999px",
                                    background: "rgba(10, 132, 255, 0.22)",
                                    animation: "userPulse 1.8s ease-out infinite",
                                }} />
                                <div style={{
                                    width: "18px",
                                    height: "18px",
                                    borderRadius: "9999px",
                                    background: "#0a84ff",
                                    border: "3px solid #ffffff",
                                    boxShadow: "0 4px 10px -2px rgba(10, 132, 255, 0.7)",
                                }} />
                            </div>
                        </MarkerContent>
                        <MarkerLabel position="top">You</MarkerLabel>
                    </MapMarker>
                </Map>

                <div style={{position: "absolute", top: "1rem", left: "50%", transform: "translateX(-50%)", zIndex: 10, display: "flex", alignItems: "center", gap: "8px", width: "min(470px, calc(100% - 2rem))"}}>
                    <div style={{display: "flex", alignItems: "center", gap: "8px", flex: 1, minWidth: 0, padding: "10px 14px", borderRadius: "12px", border: "1px solid rgba(255, 255, 255, 0.65)", background: "rgba(255, 255, 255, 0.82)", backdropFilter: "blur(20px) saturate(180%)", WebkitBackdropFilter: "blur(20px) saturate(180%)", boxShadow: "0 10px 30px -12px rgba(0, 0, 0, 0.45)",}}>
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#8e8e93" strokeWidth="2.2" strokeLinecap="round">
                            <circle cx="11" cy="11" r="7" />
                            <path d="M16.5 16.5 21 21" />
                        </svg>
                        <input type="search"
                            //value={query}
                            //onChange={(event) => setQuery(event.target.value)}
                            placeholder="Search stations in Marrakech"
                            style={{flex: 1, minWidth: 0, border: "none", outline: "none", background: "transparent", fontSize: "16px", color: "#1c1c1e",
                                //fontFamily: SF,
                            }}
                        />
                    </div>
                    <button
                        type="button"
                        onClick={() => {
                                setisExpanded(false);
                                setIsProfileExpanded(!isProfileExpanded);
                            }
                        }
                        style={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            flexShrink: 0,
                            width: "42px",
                            height: "42px",
                            border: "none",
                            borderRadius: "9999px",
                            background: "linear-gradient(135deg, #ff8a3d 0%, #ff6600 100%)",
                            color: "#ffffff",
                            cursor: "pointer",
                            boxShadow: isProfileExpanded
                                ? "0 0 0 3px rgba(255, 255, 255, 0.85), 0 10px 24px -10px rgba(255, 102, 0, 0.9)"
                                : "0 10px 24px -10px rgba(255, 102, 0, 0.9)",
                            transition: "transform 150ms ease, box-shadow 150ms ease",
                        }}
                        onMouseEnter={(e) => { e.currentTarget.style.transform = "scale(1.06)"; }}
                        onMouseLeave={(e) => { e.currentTarget.style.transform = "scale(1)"; }}
                    >
                        <User style={{ width: "20px", height: "20px" }} />
                    </button>
                </div>
                <div id="profile-panel"
                     aria-hidden={!isProfileExpanded} style={{
                    position: "absolute",
                    top: "5rem",
                    bottom: "1rem",
                    right: "1rem",
                    zIndex: 20,
                    display: "flex",
                    flexDirection: "column",
                    width: "min(380px, calc(100% - 2rem))",
                    borderRadius: "18px",
                    border: "1px solid rgba(255, 255, 255, 0.65)",
                    background: "rgba(255, 255, 255, 0.9)",
                    backdropFilter: "blur(20px) saturate(180%)",
                    WebkitBackdropFilter: "blur(20px) saturate(180%)",
                    boxShadow: "0 24px 60px -24px rgba(0, 0, 0, 0.5)",
                    overflow: "hidden",
                    transform: isProfileExpanded ? "translateX(0)" : "translateX(calc(100% + 1.5rem))",
                    opacity: isProfileExpanded ? 1 : 0,
                    visibility: isProfileExpanded ? "visible" : "hidden",
                    pointerEvents: isProfileExpanded ? "auto" : "none",
                    transition: `transform 320ms cubic-bezier(0.32, 0.72, 0, 1), opacity 240ms ease, visibility 0s linear ${isProfileExpanded ? "0s" : "320ms"}`,
                }}>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px", padding: "16px 16px 0" }}>
                        <p style={{ margin: 0, fontSize: "11px", fontWeight: 700, letterSpacing: "0.04em", textTransform: "uppercase", color: "#8e8e93" }}>Profile</p>
                        <button
                            type="button"
                            onClick={() => setIsProfileExpanded(false)}
                            style={{ display: "flex", alignItems: "center", justifyContent: "center", width: "28px", height: "28px", border: "none", borderRadius: "8px", background: "rgba(118, 118, 128, 0.12)", color: "#1c1c1e", cursor: "pointer" }}
                        >
                            <X style={{ width: "16px", height: "16px" }} />
                        </button>
                    </div>
                    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "12px", padding: "8px 20px 20px", textAlign: "center" }}>
                        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: "76px", height: "76px", borderRadius: "9999px", background: "linear-gradient(135deg, #ff8a3d 0%, #ff6600 100%)", color: "#ffffff", boxShadow: "0 16px 32px -14px rgba(255, 102, 0, 0.95)" }}>
                            <User style={{ width: "36px", height: "36px" }} />
                        </div>
                        <div>
                            <h3 style={{ margin: 0, fontSize: "20px", fontWeight: 700, letterSpacing: "-0.02em", color: "#1c1c1e" }}>Your profile</h3>
                            <p style={{ margin: "6px 0 0", fontSize: "13px", lineHeight: 1.4, color: "var(--color-muted-foreground)" }}>Manage your reservations and account settings.</p>
                        </div>
                    </div>
                    <div style={{ padding: "0 12px" }}>
                        <p style={{ margin: "0 6px 8px", fontSize: "11px", fontWeight: 600, letterSpacing: "0.04em", textTransform: "uppercase", color: "#8e8e93" }}>Account</p>
                        <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
                            {["My reservations", "Payment methods", "Settings"].map((label) => (
                                <Link
                                    key={label}
                                    href="/profile"
                                    style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px", padding: "12px", borderRadius: "12px", color: "#1c1c1e", fontSize: "14px", fontWeight: 500, textDecoration: "none", transition: "background 150ms ease" }}
                                    onMouseEnter={(e) => { e.currentTarget.style.background = "rgba(118, 118, 128, 0.08)"; }}
                                    onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; }}
                                >
                                    {label}
                                    <ChevronRight style={{ width: "16px", height: "16px", color: "#8e8e93" }} />
                                </Link>
                            ))}
                        </div>
                    </div>
                    <div style={{ marginTop: "auto", padding: "14px 18px 18px", display: "flex", flexDirection: "row", alignItems: "center", gap: "8px" }}>
                        <Link
                            href="/profile"
                            style={{ display: "flex", alignItems: "center", justifyContent: "center", flex: 1, padding: "12px 16px", borderRadius: "12px", background: "#0a84ff", color: "#ffffff", fontSize: "14px", fontWeight: 600, textDecoration: "none", boxShadow: "0 10px 24px -10px rgba(10, 132, 255, 0.8)" }}
                        >
                            Open full profile
                        </Link>
                        <form action={logout} style={{ flexShrink: 0 }}>
                            <button
                                type="submit"
                                style={{ display: "flex", alignItems: "center", justifyContent: "center", padding: "10px 12px", borderRadius: "12px", border: "1px solid rgba(255, 59, 48, 0.25)", background: "rgba(255, 59, 48, 0.08)", color: "#ff3b30", fontSize: "13px", fontWeight: 600, cursor: "pointer", transition: "background 150ms ease" }}
                            >
                                Log out
                            </button>
                        </form>
                    </div>
                </div>
                <div style={{
                    position: "absolute",
                    top: isExpanded ? "4.3rem" : "calc(50% - 65px)",
                    left: "1rem",
                    zIndex: 10,
                    ...(!isExpanded && {
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                    }),
                    gap: "8px",
                    width: isExpanded ? "min(600px, calc(100% - 2rem))" : "40px",
                    height: isExpanded ? "min(680px, calc(100dvh - 2rem))" : "130px",
                    transition: "top 0.35s cubic-bezier(0.34, 1.56, 0.64, 1), width 0.35s cubic-bezier(0.34, 1.56, 0.64, 1), height 0.35s cubic-bezier(0.34, 1.56, 0.64, 1), border-radius 0.35s ease",
                    padding: isExpanded ? "0px" : "10px 14px",
                    borderRadius: isExpanded ? "20px":"12px",
                    boxSizing: "border-box",
                    overflow: "hidden",
                    border: "1px solid rgba(255, 255, 255, 0.65)",
                    background: "rgba(255, 255, 255, 0.82)",
                    backdropFilter: "blur(20px) saturate(180%)",
                    WebkitBackdropFilter: "blur(20px) saturate(180%)",
                    boxShadow: "0 10px 30px -12px rgba(0, 0, 0, 0.45)",
                }}>
                    <button
                        type="button"
                        onClick={() => {
                                setisExpanded(!isExpanded);
                                setSelectedParking(null);
                                setSelectedSpot(null);
                                setIsProfileExpanded(false)
                            }
                        }
                        aria-label={isExpanded ? "Collapse panel" : "Expand panel"}
                        style={{
                            position: "absolute",
                            ...(isExpanded ? { top: "1rem", right: "1rem" } : {}),
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            width: "28px",
                            height: "28px",
                            border: "none",
                            borderRadius: "8px",
                            ...(isExpanded? {background: "rgba(118, 118, 128, 0.12)"}:{}),
                            color: "#1c1c1e",
                            fontSize: "16px",
                            lineHeight: 1,
                            cursor: "pointer",
                        }}>
                        {isExpanded ? "×" : <Image src={carIcon} alt="Car" width={38} height={38} />}
                    </button>
                    {isExpanded && (
                        <div style={{ display: "flex", height: "100%", minHeight: 0 }}>
                            {selectedParking ? (
                                <div className="flex h-full w-full flex-col overflow-hidden bg-white">
                                    <div className="flex flex-col gap-3 border-b border-black/5 bg-[linear-gradient(135deg,rgba(255,138,61,0.12)_0%,rgba(255,255,255,0)_60%)] px-6 pb-5 pr-14 pt-5">
                                        <div className="flex items-center gap-2">
                                            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-emerald-700">
                                                <span className="size-1.5 animate-pulse rounded-full bg-emerald-500" />
                                                Open now
                                            </span>
                                            <span className="rounded-full bg-orange-50 px-2.5 py-1 text-xs font-bold text-orange-600">
                                                {selectedParking.pricePerHour} DH/h
                                            </span>
                                        </div>
                                        <div className="min-w-0">
                                            <h3 className="truncate text-2xl font-bold tracking-tight text-neutral-900">
                                                {selectedParking.name}
                                            </h3>
                                            <p className="mt-1 flex items-center gap-1.5 truncate text-sm text-neutral-500">
                                                <MapPin className="size-4 shrink-0" />
                                                {selectedParking.address}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="flex min-h-0 flex-1 flex-col gap-4 p-5">
                                        <div className="flex min-h-0 flex-1 gap-4">
                                            <div className="flex w-[190px] shrink-0 flex-col gap-3">
                                                <div className="rounded-2xl border border-black/5 bg-neutral-50 p-4">
                                                    <div className="flex items-center justify-between gap-2">
                                                        <div>
                                                            <p className="text-[10px] font-bold uppercase tracking-wider text-neutral-400">Available now</p>
                                                            <p className="mt-1 text-3xl font-bold leading-none text-emerald-600">
                                                                {availableSpots}
                                                                <span className="ml-1 text-sm font-semibold text-neutral-400">/ {trackedSpots}</span>
                                                            </p>
                                                            <p className="mt-1 text-[11px] font-medium text-neutral-500">spots free right now</p>
                                                        </div>
                                                        <div className="relative size-16 shrink-0">
                                                            <svg viewBox="0 0 64 64" className="size-16 -rotate-90">
                                                                <circle cx="32" cy="32" r="27" fill="none" stroke="#e5e7eb" strokeWidth="6" />
                                                                <circle
                                                                    cx="32" cy="32" r="27" fill="none" stroke="#22c55e" strokeWidth="6" strokeLinecap="round"
                                                                    strokeDasharray={2 * Math.PI * 27}
                                                                    strokeDashoffset={2 * Math.PI * 27 * (1 - occupancyPct / 100)}
                                                                    className="transition-[stroke-dashoffset] duration-700 ease-out"
                                                                />
                                                            </svg>
                                                            <span className="absolute inset-0 flex items-center justify-center text-sm font-bold text-neutral-800">
                                                                {occupancyPct}%
                                                            </span>
                                                        </div>
                                                    </div>
                                                    <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1.5">
                                                        {occupancyLegend.map(([color, label]) => (
                                                            <span key={label} className="inline-flex items-center gap-1.5 text-[11px] font-medium text-neutral-500">
                                                                <span className="size-2 rounded-full ring-1 ring-black/10" style={{ background: color }} />
                                                                {label}
                                                            </span>
                                                        ))}
                                                    </div>
                                                </div>

                                                <div className="grid grid-cols-2 gap-2">
                                                    <div className="rounded-xl border border-black/5 bg-white p-3">
                                                        <p className="text-[10px] font-bold uppercase tracking-wider text-neutral-400">Capacity</p>
                                                        <p className="mt-1 text-lg font-bold text-neutral-900">{selectedParking.totalSpots}</p>
                                                    </div>
                                                    <div className="rounded-xl border border-black/5 bg-white p-3">
                                                        <p className="text-[10px] font-bold uppercase tracking-wider text-neutral-400">Price</p>
                                                        <p className="mt-1 text-lg font-bold text-neutral-900">
                                                            {selectedParking.pricePerHour}
                                                            <span className="ml-0.5 text-[11px] font-medium text-neutral-400">DH/h</span>
                                                        </p>
                                                    </div>
                                                </div>

                                                <a
                                                    href={"https://www.google.com/maps/dir/?api=1&destination=" + selectedParking.latitude + "," + selectedParking.longitude}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="mt-auto inline-flex items-center justify-center gap-2 rounded-xl border border-neutral-200 bg-white px-3 py-2.5 text-sm font-semibold text-neutral-800 shadow-sm transition hover:-translate-y-0.5 hover:border-neutral-300 hover:shadow-md"
                                                >
                                                    <Navigation className="size-4" />
                                                    Get directions
                                                </a>
                                            </div>

                                            <div className="relative min-h-0 flex-1 overflow-hidden rounded-2xl border border-black/5 bg-[radial-gradient(circle_at_50%_40%,#f8fafc_0%,#eef1f5_100%)]">
                                                <div className="absolute inset-0 flex items-center justify-center p-3">
                                                    <ParkingMap reservedSpots={reservedSpots} selectedSpot={selectedSpot} onSpotClick={setSelectedSpot} />
                                                </div>
                                                <span className="absolute left-3 top-3 rounded-full bg-white/80 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-neutral-500 shadow-sm backdrop-blur">
                                                    Lot overview
                                                </span>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="border-t border-black/5 bg-neutral-50/70 px-5 py-4">
                                        <div className="mb-3 flex items-center justify-between">
                                            <p className="text-sm font-bold text-neutral-900">Reserve a spot</p>
                                            <span className="text-[11px] font-medium text-neutral-400">Tap a spot on the map or type its ID</span>
                                        </div>
                                        <div className="flex items-end gap-2.5">
                                            <label className="flex w-[68px] shrink-0 flex-col gap-1 text-[10px] font-bold uppercase tracking-wider text-neutral-400">
                                                Spot
                                                <input value={selectedSpot ?? ""} onChange={(e) => setSelectedSpot(e.target.value.toUpperCase())} type="text" placeholder="C12" className="h-9 w-full rounded-lg border border-neutral-200 bg-white px-2.5 text-sm font-normal normal-case tracking-normal text-neutral-900 outline-none transition focus:border-orange-400 focus:ring-2 focus:ring-orange-500/25" />
                                            </label>
                                            <label className="flex min-w-0 flex-1 flex-col gap-1 text-[10px] font-bold uppercase tracking-wider text-neutral-400">
                                                Car registration
                                                <input value={carPlate} onChange={(e) => setCarPlate(e.target.value.toUpperCase())} type="text" placeholder="12345-A-1" className="h-9 w-full rounded-lg border border-neutral-200 bg-white px-2.5 text-sm font-normal normal-case tracking-normal text-neutral-900 outline-none transition focus:border-orange-400 focus:ring-2 focus:ring-orange-500/25" />
                                            </label>
                                            <label className="flex min-w-0 flex-1 flex-col gap-1 text-[10px] font-bold uppercase tracking-wider text-neutral-400">
                                                Start
                                                <input value={startTime} onChange={(e) => setStartTime(e.target.value)} type="datetime-local" className="h-9 w-full rounded-lg border border-neutral-200 bg-white px-2.5 text-sm font-normal normal-case tracking-normal text-neutral-900 outline-none transition focus:border-orange-400 focus:ring-2 focus:ring-orange-500/25" />
                                            </label>
                                            <label className="flex min-w-0 flex-1 flex-col gap-1 text-[10px] font-bold uppercase tracking-wider text-neutral-400">
                                                End
                                                <input value={endTime} onChange={(e) => setEndTime(e.target.value)} type="datetime-local" className="h-9 w-full rounded-lg border border-neutral-200 bg-white px-2.5 text-sm font-normal normal-case tracking-normal text-neutral-900 outline-none transition focus:border-orange-400 focus:ring-2 focus:ring-orange-500/25" />
                                            </label>
                                            <button type="button" onClick={handleReserve} disabled={!selectedSpot} className="h-9 shrink-0 rounded-lg bg-[linear-gradient(135deg,#fb923c_0%,#ea580c_100%)] px-4 text-sm font-semibold text-white shadow-lg shadow-orange-500/30 transition hover:-translate-y-0.5 hover:shadow-xl hover:shadow-orange-500/40 active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:translate-y-0 disabled:hover:shadow-lg">
                                                Reserve
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            ) : (
                                <div style={{
                                    display: "flex",
                                    flexDirection: "column",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    gap: "10px",
                                    width: "100%",
                                    height: "100%",
                                    textAlign: "center",
                                    color: "var(--color-muted-foreground)",
                                }}>
                                    <MapPin style={{ width: "28px", height: "28px", color: "#ff6600" }} />
                                    <p style={{ margin: 0, fontSize: "15px", fontWeight: 600, color: "#1c1c1e" }}>Select a parking on the map</p>
                                    <p style={{ margin: 0, fontSize: "13px" }}>Tap an orange marker to see details and availability.</p>
                                </div>
                            )}
                        </div>
                    )}
                </div>
                <div style={{ position: "absolute", top: "1rem", right: "1rem", zIndex: 10 }}>
                    <select
                        value={style}
                        onChange={(e) => setStyle(e.target.value as StyleKey)}
                        aria-label="Map style"
                        style={{
                            appearance: "none",
                            WebkitAppearance: "none",
                            padding: "10px 38px 10px 14px",
                            borderRadius: "12px",
                            border: "1px solid rgba(255, 255, 255, 0.65)",
                            backgroundColor: "rgba(255, 255, 255, 0.82)",
                            backgroundImage:
                                "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%233a3a3c' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'><path d='M6 9l6 6 6-6'/></svg>\")",
                            backgroundRepeat: "no-repeat",
                            backgroundPosition: "right 12px center",
                            backdropFilter: "blur(20px) saturate(180%)",
                            WebkitBackdropFilter: "blur(20px) saturate(180%)",
                            boxShadow: "0 10px 30px -12px rgba(0, 0, 0, 0.45)",
                            color: "#1c1c1e",
                            fontSize: "14px",
                            fontWeight: 600,
                            fontFamily:
                                "-apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Segoe UI', system-ui, sans-serif",
                            cursor: "pointer",
                            outline: "none",
                        }}>
                        <option value="default">Default</option>
                        <option value="openstreetmap">Streets</option>
                        <option value="openstreetmap3d">3D</option>
                    </select>
                </div>
            </div>

            {ticket && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm print:static print:bg-transparent print:p-0 print:backdrop-blur-none">
                    <div className="flex max-h-[92vh] w-full max-w-sm flex-col gap-3 print:max-h-none print:max-w-none">
                        <div className="print-area overflow-y-auto rounded-2xl bg-white shadow-2xl print:overflow-visible print:rounded-none print:shadow-none">
                            <div className="relative border-b border-dashed border-neutral-300 px-6 pb-5 pt-7 text-center">
                                <div className="mx-auto mb-2 flex size-11 items-center justify-center rounded-xl bg-orange-100">
                                    <Image src={carIcon} alt="Parking" width={22} height={22} />
                                </div>
                                <p className="text-[10px] font-bold uppercase tracking-[0.35em] text-neutral-400">Parking Receipt</p>
                                <p className="mt-1 text-lg font-bold text-neutral-900">{ticket.parkingName}</p>
                                <p className="mt-0.5 text-[11px] leading-relaxed text-neutral-500">{ticket.address}</p>
                            </div>

                            <div className="space-y-1 px-6 py-5 font-mono text-[12px] text-neutral-700">
                                <div className="flex items-baseline justify-between gap-3">
                                    <span className="text-neutral-400">Ticket</span>
                                    <span className="font-semibold text-neutral-900">{ticket.id}</span>
                                </div>
                                <div className="flex items-baseline justify-between gap-3">
                                    <span className="text-neutral-400">Issued</span>
                                    <span className="text-right text-neutral-900">{formatDateTime(ticket.issuedAt)}</span>
                                </div>

                                <div className="my-3 border-t border-dashed border-neutral-300" />

                                <div className="flex items-baseline justify-between gap-3">
                                    <span className="text-neutral-400">Spot</span>
                                    <span className="rounded-md bg-orange-100 px-2 py-0.5 font-sans text-sm font-bold text-orange-700">{ticket.spot}</span>
                                </div>
                                <div className="flex items-baseline justify-between gap-3">
                                    <span className="text-neutral-400">Car</span>
                                    <span className="font-semibold text-neutral-900">{ticket.plate}</span>
                                </div>
                                <div className="flex items-baseline justify-between gap-3">
                                    <span className="text-neutral-400">Start</span>
                                    <span className="text-right text-neutral-900">{formatDateTime(ticket.start)}</span>
                                </div>
                                <div className="flex items-baseline justify-between gap-3">
                                    <span className="text-neutral-400">End</span>
                                    <span className="text-right text-neutral-900">{formatDateTime(ticket.end)}</span>
                                </div>
                                <div className="flex items-baseline justify-between gap-3">
                                    <span className="text-neutral-400">Duration</span>
                                    <span className="text-neutral-900">{ticketHours > 0 ? ticketHours.toFixed(1) + " h" : "—"}</span>
                                </div>

                                <div className="my-3 border-t border-dashed border-neutral-300" />

                                <div className="flex items-baseline justify-between gap-3">
                                    <span className="text-neutral-400">Rate</span>
                                    <span className="text-neutral-900">{ticket.rate} DH/h</span>
                                </div>
                                <div className="flex items-baseline justify-between gap-3 pt-1">
                                    <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-500">Total</span>
                                    <span className="text-base font-bold text-neutral-900">{ticket.total} DH</span>
                                </div>

                                <div className="mt-4 flex flex-col items-center gap-1.5 rounded-xl border border-dashed border-neutral-300 bg-neutral-50 px-4 py-4">
                                    <QRCodeSVG value={ticketQr} size={140} level="M" marginSize={2} bgColor="#ffffff" fgColor="#111111" />
                                    <p className="font-sans text-[10px] font-semibold uppercase tracking-widest text-neutral-400">Scan to verify</p>
                                </div>

                                <div className="mt-4 text-center font-sans text-[10px] leading-relaxed text-neutral-400">
                                    <p className="font-semibold uppercase tracking-widest text-neutral-500">Status: Reserved</p>
                                    <p className="mt-1">Thank you for parking with us.</p>
                                </div>
                            </div>
                        </div>

                        <div className="flex gap-2 print:hidden">
                            <button
                                type="button"
                                onClick={() => window.print()}
                                className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-neutral-900 text-sm font-semibold text-white transition hover:bg-neutral-800 active:scale-[0.99]"
                            >
                                <Printer className="size-4" />
                                Print ticket
                            </button>
                            <button
                                type="button"
                                onClick={() => setTicket(null)}
                                className="inline-flex h-11 items-center justify-center rounded-xl border border-white/40 bg-white/90 px-5 text-sm font-semibold text-neutral-800 transition hover:bg-white active:scale-[0.99]"
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}