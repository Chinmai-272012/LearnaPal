/* Connects the app's AI features to YOUR server (/api/claude).
   Inside Claude the app gets this for free; on your own site this file replaces it.
   Your API key never reaches the browser. */
(function () {
  var API = window.MGE_API || "/api/claude";

  function shrink(file) {            // phone photos are huge: resize to max 1600px JPEG
    return new Promise(function (res, rej) {
      var fr = new FileReader();
      fr.onerror = function () { rej(new Error("Couldn’t read the image")); };
      fr.onload = function () {
        var img = new Image();
        img.onerror = function () { rej(new Error("Couldn’t open the image")); };
        img.onload = function () {
          var k = Math.min(1, 1600 / Math.max(img.width, img.height));
          var c = document.createElement("canvas");
          c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
          c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
          var url = c.toDataURL("image/jpeg", 0.85);
          res({ media_type: "image/jpeg", data: url.slice(url.indexOf(",") + 1) });
        };
        img.src = String(fr.result);
      };
      fr.readAsDataURL(file);
    });
  }

  async function call(prompt, opts, tried) {
    opts = opts || {};
    var body = { prompt: String(prompt), maxTokens: opts.maxTokens || 1800 };
    var code = ""; try { code = localStorage.getItem("mge_code") || ""; } catch (e) {}
    if (code) body.code = code;
    if (opts.images && opts.images.length) body.images = await Promise.all(opts.images.map(shrink));
    var r;
    try { r = await fetch(API, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }); }
    catch (e) { throw new Error("Can’t reach the AI server. Check your internet connection and the address in config.js."); }
    if (r.status === 401 && !tried) {   // optional access code (ACCESS_CODE on the server)
      var c = window.prompt("Enter the access code for this app");
      if (c) { try { localStorage.setItem("mge_code", c); } catch (e) {} return call(prompt, opts, true); }
    }
    var j = {}; try { j = await r.json(); } catch (e) {}
    if (r.status === 404) throw new Error("The AI server was not found (404). Deploy on Vercel or Netlify, or set MGE_API in config.js.");
    if (!r.ok) throw new Error(j.error || ("The AI service is unavailable (" + r.status + ")"));
    return j.text || "";
  }

  function parseJSON(t) {
    t = String(t).replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/i, "").trim();
    try { return JSON.parse(t); } catch (e) {}
    var a = Math.min.apply(null, [t.indexOf("{"), t.indexOf("[")].filter(function (x) { return x >= 0; }));
    var b = Math.max(t.lastIndexOf("}"), t.lastIndexOf("]"));
    if (isFinite(a) && b > a) { try { return JSON.parse(t.slice(a, b + 1)); } catch (e) {} }
    throw new Error("The AI reply wasn’t in the expected format. Please try again.");
  }

  var sample = async function (prompt, opts) {
    opts = opts || {};
    var text = await call(prompt, opts);
    if (typeof opts.onText === "function") { try { opts.onText({ text: text }); } catch (e) {} }
    return { text: text };
  };
  sample.json = async function (prompt, opts) {
    var r = await sample(prompt, Object.assign({}, opts, { onText: null }));
    return parseJSON(r.text);
  };

  window.claude = { use: async function (name) { return name === "sample" ? sample : null; } };
  window.__mgeParseJSON = parseJSON;   // used by tests
})();
