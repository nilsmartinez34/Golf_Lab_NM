import * as THREE from 'three';

/**
 * GAME VIEW 3D - Three.js Organic Golf Course with Real Depth & Dual-Zone Controls
 * - Upper Zone: Drag to orient / aim the camera 360° towards fairway or pin.
 * - Lower Zone: Drag down from ball to charge power, down-left for Draw, down-right for Fade.
 * - Real 3D Chase Camera following the ball flight over hills, bunkers, rough and green.
 */
class GameView3D {
    constructor() {
        this.container = null;
        this.scene = null;
        this.camera = null;
        this.renderer = null;
        this.isInitialized = false;
        this.isVisible = false;

        // 3D Meshes
        this.terrain = null;
        this.fairwayMesh = null;
        this.greenMesh = null;
        this.flagGroup = null;
        this.ballMesh = null;
        this.ballShadow = null;
        this.aimLine = null;
        this.bunkersGroup = null;
        this.treesGroup = null;
        this.flightRibbon = null;

        // Aim and Orientation
        this.aimAngleDeg = 0; // Relative to current hole axis
        this.camPitch = 1.8;  // Height of camera behind ball
        this.camDist = 4.8;   // Distance of camera behind ball

        // Slingshot State
        this.isAiming = false;
        this.lastPointerX = 0;
        this.isSlingshot = false;
        this.dragStart = { x: 0, y: 0 };
        this.dragCurrent = { x: 0, y: 0 };

        // Ball Flight State
        this.isFlying = false;
        this.flightPath = [];
        this.flightFrame = 0;
        this.flightCallback = null;

        // 2D Overlay Canvas for Slingshot & Aiming UI
        this.overlayCanvas = null;
        this.overlayCtx = null;
    }

    init(containerId) {
        if (this.isInitialized) return;
        this.container = document.getElementById(containerId);
        if (!this.container) return;

        const w = this.container.clientWidth || window.innerWidth;
        const h = this.container.clientHeight || window.innerHeight;

        // 1. Scene & Atmosphere
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color('#38BDF8');
        this.scene.fog = new THREE.FogExp2(0x93C5FD, 0.0018);

        // 2. Camera
        this.camera = new THREE.PerspectiveCamera(55, w / h, 0.4, 1500);
        this.camera.position.set(0, 2.5, 6);

        // 3. Renderer
        this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
        this.renderer.setSize(w, h);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
        this.renderer.toneMappingExposure = 1.1;
        this.container.appendChild(this.renderer.domElement);

        // 4. Slingshot & Aim Overlay 2D Canvas
        this.overlayCanvas = document.createElement('canvas');
        this.overlayCanvas.style.position = 'absolute';
        this.overlayCanvas.style.top = '0';
        this.overlayCanvas.style.left = '0';
        this.overlayCanvas.style.width = '100%';
        this.overlayCanvas.style.height = '100%';
        this.overlayCanvas.style.pointerEvents = 'none';
        this.overlayCanvas.style.zIndex = '5';
        this.container.appendChild(this.overlayCanvas);
        this.overlayCtx = this.overlayCanvas.getContext('2d');

        // 5. Lighting
        const ambient = new THREE.HemisphereLight(0xBAE6FD, 0x14532D, 0.7);
        this.scene.add(ambient);

        const sun = new THREE.DirectionalLight(0xFFFBEB, 1.3);
        sun.position.set(40, 80, 50);
        sun.castShadow = true;
        sun.shadow.mapSize.width = 2048;
        sun.shadow.mapSize.height = 2048;
        sun.shadow.camera.near = 0.5;
        sun.shadow.camera.far = 300;
        sun.shadow.camera.left = -60;
        sun.shadow.camera.right = 60;
        sun.shadow.camera.top = 60;
        sun.shadow.camera.bottom = -60;
        sun.shadow.bias = -0.0005;
        this.scene.add(sun);

        // 6. Ball Mesh
        const ballGeo = new THREE.SphereGeometry(0.22, 24, 24);
        const ballMat = new THREE.MeshStandardMaterial({
            color: 0xFFFFFF,
            roughness: 0.15,
            metalness: 0.05
        });
        this.ballMesh = new THREE.Mesh(ballGeo, ballMat);
        this.ballMesh.castShadow = true;
        this.scene.add(this.ballMesh);

        // Ball Shadow (Fake ground disk)
        const shadowGeo = new THREE.PlaneGeometry(0.6, 0.6);
        const shadowMat = new THREE.MeshBasicMaterial({
            color: 0x000000,
            transparent: true,
            opacity: 0.4
        });
        this.ballShadow = new THREE.Mesh(shadowGeo, shadowMat);
        this.ballShadow.rotation.x = -Math.PI / 2;
        this.scene.add(this.ballShadow);

        // 7. Aim Line in 3D
        const aimGeo = new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(0, 0.05, 0),
            new THREE.Vector3(0, 0.05, -30)
        ]);
        const aimMat = new THREE.LineDashedMaterial({
            color: 0xFFFFFF,
            dashSize: 1.5,
            gapSize: 0.8,
            linewidth: 2
        });
        this.aimLine = new THREE.Line(aimGeo, aimMat);
        this.aimLine.computeLineDistances();
        this.scene.add(this.aimLine);

        // Groups
        this.bunkersGroup = new THREE.Group();
        this.scene.add(this.bunkersGroup);

        this.treesGroup = new THREE.Group();
        this.scene.add(this.treesGroup);

        this.isInitialized = true;
        this.setupTouchControls();
        this.animate();

        window.addEventListener('resize', () => this.onResize());
    }

    setVisible(visible) {
        this.isVisible = visible;
        if (this.container) {
            this.container.style.display = visible ? 'block' : 'none';
        }
        if (visible) {
            if (!this.isInitialized) this.init('game3DContainer');
            this.onResize();
            if (window.gameState && window.gameState.currentHole) {
                this.buildCourse3D(window.gameState.currentHole);
                this.syncBallPosition();
            }
        }
    }

    onResize() {
        if (!this.isInitialized || !this.container) return;
        const w = this.container.clientWidth || window.innerWidth;
        const h = this.container.clientHeight || window.innerHeight;
        this.camera.aspect = w / h;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(w, h);

        if (this.overlayCanvas) {
            this.overlayCanvas.width = w;
            this.overlayCanvas.height = h;
        }
    }

    /**
     * Build the 3D Procedural Golf Course
     */
    buildCourse3D(hole) {
        if (!this.isInitialized) return;

        // Clear existing terrain & meshes
        if (this.terrain) this.scene.remove(this.terrain);
        if (this.fairwayMesh) this.scene.remove(this.fairwayMesh);
        if (this.greenMesh) this.scene.remove(this.greenMesh);
        if (this.flagGroup) this.scene.remove(this.flagGroup);

        while (this.bunkersGroup.children.length > 0) {
            this.bunkersGroup.remove(this.bunkersGroup.children[0]);
        }
        while (this.treesGroup.children.length > 0) {
            this.treesGroup.remove(this.treesGroup.children[0]);
        }

        const totalDist = hole.totalDistance;

        // 1. Large Undulating Terrain (Rough)
        const tGeo = new THREE.PlaneGeometry(450, totalDist + 150, 45, 75);
        tGeo.rotateX(-Math.PI / 2);

        // Apply gentle natural rolling hills
        const posAttr = tGeo.attributes.position;
        for (let i = 0; i < posAttr.count; i++) {
            const x = posAttr.getX(i);
            const z = posAttr.getZ(i);
            // Height formula
            const h = Math.sin(x * 0.025) * 1.2 + Math.cos(z * 0.015) * 1.5;
            posAttr.setY(i, h);
        }
        tGeo.computeVertexNormals();

        const tMat = new THREE.MeshStandardMaterial({
            color: 0x14532D,
            roughness: 0.95,
            metalness: 0.0
        });
        this.terrain = new THREE.Mesh(tGeo, tMat);
        this.terrain.position.set(0, 0, -totalDist * 0.5 + 25);
        this.terrain.receiveShadow = true;
        this.scene.add(this.terrain);

        // 2. Organic Fairway Ribbon (Triangulated strip)
        const fwPoints = hole.fairwayProfile;
        const fwVertices = [];
        const fwColors = [];
        const colLight = new THREE.Color('#22C55E');
        const colDark = new THREE.Color('#16A34A');

        for (let i = 0; i < fwPoints.length - 1; i++) {
            const pt0 = fwPoints[i];
            const pt1 = fwPoints[i + 1];

            const hw0 = pt0.width * 0.5;
            const hw1 = pt1.width * 0.5;

            // Quad vertices (Two triangles)
            // Left0, Right0, Left1, Right1
            const yElev = 0.05; // Slightly above terrain to prevent z-fighting
            const xL0 = pt0.x - hw0, z0 = -pt0.d;
            const xR0 = pt0.x + hw0;
            const xL1 = pt1.x - hw1, z1 = -pt1.d;
            const xR1 = pt1.x + hw1;

            // Triangle 1: L0, R0, L1
            fwVertices.push(xL0, yElev, z0, xR0, yElev, z0, xL1, yElev, z1);
            // Triangle 2: R0, R1, L1
            fwVertices.push(xR0, yElev, z0, xR1, yElev, z1, xL1, yElev, z1);

            const c = (i % 2 === 0) ? colLight : colDark;
            for (let v = 0; v < 6; v++) {
                fwColors.push(c.r, c.g, c.b);
            }
        }

        const fwGeo = new THREE.BufferGeometry();
        fwGeo.setAttribute('position', new THREE.Float32BufferAttribute(fwVertices, 3));
        fwGeo.setAttribute('color', new THREE.Float32BufferAttribute(fwColors, 3));
        fwGeo.computeVertexNormals();

        const fwMat = new THREE.MeshStandardMaterial({
            vertexColors: true,
            roughness: 0.8,
            metalness: 0.0
        });
        this.fairwayMesh = new THREE.Mesh(fwGeo, fwMat);
        this.fairwayMesh.receiveShadow = true;
        this.scene.add(this.fairwayMesh);

        // 3. 3D Sand Bunkers
        const sandMat = new THREE.MeshStandardMaterial({
            color: 0xFDE68A,
            roughness: 0.9,
            metalness: 0.0
        });
        hole.bunkers.forEach(b => {
            const bGeo = new THREE.CylinderGeometry(b.radiusX, b.radiusX * 1.1, 0.4, 24);
            const bMesh = new THREE.Mesh(bGeo, sandMat);
            bMesh.position.set(b.x, -0.15, -b.d);
            bMesh.scale.set(1.0, 1.0, b.radiusY / b.radiusX);
            bMesh.receiveShadow = true;
            this.bunkersGroup.add(bMesh);
        });

        // 4. 3D Putting Green Complex
        const gCenter = hole.green;
        const greenGeo = new THREE.CylinderGeometry(gCenter.radiusX, gCenter.radiusX * 1.05, 0.2, 32);
        const greenMat = new THREE.MeshStandardMaterial({
            color: 0x4ADE80,
            roughness: 0.7,
            metalness: 0.0
        });
        this.greenMesh = new THREE.Mesh(greenGeo, greenMat);
        this.greenMesh.position.set(gCenter.x, 0.08, -gCenter.d);
        this.greenMesh.scale.set(1.0, 1.0, gCenter.radiusY / gCenter.radiusX);
        this.greenMesh.receiveShadow = true;
        this.scene.add(this.greenMesh);

        // 5. 3D Flag & Cup
        this.flagGroup = new THREE.Group();
        const pinPos = {
            x: gCenter.x + gCenter.pinOffset.x,
            y: 0.15,
            z: -(gCenter.d + gCenter.pinOffset.y)
        };
        this.flagGroup.position.set(pinPos.x, pinPos.y, pinPos.z);

        // Pole
        const poleGeo = new THREE.CylinderGeometry(0.04, 0.04, 3.2, 12);
        const poleMat = new THREE.MeshStandardMaterial({ color: 0xFFFFFF });
        const pole = new THREE.Mesh(poleGeo, poleMat);
        pole.position.y = 1.6;
        pole.castShadow = true;
        this.flagGroup.add(pole);

        // Flag Fabric
        const flagShape = new THREE.Shape();
        flagShape.moveTo(0, 0);
        flagShape.lineTo(1.2, -0.35);
        flagShape.lineTo(0, -0.7);
        flagShape.closePath();
        const flagGeo = new THREE.ShapeGeometry(flagShape);
        const flagMat = new THREE.MeshBasicMaterial({ color: 0xEF4444, side: THREE.DoubleSide });
        const flag = new THREE.Mesh(flagGeo, flagMat);
        flag.position.set(0.04, 3.1, 0);
        this.flagGroup.add(flag);

        this.scene.add(this.flagGroup);

        // 6. Perimeter Trees for Real Depth
        this.generateTrees(totalDist, fwPoints);
    }

    generateTrees(totalDist, fwPoints) {
        const trunkMat = new THREE.MeshStandardMaterial({ color: 0x78350F, roughness: 0.9 });
        const leavesMat = new THREE.MeshStandardMaterial({ color: 0x064E3B, roughness: 0.8 });

        const trunkGeo = new THREE.CylinderGeometry(0.3, 0.45, 2.5, 8);
        const leavesGeo1 = new THREE.ConeGeometry(2.4, 4.0, 8);
        const leavesGeo2 = new THREE.ConeGeometry(1.8, 3.5, 8);

        for (let d = 20; d < totalDist + 50; d += 25) {
            [-1, 1].forEach(side => {
                const treeGroup = new THREE.Group();
                const spine = fwPoints[Math.min(fwPoints.length - 1, Math.floor((d / totalDist) * fwPoints.length))];
                const xOffset = spine ? spine.x : 0;
                const x = xOffset + side * (32 + Math.random() * 20);
                const z = -d;

                const trunk = new THREE.Mesh(trunkGeo, trunkMat);
                trunk.position.y = 1.25;
                trunk.castShadow = true;
                treeGroup.add(trunk);

                const c1 = new THREE.Mesh(leavesGeo1, leavesMat);
                c1.position.y = 3.5;
                c1.castShadow = true;
                treeGroup.add(c1);

                const c2 = new THREE.Mesh(leavesGeo2, leavesMat);
                c2.position.y = 5.2;
                c2.castShadow = true;
                treeGroup.add(c2);

                treeGroup.position.set(x, 0, z);
                this.treesGroup.add(treeGroup);
            });
        }
    }

    /**
     * Sync Ball Position and Camera Orientation
     */
    syncBallPosition() {
        const s = window.gameState;
        if (!s || !this.ballMesh) return;

        const x = s.ballPosition.lateralMeters;
        const y = 0.22;
        const z = -s.ballPosition.forwardMeters;

        this.ballMesh.position.set(x, y, z);
        this.ballShadow.position.set(x, 0.02, z);

        // Orient aim towards pin by default on first load
        if (s.currentHole && s.strokeCount === 1 && this.aimAngleDeg === 0) {
            const pinX = s.currentHole.green.x + s.currentHole.green.pinOffset.x;
            const pinZ = -(s.currentHole.green.d + s.currentHole.green.pinOffset.y);
            const dx = pinX - x;
            const dz = pinZ - z;
            this.aimAngleDeg = Math.atan2(dx, -dz) * (180 / Math.PI);
        }

        this.updateCameraAim();
    }

    updateCameraAim() {
        if (!this.ballMesh || this.isFlying) return;

        const bx = this.ballMesh.position.x;
        const by = this.ballMesh.position.y;
        const bz = this.ballMesh.position.z;

        const rad = this.aimAngleDeg * (Math.PI / 180);
        const sin = Math.sin(rad);
        const cos = Math.cos(rad);

        // Camera placed behind the ball along the aim vector
        const camX = bx - (sin * this.camDist);
        const camY = by + this.camPitch;
        const camZ = bz + (cos * this.camDist);

        this.camera.position.set(camX, camY, camZ);
        // Look ahead along the aim line
        this.camera.lookAt(bx + sin * 25, by + 1.2, bz - cos * 25);

        // Update 3D Aiming Line
        if (this.aimLine) {
            this.aimLine.position.set(bx, by, bz);
            this.aimLine.rotation.y = -rad;
        }
    }

    /**
     * DUAL-ZONE TOUCH CONTROLS
     * - Upper zone (> 35% from bottom): Horizontal drag rotates the camera / aim angle.
     * - Lower zone (<= 35% from bottom): Drag down from ball to charge power and Draw/Fade!
     */
    setupTouchControls() {
        if (!this.container) return;

        const getPos = (e) => {
            const rect = this.container.getBoundingClientRect();
            const cx = e.clientX !== undefined ? e.clientX : (e.touches && e.touches[0] ? e.touches[0].clientX : 0);
            const cy = e.clientY !== undefined ? e.clientY : (e.touches && e.touches[0] ? e.touches[0].clientY : 0);
            return { x: cx - rect.left, y: cy - rect.top, w: rect.width, h: rect.height };
        };

        this.container.addEventListener('pointerdown', (e) => {
            if (!this.isVisible || this.isFlying) return;
            const p = getPos(e);
            const isLowerZone = p.y >= p.h * 0.65;

            if (isLowerZone) {
                // Slingshot Strike Mode
                this.isSlingshot = true;
                this.dragStart = { x: p.x, y: p.y };
                this.dragCurrent = { x: p.x, y: p.y };
            } else {
                // Upper Zone: Aim / Camera Rotation Mode
                this.isAiming = true;
                this.lastPointerX = p.x;
            }
            this.container.setPointerCapture(e.pointerId);
        });

        this.container.addEventListener('pointermove', (e) => {
            if (!this.isVisible || this.isFlying) return;
            const p = getPos(e);

            if (this.isAiming) {
                // Rotate aim angle left/right
                const dx = p.x - this.lastPointerX;
                this.aimAngleDeg -= dx * 0.28; // Smooth rotation
                this.lastPointerX = p.x;
                this.updateCameraAim();
                this.drawOverlayUI();
            } else if (this.isSlingshot) {
                this.dragCurrent = { x: p.x, y: p.y };
                this.drawOverlayUI();
            }
        });

        this.container.addEventListener('pointerup', (e) => {
            if (!this.isVisible) return;
            try { this.container.releasePointerCapture(e.pointerId); } catch (_) {}

            if (this.isSlingshot) {
                this.isSlingshot = false;
                const dx = this.dragCurrent.x - this.dragStart.x;
                const dy = this.dragCurrent.y - this.dragStart.y;

                if (dy > 20) {
                    const dragDist = Math.hypot(dx, dy);
                    const powerPct = Math.min(110, Math.round((dragDist / 130) * 100));

                    // Inverted lateral tilt:
                    // Pull left (dx < 0) -> Draw!
                    // Pull right (dx > 0) -> Fade!
                    const tilt = -dx;
                    const pathDeg = Math.max(-12, Math.min(12, tilt * 0.12));
                    const faceDeg = Math.max(-10, Math.min(10, tilt * 0.08));

                    if (powerPct >= 18) {
                        this.trigger3DShot({
                            powerPct,
                            pathDeg,
                            faceDeg,
                            aimAngleDeg: this.aimAngleDeg
                        });
                    }
                }
                this.clearOverlay();
            }
            this.isAiming = false;
        });

        this.container.addEventListener('pointercancel', () => {
            this.isSlingshot = false;
            this.isAiming = false;
            this.clearOverlay();
        });
    }

    /**
     * Draw Slingshot & Aiming 2D Overlay
     */
    drawOverlayUI() {
        if (!this.overlayCtx || !this.overlayCanvas) return;
        const ctx = this.overlayCtx;
        const w = this.overlayCanvas.width;
        const h = this.overlayCanvas.height;

        ctx.clearRect(0, 0, w, h);

        // 1. Aiming Angle Indicator in Upper Zone
        if (this.isAiming) {
            ctx.fillStyle = 'rgba(15, 23, 42, 0.75)';
            ctx.beginPath();
            ctx.roundRect((w * 0.5) - 60, 20, 120, 26, 6);
            ctx.fill();

            ctx.fillStyle = '#4ADE80';
            ctx.font = '900 11px Inter, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(`VISÉE : ${this.aimAngleDeg > 0 ? '+' : ''}${Math.round(this.aimAngleDeg)}°`, w * 0.5, 37);
        }

        // 2. Slingshot Pull Feedback in Lower Zone
        if (this.isSlingshot) {
            const startX = this.dragStart.x;
            const startY = this.dragStart.y;
            const currX = this.dragCurrent.x;
            const currY = this.dragCurrent.y;

            const dx = currX - startX;
            const dy = currY - startY;

            if (dy > 0) {
                const dist = Math.hypot(dx, dy);
                const power = Math.min(110, Math.round((dist / 130) * 100));
                const isOver = power > 90;

                // Slingshot Elastic Tether
                ctx.strokeStyle = isOver ? '#EF4444' : '#4ADE80';
                ctx.lineWidth = 3;
                ctx.setLineDash([5, 4]);
                ctx.beginPath();
                ctx.moveTo(startX, startY);
                ctx.lineTo(currX, currY);
                ctx.stroke();
                ctx.setLineDash([]);

                // Touch Handle
                ctx.fillStyle = isOver ? 'rgba(239, 68, 68, 0.85)' : 'rgba(74, 222, 128, 0.85)';
                ctx.beginPath();
                ctx.arc(currX, currY, 18, 0, Math.PI * 2);
                ctx.fill();

                // Concentric Power Ring
                ctx.strokeStyle = isOver ? '#EF4444' : (power > 75 ? '#FACC15' : '#4ADE80');
                ctx.lineWidth = 3.5;
                ctx.beginPath();
                ctx.arc(startX, startY, 18 + (power * 0.35), 0, Math.PI * 2);
                ctx.stroke();

                // Shape Label (Draw vs Fade)
                const tilt = -dx;
                let shape = 'DROIT';
                if (tilt > 20) shape = tilt > 50 ? 'HOOK' : 'DRAW';
                else if (tilt < -20) shape = tilt < -50 ? 'SLICE' : 'FADE';

                let risk = 0;
                if (isOver) risk = parseFloat(((power - 90) * 0.5).toFixed(1));

                // Pill Badge
                const pillY = startY - 45;
                ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
                ctx.strokeStyle = isOver ? '#EF4444' : '#4ADE80';
                ctx.lineWidth = 1.5;
                ctx.beginPath();
                ctx.roundRect(startX - 85, pillY, 170, 30, 8);
                ctx.fill();
                ctx.stroke();

                ctx.fillStyle = isOver ? '#EF4444' : (power > 75 ? '#FACC15' : '#4ADE80');
                ctx.font = '900 11px Inter, sans-serif';
                ctx.textAlign = 'center';
                let pillText = `${power}% · ${shape}`;
                if (isOver) pillText += ` (±${risk}%)`;
                ctx.fillText(pillText, startX, pillY + 19);
            }
        }
    }

    clearOverlay() {
        if (this.overlayCtx && this.overlayCanvas) {
            this.overlayCtx.clearRect(0, 0, this.overlayCanvas.width, this.overlayCanvas.height);
        }
    }

    /**
     * Trigger 3D Shot with Physics Engine
     */
    trigger3DShot(params) {
        const s = window.gameState;
        const club = PhysicsEngine.GOLF_BAG[s.selectedClub] || PhysicsEngine.GOLF_BAG['Dr'];

        const speedMph = (club.standardSpeedMph || 90) * (params.powerPct / 100);

        const input = {
            clubSpeedMph: speedMph,
            powerFactor: 1.0,
            efficiency: club.efficiency || 1.0,
            pathDeviationDeg: params.pathDeg,
            clubFaceAngle: params.faceDeg
        };

        const launchParams = PhysicsEngine.calculateGameLaunchParams(input, club, {
            lie: s.ballPosition.lie
        });

        const weather = window.appState ? window.appState.weather : { altitude: 0, temp: 20, windSpeed: 0, windDir: 0 };

        let result;
        if (s.selectedClub === 'Put') {
            const effortDist = (params.powerPct / 100) * 12.0;
            const res = PhysicsEngine.calculatePutting(effortDist, s.currentHole.green.slopeX, s.currentHole.green.slopeY, params.faceDeg);
            result = { ...res, isPutt: true };
        } else if (['SW', 'LW'].includes(s.selectedClub) && (s.currentHole.totalDistance - s.ballPosition.forwardMeters) < 45) {
            result = PhysicsEngine.simulateChipping(launchParams, weather, 10);
        } else {
            result = PhysicsEngine.simulateTrajectory(launchParams, weather);
        }

        // Rotate trajectory vectors according to the player's 3D Aim Angle!
        this.animateFlight3D(result, params.aimAngleDeg);
    }

    /**
     * Real 3D Chase Camera Flight Animation
     */
    animateFlight3D(result, aimAngleDeg) {
        const s = window.gameState;
        this.isFlying = true;
        this.flightPath = result.path || [];
        this.flightFrame = 0;

        const aimRad = aimAngleDeg * (Math.PI / 180);
        const cosAim = Math.cos(aimRad);
        const sinAim = Math.sin(aimRad);

        const startX = this.ballMesh.position.x;
        const startZ = this.ballMesh.position.z;

        // Hide aim line during flight
        if (this.aimLine) this.aimLine.visible = false;

        const onFlightDone = () => {
            this.isFlying = false;
            if (this.aimLine) this.aimLine.visible = true;

            // Final world position
            const finalP = this.flightPath[this.flightPath.length - 1] || { x: 0, y: 0 };
            const forwardCarried = finalP.x;
            const lateralCarried = finalP.y;

            // Map rotated shift to game state coordinates
            s.ballPosition.forwardMeters += (forwardCarried * cosAim) - (lateralCarried * sinAim);
            s.ballPosition.lateralMeters += (forwardCarried * sinAim) + (lateralCarried * cosAim);

            window.evaluateBallLie();
            s.strokeCount++;

            window.updateGameHUD();
            window.recommendClub();
            window.renderClubBelt();

            this.syncBallPosition();
        };

        const step = () => {
            if (this.flightFrame >= this.flightPath.length) {
                onFlightDone();
                return;
            }

            const p = this.flightPath[this.flightFrame];
            // Rotate forward X (down trajectory) and lateral Y with aim angle
            const worldDx = (p.x * sinAim) + (p.y * cosAim);
            const worldDz = -((p.x * cosAim) - (p.y * sinAim));

            const curX = startX + worldDx;
            const curY = 0.22 + p.z;
            const curZ = startZ + worldDz;

            this.ballMesh.position.set(curX, curY, curZ);
            this.ballShadow.position.set(curX, 0.04, curZ);

            // 3D CHASE CAMERA: smoothly follow 4m behind the flying ball
            const targetCamX = curX - (sinAim * 6.5);
            const targetCamY = Math.max(2.5, curY + 2.5);
            const targetCamZ = curZ + (cosAim * 6.5);

            this.camera.position.lerp(new THREE.Vector3(targetCamX, targetCamY, targetCamZ), 0.12);
            this.camera.lookAt(curX + sinAim * 10, curY, curZ - cosAim * 10);

            this.flightFrame += 2;
            requestAnimationFrame(step);
        };

        step();
    }

    animate() {
        requestAnimationFrame(() => this.animate());
        if (!this.isVisible || !this.renderer || !this.scene || !this.camera) return;

        // Fluttering flag animation
        if (this.flagGroup) {
            const time = performance.now() * 0.003;
            const flag = this.flagGroup.children[1];
            if (flag) {
                flag.rotation.y = Math.sin(time) * 0.18;
            }
        }

        this.renderer.render(this.scene, this.camera);
    }
}

// Global instance
window.gameView3D = new GameView3D();
