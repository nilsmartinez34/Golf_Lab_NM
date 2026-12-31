/**
 * Ombres portées des arbres, calculées une seule fois par trou dans une image vue de dessus.
 * Pendant le jeu, le sol ne lit plus qu'un pixel au lieu de filtrer une carte d'ombres.
 */
import * as THREE from 'three';
import { QUALITY } from './quality.js';

export class ShadeMap {
    constructor(renderer, quality = QUALITY.balanced) {
        this.renderer = renderer;
        this.quality = quality;
        this.target = new THREE.WebGLRenderTarget(quality.shadeWidth, quality.shadeHeight, {
            depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter
        });
        this.target.texture.anisotropy = 4;
        this.uniforms = {
            uShade: { value: this.target.texture },
            uShadeRect: { value: new THREE.Vector4() } // origine x, z puis taille
        };
        this.flat = new THREE.MeshBasicMaterial({ colorWrite: false });
        this.catcher = new THREE.ShadowMaterial({ opacity: 1, side: THREE.DoubleSide });
        this.tiny = new THREE.WebGLRenderTarget(4, 4);
    }

    /** @param casters groupe projetant une ombre, @param ground groupe du terrain */
    bake(field, sunDir, casters, ground) {
        const { renderer } = this;
        this.uniforms.uShadeRect.value.set(field.x0, field.z0, field.nx - 1, field.nz - 1);

        const sun = new THREE.DirectionalLight();
        sun.castShadow = true;
        sun.shadow.mapSize.set(this.quality.shadowMap, this.quality.shadowMap);
        sun.shadow.bias = -0.0006;
        sun.shadow.normalBias = 0.1;
        let low = Infinity, high = -Infinity;
        for (const y of field.height) {
            low = Math.min(low, y);
            high = Math.max(high, y);
        }
        const center = new THREE.Vector3(field.x0 + field.nx / 2, (low + high) / 2, field.z0 + field.nz / 2);
        sun.target.position.copy(center);
        sun.position.copy(center).addScaledVector(sunDir, 500);
        this.#fit(sun, center, field, low, high + 24);

        const scene = new THREE.Scene();
        scene.add(sun, sun.target);
        const top = new THREE.OrthographicCamera(field.x0, field.x0 + field.nx - 1, -field.z0, -(field.z0 + field.nz - 1), 1, 400);
        top.position.y = 200;
        top.rotation.x = -Math.PI / 2;
        top.updateMatrixWorld();

        const homes = [casters.parent, ground.parent];
        const saved = { target: renderer.getRenderTarget(), alpha: renderer.getClearAlpha(), color: renderer.getClearColor(new THREE.Color()) };
        renderer.setClearColor('#000', 0);

        // 1. Carte d'ombres vue du soleil
        scene.add(casters);
        scene.overrideMaterial = this.flat;
        renderer.shadowMap.needsUpdate = true;
        renderer.setRenderTarget(this.tiny);
        renderer.render(scene, top);
        scene.remove(casters);

        // 2. Report sur le terrain, vu de dessus
        scene.add(ground);
        scene.overrideMaterial = this.catcher;
        const received = [];
        ground.traverse((o) => { if (o.isMesh) { received.push([o, o.receiveShadow]); o.receiveShadow = true; } });
        renderer.setRenderTarget(this.target);
        renderer.clear();
        renderer.render(scene, top);
        received.forEach(([o, value]) => { o.receiveShadow = value; });
        scene.remove(ground);

        renderer.setRenderTarget(saved.target);
        renderer.setClearColor(saved.color, saved.alpha);
        homes[0]?.add(casters);
        homes[1]?.add(ground);
        sun.shadow.map?.dispose();
        sun.shadow.mapPass?.dispose();
        sun.dispose();
    }

    dispose() {
        this.target.dispose();
        this.tiny.dispose();
        this.flat.dispose();
        this.catcher.dispose();
    }

    /** Cadre la carte d'ombres au plus juste sur le trou. */
    #fit(sun, center, field, low, high) {
        const view = new THREE.Matrix4().lookAt(sun.position, center, new THREE.Vector3(0, 1, 0)).setPosition(sun.position).invert();
        const box = new THREE.Box3();
        for (const x of [field.x0, field.x0 + field.nx]) {
            for (const z of [field.z0, field.z0 + field.nz]) {
                for (const y of [low, high]) box.expandByPoint(new THREE.Vector3(x, y, z).applyMatrix4(view));
            }
        }
        Object.assign(sun.shadow.camera, {
            left: box.min.x, right: box.max.x, bottom: box.min.y, top: box.max.y,
            near: Math.max(1, -box.max.z - 20), far: -box.min.z + 20
        });
        sun.shadow.camera.updateProjectionMatrix();
    }
}
