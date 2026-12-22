import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export interface SolarSceneController {
  dispose: () => void;
  setMouseNormalized: (nx: number, ny: number) => void;
}

function detectSoftwareWebGL(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2');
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

function createRadialGlowTexture(innerColor: string, midColor: string): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(
      size / 2,
      size / 2,
      2,
      size / 2,
      size / 2,
      size / 2
    );
    grad.addColorStop(0, innerColor);
    grad.addColorStop(0.35, midColor);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(
      size / 2,
      size / 2,
      4,
      size / 2,
      size / 2,
      size / 2
    );
    grad.addColorStop(0, 'rgba(2, 6, 23, 0.72)');
    grad.addColorStop(0.6, 'rgba(2, 6, 23, 0.25)');
    grad.addColorStop(1, 'rgba(2, 6, 23, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSolarPanelTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#0c2348';
    ctx.fillRect(0, 0, size, size);

    // Cell grid lines
    ctx.strokeStyle = '#38bdf8';
    ctx.globalAlpha = 0.4;
    ctx.lineWidth = 2;
    const cols = 4;
    const rows = 6;
    for (let i = 1; i < cols; i++) {
      const x = (size / cols) * i;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, size);
      ctx.stroke();
    }
    for (let j = 1; j < rows; j++) {
      const y = (size / rows) * j;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(size, y);
      ctx.stroke();
    }

    // Subtle metallic busbars
    ctx.strokeStyle = '#bae6fd';
    ctx.globalAlpha = 0.22;
    ctx.lineWidth = 1;
    for (let i = 0; i < cols; i++) {
      const x = (size / cols) * (i + 0.5);
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, size);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createLightRayTexture(): THREE.CanvasTexture {
  const w = 128;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, 'rgba(255, 224, 130, 0.34)');
    grad.addColorStop(0.5, 'rgba(245, 158, 11, 0.12)');
    grad.addColorStop(1, 'rgba(245, 158, 11, 0)');

    const hGrad = ctx.createRadialGradient(w / 2, 0, 2, w / 2, h * 0.45, w * 0.55);
    hGrad.addColorStop(0, 'rgba(255, 255, 255, 1)');
    hGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');

    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'destination-in';
    ctx.fillStyle = hGrad;
    ctx.fillRect(0, 0, w, h);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildCompositeSolarHouse(
  panelTex: THREE.CanvasTexture,
  shadowTex: THREE.CanvasTexture
): THREE.Group {
  const group = new THREE.Group();

  // Ground contact shadow
  const shadowPlane = new THREE.Mesh(
    new THREE.CircleGeometry(2.8, 32),
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.6,
    })
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.015;
  group.add(shadowPlane);

  // 1. Landscaped eco-pad base
  const padMat = new THREE.MeshStandardMaterial({
    color: 0x0f292b,
    roughness: 0.85,
    metalness: 0.08,
  });
  const pad = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 2.7, 0.18, 32), padMat);
  pad.position.y = 0.09;
  pad.receiveShadow = true;
  group.add(pad);

  // 2. Concrete architectural plinth
  const plinthMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.72,
    metalness: 0.18,
  });
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.22, 2.5), plinthMat);
  plinth.position.y = 0.28;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  group.add(plinth);

  // 3. Main residential body (modern stucco)
  const wallMat = new THREE.MeshStandardMaterial({
    color: 0xdbe4f0,
    roughness: 0.76,
    metalness: 0.04,
  });
  const mainBody = new THREE.Mesh(new THREE.BoxGeometry(2.9, 1.35, 2.1), wallMat);
  mainBody.position.set(0, 1.06, 0);
  mainBody.castShadow = true;
  mainBody.receiveShadow = true;
  group.add(mainBody);

  // 4. Secondary side wing
  const wingMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.6,
    metalness: 0.22,
  });
  const sideWing = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.05, 1.85), wingMat);
  sideWing.position.set(-1.35, 0.91, 0.08);
  sideWing.castShadow = true;
  group.add(sideWing);

  // 5. Glowing interior architectural windows
  const windowMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.15,
    roughness: 0.14,
    metalness: 0.1,
  });
  const frontWindow = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.56, 0.06), windowMat);
  frontWindow.position.set(0.45, 1.08, 1.05);
  group.add(frontWindow);

  const doorWindow = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.88, 0.06), windowMat);
  doorWindow.position.set(-0.52, 0.85, 1.05);
  group.add(doorWindow);

  // 6. Sloped cantilevered dark-titanium roof
  const roofMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.36,
    metalness: 0.55,
  });
  const mainRoof = new THREE.Mesh(new THREE.BoxGeometry(3.35, 0.14, 2.5), roofMat);
  mainRoof.position.set(0, 1.94, 0);
  mainRoof.rotation.x = 0.28;
  mainRoof.castShadow = true;
  group.add(mainRoof);

  // 7. Monocrystalline Solar Panel Array (6 distinct panels + aluminum frame)
  const frameMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.24,
    metalness: 0.86,
  });
  const pvMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: panelTex,
    roughness: 0.14,
    metalness: 0.42,
    emissive: 0x0284c7,
    emissiveIntensity: 0.18,
  });

  const arrayGroup = new THREE.Group();
  arrayGroup.position.set(0.05, 2.04, 0.02);
  arrayGroup.rotation.x = 0.28;

  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 3; col++) {
      const px = (col - 1) * 0.96;
      const pz = (row - 0.5) * 0.92;
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.04, 0.84), frameMat);
      frame.position.set(px, 0, pz);
      arrayGroup.add(frame);

      const cellPlate = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.045, 0.78), pvMat);
      cellPlate.position.set(px, 0.01, pz);
      arrayGroup.add(cellPlate);
    }
  }
  group.add(arrayGroup);

  // 8. Home LFP Battery Storage Pack on side wall
  const batteryBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.68, 0.52),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.3, metalness: 0.4 })
  );
  batteryBody.position.set(1.5, 0.95, 0.18);
  group.add(batteryBody);

  const batteryStatusBar = new THREE.Mesh(
    new THREE.BoxGeometry(0.03, 0.42, 0.08),
    new THREE.MeshStandardMaterial({
      color: 0x10b981,
      emissive: 0x10b981,
      emissiveIntensity: 1.8,
      roughness: 0.2,
    })
  );
  batteryStatusBar.position.set(1.58, 0.96, 0.18);
  group.add(batteryStatusBar);

  return group;
}

interface RobotRig {
  group: THREE.Group;
  head: THREE.Group;
  rightArm: THREE.Group;
}

function buildCompositeRobotMascot(shadowTex: THREE.CanvasTexture): RobotRig {
  const group = new THREE.Group();

  // Ground contact shadow
  const shadowPlane = new THREE.Mesh(
    new THREE.CircleGeometry(1.4, 32),
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.55,
    })
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.015;
  group.add(shadowPlane);

  const whiteCeramic = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.24,
    metalness: 0.2,
  });
  const darkSlate = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.48,
    metalness: 0.65,
  });
  const cyanGlow = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x38bdf8,
    emissiveIntensity: 2.2,
    roughness: 0.15,
  });
  const solarGold = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.4,
    roughness: 0.22,
    metalness: 0.55,
  });

  // 1. Hover propulsion ring & legs base
  const hoverRing = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.05, 16, 32), cyanGlow);
  hoverRing.rotation.x = Math.PI / 2;
  hoverRing.position.y = 0.28;
  group.add(hoverRing);

  const lowerChassis = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 0.32, 0.45, 24),
    darkSlate
  );
  lowerChassis.position.y = 0.55;
  group.add(lowerChassis);

  // 2. Sculpted main torso
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.48, 0.92, 28), whiteCeramic);
  torso.position.y = 1.18;
  torso.castShadow = true;
  group.add(torso);

  // 3. Chest solar-core emblem
  const chestPlate = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.42, 0.14), darkSlate);
  chestPlate.position.set(0, 1.22, 0.53);
  group.add(chestPlate);

  const chestCore = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.06, 20), solarGold);
  chestCore.rotation.x = Math.PI / 2;
  chestCore.position.set(0, 1.22, 0.6);
  group.add(chestCore);

  // 4. Neck collar
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.22, 20), darkSlate);
  neck.position.y = 1.72;
  group.add(neck);

  // 5. Head group (for gentle nod)
  const head = new THREE.Group();
  head.position.y = 2.18;

  const skull = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.68, 0.78), whiteCeramic);
  skull.castShadow = true;
  head.add(skull);

  // Ear pods
  const earGeo = new THREE.CylinderGeometry(0.16, 0.16, 0.14, 18);
  const leftEar = new THREE.Mesh(earGeo, darkSlate);
  leftEar.rotation.z = Math.PI / 2;
  leftEar.position.set(-0.52, 0, 0);
  head.add(leftEar);

  const rightEar = new THREE.Mesh(earGeo, darkSlate);
  rightEar.rotation.z = Math.PI / 2;
  rightEar.position.set(0.52, 0, 0);
  head.add(rightEar);

  // Visor screen
  const visor = new THREE.Mesh(
    new THREE.BoxGeometry(0.78, 0.42, 0.08),
    new THREE.MeshStandardMaterial({ color: 0x050b18, roughness: 0.1, metalness: 0.35 })
  );
  visor.position.set(0, 0.02, 0.38);
  head.add(visor);

  // Expressive glowing blue eyes
  const eyeGeo = new THREE.SphereGeometry(0.085, 16, 16);
  const leftEye = new THREE.Mesh(eyeGeo, cyanGlow);
  leftEye.scale.set(1.1, 1.25, 0.6);
  leftEye.position.set(-0.18, 0.06, 0.42);
  head.add(leftEye);

  const rightEye = new THREE.Mesh(eyeGeo, cyanGlow);
  rightEye.scale.set(1.1, 1.25, 0.6);
  rightEye.position.set(0.18, 0.06, 0.42);
  head.add(rightEye);

  // Antenna + beacon
  const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 0.32, 12), darkSlate);
  stalk.position.set(0, 0.48, 0);
  head.add(stalk);

  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.08, 16, 16), solarGold);
  beacon.position.set(0, 0.66, 0);
  head.add(beacon);

  group.add(head);

  // 6. Left arm (relaxed)
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.72, 1.46, 0);
  const leftUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.1, 0.6, 16), whiteCeramic);
  leftUpper.position.y = -0.25;
  leftUpper.rotation.z = 0.2;
  leftArm.add(leftUpper);
  const leftHand = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 14), darkSlate);
  leftHand.position.set(-0.06, -0.55, 0);
  leftArm.add(leftHand);
  group.add(leftArm);

  // 7. Right arm (friendly raised Thumbs-Up gesture)
  const rightArm = new THREE.Group();
  rightArm.position.set(0.72, 1.44, 0.05);

  const shoulderJoint = new THREE.Mesh(new THREE.SphereGeometry(0.13, 16, 16), darkSlate);
  rightArm.add(shoulderJoint);

  const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.1, 0.45, 16), whiteCeramic);
  upperArm.position.set(0.18, -0.06, 0.14);
  upperArm.rotation.z = 0.95;
  upperArm.rotation.y = -0.3;
  rightArm.add(upperArm);

  const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.095, 0.44, 16), whiteCeramic);
  forearm.position.set(0.42, 0.16, 0.28);
  forearm.rotation.z = -0.25;
  rightArm.add(forearm);

  const fist = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.18), darkSlate);
  fist.position.set(0.48, 0.42, 0.32);
  rightArm.add(fist);

  const thumb = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.24, 14), whiteCeramic);
  thumb.position.set(0.48, 0.6, 0.34);
  rightArm.add(thumb);

  group.add(rightArm);

  return { group, head, rightArm };
}

export function mountSolarHeroScene(
  container: HTMLElement,
  options: {
    reducedMotion: boolean;
    onWebGLUnavailable?: () => void;
  }
): SolarSceneController {
  const isSoftwareGl = detectSoftwareWebGL();
  let renderer: THREE.WebGLRenderer;

  try {
    renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
      alpha: false,
    });
  } catch {
    options.onWebGLUnavailable?.();
    return {
      dispose: () => {},
      setMouseNormalized: () => {},
    };
  }

  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = !isSoftwareGl;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const rect = container.getBoundingClientRect();
  const initW = Math.max(320, rect.width || window.innerWidth);
  const initH = Math.max(420, rect.height || 640);
  renderer.setSize(initW, initH);

  container.innerHTML = '';
  container.appendChild(renderer.domElement);
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x060b18);
  scene.fog = new THREE.FogExp2(0x060b18, 0.022);

  const camera = new THREE.PerspectiveCamera(42, initW / initH, 0.1, 120);
  camera.position.set(0, 0.9, 13.8);
  camera.lookAt(0, 0.4, -1.5);

  // Studio PBR environment reflections
  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  const roomEnv = new RoomEnvironment();
  const envRT = pmremGenerator.fromScene(roomEnv, 0.04);
  scene.environment = envRT.texture;
  roomEnv.dispose();
  pmremGenerator.dispose();

  // Warm/Cool Lighting Rig
  const hemiLight = new THREE.HemisphereLight(0x38bdf8, 0x091124, 0.85);
  scene.add(hemiLight);

  const sunKeyLight = new THREE.DirectionalLight(0xffcf70, 2.4);
  sunKeyLight.position.set(0, 5.5, 4.5);
  sunKeyLight.castShadow = !isSoftwareGl;
  if (!isSoftwareGl) {
    sunKeyLight.shadow.mapSize.set(1024, 1024);
    sunKeyLight.shadow.camera.left = -9;
    sunKeyLight.shadow.camera.right = 9;
    sunKeyLight.shadow.camera.top = 7;
    sunKeyLight.shadow.camera.bottom = -5;
    sunKeyLight.shadow.bias = -0.0005;
  }
  scene.add(sunKeyLight);

  const sunPointGlow = new THREE.PointLight(0xff9f1c, 3.2, 32, 1.4);
  sunPointGlow.position.set(0, 1.7, -3.2);
  scene.add(sunPointGlow);

  // Textures
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const glowTex = createRadialGlowTexture('rgba(255, 244, 195, 0.95)', 'rgba(245, 158, 11, 0.35)');
  const sparkTex = createRadialGlowTexture('rgba(255, 236, 179, 1)', 'rgba(56, 189, 248, 0.3)');
  const rayTex = createLightRayTexture();
  const shadowTex = createContactShadowTexture();
  const solarPanelTex = createSolarPanelTexture(maxAniso);

  // 1. MASSIVE GLOWING 3D SUN (Procedural Shader Surface + Corona + Rings + Flares)
  const sunGroup = new THREE.Group();
  sunGroup.position.set(0, 1.75, -5.8);

  const sunShaderMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewPos;
      void main() {
        vUv = uv;
        vNormal = normalize(normalMatrix * normal);
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mvPos.xyz;
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewPos;

      float hash(vec3 p) {
        p = fract(p * 0.3183099 + 0.1);
        p *= 17.0;
        return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
      }

      float noise(vec3 x) {
        vec3 i = floor(x);
        vec3 f = fract(x);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(mix(hash(i + vec3(0,0,0)), hash(i + vec3(1,0,0)), f.x),
              mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
          mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
              mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z
        );
      }

      float fbm(vec3 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 4; i++) {
          v += a * noise(p);
          p = p * 2.05 + vec3(0.4, -0.3, 0.25);
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 viewDir = normalize(vViewPos);
        float ndotv = clamp(dot(normalize(vNormal), viewDir), 0.0, 1.0);

        vec3 sampleCoord = vNormal * 3.4 + vec3(uTime * 0.16, uTime * 0.11, -uTime * 0.12);
        float plasma = fbm(sampleCoord);
        float gran = fbm(sampleCoord * 2.4 - vec3(uTime * 0.2));
        float heat = clamp(plasma * 0.72 + gran * 0.38, 0.0, 1.0);

        vec3 deepOrange = vec3(0.92, 0.32, 0.04);
        vec3 solarGold = vec3(1.0, 0.74, 0.12);
        vec3 whiteHot = vec3(1.0, 0.96, 0.80);

        vec3 surface = mix(deepOrange, solarGold, smoothstep(0.22, 0.68, heat));
        surface = mix(surface, whiteHot, smoothstep(0.68, 0.95, heat));

        // Limb flare brightening
        float limb = pow(1.0 - ndotv, 2.2);
        surface += vec3(1.0, 0.55, 0.12) * limb * 0.65;

        gl_FragColor = vec4(surface * 1.18, 1.0);
      }
    `,
  });

  const sunCore = new THREE.Mesh(new THREE.SphereGeometry(2.7, 48, 48), sunShaderMat);
  sunGroup.add(sunCore);

  // Fresnel Atmospheric Corona Sphere
  const coronaMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
    },
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vViewPos;
      void main() {
        vNormal = normalize(normalMatrix * normal);
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mvPos.xyz;
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying vec3 vNormal;
      varying vec3 vViewPos;
      void main() {
        vec3 viewDir = normalize(vViewPos);
        float rim = 1.0 - clamp(dot(normalize(vNormal), viewDir), 0.0, 1.0);
        float glow = pow(rim, 2.6) * (0.85 + 0.15 * sin(uTime * 1.5));
        vec3 col = mix(vec3(1.0, 0.52, 0.08), vec3(1.0, 0.88, 0.45), rim);
        gl_FragColor = vec4(col, glow * 0.78);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.BackSide,
  });
  const coronaMesh = new THREE.Mesh(new THREE.SphereGeometry(3.55, 36, 36), coronaMat);
  sunGroup.add(coronaMesh);

  // Volumetric Outer Halo Sprite
  const haloSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xffb703,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  haloSprite.scale.set(11.5, 11.5, 1);
  sunGroup.add(haloSprite);

  // Volumetric Golden Light Rays
  const rayGroup = new THREE.Group();
  const rayMat = new THREE.MeshBasicMaterial({
    map: rayTex,
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  for (let i = 0; i < 6; i++) {
    const ray = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 10.5), rayMat);
    const angle = (i / 6) * Math.PI * 2;
    ray.position.set(Math.cos(angle) * 4.0, Math.sin(angle) * 4.0, -0.4);
    ray.rotation.z = angle + Math.PI / 2;
    rayGroup.add(ray);
  }
  sunGroup.add(rayGroup);

  // Orbital Rings around the Sun
  const ring1 = new THREE.Mesh(
    new THREE.TorusGeometry(4.15, 0.025, 12, 96),
    new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.2,
      roughness: 0.3,
      transparent: true,
      opacity: 0.65,
    })
  );
  ring1.rotation.set(1.22, 0.35, 0.2);
  sunGroup.add(ring1);

  const ring2 = new THREE.Mesh(
    new THREE.TorusGeometry(4.85, 0.02, 12, 96),
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 1.0,
      roughness: 0.3,
      transparent: true,
      opacity: 0.45,
    })
  );
  ring2.rotation.set(-0.95, -0.4, 0.35);
  sunGroup.add(ring2);

  // Solar Flare Arcs
  const flareGroup = new THREE.Group();
  const flareMat = new THREE.MeshBasicMaterial({
    color: 0xfdba74,
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
  });
  for (let i = 0; i < 3; i++) {
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(-1.3, 2.2, 0.2),
      new THREE.Vector3(0, 3.35, 0.55),
      new THREE.Vector3(1.3, 2.2, 0.2)
    );
    const arc = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.045, 8, false), flareMat);
    arc.rotation.z = (i * Math.PI * 2) / 3 + 0.4;
    flareGroup.add(arc);
  }
  sunGroup.add(flareGroup);

  scene.add(sunGroup);

  // 2. FLOATING PARTICLES & ENERGY SPARKS
  const particleCount = 160;
  const particlePositions = new Float32Array(particleCount * 3);
  const particleSpeeds = new Float32Array(particleCount);
  for (let i = 0; i < particleCount; i++) {
    particlePositions[i * 3] = (Math.random() - 0.5) * 20;
    particlePositions[i * 3 + 1] = (Math.random() - 0.5) * 10;
    particlePositions[i * 3 + 2] = (Math.random() - 0.5) * 8 - 1.5;
    particleSpeeds[i] = 0.2 + Math.random() * 0.45;
  }
  const particleGeo = new THREE.BufferGeometry();
  particleGeo.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));
  const particleMat = new THREE.PointsMaterial({
    map: sparkTex,
    size: 0.22,
    transparent: true,
    opacity: 0.78,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const particles = new THREE.Points(particleGeo, particleMat);
  scene.add(particles);

  // 3. COMPOSITE 3D SOLAR HOUSE (Left Flank)
  const solarHouse = buildCompositeSolarHouse(solarPanelTex, shadowTex);
  solarHouse.position.set(-5.15, -2.35, -0.6);
  solarHouse.rotation.y = 0.42;
  solarHouse.scale.setScalar(0.95);
  scene.add(solarHouse);

  // 4. COMPOSITE 3D FRIENDLY ROBOT MASCOT (Right Flank)
  const robotRig = buildCompositeRobotMascot(shadowTex);
  robotRig.group.position.set(5.1, -2.25, -0.2);
  robotRig.group.rotation.y = -0.42;
  robotRig.group.scale.setScalar(1.05);
  scene.add(robotRig.group);

  // 5. ANIMATED CLOUDS ALONG SUNSET HORIZON
  const cloudsGroup = new THREE.Group();
  const cloudMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    emissive: 0x7c2d12,
    emissiveIntensity: 0.25,
    roughness: 0.95,
    transparent: true,
    opacity: 0.42,
  });
  const cloudConfigs = [
    { x: -7.5, y: 2.9, z: -7.5, s: 1.1 },
    { x: 6.8, y: 2.6, z: -8.0, s: 1.25 },
    { x: -3.2, y: -1.4, z: -8.5, s: 1.35 },
    { x: 4.5, y: -1.2, z: -9.0, s: 1.2 },
  ];
  const cloudMeshes: { mesh: THREE.Group; baseX: number; speed: number }[] = [];
  for (const cfg of cloudConfigs) {
    const cg = new THREE.Group();
    const p1 = new THREE.Mesh(new THREE.SphereGeometry(0.65, 16, 12), cloudMat);
    const p2 = new THREE.Mesh(new THREE.SphereGeometry(0.5, 16, 12), cloudMat);
    p2.position.set(0.55, -0.08, 0.1);
    const p3 = new THREE.Mesh(new THREE.SphereGeometry(0.45, 16, 12), cloudMat);
    p3.position.set(-0.5, -0.1, 0.05);
    cg.add(p1, p2, p3);
    cg.position.set(cfg.x, cfg.y, cfg.z);
    cg.scale.set(cfg.s * 1.6, cfg.s * 0.55, cfg.s * 0.7);
    cloudsGroup.add(cg);
    cloudMeshes.push({ mesh: cg, baseX: cfg.x, speed: 0.15 + Math.random() * 0.1 });
  }
  scene.add(cloudsGroup);

  // Responsive layout adjustment for mobile/tablet/desktop aspect ratios
  const applyResponsiveFraming = (w: number, h: number) => {
    const aspect = w / Math.max(1, h);
    camera.aspect = aspect;
    camera.updateProjectionMatrix();

    if (aspect < 1.0) {
      // Narrow mobile viewport: position house & robot cleanly below CTA buttons
      solarHouse.position.set(-2.35, -3.75, -1.5);
      solarHouse.scale.setScalar(0.58);
      robotRig.group.position.set(2.35, -3.65, -1.1);
      robotRig.group.scale.setScalar(0.62);
      sunGroup.position.set(0, 2.35, -6.5);
      camera.position.z = 15.6;
    } else if (aspect < 1.4) {
      solarHouse.position.set(-5.2, -2.35, -1.0);
      solarHouse.scale.setScalar(0.8);
      robotRig.group.position.set(5.2, -2.25, -0.6);
      robotRig.group.scale.setScalar(0.86);
      sunGroup.position.set(0, 1.9, -5.8);
      camera.position.z = 14.6;
    } else {
      solarHouse.position.set(-7.15, -2.25, -0.6);
      solarHouse.scale.setScalar(0.95);
      robotRig.group.position.set(7.1, -2.15, -0.2);
      robotRig.group.scale.setScalar(1.02);
      sunGroup.position.set(0, 1.8, -5.8);
      camera.position.z = 14.2;
    }
  };
  applyResponsiveFraming(initW, initH);

  // Mouse Parallax state
  let targetMouseX = 0;
  let targetMouseY = 0;
  let currentCamOffsetX = 0;
  let currentCamOffsetY = 0;

  let frameId = 0;
  let disposed = false;
  const startTimeMs = performance.now();
  let lastTimeMs = startTimeMs;

  const updateScene = (dt: number, elapsed: number) => {
    sunShaderMat.uniforms.uTime.value = elapsed;
    coronaMat.uniforms.uTime.value = elapsed;

    sunCore.rotation.y = elapsed * 0.06;
    ring1.rotation.z = elapsed * 0.14;
    ring2.rotation.z = -elapsed * 0.11;
    flareGroup.rotation.z = elapsed * 0.08;
    rayGroup.rotation.z = elapsed * 0.03;

    // Gentle particle drift upward
    const posAttr = particleGeo.getAttribute('position') as THREE.BufferAttribute;
    const arr = posAttr.array as Float32Array;
    for (let i = 0; i < particleCount; i++) {
      arr[i * 3 + 1] += particleSpeeds[i] * dt;
      if (arr[i * 3 + 1] > 5.5) {
        arr[i * 3 + 1] = -4.5;
      }
    }
    posAttr.needsUpdate = true;

    // Gentle robot idle hover + nod + thumbs-up wave
    const robotBaseY = camera.aspect < 1 ? -3.65 : camera.aspect < 1.4 ? -2.25 : -2.15;
    robotRig.group.position.y = robotBaseY + Math.sin(elapsed * 1.8) * 0.07;
    robotRig.head.rotation.z = Math.sin(elapsed * 1.2) * 0.04;
    robotRig.head.rotation.x = Math.sin(elapsed * 0.9) * 0.05;
    robotRig.rightArm.rotation.z = Math.sin(elapsed * 2.2) * 0.06;

    // Drifting clouds
    for (const item of cloudMeshes) {
      item.mesh.position.x = item.baseX + Math.sin(elapsed * item.speed) * 1.1;
    }

    // Damped mouse parallax
    currentCamOffsetX = THREE.MathUtils.damp(currentCamOffsetX, targetMouseX * 0.65, 4.5, dt);
    currentCamOffsetY = THREE.MathUtils.damp(currentCamOffsetY, targetMouseY * 0.35, 4.5, dt);
    camera.position.x = currentCamOffsetX;
    camera.position.y = 0.9 + currentCamOffsetY;
    camera.lookAt(0, 0.4, -1.5);
  };

  function afterDraw(cb: () => void) {
    const gl = renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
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

  function tick() {
    if (disposed) return;
    const now = performance.now();
    const dt = Math.min(0.1, (now - lastTimeMs) / 1000);
    const elapsed = (now - startTimeMs) / 1000;
    lastTimeMs = now;

    updateScene(dt, elapsed);
    renderer.render(scene, camera);

    if (options.reducedMotion) return;
    if (isSoftwareGl) {
      afterDraw(tick);
    } else {
      frameId = requestAnimationFrame(tick);
    }
  }

  const handleResize = () => {
    if (disposed) return;
    const r = container.getBoundingClientRect();
    const w = Math.max(320, r.width);
    const h = Math.max(420, r.height);
    renderer.setSize(w, h);
    applyResponsiveFraming(w, h);
    if (options.reducedMotion) {
      renderer.render(scene, camera);
    }
  };

  const handleContextLost = (e: Event) => {
    e.preventDefault();
    cancelAnimationFrame(frameId);
    clearTimeout(frameId);
  };

  const handleContextRestored = () => {
    if (!disposed) {
      tick();
    }
  };

  window.addEventListener('resize', handleResize);
  renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
  renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

  tick();

  return {
    setMouseNormalized: (nx: number, ny: number) => {
      targetMouseX = Math.max(-1, Math.min(1, nx));
      targetMouseY = Math.max(-1, Math.min(1, ny));
    },
    dispose: () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);

      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.Points) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material.dispose();
          }
        }
      });

      glowTex.dispose();
      sparkTex.dispose();
      rayTex.dispose();
      shadowTex.dispose();
      solarPanelTex.dispose();
      envRT.dispose();
      renderer.dispose();
    },
  };
}
