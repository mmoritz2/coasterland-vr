import * as T from './assets/three.module.min.js'
import { box, finish, group, oval, pipe, rod, weld } from './models.js'

export const wingOffset = 1.46

// The pod and both controller spaces share the same car transform, including on Recoil.
export function wingSeat(rig) {
  const pod = group(rig)
  pod.visible = false
  const shell = finish(0xff632d, 0.35, 0.27)
  const steel = finish(0xb5bcc8),
    pad = finish(0x161924),
    inner = finish(0x343844)
  const leds = new T.MeshBasicMaterial({ color: 0x78fff1 })
  // Cross rails reach in under the passenger bench. No platform or nose in front of the rider.
  for (const z of [-0.17, 0.24]) {
    box(pod, inner, -0.53, -1.02, z, 1.47, 0.14, 0.135)
    box(pod, steel, -0.53, -1.02, z, 1.48, 0.044, 0.142)
    rod(pod, steel, [-0.8, -1.16, z], [0.18, -0.92, z], 0.042)
  }
  box(pod, shell, 0, -0.91, 0, 0.69, 0.16, 0.59)
  oval(pod, pad, 0, -0.84, 0, 0.365, 0.112, 0.34)
  oval(pod, shell, 0, -0.29, 0.35, 0.43, 0.81, 0.16)
  oval(pod, pad, 0, -0.29, 0.259, 0.348, 0.75, 0.114)
  for (const s of [-1, 1]) {
    const x = s * 0.315
    oval(pod, inner, x, -0.67, 0.02, 0.082, 0.24, 0.31)
    oval(pod, pad, x, -0.09, 0.215, 0.083, 0.38, 0.155)
    const arc = [
      [x, -0.62, 0.087],
      [x, -0.55, -0.23],
      [x, -0.505, -0.45],
      [0.7 * x, -0.5, -0.565],
      [0, -0.5, -0.565],
    ]
    pipe(pod, shell, arc, 0.057, 16)
    pipe(
      pod,
      leds,
      arc.map(([a, b, c]) => [a, b + 0.056, c]),
      0.005,
      16,
    )
    const grip = [
      [x, -0.5, -0.33],
      [x, -0.337, -0.377],
      [x * 0.94, -0.318, -0.46],
      [x * 0.73, -0.49, -0.569],
    ]
    pipe(pod, steel, grip, 0.018, 12)
    rod(pod, pad, [x * 0.96, -0.32, -0.445], [x * 0.8, -0.447, -0.548], 0.025, 0.025, 12)
    for (let i = 0; i < 6; i++) {
      const f = i / 6
      const a = new T.Vector3(x * 0.96, -0.32, -0.445).lerp(new T.Vector3(x * 0.8, -0.447, -0.548), f)
      rod(pod, inner, a.toArray(), [a.x - x * 0.004, a.y - 0.004, a.z - 0.003], 0.026, 0.026, 12)
    }
    rod(pod, steel, [x, -0.59, 0.014], [x * 1.24, -0.59, 0.014], 0.069, 0.069, 16)
  }
  oval(pod, pad, 0, -0.508, -0.548, 0.176, 0.084, 0.102)
  for (const x of [-0.05, 0, 0.05]) box(pod, leds, x, -0.429, -0.55, 0.031, 0.009, 0.022)
  // Console mounting arm, mirrored with the whole pod for left wing seating.
  pipe(
    pod,
    inner,
    [
      [-0.74, -1, -0.17],
      [-0.77, -0.93, -0.74],
      [-0.53, -0.62, -1.16],
      [-0.57, -0.4, -1.18],
    ],
    0.047,
  )
  weld(pod)
  return {
    update(ride, side) {
      pod.visible = !!ride && !!side
      if (!pod.visible) return
      pod.scale.x = side
      shell.color.setHex(ride.trim)
    },
  }
}
