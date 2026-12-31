import * as THREE from 'three';

const VERTEX = /* glsl */`
varying vec2 vUv;
void main(){
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
}`;

const FRAGMENT = /* glsl */`
uniform sampler2D tScene;
uniform vec2 uResolution, uSunScreen;
uniform vec3 uSunColor;
uniform float uSunVisibility, uTime, uExposure, uVolumetric;
uniform float uSaturation, uContrast, uVignette, uGrain;
uniform int uRaySamples;
varying vec2 vUv;

float hash(vec2 p){
    return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
}

vec3 aces(vec3 color){
    color *= uExposure / 0.6;
    float r = dot(color, vec3(0.59719, 0.35458, 0.04823));
    float g = dot(color, vec3(0.07600, 0.90834, 0.01566));
    float b = dot(color, vec3(0.02840, 0.13383, 0.83777));
    vec3 inputColor = vec3(r, g, b);
    vec3 fitted = (inputColor * (inputColor + 0.0245786) - 0.000090537)
        / (inputColor * (0.983729 * inputColor + 0.432951) + 0.238081);
    return clamp(vec3(
        dot(fitted, vec3(1.60475, -0.53108, -0.07367)),
        dot(fitted, vec3(-0.10208, 1.10813, -0.00605)),
        dot(fitted, vec3(-0.00327, -0.07276, 1.07602))
    ), 0.0, 1.0);
}

vec3 linearToSRGB(vec3 color){
    color = max(color, vec3(0.0));
    vec3 low = color * 12.92;
    vec3 high = 1.055 * pow(color, vec3(1.0 / 2.4)) - 0.055;
    return mix(high, low, vec3(
        1.0 - step(0.0031308, color.r),
        1.0 - step(0.0031308, color.g),
        1.0 - step(0.0031308, color.b)
    ));
}

void main(){
    vec3 color = texture2D(tScene, vUv).rgb;
    float rays = 0.0;
    if (uSunVisibility > 0.001) {
        vec2 delta = (uSunScreen - vUv) / float(uRaySamples);
        vec2 uv = vUv;
        for (int i = 0; i < 8; i++) {
            if (i >= uRaySamples) break;
            uv += delta;
            vec3 sampleColor = texture2D(tScene, clamp(uv, 0.001, 0.999)).rgb;
            float brightness = dot(sampleColor, vec3(0.2126, 0.7152, 0.0722));
            rays += smoothstep(0.8, 4.0, brightness) * (1.0 - float(i) / float(uRaySamples));
        }
        rays /= float(uRaySamples);
        color += uSunColor * rays * uVolumetric * uSunVisibility;
    }

    color = linearToSRGB(aces(color));
    float luma = dot(color, vec3(0.2126, 0.7152, 0.0722));
    color = mix(vec3(luma), color, uSaturation);
    color = (color - 0.5) * uContrast + 0.5;
    color *= mix(vec3(0.96, 0.985, 1.025), vec3(1.025, 1.01, 0.975), smoothstep(0.05, 0.75, luma));
    float vignette = 1.0 - smoothstep(0.25, 0.72, length((vUv - 0.5) * vec2(1.0, 0.85)));
    color *= mix(1.0, vignette, uVignette);
    color += (hash(gl_FragCoord.xy + uTime) - 0.5) * uGrain;
    gl_FragColor = vec4(clamp(color, 0.0, 1.0), 1.0);
}`;

export class PostFX {
    constructor(renderer, quality) {
        this.renderer = renderer;
        this.quality = quality;
        this.target = new THREE.WebGLRenderTarget(1, 1, {
            type: THREE.HalfFloatType,
            depthBuffer: true,
            samples: quality.postSamples
        });
        this.target.texture.colorSpace = THREE.NoColorSpace;
        this.target.texture.minFilter = THREE.LinearFilter;
        this.target.texture.magFilter = THREE.LinearFilter;
        this.scene = new THREE.Scene();
        this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
        this.material = new THREE.ShaderMaterial({
            vertexShader: VERTEX,
            fragmentShader: FRAGMENT,
            depthTest: false,
            depthWrite: false,
            toneMapped: false,
            uniforms: {
                tScene: { value: this.target.texture },
                uResolution: { value: new THREE.Vector2(1, 1) },
                uSunScreen: { value: new THREE.Vector2(0.5, 0.5) },
                uSunColor: { value: new THREE.Color(1, 1, 1) },
                uSunVisibility: { value: 0 },
                uTime: { value: 0 },
                uExposure: { value: 1 },
                uVolumetric: { value: quality.volumetricStrength },
                uSaturation: { value: 1.06 },
                uContrast: { value: 1.04 },
                uVignette: { value: 0.16 },
                uGrain: { value: 0.012 },
                uRaySamples: { value: quality.volumetricSamples }
            }
        });
        this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.material);
        this.quad.frustumCulled = false;
        this.scene.add(this.quad);
        this.forward = new THREE.Vector3();
        this.sunPosition = new THREE.Vector3();
        this.defaultSun = new THREE.Vector3(0.3, 0.8, 0.2).normalize();
        this.defaultSunColor = new THREE.Color(1, 1, 1);
        this.setSize(1, 1);
    }

    setSize(width, height) {
        const scale = this.quality.postScale;
        this.target.setSize(Math.max(1, Math.floor(width * scale)), Math.max(1, Math.floor(height * scale)));
        this.material.uniforms.uResolution.value.set(width, height);
    }

    #updateSun(camera, sunDir, sunColor, time) {
        const direction = sunDir?.lengthSq() > 0 ? sunDir : this.defaultSun;
        this.forward.set(0, 0, -1).applyQuaternion(camera.quaternion);
        const facing = this.forward.dot(direction);
        this.sunPosition.copy(camera.position).addScaledVector(direction, 1000).project(camera);
        const visible = facing > -0.1 && this.sunPosition.z > -1 && this.sunPosition.z < 1
            ? THREE.MathUtils.smoothstep(facing, -0.1, 0.35) : 0;
        const uniforms = this.material.uniforms;
        uniforms.uSunScreen.value.set(this.sunPosition.x * 0.5 + 0.5, this.sunPosition.y * 0.5 + 0.5);
        uniforms.uSunVisibility.value = visible;
        uniforms.uSunColor.value.copy(sunColor || this.defaultSunColor);
        uniforms.uTime.value = time;
    }

    render(scene, camera, sunDir, sunColor, time = 0) {
        const renderer = this.renderer;
        const previousTarget = renderer.getRenderTarget();
        const previousToneMapping = renderer.toneMapping;
        this.#updateSun(camera, sunDir, sunColor, time);
        try {
            renderer.toneMapping = THREE.NoToneMapping;
            renderer.setRenderTarget(this.target);
            renderer.clear();
            renderer.render(scene, camera);
            renderer.setRenderTarget(null);
            renderer.render(this.scene, this.camera);
        } finally {
            renderer.toneMapping = previousToneMapping;
            renderer.setRenderTarget(previousTarget);
        }
    }

    dispose() {
        this.target.dispose();
        this.quad.geometry.dispose();
        this.material.dispose();
    }
}
