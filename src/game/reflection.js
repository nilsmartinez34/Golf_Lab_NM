import * as THREE from 'three';

export function reflectCamera(camera, level, target, textureMatrix) {
    const normal = new THREE.Vector3(0, 1, 0);
    const planePoint = new THREE.Vector3(0, level, 0);
    const cameraPosition = new THREE.Vector3().setFromMatrixPosition(camera.matrixWorld);
    const view = planePoint.clone().sub(cameraPosition);
    if (view.dot(normal) > 0) return false;
    view.reflect(normal.clone()).negate().add(planePoint);

    const rotation = new THREE.Matrix4().extractRotation(camera.matrixWorld);
    const lookAtPosition = new THREE.Vector3(0, 0, -1).applyMatrix4(rotation).add(cameraPosition);
    const targetPosition = planePoint.clone().sub(lookAtPosition);
    targetPosition.reflect(normal.clone()).negate().add(planePoint);

    target.position.copy(view);
    target.up.set(0, 1, 0).applyMatrix4(rotation).reflect(normal.clone());
    target.lookAt(targetPosition);
    target.near = camera.near;
    target.far = camera.far;
    target.layers.mask = camera.layers.mask;
    target.updateMatrixWorld(true);
    target.projectionMatrix.copy(camera.projectionMatrix);
    target.projectionMatrixInverse.copy(camera.projectionMatrixInverse);

    textureMatrix.set(
        0.5, 0, 0, 0.5,
        0, 0.5, 0, 0.5,
        0, 0, 0.5, 0.5,
        0, 0, 0, 1
    );
    textureMatrix.multiply(target.projectionMatrix);
    textureMatrix.multiply(target.matrixWorldInverse);
    return true;
}

export class PlanarReflection {
    constructor(renderer, quality) {
        this.renderer = renderer;
        this.quality = quality;
        this.level = 0;
        this.frame = 0;
        this.target = new THREE.WebGLRenderTarget(quality.reflectionWidth, quality.reflectionHeight, {
            type: THREE.HalfFloatType,
            depthBuffer: true
        });
        this.target.texture.colorSpace = THREE.NoColorSpace;
        this.target.texture.minFilter = THREE.LinearFilter;
        this.target.texture.magFilter = THREE.LinearFilter;
        this.camera = new THREE.PerspectiveCamera();
        this.textureMatrix = new THREE.Matrix4();
        this.clipPlane = new THREE.Plane();
        this.clipCoordinate = new THREE.Vector4();
    }

    setLevel(level) {
        this.level = level;
    }

    update(scene, camera, waterGroup, force = false) {
        if (!waterGroup?.children.length) return false;
        const due = force || this.frame % this.quality.reflectionInterval === 0;
        this.frame++;
        if (!due || !reflectCamera(camera, this.level, this.camera, this.textureMatrix)) return false;
        this.#clip();

        const renderer = this.renderer;
        const previousTarget = renderer.getRenderTarget();
        const previousToneMapping = renderer.toneMapping;
        const visible = waterGroup.visible;
        waterGroup.visible = false;
        try {
            renderer.toneMapping = THREE.NoToneMapping;
            renderer.setRenderTarget(this.target);
            renderer.clear();
            renderer.render(scene, this.camera);
            return true;
        } finally {
            waterGroup.visible = visible;
            renderer.toneMapping = previousToneMapping;
            renderer.setRenderTarget(previousTarget);
        }
    }

    #clip() {
        const plane = this.clipPlane.set(new THREE.Vector3(0, 1, 0), -this.level);
        plane.applyMatrix4(this.camera.matrixWorldInverse);
        const projection = this.camera.projectionMatrix;
        const q = this.clipCoordinate;
        q.x = (Math.sign(plane.normal.x) + projection.elements[8]) / projection.elements[0];
        q.y = (Math.sign(plane.normal.y) + projection.elements[9]) / projection.elements[5];
        q.z = -1;
        q.w = (1 + projection.elements[10]) / projection.elements[14];
        const dot = plane.normal.x * q.x + plane.normal.y * q.y + plane.normal.z * q.z + plane.constant * q.w;
        const scale = 2 / dot;
        plane.normal.multiplyScalar(scale);
        plane.constant *= scale;
        projection.elements[2] = plane.normal.x;
        projection.elements[6] = plane.normal.y;
        projection.elements[10] = plane.normal.z + 1 - 0.003;
        projection.elements[14] = plane.constant;
        this.camera.projectionMatrixInverse.copy(projection).invert();
    }

    dispose() {
        this.target.dispose();
    }
}
