import React, { useEffect, useRef } from 'react';

/**
 * RefractedGlassBackground
 * Continuous WebGL Procedural Cobalt Fluid Shader with Signed-Distance-Field (SDF) Optical Glass Refraction.
 * Faithful implementation of AetherCast Hydro-ML Optical UI specifications.
 */
export default function RefractedGlassBackground() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext('webgl', {
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });

    if (!gl) {
      console.warn('WebGL unavailable; falling back to CSS background.');
      return;
    }

    const vertexShaderSource = `
      attribute vec2 a_position;
      varying vec2 v_uv;
      void main() {
        v_uv = a_position * 0.5 + 0.5;
        gl_Position = vec4(a_position, 0.0, 1.0);
      }
    `;

    const fragmentShaderSource = `
      precision highp float;

      varying vec2 v_uv;

      uniform vec2 u_resolution;
      uniform float u_time;
      uniform float u_flowSpeed;     // Continuous wave speed (0.26)
      uniform float u_rainIntensity; // Driven by ML prediction (0.0 to 1.0)
      uniform float u_ridgeFreq;     // Wave frequency control (1.6)
      uniform float u_grainAmount;   // Analog film grain (0.19)
      uniform float u_glossiness;    // Glossiness (0.0 to 1.0)
      uniform float u_ior;           // Index of Refraction (2.0)

      // Up to 10 active hairline glass panel bounding boxes in pixel coords:
      // vec4(xMin, yMin, xMax, yMax)
      uniform vec4 u_panels[10];
      uniform int u_panelCount;

      float hash12(vec2 p) {
        vec3 p3  = fract(vec3(p.xyx) * 0.1031);
        p3 += dot(p3, p3.yzx + 33.33);
        return fract((p3.x + p3.y) * p3.z);
      }

      float noise2D(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        float a = hash12(i);
        float b = hash12(i + vec2(1.0, 0.0));
        float c = hash12(i + vec2(0.0, 1.0));
        float d = hash12(i + vec2(1.0, 1.0));
        return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
      }

      vec3 sampleCobaltArtwork(vec2 uv, float time) {
        float aspect = u_resolution.x / max(u_resolution.y, 1.0);
        vec2 p = uv;

        float freq = u_ridgeFreq;
        float t = time * u_flowSpeed * 1.65;

        float xScaled = p.x * aspect * 2.15 * freq;

        float wave1 = sin(xScaled * 1.35 + t * 1.18 + 0.4 * sin(p.y * 3.2 - t * 0.88));
        float wave2 = sin(xScaled * 2.45 - t * 0.94 + 1.4 + 0.55 * cos(p.y * 2.6 + t * 0.68));
        float wave3 = cos(xScaled * 0.85 + t * 0.65 - 0.7);

        float warp = noise2D(vec2(xScaled * 0.9 + t * 0.48, p.y * 2.4 - t * 0.42));
        float ribbon = sin(xScaled * 1.85 + warp * 3.1 + p.y * 2.8 - t * 0.78);

        float ridgeHeight = 0.46
          + 0.16 * wave1
          + 0.10 * wave2
          + 0.08 * wave3
          + 0.07 * (warp - 0.5)
          + u_rainIntensity * 0.06;

        float depth = ridgeHeight - p.y;

        float foldValley = smoothstep(0.45, 0.98, abs(ribbon)) * smoothstep(0.02, 0.25, depth);
        float effectiveDepth = depth - foldValley * 0.24;

        vec3 colAlabaster   = vec3(0.9647, 0.9725, 0.9843); // #F6F8FB
        vec3 colMist        = vec3(0.7900, 0.8500, 0.9620);
        vec3 colPeriwinkle  = vec3(0.5451, 0.6588, 0.9098); // #8BA8E8
        vec3 colCobalt      = vec3(0.0941, 0.2784, 0.7216); // #1847B8
        vec3 colDeepRoyal   = vec3(0.0588, 0.2078, 0.5882); // #0F3596

        float tMist   = smoothstep(-0.14, 0.03, effectiveDepth);
        float tPeri   = smoothstep(-0.02, 0.13, effectiveDepth);
        float tCobalt = smoothstep(0.06, 0.24, effectiveDepth);
        float tDeep   = smoothstep(0.20, 0.46, effectiveDepth);

        vec3 color = mix(colAlabaster, colMist, tMist);
        color = mix(color, colPeriwinkle, tPeri);
        color = mix(color, colCobalt, tCobalt);
        color = mix(color, colDeepRoyal, tDeep);

        return color;
      }

      // Sharp Hairline Box Signed Distance Function
      float sdBox(vec2 p, vec2 b) {
        vec2 d = abs(p) - b;
        return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
      }

      void main() {
        vec2 fragCoord = v_uv * u_resolution;
        vec3 baseColor = sampleCobaltArtwork(v_uv, u_time);

        // Real-Time Optical Glass Refraction across Hairline Glass Panels
        for (int i = 0; i < 10; i++) {
          if (i >= u_panelCount) break;

          vec4 rect = u_panels[i];
          vec2 center = 0.5 * (rect.xy + rect.zw);
          vec2 halfSize = 0.5 * (rect.zw - rect.xy);

          float dist = sdBox(fragCoord - center, halfSize);

          if (dist < 0.0) {
            float bevelWidth = 26.0;
            float edgeFactor = clamp(1.0 + dist / bevelWidth, 0.0, 1.0);
            float lensCurve = pow(edgeFactor, 2.0);

            vec2 eps = vec2(2.0, 0.0);
            float dx = sdBox(fragCoord + eps.xy - center, halfSize)
                     - sdBox(fragCoord - eps.xy - center, halfSize);
            float dy = sdBox(fragCoord + eps.yx - center, halfSize)
                     - sdBox(fragCoord - eps.yx - center, halfSize);
            vec2 normal2D = normalize(vec2(dx, dy) + 1e-5);

            // IOR = 2.0 optical wave displacement
            float refractStrength = (u_ior - 1.0) * 0.055 * (0.22 + 0.78 * lensCurve);
            vec2 refractOffset = -normal2D * refractStrength;

            // Chromatic Dispersion = 0.018
            float dispersion = (u_ior - 1.0) * 0.018 * lensCurve;
            float r = sampleCobaltArtwork(v_uv + refractOffset * (1.0 + dispersion), u_time).r;
            float g = sampleCobaltArtwork(v_uv + refractOffset, u_time).g;
            float b = sampleCobaltArtwork(v_uv + refractOffset * (1.0 - dispersion), u_time).b;
            vec3 refracted = vec3(r, g, b);

            // Fresnel Power = 3.2 scaled by u_glossiness
            vec2 lightDir = normalize(vec2(-0.62, 0.78));
            float fresnelFacing = clamp(dot(normal2D, lightDir), 0.0, 1.0);
            float rimSpecular = pow(edgeFactor, 3.2) * (0.35 + 0.65 * fresnelFacing) * u_glossiness;

            vec3 frostedTint = mix(refracted, vec3(0.9647, 0.9725, 0.9843), 0.24 + u_glossiness * 0.14);
            frostedTint += vec3(1.0) * rimSpecular * 0.42;

            float mask = smoothstep(0.0, -1.0, dist);
            baseColor = mix(baseColor, frostedTint, mask);
          }
        }

        // Analog Film Grain (0.19)
        float g1 = hash12(fragCoord + fract(u_time * 13.7) * 100.0);
        float g2 = hash12(fragCoord * 1.73 - fract(u_time * 7.3) * 100.0);
        float grain = ((g1 + g2) * 0.5 - 0.5) * u_grainAmount;

        float luma = dot(baseColor, vec3(0.299, 0.587, 0.114));
        float midtoneBoost = 1.0 + 0.45 * (1.0 - abs(luma - 0.55) * 1.8);
        baseColor = clamp(baseColor + grain * midtoneBoost, 0.0, 1.0);

        gl_FragColor = vec4(baseColor, 1.0);
      }
    `;

    function compileShader(type, source) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        console.error('Shader compile error:', gl.getShaderInfoLog(shader));
        gl.deleteShader(shader);
        return null;
      }
      return shader;
    }

    const vs = compileShader(gl.VERTEX_SHADER, vertexShaderSource);
    const fs = compileShader(gl.FRAGMENT_SHADER, fragmentShaderSource);
    const program = gl.createProgram();
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.error('Program link error:', gl.getProgramInfoLog(program));
      return;
    }

    gl.useProgram(program);

    const posBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, posBuffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );

    const posLoc = gl.getAttribLocation(program, 'a_position');
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    const uResolution = gl.getUniformLocation(program, 'u_resolution');
    const uTime = gl.getUniformLocation(program, 'u_time');
    const uFlowSpeed = gl.getUniformLocation(program, 'u_flowSpeed');
    const uRainIntensity = gl.getUniformLocation(program, 'u_rainIntensity');
    const uRidgeFreq = gl.getUniformLocation(program, 'u_ridgeFreq');
    const uGrainAmount = gl.getUniformLocation(program, 'u_grainAmount');
    const uGlossiness = gl.getUniformLocation(program, 'u_glossiness');
    const uIor = gl.getUniformLocation(program, 'u_ior');
    const uPanels = gl.getUniformLocation(program, 'u_panels');
    const uPanelCount = gl.getUniformLocation(program, 'u_panelCount');

    const shaderState = {
      flowSpeed: 0.26,
      rainIntensity: 0.55,
      targetRainIntensity: 0.55,
      ridgeFreq: 1.6,
      grainAmount: 0.19,
      glossiness: 0.0,
      ior: 2.0,
    };

    function resizeCanvas() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = Math.floor(window.innerWidth * dpr);
      const height = Math.floor(window.innerHeight * dpr);
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
        gl.viewport(0, 0, width, height);
      }
    }

    window.addEventListener('resize', resizeCanvas);
    resizeCanvas();

    const panelRectsFlat = new Float32Array(10 * 4);

    function syncGlassPanelRects() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const viewH = window.innerHeight * dpr;
      const panels = document.querySelectorAll('[data-glass-panel]');
      let count = 0;

      for (let i = 0; i < panels.length && count < 10; i++) {
        const el = panels[i];
        const r = el.getBoundingClientRect();
        if (r.width <= 0 || r.height <= 0) continue;

        panelRectsFlat[count * 4 + 0] = r.left * dpr;
        panelRectsFlat[count * 4 + 1] = viewH - r.bottom * dpr;
        panelRectsFlat[count * 4 + 2] = r.right * dpr;
        panelRectsFlat[count * 4 + 3] = viewH - r.top * dpr;
        count++;
      }

      gl.uniform4fv(uPanels, panelRectsFlat);
      gl.uniform1i(uPanelCount, count);
    }

    const pageStartTime = performance.now();
    let animId;

    function renderLoop(now) {
      const elapsed = (now - pageStartTime) * 0.001;

      shaderState.rainIntensity += (shaderState.targetRainIntensity - shaderState.rainIntensity) * 0.06;

      syncGlassPanelRects();

      gl.uniform2f(uResolution, canvas.width, canvas.height);
      gl.uniform1f(uTime, elapsed);
      gl.uniform1f(uFlowSpeed, shaderState.flowSpeed);
      gl.uniform1f(uRainIntensity, shaderState.rainIntensity);
      gl.uniform1f(uRidgeFreq, shaderState.ridgeFreq);
      gl.uniform1f(uGrainAmount, shaderState.grainAmount);
      gl.uniform1f(uGlossiness, shaderState.glossiness);
      gl.uniform1f(uIor, shaderState.ior);

      gl.drawArrays(gl.TRIANGLES, 0, 6);
      animId = requestAnimationFrame(renderLoop);
    }

    animId = requestAnimationFrame(renderLoop);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resizeCanvas);
    };
  }, []);

  return (
    <canvas
      id="gl-canvas"
      ref={canvasRef}
      style={{
        position: 'fixed',
        inset: 0,
        width: '100vw',
        height: '100vh',
        zIndex: 0,
        display: 'block',
        pointerEvents: 'none',
      }}
    />
  );
}
