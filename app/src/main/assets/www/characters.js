/* Procedural 3D Pakistani Character Factory: Driver & Distinct Left/Back-Seat NPCs (Men, Boys, optional Women & Girls) */
window.M2Characters = (function () {
  const SKIN_TONES = [0xc68e68, 0xb87c54, 0xd4a07a, 0xa86f49, 0xcc9670];

  const OUTFIT_COLORS = [
    { name: 'Off-White', hex: '#e8e4da' },
    { name: 'Emerald', hex: '#0d6e43' },
    { name: 'Sky Blue', hex: '#38bdf8' },
    { name: 'Navy', hex: '#1e3a5f' },
    { name: 'Maroon', hex: '#7f1d1d' },
    { name: 'Mustard', hex: '#ca8a04' },
    { name: 'Charcoal', hex: '#334155' },
    { name: 'Olive', hex: '#4d5d38' },
    { name: 'Teal', hex: '#0f766e' },
    { name: 'Rose', hex: '#be185d' },
  ];

  // Distinct character presets — never identical across seats!
  const PRESETS = [
    // === MEN ===
    { id: 'man_white_sk', label: 'Tariq (White SK)', group: 'man', outfit: 'shalwar_kameez', top: '#ece9df', bottom: '#e5e0d4', vest: '#1e293b', hat: 'topi', hatCol: '#f1f5f9', beard: true, glasses: false, skin: 0, scale: 1.0 },
    { id: 'man_navy_ps', label: 'Bilal (Pant-Shirt)', group: 'man', outfit: 'pant_shirt', top: '#2563eb', bottom: '#334155', vest: null, hat: 'cap', hatCol: '#0f172a', beard: false, glasses: true, skin: 1, scale: 1.02 },
    { id: 'man_emerald_sk', label: 'Usman (Green SK)', group: 'man', outfit: 'shalwar_kameez', top: '#0f5c3a', bottom: '#eae6dc', vest: null, hat: 'cap', hatCol: '#1f2937', beard: true, glasses: false, skin: 2, scale: 0.99 },
    { id: 'man_khaki_ps', label: 'Hamza (Shirt & Cap)', group: 'man', outfit: 'pant_shirt', top: '#f8fafc', bottom: '#6b5b45', vest: null, hat: 'cap', hatCol: '#991b1b', beard: false, glasses: false, skin: 3, scale: 1.01 },
    { id: 'man_cream_sk', label: 'Imran (Cream SK)', group: 'man', outfit: 'shalwar_kameez', top: '#d6c7a9', bottom: '#e6dcc5', vest: '#5c4033', hat: 'none', hatCol: '#1e293b', beard: true, glasses: true, skin: 0, scale: 1.0 },
    { id: 'man_jacket', label: 'Saad (Rider Jacket)', group: 'man', outfit: 'jacket', top: '#1e293b', bottom: '#3b4a5e', vest: null, hat: 'helmet', hatCol: '#b91c1c', beard: false, glasses: false, skin: 4, scale: 1.0 },
    { id: 'man_sky_ps', label: 'Zain (Sky Shirt)', group: 'man', outfit: 'pant_shirt', top: '#38bdf8', bottom: '#1e293b', vest: null, hat: 'none', hatCol: '#1e293b', beard: false, glasses: true, skin: 2, scale: 0.98 },
    { id: 'man_maroon_sk', label: 'Faisal (Maroon SK)', group: 'man', outfit: 'shalwar_kameez', top: '#7c2d12', bottom: '#e8e4da', vest: null, hat: 'topi', hatCol: '#d97706', beard: true, glasses: false, skin: 1, scale: 1.01 },

    // === BOYS ===
    { id: 'boy_red_ps', label: 'Ali (Boy • Red Shirt)', group: 'boy', outfit: 'pant_shirt', top: '#dc2626', bottom: '#1e3a5f', vest: null, hat: 'cap', hatCol: '#facc15', beard: false, glasses: false, skin: 2, scale: 0.80 },
    { id: 'boy_blue_sk', label: 'Ahsan (Boy • Blue SK)', group: 'boy', outfit: 'shalwar_kameez', top: '#60a5fa', bottom: '#f1f5f9', vest: null, hat: 'topi', hatCol: '#f8fafc', beard: false, glasses: false, skin: 0, scale: 0.78 },
    { id: 'boy_gold_ps', label: 'Hassan (Boy • Cap)', group: 'boy', outfit: 'pant_shirt', top: '#ca8a04', bottom: '#334155', vest: null, hat: 'cap', hatCol: '#0d6e43', beard: false, glasses: false, skin: 3, scale: 0.82 },
    { id: 'boy_sage_sk', label: 'Umar (Boy • Green SK)', group: 'boy', outfit: 'shalwar_kameez', top: '#4d7c0f', bottom: '#ece9df', vest: '#1f2937', hat: 'none', hatCol: '#1e293b', beard: false, glasses: false, skin: 1, scale: 0.79 },

    // === PAKISTANI WOMEN (Optional) ===
    { id: 'woman_emerald', label: 'Ayesha (Emerald SK)', group: 'woman', outfit: 'shalwar_kameez', top: '#0d6e43', bottom: '#d1fae5', dupatta: '#f59e0b', hat: 'dupatta', beard: false, glasses: false, skin: 2, scale: 0.93 },
    { id: 'woman_maroon', label: 'Sana (Maroon SK)', group: 'woman', outfit: 'shalwar_kameez', top: '#881337', bottom: '#f3e8ee', dupatta: '#fde68a', hat: 'dupatta', beard: false, glasses: false, skin: 0, scale: 0.92 },
    { id: 'woman_teal', label: 'Fatima (Teal SK)', group: 'woman', outfit: 'shalwar_kameez', top: '#0f766e', bottom: '#e2e8f0', dupatta: '#fbcfe8', hat: 'dupatta', beard: false, glasses: false, skin: 4, scale: 0.94 },

    // === PAKISTANI GIRLS (Optional) ===
    { id: 'girl_rose', label: 'Hina (Girl • Rose SK)', group: 'girl', outfit: 'shalwar_kameez', top: '#db2777', bottom: '#fce7f3', dupatta: '#fef08a', hat: 'dupatta', beard: false, glasses: false, skin: 2, scale: 0.75 },
    { id: 'girl_sky', label: 'Mahnoor (Girl • Sky SK)', group: 'girl', outfit: 'shalwar_kameez', top: '#0284c7', bottom: '#f0f9ff', dupatta: '#fb7185', hat: 'dupatta', beard: false, glasses: false, skin: 0, scale: 0.73 },
  ];

  const DEFAULT_CREW = {
    passengerMode: 'off',     // Optional — player driver is ON by default, NPC passengers OFF by default
    includeWomenGirls: false, // Optional toggle requested by user
    driver: {
      group: 'man',           // 'man' | 'boy' | 'woman' (if enabled)
      outfit: 'shalwar_kameez',
      topColor: '#ece9df',
      hat: 'cap',             // 'cap' | 'topi' | 'helmet' | 'none' | 'dupatta'
      hatColor: '#0d6e43',
      beard: true,
      glasses: false,
    },
    seats: {
      leftFront: 'man_navy_ps',
      rearLeft: 'boy_red_ps',
      rearRight: 'man_emerald_sk',
      pillion: 'boy_gold_ps',
    },
  };

  function getPreset(id) {
    return PRESETS.find(p => p.id === id) || PRESETS[0];
  }

  function getAllowedPool(includeWomenGirls) {
    return PRESETS.filter(p => includeWomenGirls || (p.group === 'man' || p.group === 'boy'));
  }

  function ensureDistinctSeats(crew) {
    const pool = getAllowedPool(!!crew.includeWomenGirls);
    const ids = pool.map(p => p.id);
    const used = new Set();
    const out = Object.assign({}, crew.seats);
    for (const seatKey of ['leftFront', 'rearLeft', 'rearRight', 'pillion']) {
      let pick = out[seatKey];
      const ok = ids.includes(pick) && !used.has(pick);
      if (!ok) {
        pick = ids.find(id => !used.has(id)) || ids[0];
      }
      out[seatKey] = pick;
      used.add(pick);
    }
    return out;
  }

  function shuffleCrew(crew) {
    const pool = getAllowedPool(!!crew.includeWomenGirls).slice();
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = pool[i]; pool[i] = pool[j]; pool[j] = tmp;
    }
    // Guarantee variety: if women/girls are enabled, include at least one woman/girl in the car!
    if (crew.includeWomenGirls) {
      const wgIdx = pool.findIndex(p => p.group === 'woman' || p.group === 'girl');
      if (wgIdx > 2) {
        const tmp = pool[0]; pool[0] = pool[wgIdx]; pool[wgIdx] = tmp;
      }
    }
    const keys = ['leftFront', 'rearLeft', 'rearRight', 'pillion'];
    const seats = {};
    keys.forEach((k, idx) => { seats[k] = pool[idx % pool.length].id; });
    return seats;
  }

  function resolveDriverPreset(crew, isBike) {
    const d = crew.driver || DEFAULT_CREW.driver;
    const isFemale = (d.group === 'woman' && crew.includeWomenGirls);
    const isBoy = d.group === 'boy';
    let bottom = d.outfit === 'shalwar_kameez' ? '#e8e4da' : '#2c3a4b';
    if (isFemale) bottom = '#f1f5f9';
    return {
      id: 'custom_driver',
      label: 'Player Driver',
      group: isFemale ? 'woman' : isBoy ? 'boy' : 'man',
      outfit: isFemale ? 'shalwar_kameez' : (d.outfit || 'shalwar_kameez'),
      top: d.topColor || '#ece9df',
      bottom,
      vest: (d.outfit === 'shalwar_kameez' && !isFemale && !isBoy) ? '#1e293b' : null,
      dupatta: isFemale ? '#f59e0b' : null,
      hat: isBike && d.hat === 'none' ? 'helmet' : (isFemale ? 'dupatta' : (d.hat || 'cap')),
      hatCol: d.hatColor || '#0d6e43',
      beard: !isFemale && !isBoy && !!d.beard,
      glasses: !!d.glasses,
      skin: 0,
      scale: isFemale ? 0.93 : isBoy ? 0.82 : 1.0,
    };
  }

  /*
   * Build an articulated seated 3D character.
   * Pose: 'car_driver' | 'car_pass' | 'bike_driver' | 'bike_pillion'
   * Root sits at hip/seat cushion origin facing -Z (forward along vehicle).
   */
  function buildCharacter(preset, pose) {
    const root = new THREE.Group();
    const s = preset.scale || 1.0;
    root.scale.set(s, s, s);

    const isFemale = preset.group === 'woman' || preset.group === 'girl';
    const isSK = preset.outfit === 'shalwar_kameez';
    const skinColor = SKIN_TONES[(preset.skin || 0) % SKIN_TONES.length];

    const skinMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.72, metalness: 0.02 });
    const topMat = new THREE.MeshStandardMaterial({ color: preset.top, roughness: 0.78 });
    const bottomMat = new THREE.MeshStandardMaterial({ color: preset.bottom, roughness: 0.82 });
    const shoeMat = new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.88 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x171412, roughness: 0.85 });

    // === LEGS (Seated posture) ===
    const legSpread = pose.startsWith('bike') ? 0.145 : 0.105;
    const thighW = isSK ? 0.125 : 0.102;
    for (const sx of [-legSpread, legSpread]) {
      const thigh = new THREE.Mesh(new THREE.BoxGeometry(thighW, 0.11, 0.36), bottomMat);
      thigh.position.set(sx, 0.06, -0.14);
      root.add(thigh);

      const shin = new THREE.Mesh(new THREE.BoxGeometry(thighW * 0.88, 0.30, 0.11), bottomMat);
      if (pose === 'bike_driver' || pose === 'bike_pillion') {
        shin.position.set(sx * 1.05, -0.07, -0.26);
        shin.rotation.x = 0.25;
      } else {
        shin.position.set(sx, -0.10, -0.30);
        shin.rotation.x = -0.14;
      }
      root.add(shin);

      const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.065, 0.17), shoeMat);
      shoe.position.set(sx, pose.startsWith('bike') ? -0.22 : -0.26, pose.startsWith('bike') ? -0.30 : -0.34);
      root.add(shoe);
    }

    // === TORSO PIVOT (sways subtly on turns & braking) ===
    const torsoPivot = new THREE.Group();
    torsoPivot.position.set(0, 0.08, 0);
    root.add(torsoPivot);

    const torsoW = isFemale ? 0.27 : 0.32;
    const torsoD = isFemale ? 0.17 : 0.19;
    const torso = new THREE.Mesh(new THREE.BoxGeometry(torsoW, 0.42, torsoD), topMat);
    torso.position.set(0, 0.22, 0);
    torsoPivot.add(torso);

    // Shalwar Kameez hem flare + placket collar OR Pant-Shirt belt
    if (isSK) {
      const hem = new THREE.Mesh(new THREE.BoxGeometry(torsoW + 0.035, 0.18, torsoD + 0.06), topMat);
      hem.position.set(0, 0.03, -0.04);
      torsoPivot.add(hem);
      // Button placket stripe on front chest
      const placket = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.20, 0.018), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.7 }));
      placket.position.set(0, 0.30, -torsoD / 2 - 0.008);
      torsoPivot.add(placket);
      // Optional waistcoat (classic Pakistani formal look!)
      if (preset.vest) {
        const vestMat = new THREE.MeshStandardMaterial({ color: preset.vest, roughness: 0.75 });
        const vest = new THREE.Mesh(new THREE.BoxGeometry(torsoW + 0.025, 0.34, torsoD + 0.022), vestMat);
        vest.position.set(0, 0.22, 0);
        torsoPivot.add(vest);
      }
      // Optional woman/girl draped dupatta over shoulders & chest
      if (preset.dupatta) {
        const dupMat = new THREE.MeshStandardMaterial({ color: preset.dupatta, roughness: 0.65 });
        const drape = new THREE.Mesh(new THREE.BoxGeometry(torsoW + 0.055, 0.18, torsoD + 0.05), dupMat);
        drape.position.set(0, 0.36, -0.01);
        torsoPivot.add(drape);
        const tailL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.32, 0.04), dupMat);
        tailL.position.set(-torsoW * 0.42, 0.22, -torsoD / 2 - 0.02);
        torsoPivot.add(tailL);
      }
    } else if (preset.outfit === 'pant_shirt') {
      // Shirt collar + crisp belt line
      const belt = new THREE.Mesh(new THREE.BoxGeometry(torsoW + 0.02, 0.05, torsoD + 0.02), shoeMat);
      belt.position.set(0, 0.03, 0);
      torsoPivot.add(belt);
      const collar = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.05, torsoD + 0.025), topMat);
      collar.position.set(0, 0.44, 0);
      torsoPivot.add(collar);
    } else if (preset.outfit === 'jacket') {
      const zip = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.38, 0.02), new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.7, roughness: 0.3 }));
      zip.position.set(0, 0.22, -torsoD / 2 - 0.008);
      torsoPivot.add(zip);
    }

    // Bike forward lean posture
    if (pose === 'bike_driver') torsoPivot.rotation.x = -0.22;
    else if (pose === 'bike_pillion') torsoPivot.rotation.x = -0.08;

    // === HEAD PIVOT ===
    const headPivot = new THREE.Group();
    headPivot.position.set(0, 0.46, 0);
    torsoPivot.add(headPivot);

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.058, 0.09, 8), skinMat);
    neck.position.set(0, 0.03, 0);
    headPivot.add(neck);

    const headR = isFemale ? 0.105 : 0.112;
    const head = new THREE.Mesh(new THREE.SphereGeometry(headR, 10, 8), skinMat);
    head.position.set(0, 0.145, 0);
    headPivot.add(head);

    // Eyes (dark dots) so head reads cleanly from every angle
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x111111 });
    for (const ex of [-0.036, 0.036]) {
      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.014, 0.015), eyeMat);
      eye.position.set(ex, 0.155, -headR + 0.005);
      headPivot.add(eye);
    }

    // Hair / Beard / Sunglasses
    if (preset.hat !== 'helmet' && preset.hat !== 'dupatta') {
      const hair = new THREE.Mesh(new THREE.SphereGeometry(headR * 1.03, 9, 6), hairMat);
      hair.scale.set(1, 0.56, 1.02);
      hair.position.set(0, 0.20, 0.015);
      headPivot.add(hair);
    }
    if (preset.beard) {
      const beard = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.085, 0.09), hairMat);
      beard.position.set(0, 0.085, -headR * 0.58);
      headPivot.add(beard);
    }
    if (preset.glasses && preset.hat !== 'helmet') {
      const glMat = new THREE.MeshStandardMaterial({ color: 0x0b1220, roughness: 0.08, metalness: 0.9 });
      const shades = new THREE.Mesh(new THREE.BoxGeometry(0.155, 0.042, 0.04), glMat);
      shades.position.set(0, 0.156, -headR + 0.002);
      headPivot.add(shades);
    }

    // Headwear: Baseball Cap | Pakistani Topi | Bike Helmet | Woman/Girl Dupatta!
    if (preset.hat === 'cap') {
      const capMat = new THREE.MeshStandardMaterial({ color: preset.hatCol || '#0d6e43', roughness: 0.7 });
      const dome = new THREE.Mesh(new THREE.SphereGeometry(headR * 1.06, 10, 6), capMat);
      dome.scale.set(1, 0.58, 1.05);
      dome.position.set(0, 0.205, 0.0);
      headPivot.add(dome);
      const brim = new THREE.Mesh(new THREE.BoxGeometry(0.175, 0.022, 0.135), capMat);
      brim.position.set(0, 0.188, -headR - 0.032);
      brim.rotation.x = 0.12;
      headPivot.add(brim);
    } else if (preset.hat === 'topi') {
      const topiMat = new THREE.MeshStandardMaterial({ color: preset.hatCol || '#f8fafc', roughness: 0.65 });
      const topi = new THREE.Mesh(new THREE.CylinderGeometry(headR * 0.94, headR * 1.01, 0.085, 12), topiMat);
      topi.position.set(0, 0.228, 0);
      headPivot.add(topi);
      const band = new THREE.Mesh(new THREE.CylinderGeometry(headR * 1.02, headR * 1.02, 0.022, 12), new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.5 }));
      band.position.set(0, 0.195, 0);
      headPivot.add(band);
    } else if (preset.hat === 'helmet') {
      const helm = new THREE.Mesh(new THREE.SphereGeometry(headR * 1.24, 12, 8), new THREE.MeshStandardMaterial({ color: preset.hatCol || '#b91c1c', roughness: 0.2, metalness: 0.35 }));
      helm.position.set(0, 0.155, 0);
      headPivot.add(helm);
      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.075, 0.11), new THREE.MeshStandardMaterial({ color: 0x090d16, roughness: 0.05, metalness: 0.9 }));
      visor.position.set(0, 0.155, -headR * 0.92);
      headPivot.add(visor);
    } else if (preset.hat === 'dupatta') {
      const dupMat = new THREE.MeshStandardMaterial({ color: preset.dupatta || '#f59e0b', roughness: 0.68 });
      const hood = new THREE.Mesh(new THREE.SphereGeometry(headR * 1.15, 10, 8), dupMat);
      hood.position.set(0, 0.165, 0.028);
      headPivot.add(hood);
      // Modest flowing back drape
      const backDrape = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.28, 0.08), dupMat);
      backDrape.position.set(0, 0.02, 0.10);
      headPivot.add(backDrape);
    }

    // === ARMS (hinged at shoulders so driver arms follow steering wheel!) ===
    const armMat = topMat;
    const makeArm = (sx) => {
      const piv = new THREE.Group();
      piv.position.set(sx * (torsoW / 2 + 0.04), 0.36, 0);
      const sleeve = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.34, 0.082), armMat);
      sleeve.position.set(0, -0.14, 0);
      piv.add(sleeve);
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.042, 6, 6), skinMat);
      hand.position.set(0, -0.32, 0);
      piv.add(hand);
      if (pose === 'car_driver') {
        piv.rotation.x = 1.24;
        piv.rotation.z = sx * -0.12;
      } else if (pose === 'bike_driver') {
        piv.rotation.x = 1.18;
        piv.rotation.z = sx * -0.22;
      } else if (pose === 'bike_pillion') {
        piv.rotation.x = 0.72;
        piv.rotation.z = sx * -0.18;
      } else {
        piv.rotation.x = 0.42;
        piv.rotation.z = sx * 0.06;
      }
      torsoPivot.add(piv);
      return piv;
    };
    const leftArm = makeArm(-1);
    const rightArm = makeArm(1);

    return { root, torsoPivot, headPivot, leftArm, rightArm, preset, pose };
  }

  return {
    PRESETS,
    OUTFIT_COLORS,
    DEFAULT_CREW,
    getPreset,
    getAllowedPool,
    ensureDistinctSeats,
    shuffleCrew,
    resolveDriverPreset,
    buildCharacter,
  };
})();
