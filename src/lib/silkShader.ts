export const silkVertexShader = /* glsl */ `
  varying vec2 vUv;

  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const silkFragmentShader = /* glsl */ `
  precision highp float;

  varying vec2 vUv;

  uniform sampler2D uTex;
  uniform vec2 uSize;
  uniform float uTime;
  uniform float uVelocity;
  uniform float uHover;
  uniform float uIntensity;
  uniform float uOpacity;
  uniform float uRadius;
  uniform float uTexAspect;
  uniform float uExpand;
  uniform float uPulse;


  // Signed distance to a rounded box, used as the alpha mask so the plane
  // reads as a rounded DOM thumbnail without any clip-path on the canvas.
  float sdRoundBox(vec2 p, vec2 b, float r) {
    vec2 q = abs(p) - b + r;
    return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - r;
  }

  // object-fit: cover in UV space
  vec2 coverUv(vec2 uv) {
    vec2 scale = vec2(1.0);
    float planeAspect = uSize.x / max(uSize.y, 1.0);
    if (uTexAspect > planeAspect) {
      scale.x = planeAspect / uTexAspect;
    } else {
      scale.y = uTexAspect / planeAspect;
    }
    return (uv - 0.5) * scale + 0.5;
  }

  void main() {
    vec2 uv = vUv;
    vec2 c = uv - 0.5;
    float r = length(c);

    float speed = clamp(abs(uVelocity), 0.0, 1.0) * uIntensity;

    // Silk amplitude: a whisper at rest, a real bend at speed, plus a stronger
    // ripple while the study expands to fullscreen.
    float amp = 0.0035 + speed * 0.05 + uHover * 0.01 + uPulse * 0.045;

    float w1 = sin(uv.y * 9.0 + uTime * 1.10 + uv.x * 3.0);
    float w2 = sin(uv.x * 7.0 - uTime * 0.85 + uv.y * 2.0);
    float w3 = sin((uv.x + uv.y) * 12.0 + uTime * 1.55);

    vec2 warp = vec2(w1 * 0.60 + w3 * 0.40, w2 * 0.50 + w1 * 0.25) * amp;

    // Hover: a soft lens bulge that follows the tile
    warp += normalize(c + 1e-4) * uHover * 0.014 * smoothstep(0.62, 0.0, r);

    // Expand: a radial ripple travelling outward from the centre
    float ripple = sin(r * 16.0 - uTime * 4.0) * uPulse * 0.016;
    warp += normalize(c + 1e-4) * ripple;

    vec2 p = coverUv(uv + warp);

    // Chromatic shift grows with scroll speed / expansion, never at rest.
    // Fringing is strongest mid-transition and during fast scroll; a settled
    // fullscreen study stays crisp.
    float chroma = (0.0006 + speed * 0.0055 + uPulse * 0.0042) * (0.35 + uIntensity);
    vec2 dir = normalize(vec2(0.85, 0.55));
    float cr = texture2D(uTex, p + dir * chroma).r;
    float cg = texture2D(uTex, p).g;
    float cb = texture2D(uTex, p - dir * chroma).b;
    vec3 col = vec3(cr, cg, cb);

    // Gentle photographic grade
    float lum = dot(col, vec3(0.299, 0.587, 0.114));
    col = mix(col * vec3(0.95, 0.98, 1.05), col, smoothstep(0.0, 0.55, lum));
    col = mix(col, col * vec3(1.04, 1.0, 0.96), smoothstep(0.55, 1.0, lum));
    col += 0.02 * smoothstep(0.78, 1.0, uv.y) * vec3(1.0, 0.96, 0.92);

    // Rounded thumbnail mask — melts to a hard edge as it expands
    vec2 px = (uv - 0.5) * uSize;
    float d = sdRoundBox(px, uSize * 0.5, uRadius);
    float alpha = (1.0 - smoothstep(-1.2, 1.2, d)) * uOpacity;

    if (alpha < 0.004) discard;


    gl_FragColor = vec4(col, alpha);
  }
`;
