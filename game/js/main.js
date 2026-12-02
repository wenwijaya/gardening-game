// Sunpetal Garden — bootstrap, game loop and demo scenes.
// ?demo=1|2|3 opens a staged garden (the same code, a saved state) so the
// maker can screenshot a lively garden at several stages of growth.

var MainGarden = (function () {
  var state = createGardenState();
  var ui = { hover: null, mouse: null, splash: null };
  var canvas = null;
  var ctx = null;

  // Stage a lively garden for screenshots: real game state, rendered by the
  // same code a player sees. Plots are set directly so every growth stage
  // shows at once; nothing here is drawn by hand.
  function applyDemoScene(n) {
    var plots = state.plots;
    function setPlot(col, row, crop, growth, moisture) {
      var plot = plotAt(state, col, row);
      plot.crop = crop;
      plot.growth = growth;
      plot.moisture = moisture;
    }
    if (n === 1) {
      // Summer, day 4: beds at every stage, can in hand.
      state.day = 4;
      state.seasonIndex = 1;
      state.dayInSeason = 4;
      state.coins = 47;
      state.earnedThisSeason = 63;
      state.seeds = { sunberry: 5, starcarrot: 3, moonmelon: 4, cloudbean: 2 };
      state.basket = { sunberry: 2, starcarrot: 1, moonmelon: 0, cloudbean: 0 };
      state.canWater = 9;
      state.tool = "can";
      setPlot(0, 0, "sunberry", 2, 2);
      setPlot(1, 0, "sunberry", 2, 1);
      setPlot(2, 0, "starcarrot", 2, 2);
      setPlot(3, 0, "moonmelon", 4, 2);
      setPlot(4, 0, "moonmelon", 3, 1);
      setPlot(5, 0, "cloudbean", 2, 2);
      setPlot(0, 1, "starcarrot", 3, 2);
      setPlot(1, 1, "sunberry", 1, 2);
      setPlot(2, 1, "moonmelon", 4, 1);
      setPlot(3, 1, "cloudbean", 5, 2);
      setPlot(4, 1, "starcarrot", 1, 0);
      setPlot(5, 1, "sunberry", 0, 2);
      setPlot(0, 2, "moonmelon", 2, 2);
      setPlot(1, 2, "cloudbean", 4, 1);
      setPlot(2, 2, "sunberry", 2, 2);
      setPlot(3, 2, "starcarrot", 3, 2);
      setPlot(4, 2, "sunberry", 1, 1);
      setPlot(5, 2, "moonmelon", 1, 2);
      setPlot(1, 3, "starcarrot", 2, 0);
      setPlot(3, 3, "cloudbean", 3, 2);
      setPlot(4, 3, "sunberry", 2, 2);
      state.message = "Summer, day 4 — the beds are bursting! Water the thirsty ones and harvest what sparkles.";
    } else if (n === 2) {
      // Autumn harvest morning: ripe starcarrots everywhere.
      state.day = 11;
      state.seasonIndex = 2;
      state.dayInSeason = 4;
      state.coins = 86;
      state.earnedThisSeason = 94;
      state.seeds = { sunberry: 2, starcarrot: 6, moonmelon: 1, cloudbean: 3 };
      state.basket = { sunberry: 1, starcarrot: 3, moonmelon: 2, cloudbean: 0 };
      state.canWater = 12;
      state.tool = "can";
      setPlot(0, 0, "starcarrot", 3, 1);
      setPlot(1, 0, "starcarrot", 3, 2);
      setPlot(2, 0, "sunberry", 2, 2);
      setPlot(3, 0, "starcarrot", 3, 1);
      setPlot(4, 0, "moonmelon", 4, 2);
      setPlot(5, 0, "starcarrot", 2, 2);
      setPlot(0, 1, "moonmelon", 3, 2);
      setPlot(1, 1, "starcarrot", 3, 2);
      setPlot(2, 1, "starcarrot", 1, 1);
      setPlot(3, 1, "cloudbean", 5, 2);
      setPlot(4, 1, "starcarrot", 3, 0);
      setPlot(5, 1, "sunberry", 1, 2);
      setPlot(0, 2, "starcarrot", 3, 2);
      setPlot(2, 2, "moonmelon", 4, 1);
      setPlot(3, 2, "starcarrot", 2, 2);
      setPlot(4, 2, "cloudbean", 2, 2);
      setPlot(5, 2, "starcarrot", 3, 2);
      setPlot(1, 3, "sunberry", 2, 2);
      setPlot(3, 3, "starcarrot", 3, 1);
      state.message = "Autumn harvest morning — ripe Starcarrots sparkle! Harvest them with the hand, then sell.";
    } else if (n === 3) {
      // Winter: patient cloudbeans under snow, a fresh spring of planning.
      state.day = 22;
      state.seasonIndex = 3;
      state.dayInSeason = 1;
      state.coins = 134;
      state.earnedThisSeason = 12;
      state.seeds = { sunberry: 4, starcarrot: 4, moonmelon: 3, cloudbean: 5 };
      state.basket = { sunberry: 0, starcarrot: 0, moonmelon: 1, cloudbean: 2 };
      state.canWater = 7;
      state.tool = "can";
      setPlot(0, 0, "cloudbean", 5, 2);
      setPlot(1, 0, "cloudbean", 3, 2);
      setPlot(2, 0, "cloudbean", 4, 1);
      setPlot(3, 0, "sunberry", 2, 2);
      setPlot(4, 0, "cloudbean", 5, 2);
      setPlot(5, 0, "cloudbean", 1, 1);
      setPlot(0, 1, "cloudbean", 2, 2);
      setPlot(2, 1, "cloudbean", 5, 0);
      setPlot(3, 1, "moonmelon", 4, 2);
      setPlot(4, 1, "cloudbean", 3, 2);
      setPlot(5, 1, "sunberry", 0, 2);
      setPlot(1, 2, "cloudbean", 4, 2);
      setPlot(3, 2, "cloudbean", 5, 2);
      setPlot(4, 2, "starcarrot", 3, 1);
      setPlot(0, 3, "cloudbean", 1, 2);
      setPlot(2, 3, "cloudbean", 2, 0);
      state.message = "Winter, day 1 — Cloudbeans love the cold and pay +50% now. Keep them watered!";
    }
  }

  function frame(time) {
    RENDER.drawGarden(ctx, state, ui, time);
    requestAnimationFrame(frame);
  }

  function boot() {
    canvas = document.getElementById("garden");
    ctx = canvas.getContext("2d");
    var params = new URLSearchParams(window.location.search);
    var demo = Number(params.get("demo") || 0);
    if (demo >= 1 && demo <= 3) {
      applyDemoScene(demo);
      // Rest the watering can over a bed, as a player's hand would hold it,
      // so the can in hand is visible in the staged shot.
      ui.mouse = { x: 430, y: 290 };
      ui.hover = RENDER.plotFromPoint(430, 290);
    }
    InputGarden.init(state, ui, function () {
      InputGarden.syncHud();
    });
    InputGarden.syncHud();
    requestAnimationFrame(frame);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }

  return { state: state, ui: ui };
})();
