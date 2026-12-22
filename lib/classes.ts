import { CircleCheck, Compass, Gauge, Magnet, MoveDiagonal, Orbit, type LucideIcon } from "lucide-react";

export const LABELS = ["no-fault", "fault_acce", "fault_baro", "fault_GPS", "fault_gyro", "fault_mag"] as const;
export type Label = (typeof LABELS)[number];

export const CLASS_INFO: Record<Label, { name: string; short: string; sensor: string; icon: LucideIcon }> = {
  "no-fault": { name: "Normal", short: "OK", sensor: "No fault", icon: CircleCheck },
  fault_acce: { name: "Accelerometer", short: "ACC", sensor: "Accelerometer fault", icon: MoveDiagonal },
  fault_baro: { name: "Barometer", short: "BAR", sensor: "Barometer fault", icon: Gauge },
  fault_GPS: { name: "GPS", short: "GPS", sensor: "GPS fault", icon: Compass },
  fault_gyro: { name: "Gyroscope", short: "GYR", sensor: "Gyroscope fault", icon: Orbit },
  fault_mag: { name: "Magnetometer", short: "MAG", sensor: "Magnetometer fault", icon: Magnet },
};

export const pct = (v: number, d = 1) => `${(v * 100).toFixed(d)}%`;
export const num = (v: number, d = 3) => v.toFixed(d);
