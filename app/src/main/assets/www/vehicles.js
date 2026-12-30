/* 18 Detailed 3D Vehicles & Live Modification Workshop Builder for MG Car & Bike Driving */
window.M2Vehicles = (function () {
  const PAINT_SWATCHES = [
    { name: 'Classic Red', hex: '#b91c1c' },
    { name: 'Motorway Green', hex: '#0d6e43' },
    { name: 'Pearl White', hex: '#f1f5f9' },
    { name: 'Obsidian Black', hex: '#14171c' },
    { name: 'Nardo Grey', hex: '#64748b' },
    { name: 'Racing Blue', hex: '#1d4ed8' },
    { name: 'Sunset Gold', hex: '#ca8a04' },
    { name: 'Exotic Lime', hex: '#65a30d' },
  ];

  const CATALOG = [
    // === BIKES (7) ===
    { id: 'cg125', name: 'Honda CG 125', category: 'bike', price: 0, maxSpeed: 130, accel: 11.8, brake: 15, torque: 0.72, tankL: 9.2, burnRate: 0.045, gears: 4, redline: 9200, color: '#b91c1c', sound: 'cg125', desc: 'Iconic OHV 4-stroke thump • Wheelie beast', wheelie: true, bikeStyle: 'cg' },
    { id: 'cg125se', name: 'Honda CG 125 SE', category: 'bike', price: 0, maxSpeed: 142, accel: 12.8, brake: 16, torque: 0.78, tankL: 9.2, burnRate: 0.048, gears: 5, redline: 9600, color: '#14171c', sound: 'cg125se', desc: '5-Speed Special Edition • Gold graphics', wheelie: true, bikeStyle: 'cg_se' },
    { id: 'cb150f', name: 'Honda CB 150F', category: 'bike', price: 0, maxSpeed: 148, accel: 13.4, brake: 18, torque: 0.90, tankL: 13.0, burnRate: 0.052, gears: 5, redline: 9500, color: '#1d4ed8', sound: 'cb150f', desc: 'Sport commuter • Smooth 150cc torque', wheelie: true, bikeStyle: 'sport' },
    { id: 'cg150', name: 'Honda CG 150 / CF', category: 'bike', price: 0, maxSpeed: 152, accel: 13.8, brake: 17, torque: 0.96, tankL: 12.5, burnRate: 0.054, gears: 5, redline: 9400, color: '#b91c1c', sound: 'cg150', desc: 'Muscular 150cc touring punch', wheelie: true, bikeStyle: 'cg_tall' },
    { id: 'gd110s', name: 'Suzuki GD 110S', category: 'bike', price: 0, maxSpeed: 118, accel: 9.8, brake: 14, torque: 0.65, tankL: 9.0, burnRate: 0.038, gears: 4, redline: 8800, color: '#64748b', sound: 'gd110s', desc: 'Silky cruiser-commuter • High mileage', wheelie: true, bikeStyle: 'cruiser' },
    { id: 'gs150', name: 'Suzuki GS 150', category: 'bike', price: 0, maxSpeed: 146, accel: 12.9, brake: 16, torque: 0.94, tankL: 12.0, burnRate: 0.050, gears: 5, redline: 9200, color: '#0d6e43', sound: 'gs150', desc: 'Classic twin-shock long-tour torque', wheelie: true, bikeStyle: 'tour' },
    { id: 'ybr125g', name: 'Yamaha YBR 125G', category: 'bike', price: 0, maxSpeed: 134, accel: 11.4, brake: 17, torque: 0.80, tankL: 13.0, burnRate: 0.044, gears: 5, redline: 9000, color: '#ca8a04', sound: 'ybr125g', desc: 'Adventure scrambler • Salt Range ready', wheelie: true, bikeStyle: 'adv' },

    // === HATCHBACKS & SEDANS (6) ===
    { id: 'alto', name: 'Suzuki Alto 660cc', category: 'car', price: 0, maxSpeed: 138, accel: 8.6, brake: 18, torque: 0.62, tankL: 27, burnRate: 0.042, gears: 5, redline: 6800, color: '#f1f5f9', sound: 'alto', desc: 'Featherweight 3-cyl kei-hatch • Ultra saver', bodyStyle: 'kei' },
    { id: 'wagonr', name: 'Suzuki Wagon-R', category: 'car', price: 0, maxSpeed: 152, accel: 10.1, brake: 19, torque: 0.78, tankL: 35, burnRate: 0.055, gears: 5, redline: 6600, color: '#64748b', sound: 'wagonr', desc: 'Tall-boy family hatch • Zippy in traffic', bodyStyle: 'tall' },
    { id: 'swift', name: 'Suzuki Swift', category: 'car', price: 0, maxSpeed: 178, accel: 12.8, brake: 22, torque: 0.96, tankL: 37, burnRate: 0.068, gears: 5, redline: 6700, color: '#1d4ed8', sound: 'swift', desc: 'Agile wide-stance hot hatch', bodyStyle: 'hatch' },
    { id: 'corolla', name: 'Toyota Corolla Grande', category: 'car', price: 0, maxSpeed: 205, accel: 14.0, brake: 24, torque: 1.12, tankL: 55, burnRate: 0.082, gears: 7, redline: 6500, color: '#f1f5f9', sound: 'corolla', desc: 'Smooth 1.8L M-2 highway cruiser', bodyStyle: 'sedan' },
    { id: 'civic', name: 'Honda Civic RS Turbo', category: 'car', price: 0, maxSpeed: 235, accel: 17.5, brake: 26, torque: 1.35, tankL: 47, burnRate: 0.095, gears: 7, redline: 6800, color: '#b91c1c', sound: 'civic', turbo: true, desc: 'Fastback VTEC Turbo • BOV whistle!', bodyStyle: 'fastback' },
    { id: 'yaris', name: 'Toyota Yaris', category: 'car', price: 0, maxSpeed: 185, accel: 12.4, brake: 22, torque: 0.98, tankL: 42, burnRate: 0.065, gears: 6, redline: 6400, color: '#14171c', sound: 'yaris', desc: 'Modern compact sedan • Balanced ride', bodyStyle: 'sedan' },

    // === SUVs, PICKUPS & SUPERCARS (5) ===
    { id: 'fortuner', name: 'Toyota Fortuner Legender', category: 'suv', price: 0, maxSpeed: 200, accel: 14.5, brake: 25, torque: 1.55, tankL: 80, burnRate: 0.125, gears: 6, redline: 4800, color: '#f1f5f9', sound: 'diesel_suv', desc: 'Commanding Legender diesel torque', bodyStyle: 'suv' },
    { id: 'hilux', name: 'Toyota Hilux Revo', category: 'suv', price: 0, maxSpeed: 192, accel: 13.8, brake: 24, torque: 1.58, tankL: 80, burnRate: 0.128, gears: 6, redline: 4600, color: '#14171c', sound: 'diesel_suv', desc: 'Rugged double-cab • Off-road trail king', bodyStyle: 'pickup' },
    { id: 'landcruiser', name: 'Toyota Land Cruiser V8', category: 'suv', price: 0, maxSpeed: 222, accel: 16.8, brake: 27, torque: 1.95, tankL: 93, burnRate: 0.155, gears: 8, redline: 5400, color: '#14171c', sound: 'v8', desc: 'Deep V8 rumble • Unstoppable Salt Range climber', bodyStyle: 'lc_suv' },
    { id: 'gtr', name: 'Nissan GT-R R35', category: 'supercar', price: 0, maxSpeed: 315, accel: 27.0, brake: 34, torque: 2.15, tankL: 74, burnRate: 0.180, gears: 6, redline: 7200, color: '#64748b', sound: 'gtr', turbo: true, desc: 'Twin-turbo VR38 Godzilla • Loud BOV', bodyStyle: 'gtr' },
    { id: 'huracan', name: 'Lamborghini Huracán', category: 'supercar', price: 0, maxSpeed: 332, accel: 29.0, brake: 36, torque: 2.22, tankL: 83, burnRate: 0.195, gears: 7, redline: 8600, color: '#65a30d', sound: 'v10', desc: 'Screaming V10 exotic • Track aerodynamics', bodyStyle: 'wedge' },
  ];

  const DEFAULT_MODS = {
    paint: null,
    // Bike mods
    rimStyle: 'spoke',        // 'spoke' | 'black_alloy' | 'gold_alloy'
    tailBracket: 'stock',     // 'stock' | 'short' | 'lifted'
    nfcMeter: true,           // false | true (glowing NFC digital meter!)
    exhaust: 'stock',         // 'stock' | 'whistler' | 'straight'
    // Car mods
    spoiler: 'none',          // 'none' | 'lip' | 'gt'
    tint: 'medium',           // 'clear' | 'medium' | 'limo'
    engineStage: 0,           // 0 | 1 | 2
  };

  function getSpec(id) {
    return CATALOG.find(v => v.id === id) || CATALOG[0];
  }

  function makeWheel(radius, width, rimStyle, isBike) {
    const g = new THREE.Group();
    // High-performance tire rubber with tread wall
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x141619, roughness: 0.88, metalness: 0.08 });
    const tire = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.80, radius * 0.21, 10, 20), tireMat);
    tire.rotation.y = Math.PI / 2;
    g.add(tire);

    // Drilled steel brake rotor disc (Forza Horizon 5 racing wheel assembly)
    const discMat = new THREE.MeshStandardMaterial({ color: 0xc4cbd4, roughness: 0.22, metalness: 0.95 });
    const brakeDisc = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.60, radius * 0.60, width * 0.22, 16), discMat);
    brakeDisc.rotation.z = Math.PI / 2;
    g.add(brakeDisc);

    // Brembo-style crimson red sports brake caliper
    const caliperMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.25, metalness: 0.65 });
    const caliper = new THREE.Mesh(new THREE.BoxGeometry(width * 0.38, radius * 0.36, radius * 0.22), caliperMat);
    caliper.position.set(0, radius * 0.42, 0);
    g.add(caliper);

    // High-gloss alloy rim with specular clearcoat
    const rimCol = rimStyle === 'gold_alloy' ? 0xeab308 : rimStyle === 'black_alloy' ? 0x181c22 : 0xdbe2ea;
    const rimMat = new THREE.MeshStandardMaterial({ color: rimCol, roughness: rimStyle === 'black_alloy' ? 0.22 : 0.14, metalness: 0.92 });
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.22, radius * 0.22, width * 0.92, 12), rimMat);
    hub.rotation.z = Math.PI / 2;
    g.add(hub);

    const rimRing = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.62, radius * 0.06, 8, 18), rimMat);
    rimRing.rotation.y = Math.PI / 2;
    g.add(rimRing);

    const spokeCount = rimStyle === 'spoke' ? (isBike ? 10 : 5) : (rimStyle === 'black_alloy' ? 6 : 5);
    const spokeThick = rimStyle === 'spoke' && isBike ? 0.016 : radius * 0.088;
    for (let i = 0; i < spokeCount; i++) {
      const sp = new THREE.Mesh(new THREE.BoxGeometry(width * 0.28, radius * 1.18, spokeThick), rimMat);
      sp.rotation.x = (i / spokeCount) * Math.PI;
      g.add(sp);
    }
    return g;
  }

  function buildBike(spec, mods, crew) {
    const CH = window.M2Characters;
    const root = new THREE.Group();
    const leanPivot = new THREE.Group();
    const wheeliePivot = new THREE.Group();
    // Rear wheel sits at z = +0.72 so wheelie pitches around rear axle cleanly!
    wheeliePivot.position.set(0, 0.36, 0.72);
    leanPivot.add(wheeliePivot);
    root.add(leanPivot);

    const chassis = new THREE.Group();
    chassis.position.set(0, -0.36, -0.72);
    wheeliePivot.add(chassis);

    const paintHex = mods.paint || spec.color;
    // Forza Horizon 5 showcase metallic clearcoat bike paint
    const bodyMat = new THREE.MeshStandardMaterial({ color: paintHex, roughness: 0.18, metalness: 0.58 });
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x14171c, roughness: 0.48, metalness: 0.55 });
    const chromeMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.08, metalness: 0.98 });
    const seatMat = new THREE.MeshStandardMaterial({ color: 0x181513, roughness: 0.88, metalness: 0.04 });

    const bodyPanels = [];
    const wheels = [];

    const wR = spec.bikeStyle === 'adv' ? 0.36 : 0.33;
    const wheelGroup = new THREE.Group();
    root.add(wheelGroup);
    const frontW = makeWheel(wR, 0.09, mods.rimStyle, true);
    frontW.position.set(0, wR, -0.74);
    const rearW = makeWheel(wR, 0.11, mods.rimStyle, true);
    rearW.position.set(0, wR, 0.72);
    wheelGroup.add(frontW, rearW);
    wheels.push(frontW, rearW);

    // Front forks & triple clamp
    const forkGroup = new THREE.Group();
    forkGroup.position.set(0, 0.34, -0.74);
    for (const sx of [-0.09, 0.09]) {
      const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.02, 0.78, 8), chromeMat);
      tube.position.set(sx, 0.36, 0.14);
      tube.rotation.x = -0.32;
      forkGroup.add(tube);
    }
    const mudY = spec.bikeStyle === 'adv' ? 0.54 : 0.38;
    const mud = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.05, 0.42), spec.bikeStyle === 'adv' ? bodyMat : chromeMat);
    mud.position.set(0, mudY, -0.02);
    forkGroup.add(mud);
    bodyPanels.push(mud);
    chassis.add(forkGroup);

    // Handlebars & grips
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.72, 8), chromeMat);
    bar.rotation.z = Math.PI / 2;
    bar.position.set(0, 1.06, -0.44);
    chassis.add(bar);
    for (const sx of [-0.34, 0.34]) {
      const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.12, 8), seatMat);
      grip.rotation.z = Math.PI / 2;
      grip.position.set(sx, 1.06, -0.44);
      chassis.add(grip);
    }
    // Side mirrors
    for (const sx of [-0.28, 0.28]) {
      const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.18, 6), frameMat);
      stalk.position.set(sx, 1.15, -0.44);
      stalk.rotation.z = sx > 0 ? -0.35 : 0.35;
      chassis.add(stalk);
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.07, 0.02), frameMat);
      m.position.set(sx * 1.18, 1.24, -0.44);
      chassis.add(m);
    }

    // Frame + OHV engine block
    const spine = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.09, 1.05), frameMat);
    spine.position.set(0, 0.74, 0.02);
    chassis.add(spine);
    const eng = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.32, 0.36), chromeMat);
    eng.position.set(0, 0.44, -0.05);
    chassis.add(eng);
    const cylHead = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.24, 0.20), new THREE.MeshStandardMaterial({ color: 0xb8c2cc, roughness: 0.4, metalness: 0.8 }));
    cylHead.position.set(0, 0.62, -0.14);
    cylHead.rotation.x = -0.18;
    chassis.add(cylHead);

    // Fuel Tank
    const tankH = spec.bikeStyle === 'sport' ? 0.28 : 0.24;
    const tankW = spec.bikeStyle === 'sport' ? 0.34 : 0.28;
    const tank = new THREE.Mesh(new THREE.BoxGeometry(tankW, tankH, 0.56), bodyMat);
    tank.position.set(0, 0.88, -0.16);
    chassis.add(tank);
    bodyPanels.push(tank);

    const stripeMat = new THREE.MeshStandardMaterial({ color: spec.bikeStyle === 'cg_se' ? 0xfacc15 : 0xf8fafc, roughness: 0.3, metalness: 0.5 });
    const brand = window.M2Textures.getBrandFromId(spec.id);
    const tankLogoMat = new THREE.MeshBasicMaterial({ map: window.M2Textures.getBrandLogoTexture(brand) });
    for (const sx of [-tankW / 2 - 0.005, tankW / 2 + 0.005]) {
      const st = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.045, 0.44), stripeMat);
      st.position.set(sx, 0.89, -0.16);
      chassis.add(st);
      const badge = new THREE.Mesh(new THREE.PlaneGeometry(0.11, 0.11), tankLogoMat);
      badge.position.set(sx + (sx > 0 ? 0.008 : -0.008), 0.90, -0.22);
      badge.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
      chassis.add(badge);
    }
    // Steering stem logo cap visible in 1st-person bike view
    const stemBadge = new THREE.Mesh(new THREE.PlaneGeometry(0.08, 0.08), tankLogoMat);
    stemBadge.position.set(0, 1.075, -0.43);
    stemBadge.rotation.x = -Math.PI / 2 + 0.3;
    chassis.add(stemBadge);
    // Brake & clutch levers
    for (const sx of [-0.26, 0.26]) {
      const lev = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.014, 0.018), chromeMat);
      lev.position.set(sx, 1.055, -0.49);
      chassis.add(lev);
    }

    const sideCover = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.19, 0.26), bodyMat);
    sideCover.position.set(0, 0.68, 0.18);
    chassis.add(sideCover);
    bodyPanels.push(sideCover);

    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.11, 0.78), seatMat);
    seat.position.set(0, 0.82, 0.48);
    chassis.add(seat);

    for (const sx of [-0.14, 0.14]) {
      const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.36, 8), chromeMat);
      sh.position.set(sx, 0.56, 0.64);
      sh.rotation.x = 0.28;
      chassis.add(sh);
    }

    // Exhaust / Silencer MOD
    let exLen = 0.92, exRad = 0.046, exCol = 0xdbe2ea, exTilt = 0.06;
    if (mods.exhaust === 'whistler') { exLen = 1.08; exRad = 0.052; exCol = 0xe8edf5; exTilt = 0.11; }
    if (mods.exhaust === 'straight') { exLen = 0.66; exRad = 0.064; exCol = 0x3b3532; exTilt = 0.18; }
    const exMat = new THREE.MeshStandardMaterial({ color: exCol, roughness: 0.15, metalness: 0.92 });
    const exPipe = new THREE.Mesh(new THREE.CylinderGeometry(exRad, exRad * 0.78, exLen, 10), exMat);
    exPipe.rotation.x = Math.PI / 2 - exTilt;
    exPipe.position.set(0.17, 0.38 + exTilt * 0.4, 0.36 + (exLen - 0.92) * 0.3);
    chassis.add(exPipe);
    if (mods.exhaust === 'straight') {
      const burnt = new THREE.Mesh(new THREE.CylinderGeometry(exRad * 1.04, exRad * 1.02, 0.10, 10), new THREE.MeshStandardMaterial({ color: 0x3b82f6, emissive: 0x7c3aed, emissiveIntensity: 0.4, metalness: 0.9, roughness: 0.2 }));
      burnt.rotation.x = Math.PI / 2 - exTilt;
      burnt.position.set(0.17, 0.48, 0.64);
      chassis.add(burnt);
    }

    const hlMat = new THREE.MeshStandardMaterial({ color: 0xfffbe6, emissive: 0xfff3b0, emissiveIntensity: 1.6, roughness: 0.1 });
    const hlHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.08, 0.11, 12), frameMat);
    hlHousing.rotation.x = Math.PI / 2;
    hlHousing.position.set(0, 0.92, -0.58);
    chassis.add(hlHousing);
    const hlLens = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.088, 0.02, 12), hlMat);
    hlLens.rotation.x = Math.PI / 2;
    hlLens.position.set(0, 0.92, -0.635);
    chassis.add(hlLens);

    let tailY = 0.78, tailZ = 0.90, tailTilt = 0;
    if (mods.tailBracket === 'short') { tailY = 0.84; tailZ = 0.80; tailTilt = -0.35; }
    if (mods.tailBracket === 'lifted') { tailY = 0.94; tailZ = 0.92; tailTilt = -0.65; }
    const rearFender = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.04, 0.28), chromeMat);
    rearFender.position.set(0, tailY - 0.04, tailZ - 0.06);
    rearFender.rotation.x = tailTilt;
    chassis.add(rearFender);
    const tlMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, emissive: 0xef4444, emissiveIntensity: 0.9, roughness: 0.2 });
    const tailLight = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.065, 0.05), tlMat);
    tailLight.position.set(0, tailY, tailZ + 0.04);
    chassis.add(tailLight);

    const indMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xf59e0b, emissiveIntensity: 0, roughness: 0.2 });
    for (const sx of [-0.14, 0.14]) {
      const ind = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.04, 0.045), indMat);
      ind.position.set(sx, tailY - 0.02, tailZ);
      chassis.add(ind);
    }

    let nfcPodMesh = null;
    if (mods.nfcMeter) {
      const podFrame = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 0.05), frameMat);
      podFrame.position.set(0, 1.09, -0.49);
      podFrame.rotation.x = -0.55;
      chassis.add(podFrame);
      const screenMat = new THREE.MeshBasicMaterial({ map: M2Textures.getNfcMeterTexture(0, 1200, 'N', 100) });
      nfcPodMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.21, 0.095), screenMat);
      nfcPodMesh.position.set(0, 1.095, -0.46);
      nfcPodMesh.rotation.x = -0.55;
      chassis.add(nfcPodMesh);
    } else {
      for (const sx of [-0.055, 0.055]) {
        const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.04, 10), chromeMat);
        dial.rotation.x = Math.PI / 2 - 0.5;
        dial.position.set(sx, 1.08, -0.49);
        chassis.add(dial);
      }
    }

    // === PLAYER RIDER & OPTIONAL REAR PILLION NPC ===
    const crewRigs = [];
    if (CH) {
      const safeCrew = crew || CH.DEFAULT_CREW;
      const driverPreset = CH.resolveDriverPreset(safeCrew, true);
      const driverRig = CH.buildCharacter(driverPreset, 'bike_driver');
      driverRig.root.position.set(0, 0.84, 0.22);
      driverRig.isDriver = true;
      driverRig.baseY = 0.84;
      chassis.add(driverRig.root);
      crewRigs.push(driverRig);

      if (safeCrew.passengerMode && safeCrew.passengerMode !== 'off') {
        const seats = CH.ensureDistinctSeats(safeCrew);
        const pillionPreset = CH.getPreset(seats.pillion);
        const pillionRig = CH.buildCharacter(pillionPreset, 'bike_pillion');
        pillionRig.root.position.set(0, 0.86, 0.66);
        pillionRig.isDriver = false;
        pillionRig.baseY = 0.86;
        chassis.add(pillionRig.root);
        crewRigs.push(pillionRig);
      }
    }

    const headLight = new THREE.PointLight(0xfff4c2, 0, 26);
    headLight.position.set(0, 1.0, -2.5);
    chassis.add(headLight);

    const driverHeadRef = crewRigs.length ? crewRigs[0].headPivot : null;
    return {
      root, leanPivot, wheeliePivot, chassis, bodyPanels, wheels, wheelGroup,
      headlightMats: [hlMat], brakeLightMat: tlMat, indicatorMat: indMat,
      headLight, nfcPodMesh, dashClusterMesh: null, crewRigs, steeringWheel: null,
      driverHeadRef, brand, isSport: false,
      susp: { stiff: spec.bikeStyle === 'adv' ? 38 : 48, damp: 6.2, rollMul: 0.0, diveMul: 0.14, travel: 0.09 },
      cameraOffset: new THREE.Vector3(0, 2.20, 4.5),
      cockpitOffset: new THREE.Vector3(0, 1.42, -0.06),
      helmetOffset: new THREE.Vector3(0, 1.54, 0.04),
      radius: 0.75,
    };
  }

  function buildCar(spec, mods, crew) {
    const CH = window.M2Characters;
    const root = new THREE.Group();
    const leanPivot = new THREE.Group();
    const wheeliePivot = new THREE.Group();
    const chassis = new THREE.Group();
    leanPivot.add(wheeliePivot);
    wheeliePivot.add(chassis);
    root.add(leanPivot);

    const paintHex = mods.paint || spec.color;
    const isSuper = spec.category === 'supercar';
    const isSuv = spec.category === 'suv';
    // Forza Horizon 5 automotive clearcoat metallic lacquer
    const bodyMat = new THREE.MeshStandardMaterial({
      color: paintHex,
      roughness: isSuper ? 0.12 : (isSuv ? 0.20 : 0.15),
      metalness: isSuper ? 0.78 : (isSuv ? 0.52 : 0.65),
    });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0x12151a, roughness: 0.55, metalness: 0.35 });
    const chromeMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.08, metalness: 0.98 });
    // Forza Horizon 5 crystalline smoked glass with high-specular sheen
    const tintOpacity = mods.tint === 'limo' ? 0.68 : mods.tint === 'clear' ? 0.18 : 0.32;
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0x07111e,
      roughness: 0.05,
      metalness: 0.85,
      transparent: true,
      opacity: tintOpacity,
      depthWrite: false,
      side: THREE.DoubleSide
    });

    // Dimensions tailored per body style
    let W = 1.82, H = 0.56, L = 4.35, cabW = 1.58, cabH = 0.54, cabL = 2.05, cabZ = 0.22, groundY = 0.30, wR = 0.33;
    if (spec.bodyStyle === 'kei') { W = 1.48; H = 0.52; L = 3.35; cabW = 1.38; cabH = 0.68; cabL = 2.05; cabZ = 0.28; wR = 0.27; groundY = 0.26; }
    else if (spec.bodyStyle === 'tall') { W = 1.62; H = 0.56; L = 3.60; cabW = 1.50; cabH = 0.76; cabL = 2.25; cabZ = 0.26; wR = 0.29; groundY = 0.28; }
    else if (spec.bodyStyle === 'hatch') { W = 1.74; H = 0.54; L = 3.88; cabW = 1.52; cabH = 0.56; cabL = 2.0; cabZ = 0.30; wR = 0.31; groundY = 0.28; }
    else if (spec.bodyStyle === 'fastback') { W = 1.84; H = 0.50; L = 4.55; cabW = 1.56; cabH = 0.48; cabL = 2.22; cabZ = 0.24; wR = 0.33; groundY = 0.26; }
    else if (spec.bodyStyle === 'suv' || spec.bodyStyle === 'lc_suv') {
      W = spec.bodyStyle === 'lc_suv' ? 2.04 : 1.92;
      H = 0.74; L = spec.bodyStyle === 'lc_suv' ? 4.95 : 4.75;
      cabW = W - 0.16; cabH = 0.72; cabL = spec.bodyStyle === 'lc_suv' ? 3.25 : 2.95; cabZ = 0.38;
      wR = 0.42; groundY = 0.46;
    } else if (spec.bodyStyle === 'pickup') {
      W = 1.90; H = 0.70; L = 5.10; cabW = 1.72; cabH = 0.66; cabL = 1.95; cabZ = -0.25;
      wR = 0.41; groundY = 0.45;
    } else if (spec.bodyStyle === 'gtr') {
      W = 1.92; H = 0.48; L = 4.65; cabW = 1.56; cabH = 0.44; cabL = 1.90; cabZ = 0.20;
      wR = 0.34; groundY = 0.24;
    } else if (spec.bodyStyle === 'wedge') {
      W = 1.98; H = 0.38; L = 4.55; cabW = 1.62; cabH = 0.36; cabL = 1.75; cabZ = 0.05;
      wR = 0.33; groundY = 0.21;
    }

    const bodyPanels = [];
    const lowerBody = new THREE.Mesh(new THREE.BoxGeometry(W, H, L), bodyMat);
    lowerBody.position.set(0, groundY + H / 2, 0);
    lowerBody.castShadow = true;
    chassis.add(lowerBody);
    bodyPanels.push(lowerBody);

    // Front splitter / bumper skirt
    const bumper = new THREE.Mesh(new THREE.BoxGeometry(W + 0.03, 0.16, 0.32), trimMat);
    bumper.position.set(0, groundY + 0.10, -L / 2 + 0.08);
    chassis.add(bumper);

    // === HOLLOW INTERIOR CABIN (so Player Driver & NPC Passengers are clearly visible!) ===
    const cabBaseY = groundY + H;
    const roofY = cabBaseY + cabH - 0.04;
    const roof = new THREE.Mesh(new THREE.BoxGeometry(cabW * 0.98, 0.065, cabL * 0.92), bodyMat);
    roof.position.set(0, roofY, cabZ);
    chassis.add(roof);
    bodyPanels.push(roof);

    // Slim A, B, and C Pillars framing windshield & side windows
    const pillarZList = [-cabL * 0.44, 0.02, cabL * 0.44];
    for (const sx of [-cabW / 2 + 0.045, cabW / 2 - 0.045]) {
      pillarZList.forEach((pz, pIdx) => {
        const pil = new THREE.Mesh(new THREE.BoxGeometry(0.065, cabH, 0.075), trimMat);
        pil.position.set(sx, cabBaseY + cabH / 2 - 0.03, cabZ + pz);
        if (pIdx === 0) pil.rotation.x = 0.24;
        else if (pIdx === 2) pil.rotation.x = -0.18;
        chassis.add(pil);
      });
    }

    // Interior dashboard, realistic binnacle, infotainment, gear console, rear-view mirror & RHD seats
    const brand = window.M2Textures.getBrandFromId(spec.id);
    const isSport = (isSuper || spec.id === 'civic');
    const seatFabric = new THREE.MeshStandardMaterial({ color: isSport ? 0x1b1d22 : 0x2a2724, roughness: 0.9 });
    const dashMat = new THREE.MeshStandardMaterial({ color: 0x14171c, roughness: 0.62, metalness: 0.12 });
    const accentTrim = new THREE.MeshStandardMaterial({ color: isSport ? 0xdc2626 : 0x94a3b8, roughness: 0.35, metalness: 0.65 });

    // Multi-tiered sculpted dashboard cowl
    const dashZ = cabZ - cabL * 0.36;
    const dash = new THREE.Mesh(new THREE.BoxGeometry(cabW - 0.12, 0.24, 0.36), dashMat);
    dash.position.set(0, cabBaseY + 0.07, dashZ);
    chassis.add(dash);
    const dashTop = new THREE.Mesh(new THREE.BoxGeometry(cabW - 0.12, 0.04, 0.38), new THREE.MeshStandardMaterial({ color: 0x1f242c, roughness: 0.75 }));
    dashTop.position.set(0, cabBaseY + 0.20, dashZ);
    chassis.add(dashTop);
    const trimStrip = new THREE.Mesh(new THREE.BoxGeometry(cabW - 0.16, 0.022, 0.02), accentTrim);
    trimStrip.position.set(0, cabBaseY + 0.13, dashZ + 0.185);
    chassis.add(trimStrip);

    // Inner door cards
    for (const sx of [-cabW / 2 + 0.04, cabW / 2 - 0.04]) {
      const doorCard = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.34, cabL * 0.80), dashMat);
      doorCard.position.set(sx, cabBaseY - 0.02, cabZ);
      chassis.add(doorCard);
    }

    const hasRearBench = (spec.bodyStyle !== 'wedge' && cabL > 1.85);
    const frontSeatZ = cabZ - (hasRearBench ? cabL * 0.11 : cabL * 0.02);
    const rearSeatZ = cabZ + cabL * 0.26;
    const seatXOff = cabW * 0.255;

    // Hooded instrument cluster screen (facing right-side driver!)
    const clusterHood = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.18, 0.16), dashMat);
    clusterHood.position.set(seatXOff, cabBaseY + 0.23, dashZ + 0.09);
    chassis.add(clusterHood);
    const dashClusterMat = new THREE.MeshBasicMaterial({ map: window.M2Textures.getDashClusterTexture(0, 1100, 'N', 1.0, brand, isSport) });
    const dashClusterMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.41, 0.13), dashClusterMat);
    dashClusterMesh.position.set(seatXOff, cabBaseY + 0.225, dashZ + 0.175);
    chassis.add(dashClusterMesh);

    // Center infotainment touchscreen + AC vents + gear shifter console
    const infoScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.28, 0.17),
      new THREE.MeshBasicMaterial({ map: window.M2Textures.getInfotainmentTexture(brand) })
    );
    infoScreen.position.set(0, cabBaseY + 0.23, dashZ + 0.185);
    infoScreen.rotation.x = -0.10;
    chassis.add(infoScreen);
    const consoleBox = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 0.85), dashMat);
    consoleBox.position.set(0, cabBaseY - 0.08, frontSeatZ - 0.10);
    chassis.add(consoleBox);
    const shifter = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.018, 0.18, 8), chromeMat);
    shifter.position.set(0, cabBaseY + 0.09, frontSeatZ - 0.24);
    chassis.add(shifter);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), accentTrim);
    knob.position.set(0, cabBaseY + 0.18, frontSeatZ - 0.24);
    chassis.add(knob);

    // Rear-view mirror hanging at top center of windshield
    const rvmStalk = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.08, 6), trimMat);
    rvmStalk.position.set(0, roofY - 0.06, cabZ - cabL * 0.34);
    chassis.add(rvmStalk);
    const rvm = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.075, 0.03), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.1, metalness: 0.85 }));
    rvm.position.set(0, roofY - 0.11, cabZ - cabL * 0.34);
    chassis.add(rvm);

    // Front bucket seats + headrests
    for (const sx of [-seatXOff, seatXOff]) {
      const sBack = new THREE.Mesh(new THREE.BoxGeometry(0.38, cabH * 0.46, 0.08), seatFabric);
      sBack.position.set(sx, cabBaseY + cabH * 0.16, frontSeatZ + 0.16);
      chassis.add(sBack);
      const hr = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.13, 0.07), seatFabric);
      hr.position.set(sx, cabBaseY + cabH * 0.46, frontSeatZ + 0.16);
      chassis.add(hr);
    }
    if (hasRearBench) {
      const rBack = new THREE.Mesh(new THREE.BoxGeometry(cabW - 0.24, cabH * 0.44, 0.09), seatFabric);
      rBack.position.set(0, cabBaseY + cabH * 0.15, rearSeatZ + 0.18);
      chassis.add(rBack);
      for (const sx of [-seatXOff, seatXOff]) {
        const rhr = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.11, 0.07), seatFabric);
        rhr.position.set(sx, cabBaseY + cabH * 0.43, rearSeatZ + 0.18);
        chassis.add(rhr);
      }
    }

    // Detailed 3-Spoke Right-Hand-Drive Steering Wheel with AUTHENTIC BRAND LOGO EMBLEM!
    const steeringWheel = new THREE.Group();
    steeringWheel.position.set(seatXOff, cabBaseY + 0.20, frontSeatZ - 0.31);
    steeringWheel.rotation.x = -0.30;
    const swRim = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.021, 10, 22), new THREE.MeshStandardMaterial({ color: 0x111418, roughness: 0.55 }));
    const swSpokeL = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.036, 0.022), accentTrim);
    const swSpokeB = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.145, 0.022), accentTrim);
    swSpokeB.position.set(0, -0.07, 0);
    const swPad = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.036, 16), new THREE.MeshStandardMaterial({ color: 0x181c22, roughness: 0.5 }));
    swPad.rotation.x = Math.PI / 2;
    swPad.position.set(0, 0, 0.012);
    const swLogo = new THREE.Mesh(
      new THREE.PlaneGeometry(0.095, 0.095),
      new THREE.MeshBasicMaterial({ map: window.M2Textures.getBrandLogoTexture(brand) })
    );
    swLogo.position.set(0, 0, 0.034);
    steeringWheel.add(swRim, swSpokeL, swSpokeB, swPad, swLogo);
    chassis.add(steeringWheel);

    // Steering column shaft & top red centering stripe on sports cars
    const colShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.044, 0.18, 8), dashMat);
    colShaft.rotation.x = Math.PI / 2 - 0.30;
    colShaft.position.set(seatXOff, cabBaseY + 0.18, frontSeatZ - 0.40);
    chassis.add(colShaft);
    if (isSport) {
      const topMark = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.046, 0.046), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
      topMark.position.set(0, 0.155, 0);
      steeringWheel.add(topMark);
    }

    // === PLAYER DRIVER & DISTINCT NPC PASSENGERS ===
    const crewRigs = [];
    if (CH) {
      const safeCrew = crew || CH.DEFAULT_CREW;
      const seatMap = CH.ensureDistinctSeats(safeCrew);
      const seatScale = isSuper ? 0.72 : (spec.bodyStyle === 'kei' || spec.bodyStyle === 'tall') ? 0.88 : 0.86;
      const hipY = cabBaseY - (isSuper ? 0.18 : 0.11);

      // Right Front: Player Driver
      const driverRig = CH.buildCharacter(CH.resolveDriverPreset(safeCrew, false), 'car_driver');
      driverRig.root.scale.multiplyScalar(seatScale);
      driverRig.root.position.set(seatXOff, hipY, frontSeatZ);
      driverRig.isDriver = true;
      driverRig.baseY = hipY;
      chassis.add(driverRig.root);
      crewRigs.push(driverRig);

      // Left Front NPC Passenger
      if (safeCrew.passengerMode === 'front' || safeCrew.passengerMode === 'all') {
        const lfRig = CH.buildCharacter(CH.getPreset(seatMap.leftFront), 'car_pass');
        lfRig.root.scale.multiplyScalar(seatScale);
        lfRig.root.position.set(-seatXOff, hipY, frontSeatZ);
        lfRig.isDriver = false;
        lfRig.baseY = hipY;
        chassis.add(lfRig.root);
        crewRigs.push(lfRig);
      }

      // Rear Bench NPC Passengers (distinct from driver & left-front!)
      if (hasRearBench && safeCrew.passengerMode === 'all') {
        const rlRig = CH.buildCharacter(CH.getPreset(seatMap.rearLeft), 'car_pass');
        rlRig.root.scale.multiplyScalar(seatScale * 0.96);
        rlRig.root.position.set(-seatXOff, hipY + 0.02, rearSeatZ);
        rlRig.isDriver = false;
        rlRig.baseY = hipY + 0.02;
        chassis.add(rlRig.root);
        crewRigs.push(rlRig);

        const rrRig = CH.buildCharacter(CH.getPreset(seatMap.rearRight), 'car_pass');
        rrRig.root.scale.multiplyScalar(seatScale * 0.96);
        rrRig.root.position.set(seatXOff, hipY + 0.02, rearSeatZ);
        rrRig.isDriver = false;
        rrRig.baseY = hipY + 0.02;
        chassis.add(rrRig.root);
        crewRigs.push(rrRig);
      }
    }

    // Transparent tinted glass panes (drawn last inside cabin so occupants show clearly!)
    const fGlass = new THREE.Mesh(new THREE.PlaneGeometry(cabW - 0.10, cabH * 0.88), glassMat);
    fGlass.position.set(0, cabBaseY + cabH * 0.44, cabZ - cabL * 0.44);
    fGlass.rotation.x = 0.24;
    chassis.add(fGlass);
    const rGlass = new THREE.Mesh(new THREE.PlaneGeometry(cabW - 0.10, cabH * 0.84), glassMat);
    rGlass.position.set(0, cabBaseY + cabH * 0.44, cabZ + cabL * 0.44);
    rGlass.rotation.y = Math.PI;
    rGlass.rotation.x = 0.18;
    chassis.add(rGlass);
    for (const sx of [-cabW / 2 + 0.02, cabW / 2 - 0.02]) {
      const sGlass = new THREE.Mesh(new THREE.PlaneGeometry(cabL * 0.84, cabH * 0.78), glassMat);
      sGlass.position.set(sx, cabBaseY + cabH * 0.45, cabZ);
      sGlass.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
      chassis.add(sGlass);
    }

    // Pickup bed roll-bar
    if (spec.bodyStyle === 'pickup') {
      const bedFloor = new THREE.Mesh(new THREE.BoxGeometry(W - 0.14, 0.12, 1.65), trimMat);
      bedFloor.position.set(0, groundY + H + 0.02, 1.55);
      chassis.add(bedFloor);
      for (const sx of [-0.72, 0.72]) {
        const rb = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.65, 8), chromeMat);
        rb.position.set(sx, groundY + H + 0.34, 0.85);
        chassis.add(rb);
      }
      const rbTop = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.48, 8), chromeMat);
      rbTop.rotation.z = Math.PI / 2;
      rbTop.position.set(0, groundY + H + 0.66, 0.85);
      chassis.add(rbTop);
    }

    // Front Grille
    const grille = new THREE.Mesh(new THREE.BoxGeometry(W * 0.56, H * 0.38, 0.06), isSuv ? chromeMat : trimMat);
    grille.position.set(0, groundY + H * 0.42, -L / 2 - 0.01);
    chassis.add(grille);

    // Headlights
    const hlMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff3c4, emissiveIntensity: 1.5, roughness: 0.1 });
    for (const sx of [-W * 0.36, W * 0.36]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(W * 0.20, 0.11, 0.08), hlMat);
      hl.position.set(sx, groundY + H * 0.68, -L / 2 + 0.01);
      chassis.add(hl);
    }

    // Taillights (quad round for GT-R R35!)
    const tlMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, emissive: 0xef4444, emissiveIntensity: 0.9, roughness: 0.15 });
    if (spec.bodyStyle === 'gtr') {
      for (const sx of [-0.66, -0.44, 0.44, 0.66]) {
        const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.06, 12), tlMat);
        ring.rotation.x = Math.PI / 2;
        ring.position.set(sx, groundY + H * 0.68, L / 2 + 0.01);
        chassis.add(ring);
      }
    } else {
      for (const sx of [-W * 0.36, W * 0.36]) {
        const tl = new THREE.Mesh(new THREE.BoxGeometry(W * 0.24, 0.12, 0.06), tlMat);
        tl.position.set(sx, groundY + H * 0.68, L / 2 + 0.01);
        chassis.add(tl);
      }
    }

    // Hazards / Indicators
    const indMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xf59e0b, emissiveIntensity: 0, roughness: 0.2 });
    for (const sx of [-W * 0.44, W * 0.44]) {
      const ind = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.07, 0.07), indMat);
      ind.position.set(sx, groundY + H * 0.42, L / 2 + 0.01);
      chassis.add(ind);
      const indF = ind.clone();
      indF.position.z = -L / 2 - 0.01;
      chassis.add(indF);
    }

    // Rear Spoiler / GT Wing (MOD!)
    const activeSpoiler = isSuper && mods.spoiler === 'none' ? 'gt' : mods.spoiler;
    if (activeSpoiler === 'lip') {
      const lip = new THREE.Mesh(new THREE.BoxGeometry(W * 0.78, 0.055, 0.16), bodyMat);
      lip.position.set(0, groundY + H + 0.04, L / 2 - 0.14);
      chassis.add(lip);
    } else if (activeSpoiler === 'gt') {
      const wingMat = new THREE.MeshStandardMaterial({ color: 0x11151a, roughness: 0.22, metalness: 0.75 });
      for (const sx of [-W * 0.30, W * 0.30]) {
        const strut = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.28, 0.16), wingMat);
        strut.position.set(sx, groundY + H + 0.14, L / 2 - 0.22);
        chassis.add(strut);
      }
      const blade = new THREE.Mesh(new THREE.BoxGeometry(W * 0.96, 0.045, 0.28), wingMat);
      blade.position.set(0, groundY + H + 0.28, L / 2 - 0.20);
      blade.rotation.x = 0.08;
      chassis.add(blade);
    }

    // Dual/quad exhaust tips
    const exCount = isSuper || spec.id === 'civic' ? [-0.46, 0.46] : [0.46];
    for (const sx of exCount) {
      const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.18, 10), chromeMat);
      tip.rotation.x = Math.PI / 2;
      tip.position.set(sx, groundY + 0.08, L / 2 + 0.04);
      chassis.add(tip);
    }

    // Wheels mounted to root (wheelGroup) so sprung chassis bounces, rolls & dives realistically ABOVE them!
    const wheelGroup = new THREE.Group();
    root.add(wheelGroup);
    const wheels = [];
    const wx = W / 2 - 0.04;
    const wf = -L * 0.33;
    const wr = L * 0.32;
    for (const [x, z] of [[-wx, wf], [wx, wf], [-wx, wr], [wx, wr]]) {
      const w = makeWheel(wR, 0.22, mods.rimStyle, false);
      w.position.set(x, wR, z);
      wheelGroup.add(w);
      wheels.push(w);
    }

    // Wing mirrors
    for (const sx of [-W / 2 - 0.07, W / 2 + 0.07]) {
      const mir = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.10, 0.12), bodyMat);
      mir.position.set(sx, groundY + H + 0.12, cabZ - cabL * 0.36);
      chassis.add(mir);
    }

    const headLight = new THREE.PointLight(0xfff4c4, 0, 34);
    headLight.position.set(0, groundY + 0.8, -L / 2 - 2.6);
    chassis.add(headLight);

    // Per-class spring-damper suspension tuning (plush SUV vs taut Supercar vs bouncy Kei!)
    const susp = isSuper
      ? { stiff: 92, damp: 9.8, rollMul: 0.035, diveMul: 0.035, travel: 0.055 }
      : isSuv
      ? { stiff: 36, damp: 5.2, rollMul: 0.115, diveMul: 0.085, travel: 0.145 }
      : spec.bodyStyle === 'kei' || spec.bodyStyle === 'tall'
      ? { stiff: 40, damp: 5.6, rollMul: 0.105, diveMul: 0.075, travel: 0.115 }
      : { stiff: 58, damp: 7.2, rollMul: 0.068, diveMul: 0.058, travel: 0.095 };

    const driverHeadRef = crewRigs.length ? crewRigs[0].headPivot : null;

    return {
      root, leanPivot, wheeliePivot, chassis, bodyPanels, wheels, wheelGroup,
      headlightMats: [hlMat], brakeLightMat: tlMat, indicatorMat: indMat,
      headLight, nfcPodMesh: null, dashClusterMesh, crewRigs, steeringWheel,
      driverHeadRef, brand, isSport, susp,
      cameraOffset: new THREE.Vector3(0, isSuv ? 3.1 : 2.35, isSuv ? 6.6 : 5.7),
      cockpitOffset: new THREE.Vector3(seatXOff, cabBaseY + cabH * 0.50, frontSeatZ + 0.04),
      helmetOffset: new THREE.Vector3(seatXOff, cabBaseY + cabH * 0.58, frontSeatZ + 0.08),
      radius: W * 0.56,
    };
  }

  function buildVehicle(id, mods, crew) {
    const spec = getSpec(id);
    const merged = Object.assign({}, DEFAULT_MODS, mods || {});
    if (spec.category === 'bike') return buildBike(spec, merged, crew);
    return buildCar(spec, merged, crew);
  }

  return { CATALOG, PAINT_SWATCHES, DEFAULT_MODS, getSpec, buildVehicle };
})();
