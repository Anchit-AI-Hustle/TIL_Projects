export type MetricId = "steps" | "calories" | "distance" | "minutes" | "sleep" | "water";
export type MetricValues = Partial<Record<MetricId, number>>;
export type ActivityHistory = Record<string, MetricValues>;

export type ImportResult = {
  days: ActivityHistory;
  sourceLabel: string;
  dayCount: number;
  recordCount: number;
};

const MAX: Record<MetricId, number> = {
  steps: 200000,
  calories: 10000,
  distance: 300,
  minutes: 1440,
  sleep: 24,
  water: 15000
};

function toDateKey(raw: string): string | null {
  const m = raw.trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  const parsed = new Date(raw);
  if (!Number.isFinite(parsed.getTime())) return null;
  return [
    parsed.getFullYear(),
    String(parsed.getMonth() + 1).padStart(2, "0"),
    String(parsed.getDate()).padStart(2, "0")
  ].join("-");
}

function addValue(days: ActivityHistory, day: string, id: MetricId, amount: number) {
  if (!Number.isFinite(amount) || amount < 0) return;
  const row = days[day] ?? {};
  const next = Math.min(MAX[id], (row[id] ?? 0) + amount);
  row[id] = id === "distance" || id === "sleep" ? Math.round(next * 100) / 100 : Math.round(next);
  days[day] = row;
}

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const rad = Math.PI / 180;
  const dLat = (lat2 - lat1) * rad;
  const dLon = (lon2 - lon1) * rad;
  const q =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(Math.min(1, Math.max(0, q))));
}

function parseAppleHealthXml(text: string): ImportResult {
  const days: ActivityHistory = {};
  let recordCount = 0;
  const recordRe = /<Record\b([^>]+?)\/?>/g;
  let match: RegExpExecArray | null;
  while ((match = recordRe.exec(text)) !== null) {
    const attrs = match[1];
    const type = attrs.match(/\btype="([^"]+)"/)?.[1];
    const startRaw = attrs.match(/\bstartDate="([^"]+)"/)?.[1];
    if (!type || !startRaw) continue;
    const day = toDateKey(startRaw);
    if (!day) continue;
    const valRaw = attrs.match(/\bvalue="([^"]+)"/)?.[1];
    const unit = (attrs.match(/\bunit="([^"]+)"/)?.[1] ?? "").toLowerCase();

    if (type === "HKQuantityTypeIdentifierStepCount") {
      const v = Number(valRaw);
      if (Number.isFinite(v) && v > 0) {
        addValue(days, day, "steps", v);
        recordCount++;
      }
    } else if (type === "HKQuantityTypeIdentifierActiveEnergyBurned") {
      const v = Number(valRaw);
      if (Number.isFinite(v) && v > 0) {
        addValue(days, day, "calories", unit === "kj" ? v / 4.184 : v);
        recordCount++;
      }
    } else if (type === "HKQuantityTypeIdentifierDistanceWalkingRunning") {
      const v = Number(valRaw);
      if (Number.isFinite(v) && v > 0) {
        const km = unit === "mi" ? v * 1.60934 : unit === "m" ? v / 1000 : v;
        addValue(days, day, "distance", km);
        recordCount++;
      }
    } else if (type === "HKQuantityTypeIdentifierAppleExerciseTime") {
      const v = Number(valRaw);
      if (Number.isFinite(v) && v > 0) {
        addValue(days, day, "minutes", v);
        recordCount++;
      }
    } else if (type === "HKQuantityTypeIdentifierDietaryWater") {
      const v = Number(valRaw);
      if (Number.isFinite(v) && v > 0) {
        const ml = unit === "l" ? v * 1000 : unit.includes("oz") ? v * 29.5735 : v;
        addValue(days, day, "water", ml);
        recordCount++;
      }
    } else if (type === "HKCategoryTypeIdentifierSleepAnalysis") {
      const endRaw = attrs.match(/\bendDate="([^"]+)"/)?.[1];
      if (endRaw && (!valRaw || /Asleep|InBed/i.test(valRaw))) {
        const ms = new Date(endRaw).getTime() - new Date(startRaw).getTime();
        if (Number.isFinite(ms) && ms > 0 && ms < 24 * 3600000) {
          addValue(days, day, "sleep", ms / 3600000);
          recordCount++;
        }
      }
    }
  }
  return {
    days,
    sourceLabel: "Apple Health XML",
    dayCount: Object.keys(days).length,
    recordCount
  };
}

function parseGpx(text: string): ImportResult {
  const days: ActivityHistory = {};
  const pts: { lat: number; lon: number; time: number | null }[] = [];
  const trkRe = /<trkpt\b[^>]*\blat="([^"]+)"[^>]*\blon="([^"]+)"[^>]*>([\s\S]*?)<\/trkpt>/g;
  let m: RegExpExecArray | null;
  while ((m = trkRe.exec(text)) !== null) {
    const lat = Number(m[1]);
    const lon = Number(m[2]);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;
    const tStr = m[3].match(/<time>([^<]+)<\/time>/)?.[1];
    const t = tStr ? Date.parse(tStr) : NaN;
    pts.push({ lat, lon, time: Number.isFinite(t) ? t : null });
  }
  if (pts.length < 2) {
    return { days, sourceLabel: "GPX Workout", dayCount: 0, recordCount: 0 };
  }
  let km = 0;
  for (let i = 1; i < pts.length; i++) {
    km += haversineKm(pts[i - 1].lat, pts[i - 1].lon, pts[i].lat, pts[i].lon);
  }
  const firstTime = pts.find((p) => p.time !== null)?.time ?? Date.now();
  const lastTime = [...pts].reverse().find((p) => p.time !== null)?.time ?? firstTime;
  const mins = Math.max(1, Math.round((lastTime - firstTime) / 60000));
  const day = toDateKey(new Date(firstTime).toISOString()) ?? toDateKey(new Date().toISOString())!;
  addValue(days, day, "distance", km);
  if (lastTime > firstTime) addValue(days, day, "minutes", mins);
  addValue(days, day, "calories", Math.round(km * 60));
  return {
    days,
    sourceLabel: "Strava / Garmin GPX",
    dayCount: 1,
    recordCount: pts.length
  };
}

function parseCsv(text: string): ImportResult {
  const days: ActivityHistory = {};
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (lines.length < 2) return { days, sourceLabel: "CSV Export", dayCount: 0, recordCount: 0 };
  const headers = lines[0].split(",").map((h) => h.replace(/^"|"$/g, "").trim().toLowerCase());
  const findCol = (patterns: RegExp[]) => headers.findIndex((h) => patterns.some((p) => p.test(h)));

  const dateCol = findCol([/date/, /day/, /time/, /start/]);
  const stepsCol = findCol([/step/]);
  const calCol = findCol([/calor/, /kcal/, /energy/]);
  const distCol = findCol([/dist/, /km/]);
  const minCol = findCol([/active.*min/, /move.*min/, /duration/, /exercise/, /minutes/]);
  const sleepCol = findCol([/sleep/]);
  const waterCol = findCol([/water/, /hydrat/]);

  let recordCount = 0;
  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split(",").map((c) => c.replace(/^"|"$/g, "").trim());
    const day = dateCol >= 0 ? toDateKey(cols[dateCol] ?? "") : toDateKey(new Date().toISOString());
    if (!day) continue;
    const num = (idx: number) => (idx >= 0 ? Number((cols[idx] ?? "").replace(/[^\d.-]/g, "")) : NaN);

    const steps = num(stepsCol);
    if (Number.isFinite(steps) && steps > 0) { addValue(days, day, "steps", steps); recordCount++; }
    const cal = num(calCol);
    if (Number.isFinite(cal) && cal > 0) { addValue(days, day, "calories", cal); recordCount++; }
    const dist = num(distCol);
    if (Number.isFinite(dist) && dist > 0) {
      addValue(days, day, "distance", dist > 250 ? dist / 1000 : dist);
      recordCount++;
    }
    const mins = num(minCol);
    if (Number.isFinite(mins) && mins > 0) { addValue(days, day, "minutes", mins); recordCount++; }
    const sleep = num(sleepCol);
    if (Number.isFinite(sleep) && sleep > 0) {
      addValue(days, day, "sleep", sleep > 24 ? sleep / 60 : sleep);
      recordCount++;
    }
    const water = num(waterCol);
    if (Number.isFinite(water) && water > 0) {
      addValue(days, day, "water", water < 20 ? water * 1000 : water);
      recordCount++;
    }
  }
  return {
    days,
    sourceLabel: "Google Fit / Fitbit / CSV",
    dayCount: Object.keys(days).length,
    recordCount
  };
}

function parseJson(text: string): ImportResult {
  const days: ActivityHistory = {};
  let recordCount = 0;
  const parsed = JSON.parse(text);
  const rows: Record<string, unknown>[] = Array.isArray(parsed)
    ? parsed
    : Array.isArray(parsed?.data?.metrics)
      ? parsed.data.metrics
      : Array.isArray(parsed?.records)
        ? parsed.records
        : [parsed];

  for (const row of rows) {
    if (!row || typeof row !== "object") continue;
    // Handle Apple Health Auto Export JSON format: { name: "step_count", data: [{ date, qty }] }
    if (typeof row.name === "string" && Array.isArray(row.data)) {
      const name = row.name.toLowerCase();
      const id: MetricId | null = name.includes("step")
        ? "steps"
        : name.includes("active_energy") || name.includes("calor")
          ? "calories"
          : name.includes("distance")
            ? "distance"
            : name.includes("exercise") || name.includes("minute")
              ? "minutes"
              : name.includes("sleep")
                ? "sleep"
                : name.includes("water")
                  ? "water"
                  : null;
      if (!id) continue;
      for (const item of row.data as Record<string, unknown>[]) {
        const day = toDateKey(String(item.date ?? item.startDate ?? ""));
        const val = Number(item.qty ?? item.value ?? item.asleep ?? NaN);
        if (day && Number.isFinite(val) && val > 0) {
          addValue(days, day, id, val);
          recordCount++;
        }
      }
      continue;
    }

    const day = toDateKey(String(row.date ?? row.day ?? row.startDate ?? new Date().toISOString()));
    if (!day) continue;
    const mapping: [MetricId, string[]][] = [
      ["steps", ["steps", "stepCount", "step_count"]],
      ["calories", ["calories", "activeCalories", "active_energy", "kcal"]],
      ["distance", ["distance", "distanceKm", "distance_km"]],
      ["minutes", ["minutes", "activeMinutes", "activityMinutes", "exerciseMinutes"]],
      ["sleep", ["sleep", "sleepHours", "sleep_hours"]],
      ["water", ["water", "waterMl", "water_ml"]]
    ];
    for (const [id, keys] of mapping) {
      for (const k of keys) {
        const val = Number(row[k]);
        if (Number.isFinite(val) && val > 0) {
          addValue(days, day, id, val);
          recordCount++;
          break;
        }
      }
    }
  }
  return {
    days,
    sourceLabel: "Health JSON Export",
    dayCount: Object.keys(days).length,
    recordCount
  };
}

export function parseHealthExport(filename: string, content: string): ImportResult {
  const lower = filename.toLowerCase();
  const trimmed = content.trim();
  if (lower.endsWith(".gpx") || trimmed.includes("<gpx")) return parseGpx(trimmed);
  if (lower.endsWith(".xml") || trimmed.includes("<HealthData") || trimmed.includes("<Record")) {
    return parseAppleHealthXml(trimmed);
  }
  if (lower.endsWith(".json") || trimmed.startsWith("{") || trimmed.startsWith("[")) {
    return parseJson(trimmed);
  }
  return parseCsv(trimmed);
}
