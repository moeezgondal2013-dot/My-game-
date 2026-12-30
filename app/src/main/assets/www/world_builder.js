/* Dynamic M-2 Motorway 3D World Builder: road chunks, Salt Range cliffs, 5 Service Areas, M-Tag Toll Plazas, speed cameras, landmarks & traffic */
window.M2WorldBuilder = (function () {
  const WD = window.M2WorldData;
  const TX = window.M2Textures;

  const CHUNK_LEN = 32;
  const VISIBLE_AHEAD = 14;
  const VISIBLE_BEHIND = 5;

  function createBuilder(scene, disposeFn) {
    const worldGroup = new THREE.Group();
    scene.add(worldGroup);

    const chunks = new Map();
    const traffic = [];
    const tollArms = [];
    const lampBulbMat = new THREE.MeshBasicMaterial({ color: 0xffe4a0 });
    let wetMode = false;

    const asphaltDryMat = new THREE.MeshStandardMaterial({ map: TX.getAsphaltTexture(false), roughness: 0.86, metalness: 0.04 });
    const asphaltWetMat = new THREE.MeshStandardMaterial({ map: TX.getAsphaltTexture(true), roughness: 0.22, metalness: 0.45 });
    const medianMat = new THREE.MeshStandardMaterial({ color: 0xb5bcc4, roughness: 0.85 });
    const railMat = new THREE.MeshStandardMaterial({ color: 0xc8d0d8, roughness: 0.35, metalness: 0.78 });
    const postMat = new THREE.MeshStandardMaterial({ color: 0x5f666f, roughness: 0.5, metalness: 0.6 });
    const punjabMat = new THREE.MeshStandardMaterial({ map: TX.getTerrainTexture('punjab'), roughness: 0.96 });
    const saltMat = new THREE.MeshStandardMaterial({ map: TX.getTerrainTexture('salt'), roughness: 0.94 });
    const potoharMat = new THREE.MeshStandardMaterial({ map: TX.getTerrainTexture('potohar'), roughness: 0.95 });
    const waterMat = new THREE.MeshStandardMaterial({ map: TX.getWaterTexture(), roughness: 0.14, metalness: 0.6 });
    const serviceMat = new THREE.MeshStandardMaterial({ map: TX.getServiceAsphaltTexture(), roughness: 0.78 });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x2f682b, roughness: 0.9 });
    const pineMat = new THREE.MeshStandardMaterial({ color: 0x234c32, roughness: 0.9 });
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5d4037, roughness: 0.95 });

    // Shared small geometries (tagged _shared so chunk disposal keeps them alive)
    const box1 = new THREE.BoxGeometry(1, 1, 1); box1._shared = true;
    const trunkGeo = new THREE.CylinderGeometry(0.24, 0.32, 3.2, 6); trunkGeo._shared = true;
    const crownGeo = new THREE.SphereGeometry(2.1, 7, 6); crownGeo._shared = true;
    const pineGeo = new THREE.ConeGeometry(2.0, 5.2, 7); pineGeo._shared = true;

    // Pre-build static iconic landmarks (Minar-e-Pakistan near Lahore & Faisal Mosque near Islamabad)
    function buildIconicLandmarks() {
      // Minar-e-Pakistan silhouette near Lahore Babu Sabu (east skyline)
      const minar = new THREE.Group();
      const base = new THREE.Mesh(new THREE.CylinderGeometry(12, 16, 4, 8), new THREE.MeshStandardMaterial({ color: 0xd9d2c5, roughness: 0.7 }));
      minar.add(base);
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 7.5, 48, 10), new THREE.MeshStandardMaterial({ color: 0xe5dfd3, roughness: 0.55 }));
      shaft.position.y = 26;
      minar.add(shaft);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(3.6, 10, 8), new THREE.MeshStandardMaterial({ color: 0xd4af37, roughness: 0.25, metalness: 0.7 }));
      dome.position.y = 52;
      minar.add(dome);
      minar.position.set(WD.getRoadCenterX(-80) + 115, 0, -90);
      worldGroup.add(minar);

      // Faisal Mosque glowing white geometric tent silhouette near Islamabad Zero Point
      const faisal = new THREE.Group();
      const fMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, emissive: 0xfff8e1, emissiveIntensity: 0.25, roughness: 0.35 });
      const mainHall = new THREE.Mesh(new THREE.ConeGeometry(26, 26, 4), fMat);
      mainHall.rotation.y = Math.PI / 4;
      mainHall.position.y = 13;
      faisal.add(mainHall);
      for (const [mx, mz] of [[-24, -24], [24, -24], [-24, 24], [24, 24]]) {
        const min = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.8, 54, 8), fMat);
        min.position.set(mx, 27, mz);
        faisal.add(min);
        const cap = new THREE.Mesh(new THREE.ConeGeometry(1.6, 5, 8), new THREE.MeshStandardMaterial({ color: 0xd4af37, roughness: 0.2, metalness: 0.8 }));
        cap.position.set(mx, 56, mz);
        faisal.add(cap);
      }
      const isbZ = WD.kmToZ(375);
      faisal.position.set(WD.getRoadCenterX(isbZ) - 90, WD.getRoadElevation(isbZ), isbZ - 95);
      worldGroup.add(faisal);
    }

    function addGantrySign(parent, x, y, z, angle, titleEn, titleUr, sub, accent) {
      const g = new THREE.Group();
      g.position.set(x, y, z);
      g.rotation.y = angle;
      for (const sx of [-15.2, 15.2]) {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 9.6, 8), postMat);
        pole.position.set(sx, 4.8, 0);
        g.add(pole);
      }
      const beam = new THREE.Mesh(new THREE.BoxGeometry(31.2, 0.55, 0.55), postMat);
      beam.position.set(0, 9.0, 0);
      g.add(beam);
      const tex = TX.createSignTexture(titleEn, titleUr, sub, accent || '#0a5c36');
      const board = new THREE.Mesh(new THREE.BoxGeometry(11.8, 3.2, 0.24), new THREE.MeshBasicMaterial({ map: tex }));
      board.position.set(6.5, 8.2, 0.35);
      g.add(board);
      const boardBack = board.clone();
      boardBack.position.set(-6.5, 8.2, -0.35);
      boardBack.rotation.y = Math.PI;
      g.add(boardBack);
      parent.add(g);
    }

    function buildServiceArea(sa) {
      const g = new THREE.Group();
      const rx = WD.getRoadCenterX(sa.z);
      const ry = WD.getRoadElevation(sa.z);
      g.position.set(rx, ry, sa.z);

      // Slip-road ramps connecting Northbound highway to open Service Area plaza
      const deck = new THREE.Mesh(new THREE.BoxGeometry(sa.plazaHalfW * 2 + 18, 0.34, sa.plazaHalfL * 2), serviceMat);
      deck.position.set(sa.plazaCenterX - 6, -0.10, 0);
      g.add(deck);

      // Lit Fuel Station Canopy (glowing emerald & yellow!)
      const canopyMat = new THREE.MeshStandardMaterial({ map: TX.getCanopyTexture(), emissive: 0x064e3b, emissiveIntensity: 0.45, roughness: 0.3 });
      const canopy = new THREE.Mesh(new THREE.BoxGeometry(18, 1.35, 32), canopyMat);
      canopy.position.set(sa.fuelBayX, 5.8, 0);
      g.add(canopy);
      for (const [px, pz] of [[-7, -12], [7, -12], [-7, 12], [7, 12]]) {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 5.8, 8), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 }));
        col.position.set(sa.fuelBayX + px, 2.9, pz);
        g.add(col);
      }
      // Glowing ceiling lights under fuel canopy
      const cLight = new THREE.PointLight(0xfffbe0, 1.6, 38);
      cLight.position.set(sa.fuelBayX, 4.9, 0);
      g.add(cLight);

      // Fuel Dispensers + glowing green/yellow bay marker pads
      const bayMat = new THREE.MeshBasicMaterial({ color: 0x10b981, transparent: true, opacity: 0.48 });
      const yellowBay = new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.42 });
      for (const bz of [-8, 0, 8]) {
        const island = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.25, 4.2), medianMat);
        island.position.set(sa.fuelBayX, 0.14, bz);
        g.add(island);
        const pump = new THREE.Mesh(new THREE.BoxGeometry(0.95, 2.1, 1.1), new THREE.MeshStandardMaterial({ color: 0x0d6e43, emissive: 0x065f46, emissiveIntensity: 0.35 }));
        pump.position.set(sa.fuelBayX, 1.15, bz);
        g.add(pump);
        const screen = new THREE.Mesh(new THREE.BoxGeometry(0.99, 0.55, 0.6), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
        screen.position.set(sa.fuelBayX, 1.6, bz);
        g.add(screen);
        // Active pull-in fuel bay marker
        const pad = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 6.2), bz === 0 ? bayMat : yellowBay);
        pad.rotation.x = -Math.PI / 2;
        pad.position.set(sa.fuelBayX - 4.8, 0.08, bz);
        g.add(pad);
      }

      // Repair Garage Bay (amber marker + roof)
      const garage = new THREE.Mesh(new THREE.BoxGeometry(12, 5.2, 16), new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.7 }));
      garage.position.set(sa.repairBayX + 5, 2.6, -24);
      g.add(garage);
      const repPad = new THREE.Mesh(new THREE.PlaneGeometry(6.5, 9), new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.46 }));
      repPad.rotation.x = -Math.PI / 2;
      repPad.position.set(sa.repairBayX - 1.5, 0.09, -24);
      g.add(repPad);

      // Restaurant Plaza Building
      const rest = new THREE.Mesh(new THREE.BoxGeometry(13, 6.2, 26), new THREE.MeshStandardMaterial({ color: 0xede5d8, roughness: 0.8 }));
      rest.position.set(sa.plazaCenterX + 16, 3.1, 14);
      g.add(rest);
      const awning = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.5, 26), new THREE.MeshStandardMaterial({ color: 0x0a5c36 }));
      awning.position.set(sa.plazaCenterX + 9.2, 3.8, 14);
      g.add(awning);

      // Service Area Mosque (white dome + twin minarets)
      const mosqueMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 });
      const mHall = new THREE.Mesh(new THREE.BoxGeometry(12, 5.4, 12), mosqueMat);
      mHall.position.set(sa.plazaCenterX + 15, 2.7, -46);
      g.add(mHall);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(4.5, 10, 8), new THREE.MeshStandardMaterial({ color: 0x0d9488, roughness: 0.25, metalness: 0.2 }));
      dome.position.set(sa.plazaCenterX + 15, 6.2, -46);
      g.add(dome);
      const minaret = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.85, 14, 8), mosqueMat);
      minaret.position.set(sa.plazaCenterX + 10, 7, -40);
      g.add(minaret);

      // Service Area entrance sign on motorway
      addGantrySign(g, 0, 0, 56, 0, `${sa.name.toUpperCase()}`, sa.ur, 'EXIT RIGHT ▸ FUEL • MOSQUE • REPAIR', '#0a5c36');
      worldGroup.add(g);
    }

    function buildTollPlaza(tp) {
      const g = new THREE.Group();
      const rx = WD.getRoadCenterX(tp.z);
      const ry = WD.getRoadElevation(tp.z);
      g.position.set(rx, ry, tp.z);

      const canopyMat = new THREE.MeshStandardMaterial({ color: 0x0b5d38, emissive: 0x064e3b, emissiveIntensity: 0.35, roughness: 0.4 });
      const roof = new THREE.Mesh(new THREE.BoxGeometry(36, 1.8, 12), canopyMat);
      roof.position.set(0, 7.6, 0);
      g.add(roof);
      const signBoard = new THREE.Mesh(new THREE.BoxGeometry(22, 2.8, 0.4), new THREE.MeshBasicMaterial({ map: TX.createSignTexture(tp.name.toUpperCase(), tp.ur, 'M-TAG AUTO SCAN • SLOW TO 40 KM/H', '#064e3b') }));
      signBoard.position.set(0, 9.6, 6.1);
      g.add(signBoard);
      const signBack = signBoard.clone();
      signBack.position.z = -6.1;
      signBack.rotation.y = Math.PI;
      g.add(signBack);

      for (const bx of [-12.5, -5.5, 1.2, 5.2, 9.4, 13.0]) {
        const booth = new THREE.Mesh(new THREE.BoxGeometry(1.4, 3.0, 5.5), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.5 }));
        booth.position.set(bx, 1.5, 0);
        g.add(booth);
        const col = new THREE.Mesh(new THREE.BoxGeometry(0.9, 7.6, 0.9), canopyMat);
        col.position.set(bx, 3.8, 0);
        g.add(col);
      }

      // Animated boom barrier arms on Northbound lanes
      const armPivot = new THREE.Group();
      armPivot.position.set(1.6, 1.25, 1.6);
      const armBar = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.14, 0.14), new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0x991b1b, emissiveIntensity: 0.3 }));
      armBar.position.set(5.4, 0, 0);
      armPivot.add(armBar);
      g.add(armPivot);
      tollArms.push({ z: tp.z, pivot: armPivot, openAmt: 0, paid: false, info: tp });

      worldGroup.add(g);
    }

    function buildSpeedCamera(sc) {
      const g = new THREE.Group();
      const rx = WD.getRoadCenterX(sc.z);
      const ry = WD.getRoadElevation(sc.z);
      g.position.set(rx, ry, sc.z);
      addGantrySign(g, 0, 0, 0, 0, `SPEED LIMIT ${sc.limit} KM/H`, 'رفتار کی حد • موٹروے کیمرہ', 'NHMP RADAR ENFORCEMENT', '#991b1b');
      worldGroup.add(g);
    }

    function buildChunk(idx) {
      if (chunks.has(idx)) return;
      const g = new THREE.Group();
      const z0 = -idx * CHUNK_LEN;
      const z1 = z0 - CHUNK_LEN;
      const zm = (z0 + z1) / 2;

      const x0 = WD.getRoadCenterX(z0), x1 = WD.getRoadCenterX(z1);
      const y0 = WD.getRoadElevation(z0), y1 = WD.getRoadElevation(z1);
      const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0;
      const segLen = Math.hypot(dx, dz);
      const pitch = Math.atan2(dy, segLen);
      const yaw = Math.atan2(dx, -dz);

      const segGroup = new THREE.Group();
      segGroup.position.set((x0 + x1) / 2, (y0 + y1) / 2, zm);
      segGroup.rotation.order = 'YXZ';
      segGroup.rotation.y = -yaw;
      segGroup.rotation.x = pitch;

      const roadMat = wetMode ? asphaltWetMat : asphaltDryMat;
      // Northbound 3-lane carriageway (right side)
      const nb = new THREE.Mesh(new THREE.PlaneGeometry(WD.CARRIAGEWAY_WIDTH, segLen + 1.4), roadMat);
      nb.rotation.x = -Math.PI / 2;
      nb.position.set(WD.NORTH_CENTER_X, 0.02, 0);
      nb.receiveShadow = true;
      segGroup.add(nb);

      // Southbound 3-lane carriageway (left side, reversed orientation)
      const sb = new THREE.Mesh(new THREE.PlaneGeometry(WD.CARRIAGEWAY_WIDTH, segLen + 1.4), roadMat);
      sb.rotation.x = -Math.PI / 2;
      sb.rotation.z = Math.PI;
      sb.position.set(WD.SOUTH_CENTER_X, 0.02, 0);
      sb.receiveShadow = true;
      segGroup.add(sb);

      // Concrete Jersey Median Divider
      const med = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.92, segLen + 0.8), medianMat);
      med.position.set(0, 0.42, 0);
      segGroup.add(med);

      // Metal side guardrails (skip east rail inside service area slip-roads for open driving!)
      const inSA = WD.isInsideServiceArea(x0 + 25, zm);
      const leftRail = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.46, segLen + 0.6), railMat);
      leftRail.position.set(-WD.ROAD_HALF_WIDTH, 0.62, 0);
      segGroup.add(leftRail);
      if (!inSA) {
        const rightRail = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.46, segLen + 0.6), railMat);
        rightRail.position.set(WD.ROAD_HALF_WIDTH, 0.62, 0);
        segGroup.add(rightRail);
      }

      // Highway streetlight poles every 2 chunks
      if (idx % 2 === 0) {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 7.6, 6), postMat);
        pole.position.set(0, 3.8, 0);
        segGroup.add(pole);
        const arm = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.14, 0.18), postMat);
        arm.position.set(0, 7.5, 0);
        segGroup.add(arm);
        for (const sx of [-2.2, 2.2]) {
          const bulb = new THREE.Mesh(box1, lampBulbMat);
          bulb.scale.set(0.55, 0.16, 0.35);
          bulb.position.set(sx, 7.38, 0);
          segGroup.add(bulb);
        }
      }

      const region = WD.getRegion(zm);
      const km = WD.zToKm(zm);

      // Jhelum River Bridge arches & sparkling river plane below
      if (region === 'river') {
        const river = new THREE.Mesh(new THREE.PlaneGeometry(340, segLen + 4), waterMat);
        river.rotation.x = -Math.PI / 2;
        river.position.set(0, -5.8 - ((y0 + y1) / 2), 0);
        segGroup.add(river);
        for (const sx of [-13.6, 13.6]) {
          const girder = new THREE.Mesh(new THREE.BoxGeometry(0.7, 3.8, segLen + 0.5), new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.7, roughness: 0.4 }));
          girder.position.set(sx, 2.1, 0);
          segGroup.add(girder);
        }
      } else {
        // Wide open-world terrain shoulders extending 150m on BOTH sides (no invisible walls!)
        const tMat = region === 'salt' ? saltMat : region === 'potohar' ? potoharMat : punjabMat;
        const leftLand = new THREE.Mesh(new THREE.PlaneGeometry(160, segLen + 4), tMat);
        leftLand.rotation.x = -Math.PI / 2;
        leftLand.position.set(-WD.ROAD_HALF_WIDTH - 80, -0.22, 0);
        segGroup.add(leftLand);
        const rightLand = new THREE.Mesh(new THREE.PlaneGeometry(160, segLen + 4), tMat);
        rightLand.rotation.x = -Math.PI / 2;
        rightLand.position.set(WD.ROAD_HALF_WIDTH + 80, -0.22, 0);
        segGroup.add(rightLand);

        // Dirt side service / village link track outside shoulder
        const track = new THREE.Mesh(new THREE.PlaneGeometry(5.5, segLen + 2), new THREE.MeshStandardMaterial({ color: 0x7c6a52, roughness: 0.98 }));
        track.rotation.x = -Math.PI / 2;
        track.position.set(-WD.ROAD_HALF_WIDTH - 12, -0.14, 0);
        segGroup.add(track);
      }

      // Salt Range towering limestone rock cliffs & scenic Kallar Kahar mountain lake
      if (region === 'salt') {
        const cliffMat = new THREE.MeshStandardMaterial({ color: 0x8d6346, roughness: 0.94 });
        for (const side of [-1, 1]) {
          // Leave valley open on west side for Kallar Kahar lake!
          if (side === -1 && km > 274 && km < 284) {
            const lake = new THREE.Mesh(new THREE.PlaneGeometry(120, segLen + 2), waterMat);
            lake.rotation.x = -Math.PI / 2;
            lake.position.set(-WD.ROAD_HALF_WIDTH - 62, -1.2, 0);
            segGroup.add(lake);
          } else {
            const h = 18 + Math.abs(Math.sin(idx * 1.7 + side)) * 34;
            const cliff = new THREE.Mesh(new THREE.ConeGeometry(20 + (idx % 3) * 7, h, 6), cliffMat);
            cliff.position.set(side * (WD.ROAD_HALF_WIDTH + 30 + (idx % 4) * 5), h * 0.42 - 3, 0);
            segGroup.add(cliff);
          }
        }
      }

      // Trees & greenery (Punjab groves vs Salt Range/Potohar pines)
      if (!inSA && region !== 'river') {
        const side = (idx % 2 === 0) ? -1 : 1;
        for (let t = 0; t < 2; t++) {
          const tx = side * (WD.ROAD_HALF_WIDTH + 18 + ((idx * 7 + t * 19) % 34));
          const tz = (t === 0 ? -7 : 7);
          const tr = new THREE.Mesh(trunkGeo, trunkMat);
          tr.position.set(tx, 1.4, tz);
          segGroup.add(tr);
          const cr = new THREE.Mesh(region === 'punjab' ? crownGeo : pineGeo, region === 'punjab' ? leafMat : pineMat);
          cr.position.set(tx, region === 'punjab' ? 3.8 : 4.6, tz);
          segGroup.add(cr);
        }
      }

      // Overhead Pedestrian Bridge every ~18 chunks
      if (idx > 6 && idx % 22 === 0 && !inSA) {
        const deck = new THREE.Mesh(new THREE.BoxGeometry(31, 0.7, 2.8), medianMat);
        deck.position.set(0, 6.4, 0);
        segGroup.add(deck);
        const rail = new THREE.Mesh(new THREE.BoxGeometry(31, 1.2, 0.2), railMat);
        rail.position.set(0, 7.2, 1.3);
        segGroup.add(rail);
        for (const sx of [-14.8, 14.8]) {
          const p = new THREE.Mesh(new THREE.BoxGeometry(1.1, 6.8, 2.8), medianMat);
          p.position.set(sx, 3.2, 0);
          segGroup.add(p);
        }
      }

      // Authentic NHA Green Urdu/English Interchange signs near each real landmark
      for (const ic of WD.INTERCHANGES) {
        const iz = WD.kmToZ(ic.km);
        if (iz <= z0 && iz > z1 && ic.type !== 'service') {
          addGantrySign(segGroup, 0, 0, 0, 0, `${ic.name} • KM ${ic.km}`, ic.ur, ic.sub, ic.type === 'end' ? '#1d4ed8' : '#0a5c36');
        }
      }

      g.add(segGroup);
      worldGroup.add(g);
      chunks.set(idx, { group: g, nb, sb });
    }

    function updateChunks(playerZ) {
      const centerIdx = Math.floor(-playerZ / CHUNK_LEN);
      const minIdx = Math.max(-4, centerIdx - VISIBLE_BEHIND);
      const maxIdx = Math.min(Math.ceil(WD.WORLD_LENGTH / CHUNK_LEN) + 4, centerIdx + VISIBLE_AHEAD);
      for (let i = minIdx; i <= maxIdx; i++) buildChunk(i);
      for (const [k, v] of chunks.entries()) {
        if (k < minIdx - 2 || k > maxIdx + 2) {
          worldGroup.remove(v.group);
          if (disposeFn) disposeFn(v.group);
          chunks.delete(k);
        }
      }
    }

    function setWet(w) {
      wetMode = !!w;
      const mat = wetMode ? asphaltWetMat : asphaltDryMat;
      for (const c of chunks.values()) { c.nb.material = mat; c.sb.material = mat; }
    }

    function setNightLights(intensity) {
      lampBulbMat.color.setHex(intensity > 0.4 ? 0xffe8a3 : 0x9aa4b0);
    }

    // === Authentic Pakistani M-2 AI Traffic ===
    function createTrafficMesh(kind) {
      const g = new THREE.Group();
      const headMat = new THREE.MeshBasicMaterial({ color: 0xfff3c4 });
      const tailMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
      let w = 1.9, l = 4.4, h = 1.6, baseSpd = 88, radius = 1.1;

      if (kind === 'truck') {
        w = 2.45; l = 8.4; h = 3.5; baseSpd = 66; radius = 2.1;
        const cab = new THREE.Mesh(new THREE.BoxGeometry(w, 2.3, 2.2), new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.45 }));
        cab.position.set(0, 1.55, -2.9);
        g.add(cab);
        const cargo = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, 2.8, 5.8), new THREE.MeshStandardMaterial({ map: TX.getTruckArtTexture(), roughness: 0.6 }));
        cargo.position.set(0, 2.1, 1.1);
        g.add(cargo);
        const crown = new THREE.Mesh(new THREE.BoxGeometry(w + 0.14, 0.75, 1.2), new THREE.MeshStandardMaterial({ color: 0xec4899, roughness: 0.4 }));
        crown.position.set(0, 3.05, -2.9);
        g.add(crown);
      } else if (kind === 'bus_faisal' || kind === 'bus_daewoo') {
        w = 2.55; l = 10.6; h = 3.4; baseSpd = 98; radius = 2.3;
        const body = new THREE.Mesh(new THREE.BoxGeometry(w, 3.1, l), new THREE.MeshStandardMaterial({ map: TX.getBusTexture(kind === 'bus_faisal'), roughness: 0.35 }));
        body.position.set(0, 1.95, 0);
        g.add(body);
      } else if (kind === 'nhmp') {
        w = 1.92; l = 4.6; h = 1.65; baseSpd = 104; radius = 1.15;
        const body = new THREE.Mesh(new THREE.BoxGeometry(w, 0.85, l), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25 }));
        body.position.set(0, 0.72, 0);
        g.add(body);
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(w + 0.03, 0.24, l + 0.02), new THREE.MeshStandardMaterial({ color: 0x1d4ed8 }));
        stripe.position.set(0, 0.72, 0);
        g.add(stripe);
        const cab = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.65, 2.2), new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.2 }));
        cab.position.set(0, 1.38, 0.2);
        g.add(cab);
        const lRed = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.2, 0.28), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
        lRed.position.set(-0.34, 1.82, 0.1);
        g.add(lRed);
        const lBlu = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.2, 0.28), new THREE.MeshBasicMaterial({ color: 0x3b82f6 }));
        lBlu.position.set(0.34, 1.82, 0.1);
        g.add(lBlu);
        g.userData.strobeRed = lRed;
        g.userData.strobeBlue = lBlu;
      } else {
        const cols = [0xe2e8f0, 0x334155, 0x1d4ed8, 0xb91c1c, 0x0f766e, 0x94a3b8];
        const col = cols[Math.floor(Math.random() * cols.length)];
        const body = new THREE.Mesh(new THREE.BoxGeometry(w, 0.72, l), new THREE.MeshStandardMaterial({ color: col, roughness: 0.3, metalness: 0.35 }));
        body.position.set(0, 0.62, 0);
        g.add(body);
        const cab = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.56, 2.0), new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.15 }));
        cab.position.set(0, 1.24, 0.2);
        g.add(cab);
      }

      for (const sx of [-w * 0.36, w * 0.36]) {
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.22, 0.1), headMat);
        hl.position.set(sx, 0.72, -l / 2 - 0.04);
        g.add(hl);
        const tl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.22, 0.1), tailMat);
        tl.position.set(sx, 0.78, l / 2 + 0.04);
        g.add(tl);
      }

      // Simple dark wheels
      const wMat = new THREE.MeshStandardMaterial({ color: 0x111317, roughness: 0.9 });
      for (const [wx, wz] of [[-w / 2, -l * 0.32], [w / 2, -l * 0.32], [-w / 2, l * 0.32], [w / 2, l * 0.32]]) {
        const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.24, 8), wMat);
        wh.rotation.z = Math.PI / 2;
        wh.position.set(wx, 0.36, wz);
        g.add(wh);
      }
      return { mesh: g, baseSpd, radius, w, l, kind };
    }

    function spawnTraffic() {
      const kinds = ['truck', 'truck', 'bus_faisal', 'bus_daewoo', 'nhmp', 'car', 'car', 'car', 'car', 'car', 'car', 'car'];
      for (let i = 0; i < 20; i++) {
        const kind = kinds[i % kinds.length];
        const info = createTrafficMesh(kind);
        const dir = i % 3 === 0 ? -1 : 1; // 1 = Northbound (-Z), -1 = Southbound (+Z)
        // Trucks stay politely in left lane (outermost slow lane)
        let laneOff;
        if (dir === 1) {
          laneOff = kind === 'truck' ? 10.2 : (Math.random() < 0.5 ? 6.9 : 3.6);
        } else {
          laneOff = kind === 'truck' ? -10.2 : (Math.random() < 0.5 ? -6.9 : -3.6);
        }
        const z = -60 - i * 48;
        const t = { ...info, dir, laneOff, z, x: WD.getRoadCenterX(z) + laneOff, speedKmh: info.baseSpd, hornTimer: 6 + Math.random() * 14 };
        worldGroup.add(t.mesh);
        traffic.push(t);
      }
    }

    function updateTraffic(dt, playerZ, playerSpeed, isFog, timeSec, onTruckHorn) {
      const weatherMul = isFog ? 0.62 : 1.0;
      for (const t of traffic) {
        const spdMs = (t.speedKmh * weatherMul) / 3.6;
        t.z -= t.dir * spdMs * dt;
        // Recycle traffic cleanly ahead/behind player
        if (t.z > playerZ + 110) t.z = playerZ - 320 - Math.random() * 180;
        if (t.z < playerZ - 460) t.z = playerZ + 70 + Math.random() * 80;
        const rx = WD.getRoadCenterX(t.z);
        const ry = WD.getRoadElevation(t.z);
        const yaw = -WD.getRoadTangentAngle(t.z) + (t.dir === -1 ? Math.PI : 0);
        t.x = rx + t.laneOff;
        t.mesh.position.set(t.x, ry, t.z);
        t.mesh.rotation.y = yaw;
        t.mesh.rotation.x = WD.getRoadSlope(t.z) * (t.dir === 1 ? 1 : -1);

        // Flashing NHMP police roof strobe lights
        if (t.kind === 'nhmp' && t.mesh.userData.strobeRed) {
          const flash = Math.sin(timeSec * 14) > 0;
          t.mesh.userData.strobeRed.material.color.setHex(flash ? 0xff2222 : 0x330000);
          t.mesh.userData.strobeBlue.material.color.setHex(flash ? 0x001133 : 0x3388ff);
        }

        // Occasional Pakistani truck musical air-horn when passing nearby
        if (t.kind === 'truck' && Math.abs(t.z - playerZ) < 28 && playerSpeed > 40) {
          t.hornTimer -= dt;
          if (t.hornTimer <= 0) {
            t.hornTimer = 14 + Math.random() * 16;
            if (onTruckHorn) onTruckHorn();
          }
        }
      }
    }

    function updateTolls(dt, playerZ, playerSpeedKmh, onScan) {
      for (const t of tollArms) {
        const dist = Math.abs(playerZ - t.z);
        const shouldOpen = dist < 24 && playerSpeedKmh < 88;
        if (shouldOpen && !t.paid) {
          t.paid = true;
          if (onScan) onScan(t.info);
        }
        if (dist > 45) t.paid = false;
        const target = (shouldOpen || dist < 12) ? 1.32 : 0;
        t.openAmt += (target - t.openAmt) * Math.min(1, dt * 4.5);
        t.pivot.rotation.z = t.openAmt;
      }
    }

    // Build fixed landmarks once
    buildIconicLandmarks();
    WD.SERVICE_AREAS.forEach(buildServiceArea);
    WD.TOLL_PLAZAS.forEach(buildTollPlaza);
    WD.SPEED_CAMERAS.forEach(buildSpeedCamera);
    spawnTraffic();
    updateChunks(0);

    return {
      updateChunks, updateTraffic, updateTolls, setWet, setNightLights,
      traffic, worldGroup,
    };
  }

  return { createBuilder };
})();
