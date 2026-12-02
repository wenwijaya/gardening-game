// Sunpetal Garden — mouse, keyboard and HUD wiring.
// Click a bed to use the tool in hand; click the pond to refill the can.

var InputGarden = (function () {
  var state = null;
  var canvas = null;
  var ui = null;
  var onAction = null;

  function canvasPoint(evt) {
    var rect = canvas.getBoundingClientRect();
    return {
      x: ((evt.clientX - rect.left) / rect.width) * 960,
      y: ((evt.clientY - rect.top) / rect.height) * 600,
    };
  }

  function act(result) {
    if (!result) return;
    state.message = result.text;
    if (!result.ok) AudioGarden.error();
    if (onAction) onAction();
  }

  function clickCanvas(evt) {
    var p = canvasPoint(evt);
    if (RENDER.pointInPond(p.x, p.y)) {
      act(refillCan(state));
      return;
    }
    var hit = RENDER.plotFromPoint(p.x, p.y);
    if (!hit) return;
    if (state.tool === "seed") {
      act(plantSeed(state, hit.col, hit.row));
    } else if (state.tool === "can") {
      var before = state.canWater;
      var res = waterPlot(state, hit.col, hit.row);
      if (res.ok && before > state.canWater) {
        ui.splash = { col: hit.col, row: hit.row, at: performance.now() };
      }
      act(res);
    } else if (state.tool === "hand") {
      act(harvestPlot(state, hit.col, hit.row));
    }
  }

  function moveCanvas(evt) {
    var p = canvasPoint(evt);
    ui.mouse = p;
    ui.hover = RENDER.plotFromPoint(p.x, p.y);
  }

  function leaveCanvas() {
    ui.mouse = null;
    ui.hover = null;
  }

  function setTool(tool) {
    state.tool = tool;
    var names = { seed: "Seed Pouch", can: "Watering Can", hand: "Harvest Hand" };
    var label = document.getElementById("hand-label");
    if (label) label.textContent = "In hand: " + (names[tool] || tool);
    var btns = document.querySelectorAll(".tool-btn");
    for (var i = 0; i < btns.length; i++) {
      btns[i].classList.toggle("selected", btns[i].getAttribute("data-tool") === tool);
    }
    if (onAction) onAction();
  }

  function setSeed(cropId) {
    if (!cropById(cropId)) return;
    state.selectedSeed = cropId;
    setTool("seed");
    var rows = document.querySelectorAll(".seed-row");
    for (var i = 0; i < rows.length; i++) {
      rows[i].classList.toggle("selected", rows[i].getAttribute("data-crop") === cropId);
    }
  }

  function buildSeedList() {
    var list = document.getElementById("seed-list");
    if (!list) return;
    list.innerHTML = "";
    for (var i = 0; i < CROP_ORDER.length; i++) {
      (function (cropId) {
        var crop = cropById(cropId);
        var btn = document.createElement("button");
        btn.className = "seed-row";
        btn.setAttribute("data-crop", cropId);
        var dot = document.createElement("span");
        dot.className = "seed-dot";
        dot.style.background = crop.color;
        var name = document.createElement("span");
        name.className = "seed-name";
        name.textContent = crop.emoji + " " + crop.name;
        var meta = document.createElement("span");
        meta.className = "seed-meta";
        meta.textContent = crop.blurb;
        var count = document.createElement("span");
        count.className = "seed-count";
        count.setAttribute("data-count-for", cropId);
        count.textContent = "×" + (state.seeds[cropId] || 0);
        btn.appendChild(dot);
        btn.appendChild(name);
        btn.appendChild(meta);
        btn.appendChild(count);
        btn.addEventListener("click", function () { setSeed(cropId); });
        list.appendChild(btn);
      })(CROP_ORDER[i]);
    }
  }

  function buildBasket() {
    var list = document.getElementById("basket-list");
    if (!list) return;
    list.innerHTML = "";
    var empty = true;
    for (var i = 0; i < CROP_ORDER.length; i++) {
      var n = state.basket[CROP_ORDER[i]] || 0;
      if (n <= 0) continue;
      empty = false;
      var row = document.createElement("div");
      row.className = "basket-row";
      var crop = cropById(CROP_ORDER[i]);
      var star = isStarCrop(state, CROP_ORDER[i]) ? " ★" : "";
      row.textContent = crop.emoji + " " + crop.name + star + " ×" + n + " — " + n * sellPriceOf(state, CROP_ORDER[i]) + " 🪙";
      list.appendChild(row);
    }
    if (empty) {
      var none = document.createElement("div");
      none.className = "basket-row";
      var span = document.createElement("span");
      span.className = "basket-empty";
      span.textContent = "Nothing harvested yet.";
      none.appendChild(span);
      list.appendChild(none);
    }
    var total = document.getElementById("basket-total");
    if (total) total.textContent = "Basket value: " + basketValue(state) + " 🪙";
  }

  function syncHud() {
    var season = seasonOf(state);
    var dayLabel = document.getElementById("day-label");
    if (dayLabel) dayLabel.textContent = "Day " + state.day + " · " + season.name + " (day " + state.dayInSeason + "/7)";
    var coinsLabel = document.getElementById("coins-label");
    if (coinsLabel) coinsLabel.textContent = "🪙 " + state.coins + " coins";
    var goalLabel = document.getElementById("goal-label");
    if (goalLabel) {
      goalLabel.textContent = state.earnedThisSeason >= SEASON_GOAL_COINS
        ? "Season goal reached! 🎉 (" + state.earnedThisSeason + "/" + SEASON_GOAL_COINS + " 🪙)"
        : "Season goal: earn " + SEASON_GOAL_COINS + " 🪙 (" + state.earnedThisSeason + "/" + SEASON_GOAL_COINS + ")";
    }
    var chips = document.querySelectorAll(".season-chip");
    for (var i = 0; i < chips.length; i++) {
      var chipSeason = chips[i].getAttribute("data-season");
      var idx = -1;
      for (var s = 0; s < SEASONS.length; s++) if (SEASONS[s].id === chipSeason) idx = s;
      chips[i].classList.toggle("active", idx === state.seasonIndex % SEASONS.length);
      chips[i].classList.toggle("done", idx !== -1 && idx < state.seasonIndex % SEASONS.length);
    }
    for (var c = 0; c < CROP_ORDER.length; c++) {
      var countEl = document.querySelector('[data-count-for="' + CROP_ORDER[c] + '"]');
      if (countEl) countEl.textContent = "×" + (state.seeds[CROP_ORDER[c]] || 0);
      var rowEl = document.querySelector('.seed-row[data-crop="' + CROP_ORDER[c] + '"]');
      if (rowEl) rowEl.classList.toggle("selected", state.selectedSeed === CROP_ORDER[c] && state.tool === "seed");
    }
    var fill = document.getElementById("can-fill");
    if (fill) fill.style.width = Math.round((state.canWater / CAN_MAX) * 100) + "%";
    var canCount = document.getElementById("can-count");
    if (canCount) canCount.textContent = state.canWater + " / " + CAN_MAX;
    var msg = document.getElementById("message");
    if (msg) msg.textContent = state.message;
    var sellBtn = document.getElementById("sell-basket");
    if (sellBtn) sellBtn.disabled = basketValue(state) <= 0;
    var buyBtn = document.getElementById("buy-seeds");
    if (buyBtn) buyBtn.disabled = state.coins < 5;
    buildBasket();
  }

  function keyDown(evt) {
    if (evt.key >= "1" && evt.key <= "4") {
      setSeed(CROP_ORDER[Number(evt.key) - 1]);
    } else if (evt.key === "q" || evt.key === "Q") {
      setTool("can");
    } else if (evt.key === "e" || evt.key === "E") {
      setTool("hand");
    } else if (evt.key === "r" || evt.key === "R") {
      act(refillCan(state));
    } else if (evt.key === " " || evt.key === "n" || evt.key === "N") {
      evt.preventDefault();
      act(endDay(state));
    }
  }

  function init(gameState, uiState, onActionFn) {
    state = gameState;
    ui = uiState;
    onAction = onActionFn;
    canvas = document.getElementById("garden");
    buildSeedList();
    canvas.addEventListener("click", clickCanvas);
    canvas.addEventListener("mousemove", moveCanvas);
    canvas.addEventListener("mouseleave", leaveCanvas);
    document.addEventListener("keydown", keyDown);
    var toolBtns = document.querySelectorAll(".tool-btn");
    for (var i = 0; i < toolBtns.length; i++) {
      toolBtns[i].addEventListener("click", function () {
        setTool(this.getAttribute("data-tool"));
      });
    }
    var endBtn = document.getElementById("end-day");
    if (endBtn) endBtn.addEventListener("click", function () { act(endDay(state)); });
    var sellBtn = document.getElementById("sell-basket");
    if (sellBtn) sellBtn.addEventListener("click", function () { act(sellBasket(state)); });
    var buyBtn = document.getElementById("buy-seeds");
    if (buyBtn) buyBtn.addEventListener("click", function () { act(buySeedPack(state)); });
    var soundBtn = document.getElementById("sound-toggle");
    if (soundBtn) {
      soundBtn.addEventListener("click", function () {
        AudioGarden.setEnabled(!AudioGarden.isEnabled());
        soundBtn.textContent = AudioGarden.isEnabled() ? "🔊 Sound: on" : "🔇 Sound: off";
      });
    }
    setTool(state.tool);
    syncHud();
  }

  return { init: init, syncHud: syncHud, setTool: setTool, setSeed: setSeed };
})();
