/* Procedural PBR Canvas Texture generators for M-2 Motorway */
window.M2Textures = (function () {
  const cache = {};

  function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    return c;
  }

  function makeSharedTex(c) {
    const tex = new THREE.CanvasTexture(c);
    tex._shared = true;
    return tex;
  }

  // Deterministic pseudo-random for crisp repeatable aggregate grain
  function rand(seed) {
    let s = seed % 2147483647;
    if (s <= 0) s += 2147483646;
    return () => (s = (s * 16807) % 2147483647) / 2147483647;
  }

  // High-detail 3-lane carriageway asphalt (repeated per carriageway side)
  function getAsphaltTexture(wet = false) {
    const key = wet ? 'asphalt_wet' : 'asphalt_dry';
    if (cache[key]) return cache[key];
    const c = makeCanvas(512, 512);
    const ctx = c.getContext('2d');
    const r = rand(4219);

    ctx.fillStyle = wet ? '#252a30' : '#383d42';
    ctx.fillRect(0, 0, 512, 512);

    // Aggregate stone grain
    for (let i = 0; i < 16000; i++) {
      const x = r() * 512;
      const y = r() * 512;
      const v = Math.floor((wet ? 26 : 44) + r() * (wet ? 34 : 40));
      const sz = r() < 0.8 ? 1.5 : 2.5;
      ctx.fillStyle = `rgb(${v},${v + 2},${v + 4})`;
      ctx.fillRect(x, y, sz, sz);
    }

    // Tire wear tracks across 3 lanes
    const laneCenters = [110, 256, 402];
    for (const lx of laneCenters) {
      for (const off of [-26, 26]) {
        const g = ctx.createLinearGradient(lx + off - 18, 0, lx + off + 18, 0);
        g.addColorStop(0, 'rgba(15,17,20,0)');
        g.addColorStop(0.5, wet ? 'rgba(10,13,18,0.42)' : 'rgba(20,22,25,0.28)');
        g.addColorStop(1, 'rgba(15,17,20,0)');
        ctx.fillStyle = g;
        ctx.fillRect(lx + off - 18, 0, 36, 512);
      }
    }

    // Subtle dark skid marks
    ctx.strokeStyle = 'rgba(15,15,17,0.22)';
    ctx.lineWidth = 4;
    for (let i = 0; i < 5; i++) {
      const x = 60 + r() * 380;
      const y0 = r() * 400;
      ctx.beginPath();
      ctx.moveTo(x, y0);
      ctx.lineTo(x + (r() - 0.5) * 10, y0 + 50 + r() * 80);
      ctx.stroke();
    }

    // Inner yellow shoulder line (left edge = median side on Northbound)
    ctx.fillStyle = '#eab308';
    ctx.fillRect(22, 0, 12, 512);
    // Subtle shoulder rumble strip notches
    ctx.fillStyle = 'rgba(0,0,0,0.24)';
    for (let y = 0; y < 512; y += 22) ctx.fillRect(8, y, 10, 9);

    // Outer white shoulder line
    ctx.fillStyle = '#f1f5f9';
    ctx.fillRect(478, 0, 12, 512);

    // Two white dashed lane dividers (3 lanes total)
    ctx.fillStyle = '#e8edf2';
    for (const dx of [183, 329]) {
      ctx.fillRect(dx - 4, 24, 8, 175);
      ctx.fillRect(dx - 4, 280, 8, 175);
    }

    // Reflective cat's-eye studs on dividers
    for (const dx of [183, 329]) {
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(dx - 5, 224, 10, 12);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(dx - 3, 226, 6, 8);
    }

    const tex = makeSharedTex(c);
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(1, 2);
    cache[key] = tex;
    return tex;
  }

  function getServiceAsphaltTexture() {
    if (cache.svc) return cache.svc;
    const c = makeCanvas(256, 256);
    const ctx = c.getContext('2d');
    const r = rand(991);
    ctx.fillStyle = '#333840';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 4000; i++) {
      const v = 38 + Math.floor(r() * 34);
      ctx.fillStyle = `rgb(${v},${v + 2},${v + 4})`;
      ctx.fillRect(r() * 256, r() * 256, 2, 2);
    }
    ctx.strokeStyle = 'rgba(250,204,21,0.55)';
    ctx.lineWidth = 4;
    ctx.strokeRect(18, 18, 220, 220);
    const tex = makeSharedTex(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    cache.svc = tex;
    return tex;
  }

  function getTerrainTexture(mode) {
    if (cache['terr_' + mode]) return cache['terr_' + mode];
    const c = makeCanvas(256, 256);
    const ctx = c.getContext('2d');
    const r = rand(mode === 'punjab' ? 123 : mode === 'salt' ? 456 : 789);
    if (mode === 'punjab') {
      ctx.fillStyle = '#557d3b';
      ctx.fillRect(0, 0, 256, 256);
      // Farmland patchwork fields (mustard yellow & wheat greens)
      const cols = ['#628f3e', '#4c7233', '#7ea140', '#968f3c', '#5b823c'];
      for (let i = 0; i < 8; i++) {
        ctx.fillStyle = cols[i % cols.length];
        ctx.fillRect(Math.floor(r() * 4) * 64, Math.floor(r() * 4) * 64, 64, 64);
      }
      for (let i = 0; i < 3500; i++) {
        ctx.fillStyle = r() < 0.5 ? 'rgba(255,245,190,0.08)' : 'rgba(20,40,15,0.12)';
        ctx.fillRect(r() * 256, r() * 256, 3, 2);
      }
    } else if (mode === 'salt') {
      ctx.fillStyle = '#9c7858';
      ctx.fillRect(0, 0, 256, 256);
      // Red/terracotta limestone strata
      for (let y = 0; y < 256; y += 10) {
        const s = 120 + Math.floor(r() * 45);
        ctx.fillStyle = `rgb(${s + 22},${s - 12},${s - 38})`;
        ctx.fillRect(0, y, 256, 8 + r() * 6);
      }
      for (let i = 0; i < 2500; i++) {
        ctx.fillStyle = r() < 0.5 ? 'rgba(255,235,210,0.12)' : 'rgba(60,35,20,0.14)';
        ctx.fillRect(r() * 256, r() * 256, 3, 3);
      }
    } else {
      ctx.fillStyle = '#5c7c48';
      ctx.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 3000; i++) {
        ctx.fillStyle = r() < 0.5 ? 'rgba(130,150,95,0.14)' : 'rgba(30,45,25,0.14)';
        ctx.fillRect(r() * 256, r() * 256, 4, 3);
      }
    }
    const tex = makeSharedTex(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(1, 1);
    cache['terr_' + mode] = tex;
    return tex;
  }

  // Green NHA Motorway bilingual overhead sign (English & Urdu)
  function createSignTexture(titleEn, titleUr, subText, accentColor = '#0c5c38') {
    const key = `sign_${titleEn}_${subText}_${accentColor}`;
    if (cache[key]) return cache[key];
    const c = makeCanvas(512, 160);
    const ctx = c.getContext('2d');
    ctx.fillStyle = accentColor;
    ctx.fillRect(0, 0, 512, 160);
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, 496, 144);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(16, 16, 10, 128);

    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.font = 'bold 34px sans-serif';
    ctx.fillText(titleEn, 260, 62);
    if (titleUr) {
      ctx.fillStyle = '#fef08a';
      ctx.font = 'bold 28px sans-serif';
      ctx.fillText(titleUr, 260, 102);
    }
    ctx.fillStyle = '#dcfce7';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText(subText, 260, 136);
    const tex = makeSharedTex(c);
    cache[key] = tex;
    return tex;
  }

  function getTruckArtTexture() {
    if (cache.truckArt) return cache.truckArt;
    const c = makeCanvas(256, 128);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#0f3d2e';
    ctx.fillRect(0, 0, 256, 128);
    // Bright Pakistani truck art bands
    const bands = ['#ec4899', '#facc15', '#10b981', '#ef4444', '#38bdf8'];
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = bands[i];
      ctx.fillRect(0, i * 24 + 4, 256, 10);
    }
    // Decorative arches & diamonds
    for (let x = 18; x < 248; x += 38) {
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(x, 64, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#b91c1c';
      ctx.beginPath();
      ctx.arc(x, 64, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x - 3, 61, 6, 6);
    }
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('پاکستان • M-2 EXPRESS', 128, 120);
    const tex = makeSharedTex(c);
    cache.truckArt = tex;
    return tex;
  }

  function getBusTexture(isFaisal) {
    const key = isFaisal ? 'bus_faisal' : 'bus_daewoo';
    if (cache[key]) return cache[key];
    const c = makeCanvas(256, 128);
    const ctx = c.getContext('2d');
    ctx.fillStyle = isFaisal ? '#f8fafc' : '#e2e8f0';
    ctx.fillRect(0, 0, 256, 128);
    ctx.fillStyle = isFaisal ? '#047857' : '#1d4ed8';
    ctx.fillRect(0, 74, 256, 40);
    ctx.fillStyle = isFaisal ? '#facc15' : '#38bdf8';
    ctx.fillRect(0, 66, 256, 9);
    // Dark panoramic windows
    ctx.fillStyle = '#0f172a';
    for (let x = 14; x < 238; x += 34) ctx.fillRect(x, 20, 28, 38);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText(isFaisal ? 'FAISAL MOVERS' : 'DAEWOO EXPRESS', 20, 100);
    const tex = makeSharedTex(c);
    cache[key] = tex;
    return tex;
  }

  function getCanopyTexture() {
    if (cache.canopy) return cache.canopy;
    const c = makeCanvas(512, 128);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#0a5c36';
    ctx.fillRect(0, 0, 512, 128);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(0, 88, 512, 22);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 42px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('M-2 FUEL • PETROL • HI-OCTANE', 256, 62);
    const tex = makeSharedTex(c);
    cache.canopy = tex;
    return tex;
  }

  function getWaterTexture() {
    if (cache.water) return cache.water;
    const c = makeCanvas(256, 256);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#1d6f8a';
    ctx.fillRect(0, 0, 256, 256);
    const r = rand(331);
    for (let i = 0; i < 60; i++) {
      ctx.fillStyle = `rgba(180,235,250,${0.08 + r() * 0.14})`;
      ctx.fillRect(r() * 256, r() * 256, 24 + r() * 48, 3);
    }
    const tex = makeSharedTex(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(4, 2);
    cache.water = tex;
    return tex;
  }

  function getNfcMeterTexture(speed, rpm, gear, fuel) {
    if (!cache._nfcCanvas) {
      cache._nfcCanvas = makeCanvas(128, 64);
      cache._nfcTex = new THREE.CanvasTexture(cache._nfcCanvas);
      cache._nfcTex._shared = true;
      cache._nfcTex._dynamic = true;
    }
    const c = cache._nfcCanvas;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#041418';
    ctx.fillRect(0, 0, 128, 64);
    ctx.strokeStyle = '#10b981';
    ctx.lineWidth = 3;
    ctx.strokeRect(2, 2, 124, 60);
    ctx.fillStyle = '#22d3ee';
    ctx.font = 'bold 28px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(String(Math.round(speed)).padStart(3, '0'), 56, 36);
    ctx.fillStyle = '#facc15';
    ctx.font = 'bold 14px monospace';
    ctx.fillText('G' + (gear || 'N'), 108, 30);
    ctx.fillStyle = '#34d399';
    ctx.fillRect(10, 48, Math.max(4, Math.min(108, (rpm / 10000) * 108)), 6);
    cache._nfcTex.needsUpdate = true;
    return cache._nfcTex;
  }

  function getBrandFromId(id) {
    if (!id) return 'HONDA';
    if (['cg125', 'cg125se', 'cb150f', 'cg150', 'civic'].includes(id)) return 'HONDA';
    if (['corolla', 'yaris', 'fortuner', 'hilux', 'landcruiser'].includes(id)) return 'TOYOTA';
    if (['gd110s', 'gs150', 'alto', 'wagonr', 'swift'].includes(id)) return 'SUZUKI';
    if (id === 'ybr125g') return 'YAMAHA';
    if (id === 'gtr') return 'NISSAN';
    if (id === 'huracan') return 'LAMBORGHINI';
    return 'MG';
  }

  function getBrandLogoTexture(brand) {
    const key = 'logo_' + brand;
    if (cache[key]) return cache[key];
    const c = makeCanvas(128, 128);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#11151b';
    ctx.fillRect(0, 0, 128, 128);

    // Metallic brushed badge ring
    const grad = ctx.createLinearGradient(0, 0, 128, 128);
    grad.addColorStop(0, '#f8fafc');
    grad.addColorStop(0.5, '#94a3b8');
    grad.addColorStop(1, '#e2e8f0');

    ctx.strokeStyle = grad;
    ctx.fillStyle = grad;
    ctx.lineWidth = 6;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    if (brand === 'TOYOTA') {
      ctx.beginPath(); ctx.ellipse(64, 64, 48, 32, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(64, 64, 15, 30, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(64, 52, 34, 13, 0, 0, Math.PI * 2); ctx.stroke();
    } else if (brand === 'HONDA') {
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(22, 26, 84, 76, 16) : ctx.strokeRect(22, 26, 84, 76);
      ctx.stroke();
      ctx.font = 'bold 62px sans-serif';
      ctx.fillText('H', 64, 67);
    } else if (brand === 'SUZUKI') {
      ctx.fillStyle = '#dc2626';
      ctx.font = '900 italic 82px sans-serif';
      ctx.fillText('S', 64, 68);
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 3;
      ctx.strokeText('S', 64, 68);
    } else if (brand === 'NISSAN') {
      ctx.beginPath(); ctx.arc(64, 64, 40, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#11151b';
      ctx.fillRect(14, 48, 100, 32);
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 4;
      ctx.strokeRect(14, 48, 100, 32);
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 19px sans-serif';
      ctx.fillText('GT-R', 64, 65);
    } else if (brand === 'LAMBORGHINI') {
      ctx.fillStyle = '#09090b';
      ctx.beginPath();
      ctx.moveTo(64, 16); ctx.lineTo(106, 36); ctx.lineTo(96, 88); ctx.lineTo(64, 114); ctx.lineTo(32, 88); ctx.lineTo(22, 36); ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 6;
      ctx.stroke();
      ctx.fillStyle = '#facc15';
      ctx.font = 'bold 40px serif';
      ctx.fillText('L', 64, 68);
    } else if (brand === 'YAMAHA') {
      ctx.strokeStyle = '#ef4444';
      ctx.beginPath(); ctx.arc(64, 64, 44, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 20px sans-serif';
      ctx.fillText('YBR', 64, 66);
    } else {
      ctx.beginPath(); ctx.arc(64, 64, 44, 0, Math.PI * 2); ctx.stroke();
      ctx.font = 'bold 34px sans-serif';
      ctx.fillText('MG', 64, 66);
    }

    const tex = makeSharedTex(c);
    cache[key] = tex;
    return tex;
  }

  function getDashClusterTexture(speed, rpm, gear, fuelRatio, brand, isSport) {
    if (!cache._dashCanvas) {
      cache._dashCanvas = makeCanvas(512, 160);
      cache._dashTex = new THREE.CanvasTexture(cache._dashCanvas);
      cache._dashTex._shared = true;
      cache._dashTex._dynamic = true;
    }
    const c = cache._dashCanvas;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#05080d';
    ctx.fillRect(0, 0, 512, 160);
    ctx.strokeStyle = isSport ? '#ef4444' : '#10b981';
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, 504, 152);

    const drawDial = (cx, cy, r, frac, maxLabel, unit, accent) => {
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 10;
      ctx.beginPath(); ctx.arc(cx, cy, r, Math.PI * 0.75, Math.PI * 2.25); ctx.stroke();
      ctx.strokeStyle = accent;
      ctx.lineWidth = 10;
      ctx.beginPath(); ctx.arc(cx, cy, r, Math.PI * 0.75, Math.PI * (0.75 + 1.5 * Math.max(0, Math.min(1, frac)))); ctx.stroke();
      // Needle
      const ang = Math.PI * (0.75 + 1.5 * Math.max(0, Math.min(1, frac)));
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(ang) * (r - 6), cy + Math.sin(ang) * (r - 6));
      ctx.stroke();
      ctx.fillStyle = '#e2e8f0';
      ctx.font = 'bold 20px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(maxLabel, cx, cy + 28);
      ctx.fillStyle = '#94a3b8';
      ctx.font = 'bold 11px sans-serif';
      ctx.fillText(unit, cx, cy + 44);
    };

    const spdMax = isSport ? 340 : 220;
    drawDial(108, 90, 56, speed / spdMax, String(Math.round(speed)), 'KM/H', isSport ? '#facc15' : '#22d3ee');
    drawDial(404, 90, 56, rpm / 9000, String((rpm / 1000).toFixed(1)), 'x1000 RPM', '#ef4444');

    // Center digital MID display
    ctx.fillStyle = '#0a1420';
    ctx.fillRect(190, 22, 132, 116);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    ctx.strokeRect(190, 22, 132, 116);
    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(brand, 256, 40);
    ctx.fillStyle = '#facc15';
    ctx.font = '900 40px monospace';
    ctx.fillText(String(gear || 'N'), 256, 84);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = 'bold 11px monospace';
    ctx.fillText(`FUEL ${Math.round((fuelRatio || 1) * 100)}%`, 256, 108);
    // Fuel bar
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(208, 116, 96, 8);
    ctx.fillStyle = fuelRatio < 0.2 ? '#ef4444' : '#10b981';
    ctx.fillRect(208, 116, Math.max(4, 96 * Math.max(0, Math.min(1, fuelRatio || 1))), 8);

    cache._dashTex.needsUpdate = true;
    return cache._dashTex;
  }

  function getInfotainmentTexture(brand) {
    const key = 'info_' + brand;
    if (cache[key]) return cache[key];
    const c = makeCanvas(256, 160);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#071418';
    ctx.fillRect(0, 0, 256, 160);
    ctx.fillStyle = '#0d6e43';
    ctx.fillRect(0, 0, 256, 30);
    ctx.fillStyle = '#fef08a';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText(`${brand} • M-2 NAV`, 12, 20);
    // Mini highway route graphic
    ctx.fillStyle = '#0f2922';
    ctx.fillRect(10, 38, 150, 96);
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(30, 122);
    ctx.bezierCurveTo(60, 90, 95, 78, 140, 48);
    ctx.stroke();
    ctx.fillStyle = '#facc15';
    ctx.beginPath(); ctx.arc(85, 86, 6, 0, Math.PI * 2); ctx.fill();
    // Side media / AC cards
    ctx.fillStyle = '#112228';
    ctx.fillRect(168, 38, 78, 44);
    ctx.fillRect(168, 90, 78, 44);
    ctx.fillStyle = '#34d399';
    ctx.font = 'bold 12px monospace';
    ctx.fillText('A/C 22°C', 176, 64);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillText('M-2 FM', 176, 116);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '10px sans-serif';
    ctx.fillText('LHR ▸ BHERA ▸ ISB', 14, 150);
    const tex = makeSharedTex(c);
    cache[key] = tex;
    return tex;
  }

  return {
    getAsphaltTexture,
    getServiceAsphaltTexture,
    getTerrainTexture,
    createSignTexture,
    getTruckArtTexture,
    getBusTexture,
    getCanopyTexture,
    getWaterTexture,
    getNfcMeterTexture,
    getBrandFromId,
    getBrandLogoTexture,
    getDashClusterTexture,
    getInfotainmentTexture,
  };
})();
