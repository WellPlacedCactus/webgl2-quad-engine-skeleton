
// ------------------------------------------------------------------------------------------ //
const vsSource = `#version 300 es

mat2 scale(vec2 s)
{
  return mat2
  (
    s.x, 0,
    0, s.y
  );
}

mat2 rotate(float phi)
{
  return mat2
  (
    cos(-phi), -sin(-phi),
    sin(-phi),  cos(-phi)
  );
}

vec3 hue2RGB(float h)
{
  h = mod(h, 360.0);
  float c = 1.0;
  float x = 1.0 - abs(mod(h / 60.0, 2.0) - 1.0);
  if (h < 60.0)  return vec3(c, x, 0.0);
  if (h < 120.0) return vec3(x, c, 0.0);
  if (h < 180.0) return vec3(0.0, c, x);
  if (h < 240.0) return vec3(0.0, x, c);
  if (h < 300.0) return vec3(x, 0.0, c);
  return vec3(c, 0.0, x);
}

layout (location = 0) in vec2 vPosition;
layout (location = 1) in vec2 iPos;
layout (location = 2) in vec2 iSize;
layout (location = 3) in float iRot;
layout (location = 4) in float iHue;
layout (location = 5) in float iAlpha;

uniform mat4 proj;

out vec4 fColor;

void main()
{
  vec2 pos = rotate(iRot) * scale(iSize) * vPosition + iPos;
  gl_Position = proj * vec4(pos, 0.0, 1.0);
  fColor = vec4(hue2RGB(iHue), iAlpha);
}`;

const fsSource = `#version 300 es

precision lowp float;

in vec4 fColor;
out vec4 fragColor;

void main()
{
  fragColor = fColor;
}`;

// ------------------------------------------------------------------------------------------ //
const randint = (min, max) => Math.floor(Math.random() * (Math.floor(max) - Math.ceil(min) + 1) + Math.ceil(min));
const canvas = document.querySelector('canvas');
const gl = canvas.getContext('webgl2');
const mouse = { x: 0, y: 0, down: false };
const program = gl.createProgram();
canvas.width = innerWidth;
canvas.height = innerHeight;
gl.viewport(0, 0, canvas.width, canvas.height);

// ------------------------------------------------------------------------------------------ //
addEventListener('resize', () => {
  canvas.width = innerWidth;
  canvas.height = innerHeight;
  gl.viewport(0, 0, canvas.width, canvas.height);
});
addEventListener('mousemove', e => { mouse.x = e.x; mouse.y = e.y; });
addEventListener('mousedown', () => mouse.down = true);
addEventListener('mouseup', () => mouse.down = false);

// ------------------------------------------------------------------------------------------ //
const vShader = gl.createShader(gl.VERTEX_SHADER);
gl.shaderSource(vShader, vsSource);
gl.compileShader(vShader);
if (!gl.getShaderParameter(vShader, gl.COMPILE_STATUS)) console.log(gl.getShaderInfoLog(vShader));
gl.attachShader(program, vShader);

const fShader = gl.createShader(gl.FRAGMENT_SHADER);
gl.shaderSource(fShader, fsSource);
gl.compileShader(fShader);
if (!gl.getShaderParameter(fShader, gl.COMPILE_STATUS)) console.log(gl.getShaderInfoLog(fShader));
gl.attachShader(program, fShader);

gl.linkProgram(program);
if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
  console.log(gl.getProgramInfoLog(program));
} else {
  gl.deleteShader(vShader);
  gl.deleteShader(fShader);
}

// ------------------------------------------------------------------------------------------ //
const quadPositions = new Float32Array([
  -0.5, -0.5,
  -0.5,  0.5,
   0.5, -0.5,
   0.5,  0.5
]);

const quadPositionsArrayBuffer = gl.createBuffer();
gl.bindBuffer(gl.ARRAY_BUFFER, quadPositionsArrayBuffer);
gl.bufferData(gl.ARRAY_BUFFER, quadPositions, gl.STATIC_DRAW);
gl.enableVertexAttribArray(0);
gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 2 * Float32Array.BYTES_PER_ELEMENT, 0);

// ------------------------------------------------------------------------------------------ //
const maxInsts = 1_000_000;
const floatsPerInst = 7;
const instData = new Float32Array(maxInsts * floatsPerInst);
const insts = [];

const instDataArrayBuffer = gl.createBuffer();
gl.bindBuffer(gl.ARRAY_BUFFER, instDataArrayBuffer);
gl.bufferData(gl.ARRAY_BUFFER, instData, gl.DYNAMIC_DRAW);
gl.enableVertexAttribArray(1);
gl.enableVertexAttribArray(2);
gl.enableVertexAttribArray(3);
gl.enableVertexAttribArray(4);
gl.enableVertexAttribArray(5);
gl.vertexAttribPointer(1, 2, gl.FLOAT, false, floatsPerInst * Float32Array.BYTES_PER_ELEMENT, 0);
gl.vertexAttribPointer(2, 2, gl.FLOAT, false, floatsPerInst * Float32Array.BYTES_PER_ELEMENT, 2 * Float32Array.BYTES_PER_ELEMENT);
gl.vertexAttribPointer(3, 1, gl.FLOAT, false, floatsPerInst * Float32Array.BYTES_PER_ELEMENT, 4 * Float32Array.BYTES_PER_ELEMENT);
gl.vertexAttribPointer(4, 1, gl.FLOAT, false, floatsPerInst * Float32Array.BYTES_PER_ELEMENT, 5 * Float32Array.BYTES_PER_ELEMENT);
gl.vertexAttribPointer(5, 1, gl.FLOAT, false, floatsPerInst * Float32Array.BYTES_PER_ELEMENT, 6 * Float32Array.BYTES_PER_ELEMENT);
gl.vertexAttribDivisor(1, 1);
gl.vertexAttribDivisor(2, 1);
gl.vertexAttribDivisor(3, 1);
gl.vertexAttribDivisor(4, 1);
gl.vertexAttribDivisor(5, 1);

// ------------------------------------------------------------------------------------------ //
const projLoc = gl.getUniformLocation(program, 'proj');
const proj = glMatrix.mat4.create();

let last = performance.now();
const loop = now => {
  const dt = Math.min(50 / 1000, (now - last) / 1000);
  last = now;
  // console.log(1 / dt);

  // Add insts
  if (mouse.down) {
    for (let i = 0; i < 100; i++) {
      insts.push({
        x: mouse.x,
        y: mouse.y,
        w: randint(5, 10),
        h: randint(5, 10),
        rot: Math.random() * Math.PI * 2,
        hue: now / 10,
        alpha: 1.0,
        dir: Math.random() * Math.PI * 2,
        mag: randint(100, 500),
        grow: 0,
        spin: 10,
        chrome: 0,
        fade: -1,
        steer: randint(1, 10) * randint(-1, 1),
        acc: -randint(100, 500)
      });
    }
  }

  // Inst handling
  for (let i = insts.length - 1; i >= 0; i--) {
    const inst = insts[i];
    const { 
      x, y, w, h, rot, hue, alpha,
      dir, mag, grow, spin, chrome, fade,
      steer, acc
    } = inst;

    // Animate inst
    inst.x += mag * Math.cos(dir) * dt;
    inst.y += mag * Math.sin(dir) * dt;
    inst.w += grow * dt;
    inst.h += grow * dt;
    inst.rot += spin * dt;
    inst.hue += chrome * dt;
    inst.alpha += fade * dt;
    inst.dir += steer * dt;
    inst.mag += acc * dt;

    // Set inst data
    const offset = floatsPerInst * i;
    instData[offset] = x;
    instData[offset + 1] = y;
    instData[offset + 2] = w;
    instData[offset + 3] = h;
    instData[offset + 4] = rot;
    instData[offset + 5] = hue;
    instData[offset + 6] = alpha;

    // Remove inst
    if (w < 0 || h < 0 || alpha < 0) insts.splice(i, 1);
  }

  // Load all inst data to buffer
  gl.bindBuffer(gl.ARRAY_BUFFER, instDataArrayBuffer);
  gl.bufferSubData(gl.ARRAY_BUFFER, 0, instData);

  // Projection matrix calculation
  glMatrix.mat4.identity(proj);
  glMatrix.mat4.ortho(proj, 0, canvas.width, canvas.height, 0, -1.0, 1.0);

  // Draw call
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  gl.clearColor(0.0, 0.0, 0.0, 1.0);
  gl.clear(gl.COLOR_BUFFER_BIT);
  gl.useProgram(program);
  gl.uniformMatrix4fv(projLoc, false, proj);
  gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, quadPositions.length / 2, insts.length);

  requestAnimationFrame(loop);
};

requestAnimationFrame(loop);