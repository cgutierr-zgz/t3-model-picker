import { MathUtils } from "three";
export const beat = 0.43;
export const stride = 0.64;
const ease = MathUtils.smoothstep;
const mix = MathUtils.lerp;
// Keep the last heel strike continuous, then settle into the pose.
export function travel(t) {
  const b = t / beat;
  if (b < 5) return b;
  const u = Math.min(1, (b - 5) / 1.44);
  return 5 + 1.44 * u + 0.12 * u * u - 0.56 * u * u * u;
}
// Heel strikes alternate every beat. During stance subtract forward travel
// from ankle depth so the shoe stays anchored to one spot on the runway.
export function gait(t, walk, id, background = false) {
  const cycle = background ? t / beat : travel(t);
  const angle = cycle * Math.PI;
  const rest = 1 - walk;
  const sway = Math.sin(angle - 0.14);
  const weight = Math.sin(angle - 0.26);
  const hipRoll = 0.093 * weight * walk;
  const hipYaw = -0.145 * Math.cos(angle - 0.17) * walk;
  const idle = Math.sin(2 * t + id);
  const turn = ease(t, 2.18, 2.85);
  const sign = [2, 3, 4].includes(id) ? -1 : 1;
  const hipX =
    0.064 * weight * walk +
    rest * sign * (0.025 + 0.045 * Math.sin((t - 2.65) * 2.24 + id * 0.19));
  const hipY = mix(
    1.058 - 0.014 * Math.cos(2.24 * t + id * 0.19),
    1.062 + 0.035 * sway * sway,
    walk,
  );
  const clock = background ? 0 : Math.max(0, t - 2.59) % 5.6;
  const pivot = ease(clock, 1.62, 2.68) * (1 - ease(clock, 2.68, 4.52));
  function leg(s) {
    const phase = (cycle + (s < 0 ? 1 : 0)) % 2;
    const swing = Math.max(0, phase - 1);
    const lift = Math.sin(swing * Math.PI) ** 2;
    const depth = mix(
      (s * stride) / 2 + (s < 0 ? 0.132 * pivot : 0),
      stride * (0.5 - phase + 2 * ease(swing, 0, 1)),
      walk,
    );
    const hipOffset = s * 0.096 * Math.cos(hipYaw);
    const hipHeight = s * 0.096 * Math.sin(hipRoll);
    const hipDepth = -s * 0.096 * Math.sin(hipYaw);
    const dx = s * (-0.012 + 0.107 * lift * walk) - hipX - hipOffset;
    const transfer = s < 0 ? Math.sin(pivot * Math.PI) : 0;
    const drop =
      hipY + hipHeight - 0.137 - 0.134 * lift * walk - 0.093 * transfer;
    const length = Math.hypot(dx, drop, depth - hipDepth);
    const knee = Math.acos(
      MathUtils.clamp(
        (length ** 2 - 0.51 ** 2 - 0.493 ** 2) / (2 * 0.51 * 0.493),
        -1,
        1,
      ),
    );
    const offset = Math.atan2(
      0.493 * Math.sin(knee),
      0.51 + 0.493 * Math.cos(knee),
    );
    return {
      knee,
      hipOffset,
      hipHeight,
      hipDepth,
      pitch: -Math.atan2(depth - hipDepth, Math.hypot(dx, drop)) - offset,
      roll: Math.atan2(dx, drop),
      toe: lift * walk * (0.55 - 0.33 * swing) + 0.35 * transfer,
    };
  }
  return {
    hipX,
    hipY,
    hipRoll,
    hipYaw,
    pivot,
    leg,
    angle,
    rest,
    sway,
    idle,
    turn,
  };
}
