// Wireframe terrain, drawn with plain WebGL. No libraries.
// Any <canvas data-terrain> gets one. data-horizon sets where the ground
// starts, from 0 (bottom of the canvas) to 1 (top). Colours come from the
// --sky and --ground-* properties in styles/site.css.
(function () {
  'use strict';

  const COLS = 150;
  const ROWS = 90;
  const FPS = 40;
  const still = window.matchMedia('(prefers-reduced-motion: reduce)');

  const GROUND_VS = `
    attribute vec2 cell;
    uniform float time, aspect, horizon;
    varying float vDepth, vHeight;
    varying vec2 vCell;
    const float SIZE = 0.16;

    float hash(vec2 p) {
      p = fract(p * vec2(0.1031, 0.1030));
      p += dot(p, p.yx + 33.33);
      return fract((p.x + p.y) * p.x);
    }
    float noise(vec2 p) {
      vec2 i = floor(p), f = fract(p);
      f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
      return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
                 mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
    }

    void main() {
      float travel = time * 0.22;
      float row = cell.y + floor(travel / SIZE);
      float x = (cell.x - ${(COLS / 2).toFixed(1)}) * SIZE;
      float depth = 1.1 + cell.y * SIZE - mod(travel, SIZE);
      vec2 p = vec2(x, row * SIZE) + 200.0;
      float h = noise(p * 0.55) * 0.95 + noise(p * 1.35) * 0.3;
      float y = h - 1.75;
      vDepth = depth;
      vHeight = h;
      vCell = vec2(cell.x, row);
      float f = 1.7;
      float near = 0.4, far = 40.0;
      gl_Position = vec4(
        x * f / max(aspect, 0.9),
        y * f * 0.8 + horizon * depth,
        depth * (far + near) / (far - near) - 2.0 * far * near / (far - near),
        depth);
    }`;

  const GROUND_FS = `
    #ifdef GL_FRAGMENT_PRECISION_HIGH
    precision highp float;
    #else
    precision mediump float;
    #endif
    uniform float time, solid;
    uniform vec3 night, low, high, spark;
    varying float vDepth, vHeight;
    varying vec2 vCell;

    void main() {
      if (solid > 0.5) { gl_FragColor = vec4(night, 1.0); return; }
      float fade = smoothstep(15.5, 5.0, vDepth);
      vec3 color = mix(low, high, smoothstep(0.35, 1.05, vHeight));
      float strength = fade * 0.72;

      // Signals running along a few of the lines that head to the horizon.
      float line = floor(vCell.x + 0.5);
      if (abs(vCell.x - line) < 0.01 && mod(line, 9.0) < 0.5) {
        float phase = fract(vCell.y / 46.0 - time * 0.09 + line * 0.377);
        float pulse = smoothstep(0.93, 1.0, phase);
        color = mix(color, spark, pulse);
        strength += pulse * fade;
      }
      gl_FragColor = vec4(mix(night, color, clamp(strength, 0.0, 1.0)), 1.0);
    }`;

  function program(gl, vs, fs) {
    const p = gl.createProgram();
    [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(function (part) {
      const shader = gl.createShader(part[0]);
      gl.shaderSource(shader, part[1]);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        throw new Error(gl.getShaderInfoLog(shader));
      }
      gl.attachShader(p, shader);
    });
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      throw new Error(gl.getProgramInfoLog(p));
    }
    return p;
  }

  function buffer(gl, target, data) {
    const b = gl.createBuffer();
    gl.bindBuffer(target, b);
    gl.bufferData(target, data, gl.STATIC_DRAW);
    return b;
  }

  function start(canvas) {
    const gl = canvas.getContext('webgl', { alpha: false, antialias: true });
    if (!gl) return;

    let night, low, high, spark;
    function readColours() {
      const css = getComputedStyle(document.documentElement);
      const rgb = function (name) {
        const hex = css.getPropertyValue(name).trim();
        return [1, 3, 5].map(function (i) { return parseInt(hex.slice(i, i + 2), 16) / 255; });
      };
      night = rgb('--sky');
      low = rgb('--ground-low');
      high = rgb('--ground-high');
      spark = rgb('--ground-spark');
    }
    readColours();
    const horizon = parseFloat(canvas.dataset.horizon || '0.5') * 2 - 1;

    const cells = [];
    const lines = [];
    const faces = [];
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const i = r * COLS + c;
        cells.push(c, r);
        if (c < COLS - 1) lines.push(i, i + 1);
        if (r < ROWS - 1) lines.push(i, i + COLS);
        if (c < COLS - 1 && r < ROWS - 1) {
          faces.push(i, i + 1, i + COLS, i + 1, i + COLS + 1, i + COLS);
        }
      }
    }

    const ground = program(gl, GROUND_VS, GROUND_FS);
    const cellBuf = buffer(gl, gl.ARRAY_BUFFER, new Float32Array(cells));
    const lineBuf = buffer(gl, gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(lines));
    const faceBuf = buffer(gl, gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(faces));
    const at = function (p, name) { return gl.getUniformLocation(p, name); };

    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);

    let dpr = 1;
    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.round(canvas.clientWidth * dpr);
      const h = Math.round(canvas.clientHeight * dpr);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
    }

    function draw(seconds) {
      resize();
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(night[0], night[1], night[2], 1);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

      gl.useProgram(ground);
      gl.uniform1f(at(ground, 'time'), seconds);
      gl.uniform1f(at(ground, 'aspect'), canvas.width / canvas.height);
      gl.uniform1f(at(ground, 'horizon'), horizon);
      gl.uniform3fv(at(ground, 'night'), night);
      gl.uniform3fv(at(ground, 'low'), low);
      gl.uniform3fv(at(ground, 'high'), high);
      gl.uniform3fv(at(ground, 'spark'), spark);
      gl.bindBuffer(gl.ARRAY_BUFFER, cellBuf);
      const cell = gl.getAttribLocation(ground, 'cell');
      gl.enableVertexAttribArray(cell);
      gl.vertexAttribPointer(cell, 2, gl.FLOAT, false, 0, 0);

      // Solid ground first, pushed back slightly, so hills hide what is behind them.
      gl.enable(gl.POLYGON_OFFSET_FILL);
      gl.polygonOffset(1.5, 2);
      gl.uniform1f(at(ground, 'solid'), 1);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, faceBuf);
      gl.drawElements(gl.TRIANGLES, faces.length, gl.UNSIGNED_SHORT, 0);
      gl.disable(gl.POLYGON_OFFSET_FILL);
      gl.uniform1f(at(ground, 'solid'), 0);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, lineBuf);
      gl.drawElements(gl.LINES, lines.length, gl.UNSIGNED_SHORT, 0);
      gl.disableVertexAttribArray(cell);
    }

    let onScreen = true;
    let frame = 0;
    let last = 0;
    let clock = 20;

    function loop(now) {
      frame = requestAnimationFrame(loop);
      const gap = now - last;
      if (gap < 1000 / FPS - 2) return;
      last = now;
      clock += Math.min(gap, 100) / 1000;
      draw(clock);
    }
    function update() {
      cancelAnimationFrame(frame);
      frame = 0;
      if (still.matches) draw(clock);
      else if (onScreen && !document.hidden) frame = requestAnimationFrame(loop);
    }

    new IntersectionObserver(function (entries) {
      onScreen = entries[entries.length - 1].isIntersecting;
      update();
    }).observe(canvas);
    new ResizeObserver(function () { draw(clock); }).observe(canvas);
    document.addEventListener('visibilitychange', update);
    still.addEventListener('change', update);
    canvas.addEventListener('webglcontextlost', function () { cancelAnimationFrame(frame); });
    draw(clock);
  }

  document.querySelectorAll('canvas[data-terrain]').forEach(function (canvas) {
    try {
      start(canvas);
    } catch (error) {
      console.warn('Terrain unavailable:', error);
    }
  });
})();
