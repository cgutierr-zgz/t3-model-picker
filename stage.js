import * as T from "three";
import { Reflector } from "three/addons/objects/Reflector.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { mesh, oval, group } from "./model.js";

const noise = `
float hash(vec2 p){return fract(sin(dot(mod(p,1000.),vec2(41.73,289.13)))*43758.54);}
float noise(vec2 p){
 vec2 a=floor(p),b=fract(p);b=b*b*(3.-2.*b);
 return mix(mix(hash(a),hash(a+vec2(1,0)),b.x),mix(hash(a+vec2(0,1)),hash(a+1.),b.x),b.y);
}`;
export function stage(scene) {
  const power = { value: 0 },
    time = { value: 0 },
    tint = { value: new T.Color() };
  const floor = new Reflector(new T.PlaneGeometry(3, 18), {
    textureWidth: 800,
    textureHeight: 448,
    multisample: 0,
    shader: {
      ...Reflector.ReflectorShader,
      vertexShader: `uniform mat4 textureMatrix;varying vec4 vUv;varying vec2 p;
 void main(){p=position.xy;vUv=textureMatrix*vec4(position,1.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `uniform sampler2D tDiffuse; uniform float power;uniform vec3 tint; varying vec4 vUv; varying vec2 p;
 ${noise}
 void main(){
 vec2 uv=vUv.xy/vUv.w;
 float strip=noise(p*vec2(5.,31.));
 float grain=hash(gl_FragCoord.xy);
 float n=strip*.65+grain*.045+noise(p*vec2(9.,19.))*.305;
 uv+=vec2(.011,.026)*(n-.5);
 vec3 mirror=texture2D(tDiffuse,uv).rgb*.5+
 .25*(texture2D(tDiffuse,uv+vec2(.003,.009)).rgb+texture2D(tDiffuse,uv-vec2(.003,.009)).rgb);
 float x=abs(p.x+.045*(n-.5));
 float edge=exp(-55.*abs(1.49-x));
 float streak=exp(-11.*abs(x-.22))+.17*exp(-5.*abs(x-.86));
 float seam=smoothstep(.0,.015,fract(p.y*1.7));
 vec3 shine=(vec3(.86,.87,1.)+.12*tint)*(streak*(.048+pow(n,5.)*6.)+.006*n);
 vec3 c=mirror*(.17+.55*n)+edge*6.8+vec3(.004,.004,.007)+power*shine*seam;
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`,
    },
  });
  Object.assign(floor.material.uniforms, { power, tint });
  floor.rotation.x = -Math.PI / 2;
  floor.position.z = -7;
  scene.add(floor);
  // A cross section of the light shaft behind the lead, with drifting dust.
  const haze = mesh(
    scene,
    new T.PlaneGeometry(7, 5),
    new T.ShaderMaterial({
      uniforms: { power, time, tint },
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 p;uniform float power,time;uniform vec3 tint;
 ${noise}
 void main(){
 float h=clamp((p.y+2.5)/2.66,0.,1.);
 float ray=p.x/max(.24,1.77-1.425*h);
 float fog=noise(p*3.+vec2(.09,-.13)*time)+.45*noise(p*10.+time*.13);
 float falloff=exp(-ray*ray*1.9);
 float dust=pow(hash(floor(p*210.+vec2(0.,time))),110.);
 float light=falloff*(.08+pow(h,3.)*1.09)*(.68+.18*fog+.25*noise(vec2(ray*15.+.3*time,1.))+.16*dust);
 vec3 col=mix(vec3(.81,.85,1.),tint,.09);
 gl_FragColor=vec4(col,light*(.12+.88*power)+.035*exp(-p.x*p.x*.6));
 }`,
    }),
    0,
    2.5,
    -1.42,
  );
  haze.renderOrder = 1;
  const dark = new T.MeshStandardMaterial({
    color: 0x010103,
    roughness: 1,
    flatShading: true,
  });
  dark.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      "outgoingLight*=.38;\n#include <opaque_fragment>",
    );
  };
  const crowd = new T.Group();
  const white = new T.MeshBasicMaterial({ color: 0xfffaff });
  const flashes = [];
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const ctx = c.getContext("2d");
  ctx.translate(128, 128);
  const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, 128);
  for (const [stop, color] of [
    [0, "white"],
    [0.075, "#ffffff"],
    [0.17, "#e1ddffab"],
    [0.46, "#b3baff31"],
    [1, "#8587ff00"],
  ])
    grad.addColorStop(stop, color);
  ctx.fillStyle = grad;
  ctx.fillRect(-128, -128, 256, 256);
  for (let i = 0; i < 8; i++) {
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = i % 2 ? "#ffffffdf" : "#fff9";
    ctx.beginPath();
    ctx.moveTo(-5, 0);
    ctx.lineTo(0, i % 2 ? 116 : 65);
    ctx.lineTo(5, 0);
    ctx.fill();
  }
  const glow = new T.CanvasTexture(c);
  let seed = 18;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (const s of [-1, 1]) {
    mesh(scene, new T.BoxGeometry(0.052, 0.023, 18), white, 1.49 * s, 0, -7);
    for (let i = 0; i < 51; i++) {
      const row = i % 3,
        x = s * (1.97 + row * 0.53),
        z = 1 - Math.floor(i / 3) * 0.84,
        y = 0.22 + random() * 0.2 + 0.18 * row;
      const person = group(crowd, x, y, z);
      person.rotation.y = -s * (1.12 + random() * 0.45);
      oval(person, dark, 0, 0.19, 0, 0.234, 0.37, 0.127).rotation.x = 0.17;
      oval(person, dark, 0, 0.61, 0.071, 0.112, 0.156, 0.121).rotation.x = 0.14;
      oval(person, dark, 0, 0.48, 0.055, 0.076, 0.12, 0.07);
      oval(person, dark, 0, 0.63, 0.18, 0.033, 0.05, 0.036);
      const photo = i % 2 === 0;
      for (const k of [-1, 1]) {
        oval(person, dark, k * 0.105, -0.069, 0.18, 0.1, 0.102, 0.268);
        oval(
          person,
          dark,
          k * 0.105,
          -0.32,
          0.37,
          0.063,
          0.25,
          0.072,
        ).rotation.x = -0.19;
        oval(
          person,
          dark,
          k * 0.191,
          0.242,
          0.11,
          0.064,
          0.175,
          0.064,
        ).rotation.x = -0.58;
        oval(
          person,
          dark,
          k * 0.159,
          photo ? 0.33 : 0.095,
          0.268,
          0.056,
          0.197,
          0.053,
        ).rotation.x = photo ? 0.5 : 1.75;
      }
      if (photo) {
        mesh(
          person,
          new T.BoxGeometry(0.246, 0.149, 0.143),
          dark,
          0,
          0.56,
          0.27,
        );
        const f = new T.Sprite(
          new T.SpriteMaterial({
            map: glow,
            transparent: true,
            depthWrite: false,
            blending: T.AdditiveBlending,
          }),
        );
        f.position.set(x - 0.49 * s, y + 0.67, z + 0.22);
        scene.add(f);
        flashes.push(f);
      }
    }
  }
  crowd.updateMatrixWorld();
  const pieces = [];
  crowd.traverse((o) => {
    if (o.isMesh)
      pieces.push(
        (o.geometry.index
          ? o.geometry.toNonIndexed()
          : o.geometry.clone()
        ).applyMatrix4(o.matrixWorld),
      );
  });
  mesh(scene, mergeGeometries(pieces), dark);
  // Very fine film grain. Keep the HUD and text outside the pass.
  const film = mesh(
    scene,
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: { time },
      depthTest: false,
      depthWrite: false,
      transparent: true,
      vertexShader: "void main(){gl_Position=vec4(position.xy,0.,1.);}",
      fragmentShader: `uniform float time;
  void main(){
   vec3 p=fract(vec3(gl_FragCoord.xy, floor(time*12.))*.1031);
   p+=dot(p,p.yzx+33.33);
   float n=fract((p.x+p.y)*p.z);
   gl_FragColor=vec4(vec3(step(.5,n)),.015*abs(2.*n-1.));
  }`,
    }),
  );
  film.frustumCulled = false;
  film.renderOrder = 10;
  return { power, time, tint, flashes, dark };
}
