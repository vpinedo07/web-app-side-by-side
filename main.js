// main.js
import * as THREE from "https://unpkg.com/three@0.164.0/build/three.module.js";
import { VRButton } from "https://unpkg.com/three@0.164.0/examples/jsm/webxr/VRButton.js";

let scene, camera, renderer;
let planeLeft, planeRight, planeMono;
let texLeft, texRight;
let texturesLoaded = 0;

const params = {
  scale: 1.0,
  distance: 2.0,
  yOffset: 0.0
};

init();
loadTextures();

function init() {
  // Escena
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x000000);

  // Cámara
  const fov = 60;
  const aspect = window.innerWidth / window.innerHeight;
  camera = new THREE.PerspectiveCamera(fov, aspect, 0.1, 100);
  camera.position.set(0, 0, 0);

  // Renderer
  renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(window.devicePixelRatio);
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.xr.enabled = true;

  document.body.appendChild(renderer.domElement);
  document.body.appendChild(VRButton.createButton(renderer));

  // Responsivo
  window.addEventListener("resize", onWindowResize);

  // Controles UI
  setupUI();

  // Usar setAnimationLoop (recomendado con WebXR)
  renderer.setAnimationLoop(render);
}

function loadTextures() {
  const loader = new THREE.TextureLoader();

  loader.load("left-eye.jpg", (texture) => {
    texLeft = texture;
    // Para manejar correctamente colores sRGB en versiones recientes
    if ("colorSpace" in texLeft) {
      texLeft.colorSpace = THREE.SRGBColorSpace;
    } else {
      texLeft.encoding = THREE.sRGBEncoding;
    }
    onTextureLoaded();
  });

  loader.load("right-eye.jpg", (texture) => {
    texRight = texture;
    if ("colorSpace" in texRight) {
      texRight.colorSpace = THREE.SRGBColorSpace;
    } else {
      texRight.encoding = THREE.sRGBEncoding;
    }
    onTextureLoaded();
  });
}

function onTextureLoaded() {
  texturesLoaded++;
  if (texturesLoaded < 2) return;

  // Usamos el tamaño real de la imagen para respetar el aspect ratio
  const img = texLeft.image;
  const aspect = img.width / img.height;

  const baseHeight = 1.5;          // Tamaño base del plano (en unidades 3D)
  const baseWidth = baseHeight * aspect;

  const geometry = new THREE.PlaneGeometry(baseWidth, baseHeight);

  const materialLeft = new THREE.MeshBasicMaterial({
    map: texLeft,
    side: THREE.DoubleSide
  });

  const materialRight = new THREE.MeshBasicMaterial({
    map: texRight,
    side: THREE.DoubleSide
  });

  // Planos para cada ojo (sólo visibles en VR gracias a las capas)
  planeLeft = new THREE.Mesh(geometry, materialLeft);
  planeRight = new THREE.Mesh(geometry, materialRight);

  // Layers WebXR:
  //   layer 1 -> ojo izquierdo
  //   layer 2 -> ojo derecho
  //   layer 0 -> ambos ojos (vista normal) :contentReference[oaicite:5]{index=5}
  planeLeft.layers.set(1);
  planeRight.layers.set(2);

  // Plano mono para vista normal: sólo ojo izquierdo, en layer 0
  const materialMono = new THREE.MeshBasicMaterial({
    map: texLeft,
    side: THREE.DoubleSide
  });
  planeMono = new THREE.Mesh(geometry, materialMono);
  planeMono.layers.set(0);

  scene.add(planeLeft);
  scene.add(planeRight);
  scene.add(planeMono);

  updateTransforms();
}

function updateTransforms() {
  const objs = [planeLeft, planeRight, planeMono];
  for (const obj of objs) {
    if (!obj) continue;
    obj.position.set(0, params.yOffset, -params.distance);
    obj.scale.set(params.scale, params.scale, 1);
  }
}

function onWindowResize() {
  const width = window.innerWidth;
  const height = window.innerHeight;

  camera.aspect = width / height;
  camera.updateProjectionMatrix();

  renderer.setSize(width, height);
}

function render() {
  const inVR = renderer.xr.isPresenting;

  // En modo normal: sólo mostramos el plano mono
  if (planeMono) planeMono.visible = !inVR;

  // En VR: sólo mostramos los planos estéreo (uno por ojo)
  if (planeLeft && planeRight) {
    planeLeft.visible = inVR;
    planeRight.visible = inVR;
  }

  renderer.render(scene, camera);
}

function setupUI() {
  const scaleInput = document.getElementById("scale");
  const scaleValue = document.getElementById("scaleValue");
  const distInput = document.getElementById("distance");
  const distValue = document.getElementById("distanceValue");
  const offsetInput = document.getElementById("yOffset");
  const offsetValue = document.getElementById("yOffsetValue");

  if (scaleInput) {
    scaleInput.addEventListener("input", (e) => {
      params.scale = parseFloat(e.target.value);
      if (scaleValue) scaleValue.textContent = params.scale.toFixed(2);
      updateTransforms();
    });
  }

  if (distInput) {
    distInput.addEventListener("input", (e) => {
      params.distance = parseFloat(e.target.value);
      if (distValue) distValue.textContent = params.distance.toFixed(2);
      updateTransforms();
    });
  }

  if (offsetInput) {
    offsetInput.addEventListener("input", (e) => {
      params.yOffset = parseFloat(e.target.value);
      if (offsetValue) offsetValue.textContent = params.yOffset.toFixed(2);
      updateTransforms();
    });
  }
}
