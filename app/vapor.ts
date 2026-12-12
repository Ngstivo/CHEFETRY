// Low-resolution, premultiplied vapor pass. The scene and controls remain
// available when the browser disables GPU acceleration.
export function vapor(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl", {
    alpha: true,
    antialias: false,
    depth: false,
    powerPreference: "low-power",
  });
  if (!gl) return;
  const program = gl.createProgram();
  if (!program) return;
  function attach(type: number, source: string) {
    if (!gl || !program) return false;
    const shader = gl.createShader(type);
    if (!shader) return false;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    const valid = gl.getShaderParameter(shader, gl.COMPILE_STATUS);
    if (valid) gl.attachShader(program, shader);
    gl.deleteShader(shader);
    return valid;
  }
  const vertex = attach(
    gl.VERTEX_SHADER,
    `
 attribute vec2 position;
 varying vec2 uv;
 void main(){ uv=position*.5+.5; gl_Position=vec4(position,0.,1.); }
 `,
  );
  const fragment = attach(
    gl.FRAGMENT_SHADER,
    `
 precision highp float;
 varying vec2 uv;
 uniform float tick;
 uniform float wind;
 float hash(vec2 p){
 vec3 v=fract(p.xyx*vec3(.1031,.1030,.0973));
 v+=dot(v,v.yzx+33.33);
 return fract((v.x+v.y)*v.z);
 }
 float noise(vec2 p){
 vec2 cell=floor(p),f=fract(p);
 f=f*f*(3.-2.*f);
 return mix(mix(hash(cell),hash(cell+vec2(1.,0.)),f.x),mix(hash(cell+vec2(0.,1.)),hash(cell+1.),f.x),f.y);
 }
 float cloud(vec2 p){
 float r=0.;
 float a=.53;
 for(int k=0;k<4;k++){
 r+=noise(p)*a;
 p=mat2(1.63,-1.23,1.23,1.63)*p+8.8;
 a*=.5;
 }
 return r;
 }
 void main(){
 float h=uv.y;
 vec2 p=vec2(uv.x*6.-wind*h*h,(h-tick*.125)*2.65);
 float eddy=cloud(p+vec2(tick*.09,0.))-.5;
 float curls=cloud(p*vec2(2.8,1.65)+vec2(eddy*3.4,eddy+.2*tick));
 float column=abs(uv.x-.48+.12*h+eddy*.5-wind*.16*h);
 float falloff=(1.-smoothstep(.03,.13+.37*h,column))*smoothstep(0.,.26,h)*(1.-smoothstep(.48,1.,h));
 float density=falloff*(.11*smoothstep(.35,.8,curls)+.13*exp(-abs(curls-.57)*21.));
 gl_FragColor=vec4(vec3(1.,.88,.73)*density,density);
 }
 `,
  );
  if (!vertex || !fragment) {
    gl.deleteProgram(program);
    return;
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return;
  }
  gl.useProgram(program);
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 3, -1, -1, 3]),
    gl.STATIC_DRAW,
  );
  const index = gl.getAttribLocation(program, "position");
  gl.enableVertexAttribArray(index);
  gl.vertexAttribPointer(index, 2, gl.FLOAT, false, 0, 0);
  const tick = gl.getUniformLocation(program, "tick"),
    wind = gl.getUniformLocation(program, "wind");
  return {
    draw(t: number, x: number) {
      gl.uniform1f(tick, t);
      gl.uniform1f(wind, x);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    dispose() {
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
    },
  };
}
