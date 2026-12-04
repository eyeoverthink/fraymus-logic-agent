/*!
 * <shaped-player> : a non-rectangular transparent H.264 video player (WebGL color+matte shader).
 * Adapted from github.com/eyeoverthink/Shaped-player (step3/shaped-player.js) for FRAYMUS v2.7.0.
 *
 * Usage:
 *   <script src="/shaped-player.js"></script>
 *   <shaped-player src="/api/media-files/shaped.mp4" corner="bottom-right" width="320" movable controls></shaped-player>
 */
(function () {
  "use strict";
  if (!window.customElements || customElements.get("shaped-player")) return;

  var VS =
    "attribute vec2 p; varying vec2 uv; void main(){ uv = vec2((p.x+1.0)*0.5, (1.0-p.y)*0.5); gl_Position = vec4(p,0.0,1.0); }";
  var FS =
    "precision mediump float; varying vec2 uv; uniform sampler2D t; uniform float half_px;" +
    "void main(){ vec3 c = texture2D(t, vec2(uv.x, min(uv.y*0.5, 0.5-half_px))).rgb;" +
    "float a = smoothstep(0.10, 0.90, texture2D(t, vec2(uv.x, max(0.5+uv.y*0.5, 0.5+half_px))).r);" +
    "gl_FragColor = vec4(c*a, a); }";

  var CSS =
    ":host{display:block;position:fixed;z-index:2147483000;bottom:8px;right:12px;width:var(--shaped-width,320px);max-width:92vw;pointer-events:none;line-height:0}" +
    ":host([corner='bottom-left']){left:12px;right:auto}" +
    ":host([corner='top-right']){top:12px;bottom:auto}" +
    ":host([corner='top-left']){top:12px;left:12px;right:auto;bottom:auto}" +
    ":host([corner='inline']){position:relative;z-index:auto;bottom:auto;right:auto;pointer-events:auto}" +
    "canvas{display:block;width:100%;height:auto;cursor:grab}" +
    "video{position:absolute;left:0;top:0;width:2px;height:2px;opacity:0;pointer-events:none}" +
    "button{display:none;position:absolute;left:50%;bottom:10px;transform:translateX(-50%);pointer-events:auto;cursor:pointer;" +
    "font:500 12px/1 system-ui,-apple-system,'Segoe UI',sans-serif;color:#fff;background:rgba(11,11,15,.82);border:1px solid rgba(255,255,255,.22);" +
    "border-radius:999px;padding:7px 13px;white-space:nowrap;-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px)}" +
    ":host([controls]) button{display:inline-block}";

  class ShapedPlayerElement extends HTMLElement {
    constructor() {
      super();
      var root = this.attachShadow({ mode: "open" });
      root.innerHTML =
        "<style>" +
        CSS +
        "</style><canvas part='figure'></canvas>" +
        "<video muted loop playsinline webkit-playsinline autoplay preload='auto'></video>" +
        "<button part='sound' type='button'>Sound off</button>";
      this._canvas = root.querySelector("canvas");
      this._video = root.querySelector("video");
      this._btn = root.querySelector("button");
      this._raf = 0;
      this._W = 0;
      this._H = 0;
      this._gl = null;
      this._tex = null;
      this._halfPxLoc = null;

      this._btn.addEventListener("click", () => {
        this._video.muted = !this._video.muted;
        this._btn.textContent = this._video.muted ? "Sound off" : "Sound on";
        if (!this._video.muted) this._video.play().catch(() => {});
      });

      this._initGL();
    }

    static get observedAttributes() {
      return ["src", "width"];
    }

    connectedCallback() {
      this._applyWidth();
      this._applySrc();
    }

    disconnectedCallback() {
      if (this._raf) cancelAnimationFrame(this._raf);
    }

    attributeChangedCallback(name) {
      if (name === "width") this._applyWidth();
      if (name === "src") this._applySrc();
    }

    _applyWidth() {
      var w = this.getAttribute("width") || "320";
      this.style.setProperty("--shaped-width", /^\d+$/.test(w) ? w + "px" : w);
    }

    _applySrc() {
      var src = this.getAttribute("src");
      if (!src) return;
      this._video.src = src;
      this._video.muted = true;
      this._video.play().catch(() => {});
      this._video.addEventListener(
        "loadedmetadata",
        () => {
          this._W = this._video.videoWidth || 320;
          this._H = Math.floor((this._video.videoHeight || 640) / 2);
          this._canvas.width = this._W;
          this._canvas.height = this._H;
          if (this._gl) this._gl.viewport(0, 0, this._W, this._H);
          this._startLoop();
        },
        { once: true }
      );
    }

    _initGL() {
      var gl = this._canvas.getContext("webgl", { alpha: true, premultipliedAlpha: true });
      if (!gl) return;
      this._gl = gl;
      var compile = (type, src) => {
        var s = gl.createShader(type);
        gl.shaderSource(s, src);
        gl.compileShader(s);
        return s;
      };
      var prog = gl.createProgram();
      gl.attachShader(prog, compile(gl.VERTEX_SHADER, VS));
      gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FS));
      gl.linkProgram(prog);
      gl.useProgram(prog);
      var buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      var loc = gl.getAttribLocation(prog, "p");
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

      var tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      this._tex = tex;
      this._halfPxLoc = gl.getUniformLocation(prog, "half_px");
    }

    _startLoop() {
      var tick = () => {
        this._raf = requestAnimationFrame(tick);
        var gl = this._gl;
        if (!gl || this._video.readyState < 2 || !this._H) return;
        gl.bindTexture(gl.TEXTURE_2D, this._tex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, this._video);
        gl.uniform1f(this._halfPxLoc, 1.0 / (this._H * 2));
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      };
      if (this._raf) cancelAnimationFrame(this._raf);
      this._raf = requestAnimationFrame(tick);
    }
  }

  customElements.define("shaped-player", ShapedPlayerElement);
})();
