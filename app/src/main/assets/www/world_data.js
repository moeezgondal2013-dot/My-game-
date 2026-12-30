/* Authentic Lahore to Islamabad (M-2 Motorway) route geometry, elevation & landmarks */
window.M2WorldData = (function () {
  // World spans z = 0 (Lahore Thokar/Babu Sabu) north to z = -18000 (Islamabad Zero Point)
  // Real distance = 375 km (displayed in km markers & odometer)
  const WORLD_LENGTH = 18000;
  const REAL_KM = 375;
  const KM_TO_WORLD = WORLD_LENGTH / REAL_KM; // 48 world meters per real km
  const ROAD_HALF_WIDTH = 13.5; // Divided 6-lane carriageway: median ±1.2m + 3 lanes each side (~11m each)
  const CARRIAGEWAY_WIDTH = 11.2;
  const NORTH_CENTER_X = 6.9; // Right side of median traveling North (-Z)
  const SOUTH_CENTER_X = -6.9; // Left side of median traveling South (+Z)

  function kmToZ(km) { return -km * KM_TO_WORLD; }
  function zToKm(z) { return Math.max(0, Math.min(REAL_KM, -z / KM_TO_WORLD)); }

  const INTERCHANGES = [
    { km: 0, name: 'LAHORE • BABU SABU', ur: 'لاہور • بابو صابو', sub: 'THOKAR NIAZ BAIG • M-2 START', type: 'start', lat: 31.4697, lng: 74.2728, elevM: 217 },
    { km: 32, name: 'SHEIKHUPURA', ur: 'شیخوپورہ', sub: 'INTERCHANGE • HIRAN MINAR RD', type: 'exit', lat: 31.7131, lng: 73.9783, elevM: 214 },
    { km: 68, name: 'SUKHEKI', ur: 'سکھیکی سروس ایریا', sub: 'SERVICE AREA #1 • FUEL & MOSQUE', type: 'service', side: 1, lat: 31.8694, lng: 73.4956, elevM: 205 },
    { km: 84, name: 'KHANQAH DOGRAN', ur: 'خانقاہ ڈوگراں', sub: 'INTERCHANGE EXIT', type: 'exit', lat: 31.8321, lng: 73.6214, elevM: 201 },
    { km: 110, name: 'PINDI BHATTIAN', ur: 'پنڈی بھٹیاں', sub: 'M-4 FAISALABAD JUNCTION', type: 'exit', lat: 31.8984, lng: 73.2712, elevM: 194 },
    { km: 140, name: 'SIAL', ur: 'سیال سروس ایریا', sub: 'SERVICE AREA #2 • FUEL & REPAIR', type: 'service', side: 1, lat: 32.0258, lng: 73.0631, elevM: 192 },
    { km: 155, name: 'KOT MOMIN', ur: 'کوٹ مومن', sub: 'INTERCHANGE • CITRUS VALLEY', type: 'exit', lat: 32.1892, lng: 73.0258, elevM: 190 },
    { km: 185, name: 'SALAM', ur: 'سالم', sub: 'INTERCHANGE • SARGODHA LINK', type: 'exit', lat: 32.3376, lng: 72.9718, elevM: 196 },
    { km: 218, name: 'BHERA', ur: 'بھیرہ سروس ایریا', sub: 'SERVICE AREA #3 • MAIN PLAZA', type: 'service', side: 1, lat: 32.4822, lng: 72.9056, elevM: 208 },
    { km: 226, name: 'JHELUM RIVER', ur: 'دریائے جہلم', sub: 'M-2 RIVER BRIDGE', type: 'bridge', lat: 32.5180, lng: 72.8812, elevM: 216 },
    { km: 252, name: 'LILLA', ur: 'للہ', sub: 'SALT RANGE APPROACH', type: 'exit', lat: 32.5597, lng: 72.7745, elevM: 245 },
    { km: 270, name: 'KALLAR KAHAR', ur: 'کلر کہار', sub: 'SALT RANGE PASS • MAX 80 KM/H', type: 'exit', lat: 32.7803, lng: 72.7076, elevM: 540 },
    { km: 278, name: 'KALLAR KAHAR', ur: 'کلر کہار سروس ایریا', sub: 'SERVICE AREA #4 • MOUNTAIN LAKE', type: 'service', side: 1, lat: 32.7908, lng: 72.7235, elevM: 612 },
    { km: 308, name: 'BALKASAR', ur: 'بلکسر', sub: 'INTERCHANGE • CHAKWAL RD', type: 'exit', lat: 32.9275, lng: 72.6624, elevM: 518 },
    { km: 334, name: 'CHAKRI', ur: 'چکری سروس ایریا', sub: 'SERVICE AREA #5 • POTOHAR', type: 'service', side: 1, lat: 33.2498, lng: 72.7871, elevM: 452 },
    { km: 356, name: 'THALIAN', ur: 'ٹھلیاں', sub: 'ISLAMABAD INT. AIRPORT', type: 'exit', lat: 33.5621, lng: 72.8516, elevM: 498 },
    { km: 375, name: 'ISLAMABAD', ur: 'اسلام آباد زیرو پوائنٹ', sub: 'ZERO POINT • FAISAL MOSQUE VIEW', type: 'end', lat: 33.6938, lng: 73.0652, elevM: 540 },
  ];

  function getInterpolatedGeo(z) {
    const km = zToKm(z);
    let a = INTERCHANGES[0], b = INTERCHANGES[INTERCHANGES.length - 1];
    for (let i = 0; i < INTERCHANGES.length - 1; i++) {
      if (km >= INTERCHANGES[i].km && km <= INTERCHANGES[i + 1].km) {
        a = INTERCHANGES[i]; b = INTERCHANGES[i + 1]; break;
      }
    }
    const span = Math.max(0.001, b.km - a.km);
    const t = Math.max(0, Math.min(1, (km - a.km) / span));
    const nearest = t < 0.5 ? a : b;
    return {
      km,
      lat: a.lat + (b.lat - a.lat) * t,
      lng: a.lng + (b.lng - a.lng) * t,
      elevM: Math.round(a.elevM + (b.elevM - a.elevM) * t),
      nearest,
    };
  }

  const SERVICE_AREAS = INTERCHANGES.filter(i => i.type === 'service').map((i, idx) => ({
    id: idx + 1,
    name: i.name + ' Service Area',
    ur: i.ur,
    km: i.km,
    z: kmToZ(i.km),
    // Wide plaza sits just east (+X) of the Northbound carriageway with open slip-roads
    plazaCenterX: 38,
    plazaHalfW: 22,
    plazaHalfL: 78,
    fuelBayX: 34,
    fuelBayZ: kmToZ(i.km),
    repairBayX: 46,
    repairBayZ: kmToZ(i.km) - 24,
  }));

  const TOLL_PLAZAS = [
    { name: 'Lahore M-Tag Toll Plaza', ur: 'ایم ٹیگ ٹول پلازہ لاہور', km: 2.5, z: kmToZ(2.5), fee: 350 },
    { name: 'Islamabad M-Tag Toll Plaza', ur: 'ایم ٹیگ ٹول پلازہ اسلام آباد', km: 372.5, z: kmToZ(372.5), fee: 350 },
  ];

  const SPEED_CAMERAS = [
    { km: 24, limit: 120 },
    { km: 62, limit: 120 },
    { km: 102, limit: 120 },
    { km: 165, limit: 120 },
    { km: 205, limit: 120 },
    { km: 262, limit: 120 },
    { km: 284, limit: 80 }, // Salt Range enforcement!
    { km: 296, limit: 80 },
    { km: 325, limit: 120 },
    { km: 352, limit: 120 },
  ].map(c => ({ ...c, z: kmToZ(c.km), triggeredAt: -99999 }));

  const JHELUM_BRIDGE = {
    startZ: kmToZ(222.5),
    endZ: kmToZ(229.5),
  };

  function smoothstep(a, b, x) {
    const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  }

  // Winding road curvature: subtle sweeping curves in plains, dramatic S-curves in Salt Range
  function getRoadCenterX(z) {
    const km = -z / KM_TO_WORLD;
    let x = Math.sin(km * 0.032) * 18 + Math.sin(km * 0.011) * 26;
    // Salt Range mountain switchbacks between km 260 and 308
    const saltW = smoothstep(254, 268, km) * (1 - smoothstep(304, 316, km));
    if (saltW > 0.001) {
      x += Math.sin((km - 260) * 0.24) * 68 * saltW + Math.cos((km - 260) * 0.13) * 28 * saltW;
    }
    return x;
  }

  // Realistic elevation: flat Punjab plains → slight Jhelum bridge arch → steep Salt Range climb → Potohar plateau
  function getRoadElevation(z) {
    const km = -z / KM_TO_WORLD;
    let y = 0;
    // Jhelum River bridge deck arch
    if (km > 221 && km < 231) {
      y += Math.sin(((km - 221) / 10) * Math.PI) * 5.2;
    }
    // Steep Salt Range climb (km 255 -> 285 peak ~ 64m high -> plateau ~ 32m at Islamabad)
    const up = smoothstep(255, 282, km);
    const down = smoothstep(285, 312, km);
    y += up * 64 - down * 30;
    // Gentle Salt Range undulations
    const saltWave = smoothstep(258, 268, km) * (1 - smoothstep(302, 315, km));
    y += Math.sin((km - 258) * 0.35) * 6.5 * saltWave;
    // Potohar rolling plateau hills near Chakri & Islamabad
    const potohar = smoothstep(310, 325, km);
    y += (Math.sin(km * 0.11) * 4.5 + Math.cos(km * 0.07) * 3.0) * potohar;
    return y;
  }

  function getRoadSlope(z) {
    const dz = 6;
    return (getRoadElevation(z - dz) - getRoadElevation(z + dz)) / (dz * 2);
  }

  function getRoadTangentAngle(z) {
    const dz = 8;
    const dx = getRoadCenterX(z - dz) - getRoadCenterX(z + dz);
    return Math.atan2(dx, dz * 2);
  }

  function getRegion(z) {
    const km = -z / KM_TO_WORLD;
    if (km < 222) return 'punjab';
    if (km < 232) return 'river';
    if (km < 310) return 'salt';
    return 'potohar';
  }

  function getSpeedLimit(z) {
    const km = -z / KM_TO_WORLD;
    return (km >= 265 && km <= 306) ? 80 : 120;
  }

  function isInsideServiceArea(x, z) {
    for (const s of SERVICE_AREAS) {
      const roadX = getRoadCenterX(z);
      if (Math.abs(z - s.z) < s.plazaHalfL + 22 && x > roadX + 12 && x < roadX + s.plazaCenterX + s.plazaHalfW + 10) {
        return s;
      }
    }
    return null;
  }

  function getTerrainHeight(x, z) {
    const roadX = getRoadCenterX(z);
    const roadY = getRoadElevation(z);
    const dist = Math.abs(x - roadX);
    const region = getRegion(z);
    // Keep highway and service plazas flat
    if (dist < ROAD_HALF_WIDTH + 6) return roadY - 0.18;
    const sa = isInsideServiceArea(x, z);
    if (sa) return getRoadElevation(sa.z) - 0.08;
    // Smooth shoulder blend out into open-world terrain (no invisible walls!)
    const blend = smoothstep(ROAD_HALF_WIDTH + 6, ROAD_HALF_WIDTH + 38, dist);
    let relief = 0;
    if (region === 'punjab') {
      relief = Math.sin(x * 0.015 + z * 0.008) * 2.2 + Math.cos(x * 0.007 - z * 0.01) * 1.6;
    } else if (region === 'salt') {
      // Dramatic limestone cliffs rising on both sides, with valley overlook near Kallar Kahar lake
      const ridge = Math.min(82, (dist - 18) * 0.48);
      relief = ridge * (0.65 + 0.35 * Math.sin(z * 0.02 + x * 0.012)) + Math.cos(z * 0.05) * 6;
      const km = -z / KM_TO_WORLD;
      // Carve scenic Kallar Kahar valley lake on the west side
      if (km > 274 && km < 284 && x < roadX - 24) {
        relief = Math.min(relief, -8);
      }
    } else if (region === 'river') {
      relief = -5.5;
    } else {
      relief = Math.sin(x * 0.02 + z * 0.015) * 6.5 + Math.cos(x * 0.009) * 5;
    }
    return roadY + relief * blend;
  }

  function getNextLandmark(z, headingNorth = true) {
    const km = zToKm(z);
    if (headingNorth) {
      return INTERCHANGES.find(i => i.km > km + 0.4) || INTERCHANGES[INTERCHANGES.length - 1];
    }
    const rev = [...INTERCHANGES].reverse();
    return rev.find(i => i.km < km - 0.4) || INTERCHANGES[0];
  }

  return {
    WORLD_LENGTH, REAL_KM, KM_TO_WORLD, ROAD_HALF_WIDTH, CARRIAGEWAY_WIDTH,
    NORTH_CENTER_X, SOUTH_CENTER_X,
    INTERCHANGES, SERVICE_AREAS, TOLL_PLAZAS, SPEED_CAMERAS, JHELUM_BRIDGE,
    kmToZ, zToKm, getRoadCenterX, getRoadElevation, getRoadSlope,
    getRoadTangentAngle, getRegion, getSpeedLimit, getTerrainHeight,
    isInsideServiceArea, getNextLandmark, getInterpolatedGeo,
  };
})();
