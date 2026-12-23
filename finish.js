// Analytic reflections of two strip lights and a softbox, in view space.
// Keep each polygon's faceted normal while varying the sheen by material.
export function finish(material, kind) {
  const settings = {
    satin: [0.29, 0.195, 0.068],
    iridescent: [0.41, 0.22, 0.07],
    patent: [0.51, 0.22, 0.0],
    skin: [0.034, 0.095, 0.028],
    metal: [0.77, 0.36, 0],
    hair: [0.089, 0.12, 0.02],
  };
  const [shine, rim, grain] = settings[kind];
  material.customProgramCacheKey = () => kind;
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      `
 vec3 V=normalize(vViewPosition);
 vec3 R=reflect(-V,normal);
 float side=pow(max(0.,1.-abs(dot(normal,V))),3.);
 float strips=exp(-85.*pow(abs(abs(R.x)-.82),2.))*smoothstep(-.4,.15,R.z);
 float box=pow(max(dot(R,normalize(vec3(-.6,.7,.5))),0.),14.);
 float sparkle=fract(sin(dot(floor(gl_FragCoord.xy),vec2(23.23,91.87)))*18724.21);
 float exposure=clamp(length(outgoingLight)*2.+.035,0.,1.);
 ${kind === "iridescent" ? "outgoingLight*=.78+.54*cos(5.5*dot(V,normal)+vec3(0.,2.1,4.2));" : ""}
 vec3 reflection=vec3(.86,.91,1.)*strips+vec3(1.,.88,.75)*box;
 outgoingLight=outgoingLight*(.92+${grain.toFixed(3)}*(sparkle-.5))
   +exposure*(${shine.toFixed(3)}*reflection+${rim.toFixed(3)}*side*vec3(1.,.83,.72));
 #include <opaque_fragment>`,
    );
  };
  return material;
}
