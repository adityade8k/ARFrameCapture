import * as THREE from 'three'
import { ARButton } from 'three/addons/webxr/ARButton.js'
import { XRHandModelFactory } from 'three/addons/webxr/XRHandModelFactory.js'

// ───────────────────────────────────────────────────────────
// Renderer
// ───────────────────────────────────────────────────────────
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
renderer.setSize(window.innerWidth, window.innerHeight)
// Important for AR: transparent clear so the real world shows through
renderer.setClearColor(0x000000, 0)
renderer.outputColorSpace = THREE.SRGBColorSpace
renderer.toneMapping = THREE.ACESFilmicToneMapping
renderer.toneMappingExposure = 0.9
renderer.xr.enabled = true

document.getElementById('canvas3D').appendChild(renderer.domElement)

// ───────────────────────────────────────────────────────────
// Scene & Camera
// ───────────────────────────────────────────────────────────
const scene = new THREE.Scene()
const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.01, 100)

const hemi = new THREE.HemisphereLight(0xffffff, 0x222233, 0.6)
scene.add(hemi)
const dir = new THREE.DirectionalLight(0xffffff, 0.6)
dir.position.set(1, 2, 1)
scene.add(dir)

// A faint reticle to show we’re “alive” (optional)
const reticleGeo = new THREE.RingGeometry(0.03, 0.035, 32)
reticleGeo.rotateX(-Math.PI / 2)
const reticleMat = new THREE.MeshBasicMaterial({ color: 0x66ccff, transparent: true, opacity: 0.35 })
const reticle = new THREE.Mesh(reticleGeo, reticleMat)
reticle.position.set(0, 0, -0.3)
camera.add(reticle)
scene.add(camera)

// ───────────────────────────────────────────────────────────
// WebXR AR Button + Session Features
// ───────────────────────────────────────────────────────────
const sessionInit = {
  requiredFeatures: ['hand-tracking'],          // 👈 WebXR Hands API
  optionalFeatures: ['dom-overlay', 'local-floor'],
  domOverlay: { root: document.body }           // keep our #ui visible in AR
}

const arButton = ARButton.createButton(renderer, { requiredFeatures: sessionInit.requiredFeatures, optionalFeatures: sessionInit.optionalFeatures, domOverlay: sessionInit.domOverlay })
document.body.appendChild(arButton)

// ───────────────────────────────────────────────────────────
// Hands: Meta-style skinned meshes via XRHandModelFactory
// ───────────────────────────────────────────────────────────
const handFactory = new XRHandModelFactory()

// Left hand
const hand0 = renderer.xr.getHand(0)
const handModel0 = handFactory.createHandModel(hand0, 'mesh') // 'mesh' = Meta-style skinned hand
hand0.add(handModel0)
scene.add(hand0)

// Right hand
const hand1 = renderer.xr.getHand(1)
const handModel1 = handFactory.createHandModel(hand1, 'mesh')
hand1.add(handModel1)
scene.add(hand1)

// Optional: slightly emissive material tweak (subtle glow)
const tintHandMaterial = (root, tint = 0x42a5f5, emissive = 0x0a1930) => {
  root.traverse(obj => {
    if (obj.isMesh && obj.material && 'color' in obj.material) {
      obj.material.color.set(tint)
      if ('emissive' in obj.material) obj.material.emissive.set(emissive)
      obj.material.emissiveIntensity = 0.25
      obj.material.needsUpdate = true
    }
  })
}
handModel0.addEventListener('connected', () => tintHandMaterial(handModel0))
handModel1.addEventListener('connected', () => tintHandMaterial(handModel1))

// ───────────────────────────────────────────────────────────
// Frame Loop
// ───────────────────────────────────────────────────────────
renderer.setAnimationLoop((t) => {
  // Tiny idle animation for the reticle so users see “something”
  reticle.material.opacity = 0.25 + 0.10 * Math.sin(t * 0.003)

  renderer.render(scene, camera)
})

// ───────────────────────────────────────────────────────────
// Resize
// ───────────────────────────────────────────────────────────
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight
  camera.updateProjectionMatrix()
  renderer.setSize(window.innerWidth, window.innerHeight)
})

// ───────────────────────────────────────────────────────────
// Helpful: Warn if WebXR not available
// ───────────────────────────────────────────────────────────
if (!navigator.xr) {
  const warn = document.createElement('div')
  warn.style.position = 'fixed'
  warn.style.top = '16px'
  warn.style.left = '16px'
  warn.style.padding = '10px 14px'
  warn.style.background = 'crimson'
  warn.style.color = 'white'
  warn.style.borderRadius = '10px'
  warn.textContent = 'WebXR not available on this device/browser. Try Chrome on Android with HTTPS.'
  document.body.appendChild(warn)
}
