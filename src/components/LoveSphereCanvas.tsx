import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createDenseHeartTextTexture } from '../three/heartSurfaceTexture';

interface LoveSphereCanvasProps {
  activeCountryId: number;
  rotationSpeed: number;
  isPaused: boolean;
  cameraResetTick: number;
}

const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function buildSculptedHeartGeometry(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  const steps = 160;
  const scale = 0.255;

  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * Math.PI * 2;
    const sinT = Math.sin(t);
    const x = 16 * sinT * sinT * sinT * scale;
    const y =
      (13 * Math.cos(t) -
        5 * Math.cos(2 * t) -
        2 * Math.cos(3 * t) -
        Math.cos(4 * t)) *
      scale;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.55,
    bevelEnabled: true,
    bevelSegments: 22,
    steps: 2,
    bevelSize: 0.72,
    bevelThickness: 1.12,
    curveSegments: 64,
  });

  geo.center();
  geo.computeVertexNormals();
  geo.computeBoundingBox();
  return geo;
}

export function LoveSphereCanvas({
  activeCountryId,
  rotationSpeed,
  isPaused,
  cameraResetTick,
}: LoveSphereCanvasProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [contextLost, setContextLost] = useState(false);

  const speedRef = useRef(rotationSpeed);
  const pausedRef = useRef(isPaused);
  const pulseBoostTargetRef = useRef(0);
  const resetCameraRef = useRef<() => void>(() => {});

  useEffect(() => {
    speedRef.current = rotationSpeed;
  }, [rotationSpeed]);

  useEffect(() => {
    pausedRef.current = isPaused;
  }, [isPaused]);

  // Subtle pink shimmer boost whenever the spotlight transitions to a new country
  useEffect(() => {
    pulseBoostTargetRef.current = 0.45;
  }, [activeCountryId]);

  useEffect(() => {
    if (cameraResetTick > 0) {
      resetCameraRef.current();
    }
  }, [cameraResetTick]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#050207');
    scene.fog = new THREE.FogExp2(0x050207, 0.022);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    const getResponsiveFraming = (w: number, h: number) => {
      const aspect = w / Math.max(h, 1);
      const isPortrait = aspect < 0.95;
      const z = isPortrait
        ? Math.min(23.5, Math.max(15.5, 12.8 / Math.max(aspect, 0.52)))
        : 13.6;
      const x = isPortrait ? 0.9 : 1.7;
      const y = isPortrait ? 0.25 : 0.35;
      const targetY = isPortrait ? -0.85 : -0.4;
      return { pos: new THREE.Vector3(x, y, z), targetY };
    };
    let framing = getResponsiveFraming(width, height);
    const defaultCamPos = framing.pos.clone();
    camera.position.copy(defaultCamPos);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setContextLost(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();
    const maxTexSize = renderer.capabilities.maxTextureSize;

    // Studio environment reflection for silky curved 3D bevel speculars
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmremGenerator.dispose();

    // Sculptural 3-point lighting: bright rose-white side-key for 3D bevel highlight, soft violet fill, deep pink rim
    const hemiLight = new THREE.HemisphereLight(0xfbcfe8, 0x16051d, 0.55);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff0f8, 2.8);
    keyLight.position.set(8, 3.5, 6);
    scene.add(keyLight);

    const frontSoftLight = new THREE.DirectionalLight(0xf9a8d4, 1.35);
    frontSoftLight.position.set(-4, 2, 9);
    scene.add(frontSoftLight);

    const rimLight = new THREE.DirectionalLight(0xec4899, 2.2);
    rimLight.position.set(-7, -2, -7);
    scene.add(rimLight);

    // Controls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.055;
    controls.enablePan = false;
    controls.minDistance = 7.5;
    controls.maxDistance = 28;
    controls.target.set(0, framing.targetY, 0);

    let camResetting = false;
    resetCameraRef.current = () => {
      camResetting = true;
    };

    const handleControlStart = () => {
      camResetting = false;
    };
    controls.addEventListener('start', handleControlStart);

    // Build sculpted 3D Heart wrapped seamlessly in dense 120-language pink text
    const heartGeo = buildSculptedHeartGeometry();
    const bbox = heartGeo.boundingBox!;
    const minY = bbox.min.y;
    const heightSpan = bbox.max.y - bbox.min.y;

    const heartTextTex = createDenseHeartTextTexture(maxTexSize, maxAnisotropy);

    const shaderUniforms = {
      uHeartTextMap: { value: heartTextTex },
      uMinY: { value: minY },
      uHeight: { value: heightSpan },
      uTime: { value: 0 },
      uPulseBoost: { value: 0 },
    };

    const heartMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#18081e'),
      roughness: 0.24,
      metalness: 0.22,
      clearcoat: 0.92,
      clearcoatRoughness: 0.14,
      envMapIntensity: 0.85,
    });

    heartMat.onBeforeCompile = (shader) => {
      shader.uniforms.uHeartTextMap = shaderUniforms.uHeartTextMap;
      shader.uniforms.uMinY = shaderUniforms.uMinY;
      shader.uniforms.uHeight = shaderUniforms.uHeight;
      shader.uniforms.uTime = shaderUniforms.uTime;
      shader.uniforms.uPulseBoost = shaderUniforms.uPulseBoost;

      shader.vertexShader = shader.vertexShader
        .replace(
          'void main() {',
          'varying vec3 vObjPos;\nvoid main() {',
        )
        .replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\nvObjPos = position;',
        );

      shader.fragmentShader = shader.fragmentShader
        .replace(
          'void main() {',
          `uniform sampler2D uHeartTextMap;
uniform float uMinY;
uniform float uHeight;
uniform float uTime;
uniform float uPulseBoost;
varying vec3 vObjPos;
void main() {`,
        )
        .replace(
          '#include <map_fragment>',
          `#include <map_fragment>
float uRaw = atan(vObjPos.x, vObjPos.z) / 6.283185307 + 0.5;
float uAlt = fract(uRaw + 0.5);
float vRaw = clamp((vObjPos.y - uMinY) / uHeight, 0.002, 0.998);
vec2 dx1 = dFdx(vec2(uRaw, vRaw));
vec2 dx2 = dFdx(vec2(uAlt, vRaw));
vec2 dy1 = dFdy(vec2(uRaw, vRaw));
vec2 dy2 = dFdy(vec2(uAlt, vRaw));
vec2 gradX = abs(dx1.x) < abs(dx2.x) ? dx1 : dx2;
vec2 gradY = abs(dy1.x) < abs(dy2.x) ? dy1 : dy2;
vec4 heartTxt = textureGrad(uHeartTextMap, vec2(uRaw, vRaw), gradX, gradY);
float wave = 0.88 + 0.22 * sin(vObjPos.y * 1.15 - uTime * 1.85 + vObjPos.x * 0.45);
float textMask = clamp(max(heartTxt.r, max(heartTxt.g, heartTxt.b)) * 1.35, 0.0, 1.0);
diffuseColor.rgb = mix(vec3(0.014, 0.004, 0.012), heartTxt.rgb * wave * (1.25 + uPulseBoost), textMask);`,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `#include <roughnessmap_fragment>
roughnessFactor = mix(0.28, 0.14, textMask);`,
        )
        .replace(
          '#include <emissivemap_fragment>',
          `#include <emissivemap_fragment>
totalEmissiveRadiance += heartTxt.rgb * textMask * (0.52 + uPulseBoost * 0.55) * wave;`,
        );
    };

    const heartMesh = new THREE.Mesh(heartGeo, heartMat);
    // Start at a flattering 3/4 angle showing both front text & thick 3D curved bevel
    heartMesh.rotation.y = -0.28;
    scene.add(heartMesh);

    // Subtle cosmic rose stardust in dark space around the heart
    const starCount = 180;
    const starGeo = new THREE.OctahedronGeometry(0.042, 0);
    const starMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.65,
    });
    const starMesh = new THREE.InstancedMesh(starGeo, starMat, starCount);
    const pinkSwatches = [0xfce7f3, 0xf9a8d4, 0xf472b6, 0xec4899, 0xdb2777];

    for (let i = 0; i < starCount; i++) {
      const radius = 7.2 + Math.random() * 11;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const scale = 0.5 + Math.random() * 1.1;

      _dummy.position.set(
        radius * Math.sin(phi) * Math.cos(theta),
        radius * Math.cos(phi),
        radius * Math.sin(phi) * Math.sin(theta),
      );
      _dummy.scale.setScalar(scale);
      _dummy.updateMatrix();
      starMesh.setMatrixAt(i, _dummy.matrix);
      _color.setHex(pinkSwatches[i % pinkSwatches.length]);
      starMesh.setColorAt(i, _color);
    }
    starMesh.instanceMatrix.needsUpdate = true;
    if (starMesh.instanceColor) starMesh.instanceColor.needsUpdate = true;
    starMesh.computeBoundingSphere();
    starMesh.frustumCulled = false;
    scene.add(starMesh);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const canvasEl = renderer.domElement;
    canvasEl.style.cursor = 'grab';

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
    };
    canvasEl.addEventListener('webglcontextlost', onContextLost);
    canvasEl.addEventListener('webglcontextrestored', onContextRestored);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
      framing = getResponsiveFraming(w, h);
      defaultCamPos.copy(framing.pos);
      controls.target.y = framing.targetY;
    };
    window.addEventListener('resize', onResize);

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const tick = () => {
      if (disposed) return;
      const delta = Math.min(clock.getDelta(), 0.1);
      const elapsed = clock.getElapsedTime();

      if (camResetting) {
        camera.position.x = THREE.MathUtils.damp(camera.position.x, defaultCamPos.x, 4.5, delta);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, defaultCamPos.y, 4.5, delta);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, defaultCamPos.z, 4.5, delta);
        if (camera.position.distanceTo(defaultCamPos) < 0.05) {
          camResetting = false;
        }
      }

      controls.update();

      const rotFactor = pausedRef.current ? 0 : speedRef.current;

      // Smooth continuous 3D rotation of the text-wrapped 3D Heart
      heartMesh.rotation.y += delta * 0.36 * rotFactor;
      heartMesh.rotation.x = Math.sin(elapsed * 0.55) * 0.08;
      heartMesh.position.y = Math.sin(elapsed * 1.25) * 0.12;

      // Gentle rhythmic heartbeat pulse
      const beat = 1 + Math.pow(Math.max(0, Math.sin(elapsed * 2.2)), 6) * 0.032;
      heartMesh.scale.setScalar(beat);

      // Smooth shimmer & transition pulse uniform decay
      shaderUniforms.uTime.value = elapsed;
      pulseBoostTargetRef.current = THREE.MathUtils.damp(pulseBoostTargetRef.current, 0, 3.2, delta);
      shaderUniforms.uPulseBoost.value = pulseBoostTargetRef.current;

      starMesh.rotation.y -= delta * 0.025 * rotFactor;

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      controls.removeEventListener('start', handleControlStart);
      controls.dispose();
      canvasEl.removeEventListener('webglcontextlost', onContextLost);
      canvasEl.removeEventListener('webglcontextrestored', onContextRestored);

      heartGeo.dispose();
      heartMat.dispose();
      heartTextTex.dispose();
      starGeo.dispose();
      starMat.dispose();
      envTarget.dispose();
      renderer.dispose();

      if (canvasEl.parentNode === container) {
        container.removeChild(canvasEl);
      }
    };
  }, []);

  if (contextLost) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-[#050207] px-6 text-center">
        <div className="max-w-md rounded-2xl border border-pink-500/25 bg-[#120618] p-8">
          <h2 className="font-display text-4xl font-semibold italic text-pink-grade">
            I love you
          </h2>
          <p className="mt-3 text-sm text-pink-200/80">
            WebGL rendering is temporarily unavailable on this device. Please reload or enable hardware acceleration to view the 3D heart.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      className="h-full w-full"
      aria-label="Interactive 3D Heart wrapped in I Love You across 120 languages"
    />
  );
}
