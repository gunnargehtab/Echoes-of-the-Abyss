// #2259's link count, run in the page before its own scripts (drive.mjs INIT_SCRIPT).
//
// A software rasteriser has no KHR_parallel_shader_compile, so the view never asks for a
// program ahead of its first draw there (`PerspectiveView.precompile`, #1495) and a take
// cannot show whether a loss links one. This stands in for the extension, every program
// reporting its link complete, and counts each `linkProgram` as `window.__links`.
// `window.__wreckLinks` holds the count at each link of a wreck's program, so a reader
// sees whether those fell before the loss or at it. It times nothing: a link here is as
// synchronous as it ever was.
(() => {
  const gl = WebGL2RenderingContext.prototype;
  const NAME = 'KHR_parallel_shader_compile';
  const COMPLETION_STATUS_KHR = 0x91b1;
  const { getExtension, getSupportedExtensions, getProgramParameter, linkProgram } = gl;
  gl.getExtension = function (name) {
    return name === NAME ? { COMPLETION_STATUS_KHR } : getExtension.call(this, name);
  };
  gl.getSupportedExtensions = function () {
    return [...(getSupportedExtensions.call(this) ?? []), NAME];
  };
  gl.getProgramParameter = function (program, name) {
    return name === COMPLETION_STATUS_KHR ? true : getProgramParameter.call(this, program, name);
  };
  window.__links = 0;
  window.__wreckLinks = [];
  gl.linkProgram = function (program) {
    window.__links++;
    // A wreck's vertex program is the only one that reads how much of its instance is left.
    const sources = this.getAttachedShaders(program).map((shader) => this.getShaderSource(shader));
    if (sources.some((source) => source.includes('attribute float instanceLeft'))) {
      window.__wreckLinks.push(window.__links);
    }
    return linkProgram.call(this, program);
  };
})();
