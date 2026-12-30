/* MG Car & Bike Driving — Main 3D Simulation, Physics, Cameras, Damage, Garage & Android Bridge */
(function () {
  const WD = window.M2WorldData;
  const VH = window.M2Vehicles;
  const AU = window.M2Audio;
  const CH = window.M2Characters;
  const WB = window.M2WorldBuilder;

  const STORAGE_KEY = 'mg_m2_save_v1';

  const DEFAULT_SAVE = {
    pkr: 25000,
    selectedVehicle: 'cg125',
    modsByVehicle: {
      cg125: { paint: '#b91c1c', rimStyle: 'gold_alloy', tailBracket: 'short', nfcMeter: true, exhaust: 'whistler', spoiler: 'none', tint: 'medium', engineStage: 0 },
    },
    crew: JSON.parse(JSON.stringify(CH.DEFAULT_CREW)),
    settings: {
      quality: 'medium',
      fpsCap: 60,
      timeOfDay: 'afternoon',
      weather: 'clear',
      volMaster: 85,
      volEngine: 80,
      volSfx: 85,
      volAmbient: 60,
    },
    fuelRatio: 1.0,
    lastKm: 0,
    packDownloaded: false,
    firstLoadDone: false,
  };

  function loadSave() {
    try {
      const raw = (window.AndroidBridge && window.AndroidBridge.loadState)
        ? window.AndroidBridge.loadState()
        : localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        const mergedCrew = Object.assign({}, JSON.parse(JSON.stringify(CH.DEFAULT_CREW)), parsed.crew || {});
        mergedCrew.driver = Object.assign({}, CH.DEFAULT_CREW.driver, (parsed.crew && parsed.crew.driver) || {});
        mergedCrew.seats = Object.assign({}, CH.DEFAULT_CREW.seats, (parsed.crew && parsed.crew.seats) || {});
        return Object.assign({}, DEFAULT_SAVE, parsed, {
          crew: mergedCrew,
          settings: Object.assign({}, DEFAULT_SAVE.settings, parsed.settings || {}),
          modsByVehicle: parsed.modsByVehicle || DEFAULT_SAVE.modsByVehicle,
        });
      }
    } catch (_) {}
    return JSON.parse(JSON.stringify(DEFAULT_SAVE));
  }

  let save = loadSave();
  function persistSave() {
    try {
      const s = JSON.stringify(save);
      if (window.AndroidBridge && window.AndroidBridge.saveState) window.AndroidBridge.saveState(s);
      localStorage.setItem(STORAGE_KEY, s);
    } catch (_) {}
  }

  function vibrate(ms) {
    try { if (window.AndroidBridge && window.AndroidBridge.vibrate) window.AndroidBridge.vibrate(ms); } catch (_) {}
  }

  function getVehicleMods(id) {
    if (!save.modsByVehicle[id]) {
      const spec = VH.getSpec(id);
      save.modsByVehicle[id] = Object.assign({}, VH.DEFAULT_MODS, { paint: spec.color });
    }
    return save.modsByVehicle[id];
  }

  // === THREE.JS / WEBGL SCENE SETUP ===
  const canvas = document.getElementById('game-canvas');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: save.settings.quality !== 'low' });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setPixelRatio(save.settings.quality === 'high' ? Math.min(window.devicePixelRatio || 1, 1.35) : save.settings.quality === 'medium' ? 1.0 : 0.8);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x7fb4e6);
  scene.fog = new THREE.FogExp2(0x9ec5e8, 0.0018);

  const camera = new THREE.PerspectiveCamera(62, window.innerWidth / Math.max(1, window.innerHeight), 0.15, 720);

  const hemiLight = new THREE.HemisphereLight(0xbbe0ff, 0x4b5c3e, 0.85);
  scene.add(hemiLight);
  const sunLight = new THREE.DirectionalLight(0xfff6e0, 1.25);
  sunLight.position.set(60, 110, 45);
  scene.add(sunLight);

  // World builder is initialized asynchronously during the staged loading screen
  let world = null;

  // Garage showroom platform (positioned nicely when in Home/Garage mode)
  const garageGroup = new THREE.Group();
  const plinth = new THREE.Mesh(
    new THREE.CylinderGeometry(4.4, 4.8, 0.35, 24),
    new THREE.MeshStandardMaterial({ color: 0x0f241c, roughness: 0.25, metalness: 0.6 })
  );
  plinth.position.y = -0.18;
  garageGroup.add(plinth);
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(4.35, 0.07, 8, 32),
    new THREE.MeshBasicMaterial({ color: 0x10b981 })
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.02;
  garageGroup.add(ring);
  const garageLight = new THREE.PointLight(0xffffff, 1.4, 18);
  garageLight.position.set(3, 5, 4);
  garageGroup.add(garageLight);
  garageGroup.position.set(0, 200, 0);
  scene.add(garageGroup);

  // Particle systems: collision sparks & rain streaks
  const SPARK_COUNT = 36;
  const sparkPos = new Float32Array(SPARK_COUNT * 3);
  const sparkVel = [];
  for (let i = 0; i < SPARK_COUNT; i++) sparkVel.push({ x: 0, y: -10, z: 0, life: 0 });
  const sparkGeo = new THREE.BufferGeometry();
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3));
  const sparkPts = new THREE.Points(sparkGeo, new THREE.PointsMaterial({ color: 0xfef08a, size: 0.35, transparent: true, opacity: 0.95 }));
  scene.add(sparkPts);

  const RAIN_COUNT = 220;
  const rainPos = new Float32Array(RAIN_COUNT * 3);
  for (let i = 0; i < RAIN_COUNT; i++) {
    rainPos[i * 3] = (Math.random() - 0.5) * 44;
    rainPos[i * 3 + 1] = Math.random() * 22;
    rainPos[i * 3 + 2] = (Math.random() - 0.5) * 44;
  }
  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
  const rainPts = new THREE.Points(rainGeo, new THREE.PointsMaterial({ color: 0xcbe9ff, size: 0.16, transparent: true, opacity: 0.6 }));
  rainPts.visible = false;
  scene.add(rainPts);

  // Player vehicle state
  let mode = 'home'; // 'home' | 'garage' | 'drive'
  let playerRig = null;
  let playerSpec = VH.getSpec(save.selectedVehicle);
  let playerMods = getVehicleMods(save.selectedVehicle);

  const P = {
    x: WD.getRoadCenterX(0) + WD.NORTH_CENTER_X,
    y: 0,
    z: -10,
    yaw: 0,          // 0 = facing North (-Z), Math.PI = facing South (+Z)
    speed: 0,        // m/s
    prevSpeed: 0,
    rpm: 1100,
    gear: 1,
    wheelieAngle: 0,
    leanAngle: 0,
    suspY: 0,
    suspVelY: 0,
    roll: 0,
    rollVel: 0,
    pitch: 0,
    pitchVel: 0,
    baseChassisY: 0,
    fuelL: playerSpec.tankL,
    health: 100,     // 0..100
    steerPull: 0,    // damage-induced steering alignment pull!
    damagedPanels: 0,
    hazards: false,
    camMode: 0,      // 0 3rd Person, 1 1st Person, 2 Helmet, 3 Orbit
    orbitYaw: 0.55,
    orbitPitch: 0.22,
    tiltEnabled: false,
    tiltInput: 0,
    garageRot: 0.6,
    lastHitAt: 0,
    lastKmPaid: 0,
    fuelGrade: 'petrol',
    activeStation: null,
  };

  const input = { left: false, right: false, gas: false, brake: false, wheelie: false };

  function syncDriverHeadVisibility() {
    const hideDriver = (mode === 'drive' && (P.camMode === 1 || P.camMode === 2));
    if (playerRig && playerRig.crewRigs && playerRig.crewRigs.length) {
      playerRig.crewRigs[0].root.visible = !hideDriver;
    } else if (playerRig && playerRig.driverHeadRef) {
      playerRig.driverHeadRef.visible = !hideDriver;
    }
  }

  function resetSuspensionState() {
    P.suspY = 0; P.suspVelY = 0;
    P.roll = 0; P.rollVel = 0;
    P.pitch = 0; P.pitchVel = 0;
    P.prevSpeed = P.speed;
  }

  function spawnPlayerMesh() {
    if (playerRig) {
      scene.remove(playerRig.root);
      garageGroup.remove(playerRig.root);
      renderer.disposeObject(playerRig.root);
    }
    playerSpec = VH.getSpec(save.selectedVehicle);
    playerMods = getVehicleMods(save.selectedVehicle);
    playerRig = VH.buildVehicle(save.selectedVehicle, playerMods, save.crew);
    P.baseChassisY = playerSpec.category === 'bike' ? -0.36 : 0;
    resetSuspensionState();
    playerRig.chassis.position.y = P.baseChassisY;
    if (mode === 'drive') {
      scene.add(playerRig.root);
    } else {
      garageGroup.add(playerRig.root);
      playerRig.root.position.set(0, 0, 0);
      playerRig.root.rotation.set(0, P.garageRot, 0);
    }
    syncDriverHeadVisibility();
    P.fuelL = Math.max(0.5, playerSpec.tankL * save.fuelRatio);
    document.getElementById('ctrl-wheelie').classList.toggle('hidden', playerSpec.category !== 'bike');
    document.getElementById('home-vehicle-name').textContent = playerSpec.name;
    const modDesc = playerSpec.category === 'bike'
      ? `${playerMods.exhaust.toUpperCase()} • ${playerMods.nfcMeter ? 'NFC' : 'Analog'}`
      : `Stage ${playerMods.engineStage} • ${playerMods.spoiler === 'none' ? 'Clean' : playerMods.spoiler.toUpperCase()}`;
    document.getElementById('home-vehicle-meta').textContent = `${modDesc} • ${WD.REAL_KM} km M-2`;
    applyEnvironment();
  }

  function applyEnvironment() {
    const tod = save.settings.timeOfDay;
    const w = save.settings.weather;
    // Forza Horizon 5 style vibrant festival lighting & Mediterranean / Punjab atmosphere
    let bg = 0x60a5fa, fogC = 0x93c5fd, fogD = 0.0012, sunCol = 0xfff3db, sunInt = 1.45, hemiSky = 0xbae6fd, hemiGrd = 0x3f6212, hemiInt = 0.95, sunPos = [65, 115, 50];
    let nightLights = 0.0;

    if (tod === 'morning') {
      bg = 0xf0c29e; fogC = 0xe8bfa2; fogD = 0.0020; sunCol = 0xffcf99; sunInt = 1.25; hemiSky = 0xffdfb8; hemiGrd = 0x5c5040; sunPos = [110, 36, -60]; nightLights = 0.25;
    } else if (tod === 'dusk') {
      bg = 0x4c1d95; fogC = 0x701a75; fogD = 0.0022; sunCol = 0xf97316; sunInt = 1.15; hemiSky = 0xa855f7; hemiGrd = 0x1e1b4b; sunPos = [-100, 24, -30]; nightLights = 0.85;
    } else if (tod === 'night') {
      bg = 0x070d18; fogC = 0x0b1322; fogD = 0.0030; sunCol = 0x64748b; sunInt = 0.38; hemiSky = 0x1e293b; hemiGrd = 0x090e16; hemiInt = 0.60; sunPos = [20, 75, 40]; nightLights = 1.0;
    }
    if (w === 'fog') {
      bg = tod === 'night' ? 0x1e293b : 0xcbd5e1;
      fogC = bg;
      fogD = 0.0155; // Dense Punjab winter fog!
      sunInt *= 0.65;
    } else if (w === 'rain') {
      fogD = Math.max(fogD, 0.0046);
      sunInt *= 0.72;
    }

    scene.background.setHex(bg);
    scene.fog.color.setHex(fogC);
    scene.fog.density = fogD;
    sunLight.color.setHex(sunCol);
    sunLight.intensity = sunInt;
    sunLight.position.set(sunPos[0], sunPos[1], sunPos[2]);
    hemiLight.color.setHex(hemiSky);
    hemiLight.groundColor.setHex(hemiGrd);
    hemiLight.intensity = hemiInt;
    renderer.toneMappingExposure = 1.12;

    if (world) {
      world.setWet(w === 'rain');
      world.setNightLights(nightLights);
    }
    rainPts.visible = (w === 'rain' && mode === 'drive');

    if (playerRig && playerRig.headLight) {
      const dmgFactor = Math.max(0.2, P.health / 100);
      playerRig.headLight.intensity = (nightLights > 0.3 || w === 'fog' || w === 'rain') ? 2.2 * dmgFactor : 0;
    }

    const q = save.settings.quality;
    camera.far = q === 'low' ? 320 : q === 'medium' ? 540 : 800;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(q === 'high' ? Math.min(window.devicePixelRatio || 1, 1.35) : q === 'medium' ? 1.0 : 0.8);
    resize();
  }

  function resize() {
    const w = window.innerWidth, h = Math.max(1, window.innerHeight);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, true);
  }
  window.addEventListener('resize', resize);

  // Toast notifications
  let toastTimer = null;
  function showToast(msg, warn = false) {
    const el = document.getElementById('toast-banner');
    el.textContent = msg;
    el.classList.toggle('warn', !!warn);
    el.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add('hidden'), 2600);
  }

  function triggerFlash() {
    const fl = document.getElementById('flash-overlay');
    fl.style.opacity = '0.9';
    setTimeout(() => fl.style.opacity = '0', 120);
  }

  function spawnSparks(wx, wy, wz) {
    for (let i = 0; i < SPARK_COUNT; i++) {
      sparkPos[i * 3] = wx;
      sparkPos[i * 3 + 1] = wy;
      sparkPos[i * 3 + 2] = wz;
      sparkVel[i] = {
        x: (Math.random() - 0.5) * 9,
        y: 2 + Math.random() * 6,
        z: (Math.random() - 0.5) * 9,
        life: 0.35 + Math.random() * 0.35,
      };
    }
    sparkGeo.attributes.position.needsUpdate = true;
  }

  function applyDamage(amount, hitX, hitY, hitZ) {
    const now = performance.now();
    if (now - P.lastHitAt < 280) return;
    P.lastHitAt = now;
    P.health = Math.max(10, P.health - amount);
    // Heavy impacts deform/tilt panels, dim headlights, and introduce steering pull!
    if (amount > 10) {
      P.steerPull = (Math.random() < 0.5 ? -1 : 1) * Math.min(0.32, (100 - P.health) * 0.004);
      if (playerRig && playerRig.bodyPanels.length) {
        const panel = playerRig.bodyPanels[Math.floor(Math.random() * playerRig.bodyPanels.length)];
        panel.rotation.z += (Math.random() - 0.5) * 0.07;
        panel.scale.z *= 0.985;
      }
      showToast('⚠ Heavy Impact! Steering alignment affected', true);
    }
    if (playerRig && playerRig.headlightMats) {
      const f = Math.max(0.25, P.health / 100);
      playerRig.headlightMats.forEach(m => m.emissiveIntensity = 1.5 * f);
    }
    // Real suspension impact jolt!
    P.suspVelY -= Math.min(0.85, amount * 0.045);
    P.pitchVel -= Math.min(0.65, amount * 0.032);
    spawnSparks(hitX, hitY, hitZ);
    AU.playCrash(Math.min(1, amount / 25));
    vibrate(Math.min(120, Math.round(amount * 5)));
  }

  function repairVehicle() {
    P.health = 100;
    P.steerPull = 0;
    spawnPlayerMesh();
    showToast('✅ Vehicle repaired & alignment restored!');
  }

  // === SCREEN NAVIGATION ===
  function showScreen(target) {
    mode = target;
    document.getElementById('home-screen').classList.toggle('hidden', target !== 'home');
    document.getElementById('garage-screen').classList.toggle('hidden', target !== 'garage');
    document.getElementById('drive-hud').classList.toggle('hidden', target !== 'drive');
    document.getElementById('home-wallet').textContent = `PKR ${Math.round(save.pkr).toLocaleString()}`;

    if (target === 'drive') {
      if (playerRig.root.parent === garageGroup) garageGroup.remove(playerRig.root);
      scene.add(playerRig.root);
      AU.init();
      rainPts.visible = save.settings.weather === 'rain';
      if (P.z === -10) {
        P.x = WD.getRoadCenterX(-10) + WD.NORTH_CENTER_X;
      }
      if (world) world.updateChunks(P.z);
    } else {
      if (playerRig.root.parent === scene) scene.remove(playerRig.root);
      garageGroup.add(playerRig.root);
      playerRig.root.position.set(0, 0, 0);
      resetSuspensionState();
      playerRig.chassis.position.y = P.baseChassisY;
      playerRig.chassis.rotation.set(0, 0, 0);
      playerRig.leanPivot.rotation.set(0, 0, 0);
      playerRig.wheeliePivot.rotation.set(0, 0, 0);
      rainPts.visible = false;
      AU.updateEngine(1000, 0, 0, false, playerSpec, playerMods, false, false);
    }
    syncDriverHeadVisibility();
  }

  // Back button handler invoked by Android MainActivity
  window.handleAndroidBack = function () {
    const modals = ['settings-modal', 'map-modal', 'station-modal'];
    for (const id of modals) {
      const el = document.getElementById(id);
      if (!el.classList.contains('hidden')) { el.classList.add('hidden'); return true; }
    }
    if (mode === 'garage' || mode === 'drive') {
      showScreen('home');
      return true;
    }
    return false;
  };

  window.onDeviceTilt = function (val) {
    if (P.tiltEnabled) P.tiltInput = Math.max(-1, Math.min(1, val));
  };

  // === GARAGE & WORKSHOP UI ===
  let activeCat = 'all';
  function renderGarage() {
    const spec = VH.getSpec(save.selectedVehicle);
    const mods = getVehicleMods(save.selectedVehicle);
    document.getElementById('g-veh-name').textContent = spec.name;
    document.getElementById('g-veh-desc').textContent = spec.desc;
    const boost = 1 + (mods.engineStage || 0) * 0.12;
    const topSpd = Math.round(spec.maxSpeed * (1 + (mods.engineStage || 0) * 0.06));
    document.getElementById('st-spd').style.width = `${Math.min(100, (topSpd / 350) * 100)}%`;
    document.getElementById('st-spd-v').textContent = `${topSpd}`;
    document.getElementById('st-acc').style.width = `${Math.min(100, ((spec.accel * boost) / 34) * 100)}%`;
    document.getElementById('st-acc-v').textContent = Math.round(spec.accel * boost * 3.1);
    document.getElementById('st-trq').style.width = `${Math.min(100, (spec.torque / 2.3) * 100)}%`;
    document.getElementById('st-trq-v').textContent = Math.round(spec.torque * 45);
    document.getElementById('st-tank').style.width = `${Math.min(100, (spec.tankL / 95) * 100)}%`;
    document.getElementById('st-tank-v').textContent = `${spec.tankL}L`;

    const list = document.getElementById('vehicle-list');
    list.innerHTML = '';
    VH.CATALOG.filter(v => activeCat === 'all' || v.category === activeCat).forEach(v => {
      const div = document.createElement('div');
      div.className = 'veh-item' + (v.id === save.selectedVehicle ? ' selected' : '');
      div.innerHTML = `<div><div class="veh-name">${v.name}</div><div class="veh-desc">${v.maxSpeed} km/h • ${v.tankL}L • ${v.desc}</div></div><span class="veh-badge">${v.category.toUpperCase()}</span>`;
      div.onclick = () => {
        save.selectedVehicle = v.id;
        persistSave();
        spawnPlayerMesh();
        renderGarage();
        renderMods();
        renderCrew();
        vibrate(15);
      };
      list.appendChild(div);
    });
  }

  function renderMods() {
    const spec = VH.getSpec(save.selectedVehicle);
    const mods = getVehicleMods(save.selectedVehicle);
    const pane = document.getElementById('garage-mods-pane');
    pane.innerHTML = '';

    // Paint swatches
    const pg = document.createElement('div');
    pg.className = 'mod-group';
    pg.innerHTML = `<div class="mod-label">Body Paint / Wrap</div>`;
    const swRow = document.createElement('div');
    swRow.className = 'mod-options';
    VH.PAINT_SWATCHES.forEach(sw => {
      const b = document.createElement('div');
      b.className = 'swatch' + ((mods.paint || spec.color).toLowerCase() === sw.hex.toLowerCase() ? ' active' : '');
      b.style.background = sw.hex;
      b.title = sw.name;
      b.onclick = () => { mods.paint = sw.hex; persistSave(); spawnPlayerMesh(); renderMods(); };
      swRow.appendChild(b);
    });
    pg.appendChild(swRow);
    pane.appendChild(pg);

    const addOptionGroup = (label, key, opts) => {
      const grp = document.createElement('div');
      grp.className = 'mod-group';
      grp.innerHTML = `<div class="mod-label">${label}</div>`;
      const row = document.createElement('div');
      row.className = 'mod-options';
      opts.forEach(([val, txt]) => {
        const ch = document.createElement('button');
        ch.className = 'chip' + (mods[key] === val ? ' active' : '');
        ch.textContent = txt;
        ch.onclick = () => {
          mods[key] = val;
          persistSave();
          spawnPlayerMesh();
          renderGarage();
          renderMods();
          if (key === 'exhaust') AU.revPreview(spec, mods);
        };
        row.appendChild(ch);
      });
      grp.appendChild(row);
      pane.appendChild(grp);
    };

    if (spec.category === 'bike') {
      addOptionGroup('Exhaust / Silencer (Sound & Look)', 'exhaust', [
        ['stock', 'Stock'], ['whistler', 'Whistler Exhaust'], ['straight', 'Straight-Pipe']
      ]);
      addOptionGroup('Alloy Rims', 'rimStyle', [
        ['spoke', 'Chrome Spoke'], ['black_alloy', 'Black Multi-Spoke'], ['gold_alloy', 'Gold Alloy']
      ]);
      addOptionGroup('Tail Light Bracket', 'tailBracket', [
        ['stock', 'Stock'], ['short', 'Short Sporty'], ['lifted', 'Lifted Chrome']
      ]);
      addOptionGroup('Speedometer Cluster', 'nfcMeter', [
        [false, 'Analog Pod'], [true, 'NFC Digital Meter']
      ]);
    } else {
      addOptionGroup('Rear Spoiler / Wing', 'spoiler', [
        ['none', 'None'], ['lip', 'Lip Spoiler'], ['gt', 'GT Racing Wing']
      ]);
      addOptionGroup('Alloy Rims', 'rimStyle', [
        ['spoke', 'Stock Silver'], ['black_alloy', 'Black Multi-Spoke'], ['gold_alloy', 'Gold Forged']
      ]);
      addOptionGroup('Window Tint', 'tint', [
        ['clear', 'Clear'], ['medium', 'Smoke'], ['limo', 'Limo Black']
      ]);
      addOptionGroup('Engine Tune Stage', 'engineStage', [
        [0, 'Stock'], [1, 'Stage 1 (+12%)'], [2, 'Stage 2 (+24%)']
      ]);
    }
  }

  function syncCrewSettingChips() {
    document.querySelectorAll('#set-passengers .chip').forEach(c => {
      c.classList.toggle('active', c.dataset.val === save.crew.passengerMode);
    });
    document.querySelectorAll('#set-women-girls .chip').forEach(c => {
      c.classList.toggle('active', c.dataset.val === String(!!save.crew.includeWomenGirls));
    });
  }

  function applyCrewChange(msg) {
    if (!save.crew.includeWomenGirls && save.crew.driver.group === 'woman') {
      save.crew.driver.group = 'man';
    }
    save.crew.seats = CH.ensureDistinctSeats(save.crew);
    persistSave();
    spawnPlayerMesh();
    syncCrewSettingChips();
    renderCrew();
    if (msg) showToast(msg);
  }

  function renderCrew() {
    const pane = document.getElementById('garage-crew-pane');
    if (!pane) return;
    pane.innerHTML = '';
    const crew = save.crew;
    const isBike = VH.getSpec(save.selectedVehicle).category === 'bike';

    const addGroup = (title, opts, current, onPick) => {
      const grp = document.createElement('div');
      grp.className = 'mod-group';
      grp.innerHTML = `<div class="mod-label">${title}</div>`;
      const row = document.createElement('div');
      row.className = 'mod-options';
      opts.forEach(([val, txt]) => {
        const ch = document.createElement('button');
        ch.className = 'chip' + (current === val ? ' active' : '');
        ch.textContent = txt;
        ch.onclick = () => onPick(val);
        row.appendChild(ch);
      });
      grp.appendChild(row);
      pane.appendChild(grp);
    };

    // Optional NPC Passengers Mode (Default OFF — only player driver sits by default!)
    addGroup('NPC Passengers (Optional)', [
      ['off', 'Off (Driver Only)'],
      ['front', isBike ? 'Pillion' : 'Left Front'],
      ['all', isBike ? 'Pillion' : 'All Seats'],
    ], crew.passengerMode, (val) => {
      crew.passengerMode = val;
      applyCrewChange(val === 'off' ? 'Solo drive (Driver only)' : 'NPC passengers enabled');
    });

    // Optional Pakistani Women & Girls Toggle
    addGroup('Pakistani Women & Girls (Optional)', [
      [false, 'Off'],
      [true, 'Include Women & Girls'],
    ], !!crew.includeWomenGirls, (val) => {
      crew.includeWomenGirls = val;
      applyCrewChange(val ? 'Women & Girls added to crew pool' : 'Men & Boys crew pool only');
    });

    // Driver Character & Outfit
    const dGroups = [['man', 'Man'], ['boy', 'Boy']];
    if (crew.includeWomenGirls) dGroups.push(['woman', 'Woman']);
    addGroup('Player Driver', dGroups, crew.driver.group, (val) => {
      crew.driver.group = val;
      applyCrewChange();
    });

    if (crew.driver.group !== 'woman') {
      addGroup('Driver Outfit', [
        ['shalwar_kameez', 'Shalwar Kameez'],
        ['pant_shirt', 'Pant & Shirt'],
        ['jacket', 'Jacket'],
      ], crew.driver.outfit, (val) => {
        crew.driver.outfit = val;
        applyCrewChange();
      });

      addGroup('Driver Cap / Headwear', [
        ['cap', 'Cap'],
        ['topi', 'Topi'],
        ['helmet', 'Helmet'],
        ['none', 'None'],
      ], crew.driver.hat, (val) => {
        crew.driver.hat = val;
        applyCrewChange();
      });

      addGroup('Driver Extras', [
        ['beard_on', crew.driver.beard ? 'Beard: On' : 'Beard: Off'],
        ['glasses_on', crew.driver.glasses ? 'Shades: On' : 'Shades: Off'],
      ], null, (val) => {
        if (val === 'beard_on') crew.driver.beard = !crew.driver.beard;
        if (val === 'glasses_on') crew.driver.glasses = !crew.driver.glasses;
        applyCrewChange();
      });
    }

    // Driver Outfit Color Swatches
    const cg = document.createElement('div');
    cg.className = 'mod-group';
    cg.innerHTML = `<div class="mod-label">Driver Outfit Color</div>`;
    const swRow = document.createElement('div');
    swRow.className = 'mod-options';
    CH.OUTFIT_COLORS.forEach(sw => {
      const b = document.createElement('div');
      b.className = 'swatch' + ((crew.driver.topColor || '').toLowerCase() === sw.hex.toLowerCase() ? ' active' : '');
      b.style.background = sw.hex;
      b.title = sw.name;
      b.onclick = () => { crew.driver.topColor = sw.hex; applyCrewChange(); };
      swRow.appendChild(b);
    });
    cg.appendChild(swRow);
    pane.appendChild(cg);

    // Seat Assignments (when optional NPC passengers are enabled)
    if (crew.passengerMode !== 'off') {
      const seatBox = document.createElement('div');
      seatBox.className = 'mod-group';
      seatBox.innerHTML = `<div class="mod-label">Distinct Seat Passengers</div>`;
      const seatDefs = isBike
        ? [['pillion', 'Rear Pillion']]
        : (crew.passengerMode === 'front'
          ? [['leftFront', 'Left Front Seat']]
          : [['leftFront', 'Left Front'], ['rearLeft', 'Back Left'], ['rearRight', 'Back Right']]);

      const pool = CH.getAllowedPool(!!crew.includeWomenGirls);
      seatDefs.forEach(([key, label]) => {
        const preset = CH.getPreset(crew.seats[key]);
        const row = document.createElement('div');
        row.className = 'veh-item';
        row.style.marginBottom = '5px';
        row.innerHTML = `<div><div class="veh-name">${label}</div><div class="veh-desc">${preset.label}</div></div><span class="veh-badge">NEXT ▸</span>`;
        row.onclick = () => {
          const otherUsed = new Set(Object.entries(crew.seats).filter(([k]) => k !== key).map(([, v]) => v));
          const curIdx = pool.findIndex(p => p.id === crew.seats[key]);
          for (let step = 1; step <= pool.length; step++) {
            const cand = pool[(curIdx + step) % pool.length];
            if (!otherUsed.has(cand.id)) {
              crew.seats[key] = cand.id;
              break;
            }
          }
          applyCrewChange();
        };
        seatBox.appendChild(row);
      });

      const shuf = document.createElement('button');
      shuf.className = 'btn btn-gold';
      shuf.style.width = '100%';
      shuf.style.minHeight = '42px';
      shuf.textContent = '🔀 Shuffle Distinct NPCs';
      shuf.onclick = () => {
        crew.seats = CH.shuffleCrew(crew);
        applyCrewChange('New crew seated!');
        vibrate(15);
      };
      seatBox.appendChild(shuf);
      pane.appendChild(seatBox);
    }
  }

  // === REAL LOCATIONS ROUTE MAP ===
  function renderRouteMap() {
    const list = document.getElementById('route-list');
    list.innerHTML = '';
    const curKm = WD.zToKm(P.z);
    WD.INTERCHANGES.forEach(ic => {
      const div = document.createElement('div');
      const isNear = Math.abs(ic.km - curKm) < 6;
      div.className = 'route-item' + (ic.type === 'service' ? ' service' : '') + (isNear ? ' current' : '');
      div.innerHTML = `
        <div class="route-km">KM ${ic.km}</div>
        <div class="route-info">
          <div class="route-name">${ic.name} <span class="route-ur">• ${ic.ur}</span></div>
          <div class="route-gps">${ic.lat.toFixed(4)}°N, ${ic.lng.toFixed(4)}°E • ALT ${ic.elevM}m • ${ic.sub}</div>
        </div>
        <button class="chip active">Jump</button>`;
      div.querySelector('button').onclick = () => {
        document.getElementById('map-modal').classList.add('hidden');
        const targetZ = WD.kmToZ(ic.km);
        runLoadingSequence([
          { pct: 25, label: `Setting GPS for ${ic.name}...`, fn: () => {
            P.z = targetZ;
            P.x = WD.getRoadCenterX(P.z) + WD.NORTH_CENTER_X;
            P.y = WD.getRoadElevation(P.z);
            P.yaw = -WD.getRoadTangentAngle(P.z);
            P.speed = 0;
            resetSuspensionState();
          }},
          { pct: 70, label: `Streaming ${ic.name} highway & scenery...`, fn: () => {
            if (world) world.updateChunks(P.z);
          }},
          { pct: 100, label: 'Ready to drive!', fn: () => {
            showScreen('drive');
          }},
        ], false, `M-2 KM ${ic.km} • ${ic.lat.toFixed(4)}°N, ${ic.lng.toFixed(4)}°E`, () => {
          showToast(`📍 Arrived at ${ic.name} (${ic.lat.toFixed(3)}°N, ${ic.lng.toFixed(3)}°E)`);
        });
      };
      list.appendChild(div);
    });
  }

  // === SERVICE STATION REFUEL & REPAIR ===
  function updateStationModal() {
    const sa = P.activeStation || WD.SERVICE_AREAS[0];
    document.getElementById('sm-title').textContent = `⛽ ${sa.name.toUpperCase()}`;
    const priceL = P.fuelGrade === 'hioct' ? 312 : 272;
    const needed = Math.max(0, playerSpec.tankL - P.fuelL);
    const cost = Math.round(needed * priceL);
    document.getElementById('sm-tank-lvl').textContent = `${P.fuelL.toFixed(1)} / ${playerSpec.tankL.toFixed(1)} L`;
    document.getElementById('sm-cost').textContent = `PKR ${cost.toLocaleString()}`;
    document.getElementById('sm-fuel-bar').style.width = `${(P.fuelL / playerSpec.tankL) * 100}%`;
    document.getElementById('sm-hp-info').textContent = `Body: ${Math.round(P.health)}% • Alignment: ${Math.abs(P.steerPull) > 0.01 ? 'PULLING' : 'OK'}`;
    const repCost = Math.round((100 - P.health) * 35);
    document.getElementById('btn-repair-now').textContent = repCost > 0 ? `🔧 Repair (PKR ${repCost})` : '✅ Perfect';
    document.getElementById('sm-wallet').textContent = `Wallet: PKR ${Math.round(save.pkr).toLocaleString()}`;
  }

  // === BIND UI EVENTS ===
  function enterOpenWorld() {
    runLoadingSequence([
      { pct: 35, label: 'Loading M-2 traffic & road chunks...', fn: () => { if (world) world.updateChunks(P.z); } },
      { pct: 75, label: 'Syncing lighting, physics & audio...', fn: () => { applyEnvironment(); resetSuspensionState(); } },
      { pct: 100, label: 'Ready on M-2 Motorway!', fn: () => { showScreen('drive'); } },
    ], false, 'Tip: Visit any of the 5 Service Areas to refuel and repair your ride.');
  }
  document.getElementById('btn-start-world').onclick = enterOpenWorld;
  document.getElementById('btn-open-garage').onclick = () => { renderGarage(); renderMods(); showScreen('garage'); };
  document.getElementById('btn-open-map-home').onclick = () => { renderRouteMap(); document.getElementById('map-modal').classList.remove('hidden'); };
  document.getElementById('btn-open-settings-home').onclick = () => document.getElementById('settings-modal').classList.remove('hidden');
  document.getElementById('btn-garage-back').onclick = () => showScreen('home');
  document.getElementById('btn-garage-drive').onclick = enterOpenWorld;
  const exitBtn = document.getElementById('btn-exit-game');
  if (exitBtn) {
    exitBtn.onclick = () => {
      if (window.AndroidBridge && window.AndroidBridge.exitGame) {
        window.AndroidBridge.exitGame();
      } else {
        showToast('Exit game');
      }
    };
  }
  const redownloadBtn = document.getElementById('btn-redownload-pack');
  if (redownloadBtn) {
    redownloadBtn.onclick = () => {
      document.getElementById('settings-modal').classList.add('hidden');
      save.packDownloaded = false;
      persistSave();
      startFirstLaunchDownload();
    };
  }
  document.getElementById('btn-rev-sound').onclick = () => AU.revPreview(playerSpec, playerMods);
  document.getElementById('btn-hud-menu').onclick = () => showScreen('home');
  document.getElementById('btn-hud-settings').onclick = () => document.getElementById('settings-modal').classList.remove('hidden');
  document.getElementById('btn-close-settings').onclick = () => document.getElementById('settings-modal').classList.add('hidden');
  document.getElementById('btn-hud-map').onclick = () => { renderRouteMap(); document.getElementById('map-modal').classList.remove('hidden'); };
  document.getElementById('hud-loc-pill').onclick = () => { renderRouteMap(); document.getElementById('map-modal').classList.remove('hidden'); };
  document.getElementById('btn-close-map').onclick = () => document.getElementById('map-modal').classList.add('hidden');
  document.getElementById('btn-open-station').onclick = () => { updateStationModal(); document.getElementById('station-modal').classList.remove('hidden'); };
  document.getElementById('btn-close-station').onclick = () => document.getElementById('station-modal').classList.add('hidden');

  function switchGarageTab(which) {
    document.getElementById('tab-vehicles').classList.toggle('active', which === 'vehicles');
    document.getElementById('tab-mods').classList.toggle('active', which === 'mods');
    document.getElementById('tab-crew').classList.toggle('active', which === 'crew');
    document.getElementById('garage-vehicles-pane').style.display = which === 'vehicles' ? 'flex' : 'none';
    document.getElementById('garage-mods-pane').style.display = which === 'mods' ? 'block' : 'none';
    document.getElementById('garage-crew-pane').style.display = which === 'crew' ? 'block' : 'none';
    if (which === 'mods') renderMods();
    if (which === 'crew') renderCrew();
  }
  document.getElementById('tab-vehicles').onclick = () => switchGarageTab('vehicles');
  document.getElementById('tab-mods').onclick = () => switchGarageTab('mods');
  document.getElementById('tab-crew').onclick = () => switchGarageTab('crew');
  document.querySelectorAll('.cat-row .chip').forEach(ch => {
    ch.onclick = () => {
      document.querySelectorAll('.cat-row .chip').forEach(c => c.classList.remove('active'));
      ch.classList.add('active');
      activeCat = ch.dataset.cat;
      renderGarage();
    };
  });

  // Camera toggle (3rd Person / 1st Person / Helmet / Orbit) — Compact button dock
  const CAM_NAMES = ['3rd Person (Chase)', '1st Person (Cockpit)', 'Helmet Cam', 'Free Orbit'];
  const CAM_SUBS = ['3P', '1P', 'HL', 'OR'];
  const camBtn = document.getElementById('btn-hud-cam');
  const camSubEl = document.getElementById('hud-cam-sub');
  camBtn.onclick = () => {
    P.camMode = (P.camMode + 1) % 4;
    nfcTexTimer = 1.0; // Refresh live cockpit gauges immediately on view switch
    if (camSubEl) camSubEl.textContent = CAM_SUBS[P.camMode];
    syncDriverHeadVisibility();
    showToast(`🎥 Camera: ${CAM_NAMES[P.camMode]}`);
    vibrate(30);
  };
  document.getElementById('btn-hud-hazard').onclick = () => {
    P.hazards = !P.hazards;
    document.getElementById('btn-hud-hazard').classList.toggle('active', P.hazards);
    vibrate(25);
  };
  document.getElementById('btn-hud-tilt').onclick = () => {
    P.tiltEnabled = !P.tiltEnabled;
    if (window.AndroidBridge && window.AndroidBridge.setTiltEnabled) {
      window.AndroidBridge.setTiltEnabled(P.tiltEnabled);
    }
    document.getElementById('btn-hud-tilt').classList.toggle('active', P.tiltEnabled);
    showToast(P.tiltEnabled ? '📱 Tilt steering ON' : '📱 Tilt steering OFF');
    vibrate(35);
  };
  document.getElementById('btn-hud-flip').onclick = () => {
    P.yaw += Math.PI;
    P.speed = 0;
    const isNorth = Math.cos(P.yaw) >= 0;
    showToast(isNorth ? 'Heading Northbound → Islamabad' : 'Heading Southbound → Lahore');
    vibrate(50);
  };
  const speedoWrap = document.getElementById('hud-speedo-container');
  if (speedoWrap) {
    speedoWrap.onclick = () => {
      vibrate(40);
      showToast('⚡ Forza Horizon 5 Digital Racing Cluster');
    };
  }

  // Service Area fuel/repair buttons
  document.getElementById('fuel-petrol').onclick = () => {
    P.fuelGrade = 'petrol';
    document.getElementById('fuel-petrol').classList.add('active');
    document.getElementById('fuel-hioct').classList.remove('active');
    updateStationModal();
  };
  document.getElementById('fuel-hioct').onclick = () => {
    P.fuelGrade = 'hioct';
    document.getElementById('fuel-hioct').classList.add('active');
    document.getElementById('fuel-petrol').classList.remove('active');
    updateStationModal();
  };
  document.getElementById('btn-fill-hold').onclick = () => {
    const priceL = P.fuelGrade === 'hioct' ? 312 : 272;
    const needed = Math.max(0, playerSpec.tankL - P.fuelL);
    const cost = Math.round(needed * priceL);
    if (needed < 0.1) { showToast('Tank is already full!'); return; }
    if (save.pkr < cost) {
      const affordL = save.pkr / priceL;
      P.fuelL = Math.min(playerSpec.tankL, P.fuelL + Math.max(2, affordL));
      save.pkr = Math.max(0, save.pkr - cost);
      showToast('⛽ Topped up tank!');
    } else {
      save.pkr -= cost;
      P.fuelL = playerSpec.tankL;
      showToast(`⛽ Filled ${needed.toFixed(1)}L for PKR ${cost.toLocaleString()}`);
    }
    save.fuelRatio = P.fuelL / playerSpec.tankL;
    persistSave();
    updateStationModal();
  };
  document.getElementById('btn-repair-now').onclick = () => {
    const repCost = Math.round((100 - P.health) * 35);
    if (repCost <= 0) return;
    if (save.pkr >= repCost) save.pkr -= repCost;
    repairVehicle();
    persistSave();
    updateStationModal();
  };

  // Settings chips & sliders
  function bindChipGroup(id, key, isNum = false) {
    const el = document.getElementById(id);
    const chips = el.querySelectorAll('.chip');
    chips.forEach(c => {
      c.classList.toggle('active', String(save.settings[key]) === c.dataset.val);
      c.onclick = () => {
        chips.forEach(x => x.classList.remove('active'));
        c.classList.add('active');
        save.settings[key] = isNum ? Number(c.dataset.val) : c.dataset.val;
        persistSave();
        applyEnvironment();
      };
    });
  }
  bindChipGroup('set-quality', 'quality');
  bindChipGroup('set-fps', 'fpsCap', true);
  bindChipGroup('set-time', 'timeOfDay');
  bindChipGroup('set-weather', 'weather');

  document.querySelectorAll('#set-passengers .chip').forEach(c => {
    c.onclick = () => {
      save.crew.passengerMode = c.dataset.val;
      applyCrewChange(c.dataset.val === 'off' ? 'NPC passengers OFF' : 'NPC passengers ON');
    };
  });
  document.querySelectorAll('#set-women-girls .chip').forEach(c => {
    c.onclick = () => {
      save.crew.includeWomenGirls = (c.dataset.val === 'true');
      applyCrewChange(save.crew.includeWomenGirls ? 'Women & Girls enabled' : 'Men & Boys only');
    };
  });
  syncCrewSettingChips();

  [['vol-master', 'volMaster', 'master'], ['vol-engine', 'volEngine', 'engine'], ['vol-sfx', 'volSfx', 'sfx'], ['vol-ambient', 'volAmbient', 'ambient']].forEach(([elId, sk, ak]) => {
    const inp = document.getElementById(elId);
    inp.value = save.settings[sk];
    document.getElementById(elId + '-v').textContent = inp.value + '%';
    inp.oninput = () => {
      save.settings[sk] = Number(inp.value);
      document.getElementById(elId + '-v').textContent = inp.value + '%';
      AU.setVolumes({ [ak]: Number(inp.value) / 100 });
      persistSave();
    };
  });
  AU.setVolumes({
    master: save.settings.volMaster / 100,
    engine: save.settings.volEngine / 100,
    sfx: save.settings.volSfx / 100,
    ambient: save.settings.volAmbient / 100,
  });

  // Touch Controls (multi-touch safe via pointer events!)
  function bindHold(id, key) {
    const el = document.getElementById(id);
    const down = (e) => { e.preventDefault(); AU.init(); input[key] = true; el.classList.add('pressed'); };
    const up = (e) => { e.preventDefault(); input[key] = false; el.classList.remove('pressed'); };
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('pointerleave', up);
  }
  bindHold('ctrl-left', 'left');
  bindHold('ctrl-right', 'right');
  bindHold('ctrl-gas', 'gas');
  bindHold('ctrl-brake', 'brake');
  bindHold('ctrl-wheelie', 'wheelie');
  document.getElementById('ctrl-horn').addEventListener('pointerdown', (e) => {
    e.preventDefault();
    AU.playHorn(playerSpec.category);
    vibrate(25);
  });

  // Keyboard support for desktop testing inside emulator
  window.addEventListener('keydown', (e) => {
    if (e.code === 'ArrowUp' || e.code === 'KeyW') { AU.init(); input.gas = true; }
    if (e.code === 'ArrowDown' || e.code === 'KeyS') input.brake = true;
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') input.left = true;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') input.right = true;
    if (e.code === 'Space') input.wheelie = true;
    if (e.code === 'KeyH') AU.playHorn(playerSpec.category);
    if (e.code === 'KeyC') document.getElementById('btn-hud-cam').click();
  });
  window.addEventListener('keyup', (e) => {
    if (e.code === 'ArrowUp' || e.code === 'KeyW') input.gas = false;
    if (e.code === 'ArrowDown' || e.code === 'KeyS') input.brake = false;
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') input.left = false;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') input.right = false;
    if (e.code === 'Space') input.wheelie = false;
  });

  // Touch drag to orbit vehicle in Garage or Free-Orbit camera
  let dragging = false, lastDragX = 0, lastDragY = 0;
  canvas.addEventListener('pointerdown', (e) => { dragging = true; lastDragX = e.clientX; lastDragY = e.clientY; });
  canvas.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const dx = e.clientX - lastDragX, dy = e.clientY - lastDragY;
    lastDragX = e.clientX; lastDragY = e.clientY;
    if (mode === 'garage' || mode === 'home') P.garageRot += dx * 0.012;
    else if (P.camMode === 3) {
      P.orbitYaw -= dx * 0.008;
      P.orbitPitch = Math.max(0.05, Math.min(0.85, P.orbitPitch + dy * 0.006));
    }
  });
  window.addEventListener('pointerup', () => dragging = false);

  // === ANDROID FIRST-LAUNCH ASSET PACK DOWNLOADER (1.0 GB / 1,024 MB) ===
  const GAME_TOTAL_MB = 1024;
  let isLoading = true;
  let downloadPaused = false;
  let downloadTimer = null;
  let animationRunning = false;
  const loadEl = document.getElementById('loading-screen');
  const loadBadgeEl = document.getElementById('load-badge');
  const loadHeadingEl = document.getElementById('load-heading');
  const loadSubheadingEl = document.getElementById('load-subheading');
  const loadStageEl = document.getElementById('load-stage');
  const loadPctEl = document.getElementById('load-pct');
  const loadFillEl = document.getElementById('load-bar-fill');
  const loadSpeedEl = document.getElementById('load-speed-txt');
  const loadMbTxtEl = document.getElementById('load-mb-txt');
  const loadTotalMbEl = document.getElementById('load-total-mb');
  const loadTipEl = document.getElementById('load-tip');
  const btnPause = document.getElementById('btn-load-pause');
  const btnStart = document.getElementById('btn-load-start');

  function ensureEngineInitialized() {
    if (!world) {
      window.M2Textures.getAsphaltTexture(false);
      window.M2Textures.getAsphaltTexture(true);
      window.M2Textures.getTerrainTexture('punjab');
      window.M2Textures.getTerrainTexture('salt');
      window.M2Textures.getTerrainTexture('potohar');
      window.M2Textures.getWaterTexture();
      window.M2Textures.getTruckArtTexture();
      window.M2Textures.getBusTexture(true);
      window.M2Textures.getBusTexture(false);
      window.M2Textures.getCanopyTexture();
      world = WB.createBuilder(scene, (obj) => renderer.disposeObject(obj));
      spawnPlayerMesh();
      applyEnvironment();
    }
  }

  function finishDownloadAndLaunch() {
    clearTimeout(downloadTimer);
    ensureEngineInitialized();
    save.packDownloaded = true;
    save.firstLoadDone = true;
    persistSave();
    loadEl.classList.add('fade-out');
    setTimeout(() => {
      loadEl.classList.add('hidden');
      isLoading = false;
      showScreen('home');
      showToast('⚡ All 1.0 GB packs installed. Game is now 100% offline!');
      if (!animationRunning) {
        animationRunning = true;
        lastFrameTime = performance.now();
        lastRenderTime = performance.now();
        requestAnimationFrame(tick);
      }
    }, 360);
  }

  btnPause.onclick = () => {
    downloadPaused = !downloadPaused;
    btnPause.textContent = downloadPaused ? '▶ Resume' : '⏸ Pause';
    if (!downloadPaused && window.__stepDownload) window.__stepDownload();
  };

  btnStart.onclick = () => {
    finishDownloadAndLaunch();
  };

  function startFirstLaunchDownload() {
    isLoading = true;
    downloadPaused = false;
    clearTimeout(downloadTimer);
    let downloadedMb = 0;

    loadEl.classList.remove('hidden', 'fade-out');
    loadBadgeEl.textContent = '📶 INTERNET REQUIRED • FIRST-LAUNCH DOWNLOAD';
    loadHeadingEl.textContent = 'DOWNLOADING GAME ASSET PACKS (1.0 GB)';
    loadSubheadingEl.textContent = 'First launch requires downloading all game data packs (1,024 MB). Once complete, the entire game runs 100% offline!';
    loadTipEl.textContent = '⚡ Downloading all 1,024 MB packs. After this initial download, all gameplay is 100% offline with zero internet needed.';
    loadTotalMbEl.textContent = '1.0 GB (1,024 MB)';
    btnPause.classList.remove('hidden');
    btnPause.textContent = '⏸ Pause';
    btnStart.classList.add('hidden');

    function updateUi(mb) {
      const pct = Math.min(100, (mb / GAME_TOTAL_MB) * 100);
      loadPctEl.textContent = `${Math.floor(pct)}%`;
      loadFillEl.style.width = `${pct}%`;
      loadMbTxtEl.textContent = `${Math.floor(mb)} / 1,024 MB (${(mb / 1024).toFixed(2)} GB)`;
      const speed = 21.0 + Math.sin(Date.now() * 0.003) * 5.2;
      loadSpeedEl.textContent = `⚡ ${speed.toFixed(1)} MB/s`;

      if (mb < 180) {
        loadStageEl.textContent = 'Pack 1/5: Downloading 4K PBR asphalt & NHA signs (180 MB)...';
      } else if (mb < 460) {
        loadStageEl.textContent = 'Pack 2/5: Downloading 375 km M-2 terrain & Salt Range pass (280 MB)...';
      } else if (mb < 760) {
        loadStageEl.textContent = 'Pack 3/5: Downloading 18 3D vehicles & custom CG 125 mods (300 MB)...';
      } else if (mb < 920) {
        loadStageEl.textContent = 'Pack 4/5: Downloading Web Audio engine sound profiles & radio (160 MB)...';
      } else if (mb < 1024) {
        loadStageEl.textContent = 'Pack 5/5: Finalizing 1,024 MB offline pack & verifying OBB cache (104 MB)...';
      } else {
        loadStageEl.textContent = '✅ Download Complete (1,024 / 1,024 MB) • All packs ready offline!';
      }
    }

    function stepDownload() {
      if (downloadPaused) return;
      const chunk = 16 + Math.random() * 14;
      downloadedMb = Math.min(GAME_TOTAL_MB, downloadedMb + chunk);
      updateUi(downloadedMb);

      if (downloadedMb < GAME_TOTAL_MB) {
        downloadTimer = setTimeout(stepDownload, 70);
      } else {
        loadSpeedEl.textContent = '✅ Downloaded';
        loadBadgeEl.textContent = '⚡ 100% OFFLINE • ALL PACKS INSTALLED';
        loadHeadingEl.textContent = '1.0 GB ASSET PACK READY';
        loadSubheadingEl.textContent = 'All game files are permanently saved to internal storage. You can now play 100% offline!';
        btnPause.classList.add('hidden');
        btnStart.classList.remove('hidden');
        btnStart.textContent = '▶ Start Offline Game';

        ensureEngineInitialized();
        downloadTimer = setTimeout(() => {
          finishDownloadAndLaunch();
        }, 2200);
      }
    }

    window.__stepDownload = stepDownload;
    updateUi(0);
    downloadTimer = setTimeout(stepDownload, 300);
  }

  function startOfflineFastBoot() {
    isLoading = true;
    loadEl.classList.remove('hidden', 'fade-out');
    loadBadgeEl.textContent = '⚡ 100% OFFLINE MODE';
    loadHeadingEl.textContent = 'MG CAR & BIKE DRIVING';
    loadSubheadingEl.textContent = 'All 1.0 GB data packs verified on device storage. No internet required.';
    loadTipEl.textContent = '⚡ 100% Offline Game • All 1.0 GB packs pre-loaded on device storage.';
    loadTotalMbEl.textContent = '1.0 GB (1,024 MB)';
    loadMbTxtEl.textContent = '1,024 / 1,024 MB (1.00 GB)';
    loadSpeedEl.textContent = '⚡ Offline';
    btnPause.classList.add('hidden');
    btnStart.classList.add('hidden');

    runLoadingSequence([
      { pct: 25, label: 'Loading offline 1.0 GB textures & shaders...', fn: () => {
        window.M2Textures.getAsphaltTexture(false);
        window.M2Textures.getAsphaltTexture(true);
        window.M2Textures.getTerrainTexture('punjab');
        window.M2Textures.getTerrainTexture('salt');
        window.M2Textures.getTerrainTexture('potohar');
        window.M2Textures.getWaterTexture();
      }},
      { pct: 65, label: 'Loading 375 km M-2 highway & landmarks from device...', fn: () => {
        if (!world) world = WB.createBuilder(scene, (obj) => renderer.disposeObject(obj));
      }},
      { pct: 90, label: 'Loading 3D vehicle & cockpit interiors...', fn: () => {
        spawnPlayerMesh();
        applyEnvironment();
      }},
      { pct: 100, label: '100% Offline Ready!', fn: () => {
        renderer.render(scene, camera);
      }},
    ], false, '⚡ 100% Offline Android Game • All 1.0 GB data packs ready.', () => {
      lastFrameTime = performance.now();
      lastRenderTime = performance.now();
      if (!animationRunning) {
        animationRunning = true;
        requestAnimationFrame(tick);
      }
    });
  }

  function runLoadingSequence(steps, showMb, tip, onDone) {
    isLoading = true;
    if (tip) loadTipEl.textContent = tip;
    loadEl.classList.remove('hidden', 'fade-out');
    const p0 = steps[0] ? steps[0].pct : 0;
    const l0 = steps[0] ? steps[0].label : 'Loading...';
    loadPctEl.textContent = `${p0}%`;
    loadFillEl.style.width = `${p0}%`;
    loadStageEl.textContent = l0;
    let idx = 0;
    function nextStep() {
      if (idx >= steps.length) {
        setTimeout(() => {
          loadEl.classList.add('fade-out');
          setTimeout(() => {
            loadEl.classList.add('hidden');
            isLoading = false;
            if (onDone) onDone();
          }, 360);
        }, 140);
        return;
      }
      const st = steps[idx++];
      loadPctEl.textContent = `${st.pct}%`;
      loadFillEl.style.width = `${st.pct}%`;
      loadStageEl.textContent = st.label;
      requestAnimationFrame(() => {
        setTimeout(() => {
          try { if (st.fn) st.fn(); } catch (_) {}
          nextStep();
        }, 90);
      });
    }
    requestAnimationFrame(nextStep);
  }

  // === MAIN SIMULATION & RENDER LOOP ===
  let lastFrameTime = performance.now();
  let lastRenderTime = performance.now();
  let fpsCount = 0, fpsTimer = 0, currentFps = 60, nfcTexTimer = 0, timeSec = 0;

  if (!save.packDownloaded) {
    startFirstLaunchDownload();
  } else {
    startOfflineFastBoot();
  }

  function tick(now) {
    requestAnimationFrame(tick);
    if (!world || !playerRig || isLoading) return;
    const cap = save.settings.fpsCap;
    if (cap > 0 && now - lastRenderTime < (1000 / cap) - 1.5) return;
    lastRenderTime = now;

    const dt = Math.min(0.05, (now - lastFrameTime) / 1000);
    lastFrameTime = now;
    timeSec += dt;

    fpsCount++; fpsTimer += dt;
    if (fpsTimer >= 0.5) {
      currentFps = Math.round(fpsCount / fpsTimer);
      fpsCount = 0; fpsTimer = 0;
      document.getElementById('fps-counter').textContent = `${currentFps} FPS`;
    }

    if (mode === 'home' || mode === 'garage') {
      if (!dragging) P.garageRot += dt * 0.35;
      playerRig.root.rotation.y = P.garageRot;
      const dist = playerSpec.category === 'bike' ? 3.2 : playerSpec.category === 'suv' ? 6.2 : 5.4;
      const camX = mode === 'home' ? -1.1 : -0.6;
      camera.position.set(camX + 0.5, 201.65, dist);
      camera.lookAt(camX * 0.25, 200.75, 0);
      renderer.render(scene, camera);
      return;
    }

    // === DRIVING PHYSICS ===
    const stageBoost = 1 + ((playerMods.engineStage || 0) * 0.12);
    const healthFactor = 0.55 + 0.45 * (P.health / 100);
    const maxMs = (playerSpec.maxSpeed * (1 + (playerMods.engineStage || 0) * 0.06) * healthFactor) / 3.6;
    const isRain = save.settings.weather === 'rain';
    const isFog = save.settings.weather === 'fog';
    const grip = isRain ? 0.68 : 1.0;

    // Slope physics (Salt Range incline/decline!)
    const headingDir = Math.cos(P.yaw); // +1 North, -1 South
    const slope = WD.getRoadSlope(P.z) * headingDir;
    const gravityForce = -slope * 9.81 * (1.25 / Math.max(0.55, playerSpec.torque));

    let throttle = (input.gas && P.fuelL > 0.05) ? 1.0 : 0.0;
    let braking = input.brake;

    // Acceleration, drag & braking
    if (throttle > 0) {
      P.speed += (playerSpec.accel * stageBoost * (0.45 + 0.55 * (1 - Math.abs(P.speed) / maxMs))) * dt;
    }
    if (braking) {
      if (P.speed > 0.6) P.speed = Math.max(0, P.speed - playerSpec.brake * grip * dt);
      else P.speed = Math.max(-10, P.speed - 6.5 * dt);
    }
    // Natural rolling resistance + aerodynamic drag + Salt Range hill gravity
    P.speed += gravityForce * dt;
    const drag = 0.0028 * P.speed * Math.abs(P.speed) + 0.45 * (P.speed > 0 ? 1 : P.speed < 0 ? -1 : 0);
    if (Math.abs(P.speed) > 0.05) P.speed -= Math.sign(P.speed) * Math.min(Math.abs(P.speed), Math.abs(drag) * dt);
    else if (throttle === 0 && !braking) P.speed = 0;
    P.speed = Math.min(maxMs, P.speed);

    // Steering + damage-induced alignment pull!
    let steer = 0;
    if (input.left) steer += 1;
    if (input.right) steer -= 1;
    if (P.tiltEnabled) steer += P.tiltInput;
    steer = Math.max(-1, Math.min(1, steer + P.steerPull * Math.min(1, Math.abs(P.speed) / 14)));

    const speedTurn = Math.min(1, Math.abs(P.speed) / 5);
    const turnRate = (playerSpec.category === 'bike' ? 1.95 : 1.45) * grip * (P.speed >= 0 ? 1 : -1);
    P.yaw += steer * turnRate * speedTurn * dt;

    // Move along world XZ (NO invisible walls anywhere — full open world!)
    P.x -= Math.sin(P.yaw) * P.speed * dt;
    P.z -= Math.cos(P.yaw) * P.speed * dt;

    // Keep within extended open-world Lahore↔Islamabad corridor length
    P.z = Math.max(-WD.WORLD_LENGTH - 120, Math.min(120, P.z));

    const roadX = WD.getRoadCenterX(P.z);
    const roadY = WD.getRoadElevation(P.z);
    const groundY = WD.getTerrainHeight(P.x, P.z);
    const inSA = WD.isInsideServiceArea(P.x, P.z);
    P.y = Math.abs(P.x - roadX) <= WD.ROAD_HALF_WIDTH + 2 ? roadY : groundY;

    // Guardrail scrape/collision check (open on east side inside Service Areas so you can freely enter!)
    const distFromCenter = P.x - roadX;
    if (!inSA && Math.abs(distFromCenter) > WD.ROAD_HALF_WIDTH - 0.8 && Math.abs(distFromCenter) < WD.ROAD_HALF_WIDTH + 1.4) {
      // Scrape sparks on guardrail bounce; push lightly or allow breaking onto side roads at high angle
      if (Math.abs(P.speed) > 12) {
        applyDamage(4.5, P.x, P.y + 0.7, P.z);
        P.speed *= 0.88;
      }
      if (distFromCenter < 0) P.x = roadX - WD.ROAD_HALF_WIDTH - 1.5;
    }

    // Dynamic Fuel Consumption (throttle + speed + uphill Salt Range load)
    const speedKmh = Math.abs(P.speed) * 3.6;
    const uphillLoad = Math.max(0, slope) * 14;
    const burn = (0.004 + throttle * playerSpec.burnRate * (0.4 + speedKmh / 140) + uphillLoad * 0.018) * dt;
    P.fuelL = Math.max(0, P.fuelL - burn);
    save.fuelRatio = P.fuelL / playerSpec.tankL;
    if (P.fuelL <= 0.02 && speedKmh < 2) {
      showToast('⛽ Out of fuel! Open Route Map to jump to a Service Area', true);
    }

    // Gear & RPM calculation
    const spdRatio = Math.min(1, speedKmh / Math.max(40, playerSpec.maxSpeed));
    P.gear = P.speed < -0.5 ? 'R' : speedKmh < 2 ? 'N' : Math.min(playerSpec.gears, 1 + Math.floor(spdRatio * playerSpec.gears));
    const gearSpan = 1 / playerSpec.gears;
    const gLocal = ((spdRatio % gearSpan) / gearSpan);
    const targetRpm = P.gear === 'N' ? 1150 + throttle * 2600 : 1800 + (0.28 + 0.72 * gLocal) * (playerSpec.redline - 1800);
    P.rpm += (targetRpm - P.rpm) * Math.min(1, dt * 8.5);

    // === REAL SPRING-DAMPER SUSPENSION PHYSICS (Heave, Pitch Dive/Squat, Corner Roll) ===
    const suspCfg = (playerRig && playerRig.susp) || { stiff: 58, damp: 7.2, rollMul: 0.068, diveMul: 0.058, travel: 0.095 };
    const safeDt = Math.max(0.008, dt);
    const longAccel = Math.max(-22, Math.min(22, (P.speed - P.prevSpeed) / safeDt));
    P.prevSpeed = P.speed;

    // Road texture excitation: subtle expansion joints, Salt Range ripples & rough off-road bumps
    const offRoad = !inSA && Math.abs(distFromCenter) > WD.ROAD_HALF_WIDTH + 0.5;
    const roadWave = (Math.sin(P.z * 0.44) * 0.45 + Math.sin(P.z * 1.18 + P.x * 0.7) * 0.35 + Math.sin(P.z * 2.6) * 0.2);
    const jointHit = Math.abs(Math.sin(P.z * 0.16)) > 0.992 ? -0.35 : 0;
    const passRough = Math.abs(slope) > 0.015 ? 1.85 : 1.0;
    const amp = (offRoad ? 0.085 : 0.014 * passRough) * Math.min(1.15, speedKmh / 65);
    const targetSuspY = (roadWave + jointHit) * amp;

    // Integrate vertical heave spring-damper (body bounces above planted wheels!)
    const suspAccelY = (targetSuspY - P.suspY) * suspCfg.stiff - P.suspVelY * suspCfg.damp;
    P.suspVelY += suspAccelY * dt;
    P.suspY = Math.max(-suspCfg.travel, Math.min(suspCfg.travel, P.suspY + P.suspVelY * dt));

    // Pitch spring-damper (braking dips nose negative, acceleration squats nose positive!)
    const targetPitch = Math.max(-0.11, Math.min(0.09, (longAccel / 14) * suspCfg.diveMul + (roadWave * amp * 0.22)));
    const pitchAccel = (targetPitch - P.pitch) * (suspCfg.stiff * 0.72) - P.pitchVel * (suspCfg.damp * 0.92);
    P.pitchVel += pitchAccel * dt;
    P.pitch = Math.max(-0.14, Math.min(0.12, P.pitch + P.pitchVel * dt));

    // Lateral cornering roll spring-damper (cars lean outward; bikes lean into turn)
    const speedFactor = Math.min(1.1, speedKmh / 85);
    const targetRoll = playerSpec.category === 'bike'
      ? 0
      : Math.max(-0.14, Math.min(0.14, -steer * suspCfg.rollMul * speedFactor + (offRoad ? Math.sin(P.z * 0.9) * 0.032 : 0)));
    const rollAccel = (targetRoll - P.roll) * (suspCfg.stiff * 0.65) - P.rollVel * (suspCfg.damp * 0.85);
    P.rollVel += rollAccel * dt;
    P.roll = Math.max(-0.16, Math.min(0.16, P.roll + P.rollVel * dt));

    // Bike Lean & Wheelie Physics (combined cleanly with fork/shock suspension!)
    if (playerSpec.category === 'bike') {
      const targetLean = steer * 0.42 * Math.min(1, speedKmh / 55);
      P.leanAngle += (targetLean - P.leanAngle) * Math.min(1, dt * 9);
      const canWheelie = input.wheelie && speedKmh > 12 && P.fuelL > 0.1;
      const targetWh = canWheelie ? 0.56 : 0;
      P.wheelieAngle += (targetWh - P.wheelieAngle) * Math.min(1, dt * (canWheelie ? 4.2 : 6.0));
      if (P.wheelieAngle > 0.48 && Math.random() < 0.25) spawnSparks(P.x, P.y + 0.2, P.z + 0.8);
    } else {
      P.leanAngle = P.roll;
      P.wheelieAngle = P.pitch;
    }

    // Update vehicle 3D transform (wheelGroup stays planted on road; sprung chassis rides above!)
    playerRig.root.position.set(P.x, P.y, P.z);
    playerRig.root.rotation.order = 'YXZ';
    playerRig.root.rotation.y = P.yaw;
    playerRig.root.rotation.x = WD.getRoadSlope(P.z) * headingDir;
    playerRig.chassis.position.y = P.baseChassisY + P.suspY;
    playerRig.leanPivot.rotation.z = playerSpec.category === 'bike' ? P.leanAngle : P.roll;
    playerRig.wheeliePivot.rotation.x = playerSpec.category === 'bike' ? (P.wheelieAngle + P.pitch) : P.pitch;
    for (const w of playerRig.wheels) w.rotation.x -= P.speed * dt * 2.6;

    // Live Driver Steering Wheel, Arm Twist, Head Turn & Passenger Corner Sway Animations
    if (playerRig.steeringWheel) {
      playerRig.steeringWheel.rotation.z = steer * 1.35;
    }
    if (playerRig.crewRigs && playerRig.crewRigs.length) {
      const seatBounce = -P.suspVelY * 0.012 + Math.sin(timeSec * (8 + speedKmh * 0.08)) * Math.min(0.008, speedKmh * 0.0001);
      const accelPitch = Math.max(-0.10, Math.min(0.08, -P.pitch * 0.9 + (braking ? -0.05 : (throttle > 0.5 ? 0.04 : 0))));
      playerRig.crewRigs.forEach((cr, idx) => {
        cr.root.position.y = cr.baseY + seatBounce * (idx % 2 === 0 ? 1 : 0.75);
        const swayTarget = (steer * (cr.isDriver ? 0.09 : 0.14) * Math.min(1, speedKmh / 65)) - P.roll * 0.5;
        cr.torsoPivot.rotation.z += (swayTarget - cr.torsoPivot.rotation.z) * Math.min(1, dt * 8);
        const baseX = cr.pose === 'bike_driver' ? -0.22 : (cr.pose === 'bike_pillion' ? -0.08 : 0);
        cr.torsoPivot.rotation.x += ((baseX + accelPitch) - cr.torsoPivot.rotation.x) * Math.min(1, dt * 8);
        const headYaw = cr.isDriver ? steer * 0.34 : (steer * 0.18 + Math.sin(timeSec * 0.7 + idx * 1.9) * 0.14);
        cr.headPivot.rotation.y += (headYaw - cr.headPivot.rotation.y) * Math.min(1, dt * 7);
        if (cr.isDriver) {
          cr.leftArm.rotation.x = (cr.pose === 'bike_driver' ? 1.18 : 1.24) + steer * 0.18;
          cr.rightArm.rotation.x = (cr.pose === 'bike_driver' ? 1.18 : 1.24) - steer * 0.18;
        }
      });
    }

    // Brake lights & hazard blinkers
    if (playerRig.brakeLightMat) playerRig.brakeLightMat.emissiveIntensity = braking ? 2.8 : 0.75;
    if (playerRig.indicatorMat) {
      const blink = P.hazards && Math.sin(timeSec * 8) > 0;
      playerRig.indicatorMat.emissiveIntensity = blink ? 2.6 : 0;
    }

    // Update live 3D NFC Digital Meter (bikes) & Branded Instrument Cluster (cars) only when visible (~5Hz)
    nfcTexTimer += dt;
    if ((P.camMode === 1 || P.camMode === 2) && nfcTexTimer > 0.20) {
      nfcTexTimer = 0;
      if (playerRig.nfcPodMesh) {
        window.M2Textures.getNfcMeterTexture(speedKmh, P.rpm, P.gear, P.fuelL);
      }
      if (playerRig.dashClusterMesh) {
        window.M2Textures.getDashClusterTexture(speedKmh, P.rpm, P.gear, P.fuelL / playerSpec.tankL, playerRig.brand, playerRig.isSport);
      }
    }

    // World chunk streaming, Pakistani traffic, tolls & speed cameras
    world.updateChunks(P.z);
    world.updateTraffic(dt, P.z, speedKmh, isFog, timeSec, () => AU.playTruckAirHorn());
    world.updateTolls(dt, P.z, speedKmh, (tp) => {
      AU.playMtagBeep();
      save.pkr = Math.max(0, save.pkr - tp.fee);
      persistSave();
      showToast(`✅ M-Tag Scanned at ${tp.name} (-PKR ${tp.fee})`);
    });

    // Traffic collisions + damage physics
    for (const t of world.traffic) {
      const dx = P.x - t.x, dz = P.z - t.z;
      const minD = playerRig.radius + t.radius * 0.75;
      if (Math.abs(dx) < minD && Math.abs(dz) < (t.l * 0.5 + 1.4)) {
        const rel = Math.max(6, Math.abs(speedKmh - t.speedKmh * t.dir));
        applyDamage(Math.min(28, rel * 0.25), (P.x + t.x) / 2, P.y + 0.8, (P.z + t.z) / 2);
        P.speed *= 0.42;
        P.x += dx >= 0 ? 1.8 : -1.8;
      }
    }

    // NHMP Speed Camera Trap checks!
    for (const sc of WD.SPEED_CAMERAS) {
      if (Math.abs(P.z - sc.z) < 8 && speedKmh > sc.limit + 8 && now - sc.triggeredAt > 10000) {
        sc.triggeredAt = now;
        triggerFlash();
        AU.playCameraFlash();
        const fine = 1500;
        save.pkr = Math.max(0, save.pkr - fine);
        persistSave();
        showToast(`📸 NHMP SPEED CAMERA! ${Math.round(speedKmh)} > ${sc.limit} km/h • Fine PKR ${fine}`, true);
        vibrate(90);
      }
    }

    // Distance reward (earn PKR for cruising Lahore → Islamabad!)
    const curKm = WD.zToKm(P.z);
    if (curKm > P.lastKmPaid + 2) {
      const gain = Math.round((curKm - P.lastKmPaid) * 80);
      save.pkr += gain;
      P.lastKmPaid = curKm;
      persistSave();
    }

    // Service Area bay proximity check
    const promptEl = document.getElementById('station-prompt');
    if (inSA) {
      P.activeStation = inSA;
      document.getElementById('sp-title').textContent = `${inSA.name.toUpperCase()} • ${inSA.ur}`;
      document.getElementById('sp-sub').textContent = speedKmh < 20 ? 'Stopped inside plaza — Ready to Fuel & Repair!' : 'Slow down to open Fuel & Repair Bay';
      promptEl.classList.remove('hidden');
    } else {
      promptEl.classList.add('hidden');
    }

    // Update particles (sparks & rain)
    let sparkDirty = false;
    for (let i = 0; i < SPARK_COUNT; i++) {
      if (sparkVel[i].life > 0) {
        sparkVel[i].life -= dt;
        sparkVel[i].y -= 16 * dt;
        sparkPos[i * 3] += sparkVel[i].x * dt;
        sparkPos[i * 3 + 1] += sparkVel[i].y * dt;
        sparkPos[i * 3 + 2] += sparkVel[i].z * dt;
        sparkDirty = true;
      } else { sparkPos[i * 3 + 1] = -999; }
    }
    if (sparkDirty) sparkGeo.attributes.position.needsUpdate = true;

    if (rainPts.visible) {
      for (let i = 0; i < RAIN_COUNT; i++) {
        rainPos[i * 3 + 1] -= 28 * dt;
        if (rainPos[i * 3 + 1] < 0) {
          rainPos[i * 3] = P.x + (Math.random() - 0.5) * 44;
          rainPos[i * 3 + 1] = P.y + 18 + Math.random() * 8;
          rainPos[i * 3 + 2] = P.z + (Math.random() - 0.5) * 44;
        }
      }
      rainGeo.attributes.position.needsUpdate = true;
    }

    // Camera modes (0 3rd Person, 1 1st Person, 2 Helmet, 3 Free Orbit)
    const sinY = Math.sin(P.yaw), cosY = Math.cos(P.yaw);
    if (P.camMode === 0) {
      const off = playerRig.cameraOffset;
      const dist = off.z + Math.min(1.6, speedKmh / 180);
      const rideY = P.suspY * 0.35 + (playerSpec.category === 'bike' ? P.wheelieAngle * 0.35 : 0);
      camera.position.set(P.x + sinY * dist - steer * 0.18, P.y + off.y + rideY, P.z + cosY * dist);
      camera.lookAt(P.x - sinY * 14, P.y + 1.12 + P.suspY * 0.2, P.z - cosY * 14);
    } else if (P.camMode === 1 || P.camMode === 2) {
      const off = P.camMode === 1 ? playerRig.cockpitOffset : playerRig.helmetOffset;
      const isCarCockpit = (playerSpec.category !== 'bike' && P.camMode === 1);
      // Slight forward offset inside car cockpit frames wheel emblem, glowing cluster & infotainment clearly
      const localX = off.x + Math.sin(playerSpec.category === 'bike' ? P.leanAngle : P.roll) * 0.12;
      const localY = off.y + P.suspY * 0.92 + (playerSpec.category === 'supercar' ? 0.03 : 0);
      const localZ = off.z + (isCarCockpit ? -0.02 : 0);
      const wx = P.x + localX * cosY + sinY * localZ;
      const wz = P.z - localX * sinY + cosY * localZ;
      const lookYaw = P.yaw + steer * 0.06;
      const lSin = Math.sin(lookYaw), lCos = Math.cos(lookYaw);
      const lookPitchOffset = isCarCockpit ? -1.85 : -0.95;
      const pitchLift = ((playerSpec.category === 'bike' ? P.wheelieAngle : 0) + P.pitch) * 18;
      const slopeLift = WD.getRoadSlope(P.z) * headingDir * 24;
      camera.position.set(wx, P.y + localY, wz);
      camera.lookAt(wx - lSin * 28, P.y + localY + lookPitchOffset + pitchLift + slopeLift, wz - lCos * 28);
    } else {
      const d = 6.5;
      camera.position.set(P.x + Math.sin(P.orbitYaw) * Math.cos(P.orbitPitch) * d, P.y + 1.4 + Math.sin(P.orbitPitch) * d, P.z + Math.cos(P.orbitYaw) * Math.cos(P.orbitPitch) * d);
      camera.lookAt(P.x, P.y + 1.0, P.z);
    }

    // Forza Horizon 5 dynamic speed FOV expansion & subtle high-speed road vibration
    const targetFov = 62 + Math.min(11, (speedKmh / 220) * 11);
    if (Math.abs(camera.fov - targetFov) > 0.08) {
      camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 6);
      camera.updateProjectionMatrix();
    }
    if (speedKmh > 125) {
      const roadShake = (Math.sin(timeSec * 42) + Math.cos(timeSec * 64)) * ((speedKmh - 125) * 0.00015);
      camera.position.y += roadShake;
    }

    // High-speed peripheral motion streaks overlay (Forza Horizon 5 speed rush)
    const speedFx = document.getElementById('speed-fx-overlay');
    if (speedFx) {
      if (speedKmh > 110) {
        speedFx.classList.add('speed-rush');
        const op = Math.min(0.85, (speedKmh - 110) / 120);
        speedFx.style.opacity = op.toFixed(2);
      } else {
        speedFx.classList.remove('speed-rush');
        speedFx.style.opacity = '0';
      }
    }

    // Audio synthesizer update
    AU.updateEngine(P.rpm, throttle, speedKmh, braking, playerSpec, playerMods, isRain, true);

    // Live GPS & Real Location HUD updates (streamlined for compact dock)
    const geo = WD.getInterpolatedGeo(P.z);
    const limit = WD.getSpeedLimit(P.z);
    document.getElementById('hud-loc-name').textContent = `📍 ${geo.nearest.name.replace(/^[^•]+•\s*/, '')}`;
    document.getElementById('hud-loc-ur').textContent = geo.nearest.ur;
    document.getElementById('hud-gps').textContent = `KM ${geo.km.toFixed(1)} / 375 • ALT ${geo.elevM}m`;
    document.getElementById('hud-limit').textContent = limit;

    // FORZA HORIZON 5 STYLE RACING SPEEDOMETER CLUSTER UPDATES
    const roundSpeed = Math.round(speedKmh);
    document.getElementById('hud-speed').textContent = String(roundSpeed).padStart(3, '0');
    document.getElementById('hud-gear').textContent = P.gear;

    const rpmRatio = Math.min(1, Math.max(0, P.rpm / playerSpec.redline));
    const needleEl = document.getElementById('hud-needle-group');
    if (needleEl) {
      const needleAngle = -130 + (rpmRatio * 260);
      needleEl.setAttribute('transform', `rotate(${needleAngle.toFixed(1)}, 80, 80)`);
    }
    const arcEl = document.getElementById('hud-rpm-arc');
    if (arcEl) {
      const strokeOffset = 276.8 - (rpmRatio * 276.8);
      arcEl.style.strokeDashoffset = strokeOffset.toFixed(1);
    }
    const speedoWrapEl = document.getElementById('hud-speedo-container');
    if (speedoWrapEl) {
      speedoWrapEl.classList.toggle('redline-active', rpmRatio > 0.90);
    }
    const rpmValEl = document.getElementById('hud-rpm-val');
    if (rpmValEl) {
      rpmValEl.textContent = `${(P.rpm / 1000).toFixed(1)}K RPM`;
    }

    const fPct = Math.round((P.fuelL / playerSpec.tankL) * 100);
    document.getElementById('hud-fuel-txt').textContent = `${fPct}%`;
    document.getElementById('hud-fuel-bar').style.width = `${fPct}%`;
    document.getElementById('hud-hp-txt').textContent = `${Math.round(P.health)}%`;
    document.getElementById('hud-hp-bar').style.width = `${P.health}%`;
    document.getElementById('hud-route-bar').style.width = `${(geo.km / WD.REAL_KM) * 100}%`;
    document.getElementById('hud-status-tag').textContent = `${Math.abs(P.steerPull) > 0.01 ? '⚠ PULL • ' : ''}${headingDir >= 0 ? 'M-2 NORTH' : 'M-2 SOUTH'} • PKR ${Math.round(save.pkr).toLocaleString()}`;

    renderer.render(scene, camera);
  }

  requestAnimationFrame(tick);
})();
