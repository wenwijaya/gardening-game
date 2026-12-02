// Sunpetal Garden — tiny WebAudio blips. No audio files: every sound is
// synthesised with an oscillator, so the game loads nothing over the network.

var AudioGarden = (function () {
  var ctx = null;
  var enabled = true;

  function ensureCtx() {
    if (ctx) return ctx;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    } catch (e) {
      ctx = null;
    }
    return ctx;
  }

  function blip(freq, dur, type, vol, slideTo) {
    if (!enabled) return;
    var ac = ensureCtx();
    if (!ac) return;
    try {
      if (ac.state === "suspended") ac.resume();
      var osc = ac.createOscillator();
      var gain = ac.createGain();
      osc.type = type || "sine";
      osc.frequency.setValueAtTime(freq, ac.currentTime);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
      gain.gain.setValueAtTime(vol || 0.12, ac.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start();
      osc.stop(ac.currentTime + dur + 0.02);
    } catch (e) {
      // Sound is garnish; a failure must never break the game.
    }
  }

  return {
    setEnabled: function (on) { enabled = !!on; },
    isEnabled: function () { return enabled; },
    plant: function () { blip(320, 0.12, "triangle", 0.12, 520); },
    water: function () { blip(900, 0.18, "sine", 0.08, 420); },
    harvest: function () {
      blip(523, 0.1, "triangle", 0.12);
      setTimeout(function () { blip(659, 0.1, "triangle", 0.12); }, 70);
      setTimeout(function () { blip(784, 0.16, "triangle", 0.12); }, 140);
    },
    coins: function () {
      blip(880, 0.1, "square", 0.06);
      setTimeout(function () { blip(1174, 0.14, "square", 0.06); }, 80);
    },
    day: function () { blip(392, 0.25, "sine", 0.1, 294); },
    error: function () { blip(180, 0.15, "sawtooth", 0.06, 140); },
  };
})();
