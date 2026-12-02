// Sunpetal Garden — canvas rendering. Every plant, bed, pond and the
// watering can in hand is drawn here with plain canvas shapes.

var RENDER = (function () {
  var PLOT_W = 104;
  var PLOT_H = 104;
  var GAP = 12;
  var GRID_X = 30;
  var GRID_Y = 96;

  var POND = { x: 838, y: 452, rx: 92, ry: 62 };

  function plotRect(col, row) {
    return {
      x: GRID_X + col * (PLOT_W + GAP),
      y: GRID_Y + row * (PLOT_H + GAP),
      w: PLOT_W,
      h: PLOT_H,
    };
  }

  function plotFromPoint(x, y) {
    for (var row = 0; row < GARDEN_ROWS; row++) {
      for (var col = 0; col < GARDEN_COLS; col++) {
        var r = plotRect(col, row);
        if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
          return { col: col, row: row };
        }
      }
    }
    return null;
  }

  function pointInPond(x, y) {
    var dx = (x - POND.x) / POND.rx;
    var dy = (y - POND.y) / POND.ry;
    return dx * dx + dy * dy <= 1;
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawSky(ctx, state, time) {
    var season = seasonOf(state);
    var grad = ctx.createLinearGradient(0, 0, 0, 110);
    grad.addColorStop(0, season.skyTop);
    grad.addColorStop(1, season.skyBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 960, 110);
    // Sun or winter moon.
    ctx.fillStyle = season.id === "winter" ? "#fffbe8" : "#ffd94d";
    ctx.beginPath();
    ctx.arc(880, 52, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(255, 217, 77, 0.35)";
    ctx.beginPath();
    ctx.arc(880, 52, 40, 0, Math.PI * 2);
    ctx.fill();
    // Drifting clouds.
    ctx.fillStyle = "rgba(255,255,255,0.9)";
    var cx = ((time * 0.012) % 1100) - 70;
    drawCloud(ctx, cx, 34, 1);
    drawCloud(ctx, cx + 420, 62, 0.7);
    drawCloud(ctx, cx + 760, 26, 0.85);
    // Snow in winter.
    if (season.id === "winter") {
      ctx.fillStyle = "rgba(255,255,255,0.95)";
      for (var i = 0; i < 24; i++) {
        var sx = (i * 97 + time * 0.03) % 960;
        var sy = (i * 53 + time * 0.05) % 600;
        ctx.beginPath();
        ctx.arc(sx, sy, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // Sky label.
    ctx.fillStyle = "rgba(61,44,23,0.75)";
    ctx.font = "bold 20px Trebuchet MS, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(season.emoji + "  " + season.name + "  ·  Day " + state.day, 32, 40);
    ctx.font = "15px Trebuchet MS, sans-serif";
    ctx.fillText("★ " + cropById(season.starCrop).name + " sells for +50% this season", 32, 66);
  }

  function drawCloud(ctx, x, y, s) {
    ctx.beginPath();
    ctx.arc(x, y, 18 * s, 0, Math.PI * 2);
    ctx.arc(x + 20 * s, y - 8 * s, 16 * s, 0, Math.PI * 2);
    ctx.arc(x + 42 * s, y, 18 * s, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawGrass(ctx, state) {
    ctx.fillStyle = seasonOf(state).grass;
    ctx.fillRect(0, 110, 960, 490);
    // Grass tufts.
    ctx.strokeStyle = "rgba(0,0,0,0.12)";
    ctx.lineWidth = 2;
    for (var i = 0; i < 40; i++) {
      var gx = (i * 137) % 940 + 12;
      var gy = 130 + ((i * 211) % 450);
      ctx.beginPath();
      ctx.moveTo(gx, gy);
      ctx.lineTo(gx - 3, gy - 8);
      ctx.moveTo(gx + 4, gy);
      ctx.lineTo(gx + 7, gy - 8);
      ctx.stroke();
    }
  }

  function drawPlot(ctx, state, plot, rect, hovered, time) {
    var wet = plot.moisture > 0;
    ctx.fillStyle = wet ? "#5d3d24" : "#8a6238";
    roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 12);
    ctx.fill();
    // Soil furrows.
    ctx.strokeStyle = wet ? "rgba(0,0,0,0.25)" : "rgba(0,0,0,0.18)";
    ctx.lineWidth = 3;
    for (var f = 1; f <= 3; f++) {
      var fy = rect.y + (f * rect.h) / 4;
      ctx.beginPath();
      ctx.moveTo(rect.x + 10, fy);
      ctx.lineTo(rect.x + rect.w - 10, fy);
      ctx.stroke();
    }
    if (wet) {
      ctx.fillStyle = "rgba(90,160,220,0.25)";
      roundRect(ctx, rect.x + 4, rect.y + 4, rect.w - 8, 14, 7);
      ctx.fill();
    }
    if (hovered) {
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 3;
      roundRect(ctx, rect.x - 2, rect.y - 2, rect.w + 4, rect.h + 4, 14);
      ctx.stroke();
    }
    if (plot.crop) drawPlant(ctx, plot, rect, time);
  }

  function drawPlant(ctx, plot, rect, time) {
    var crop = cropById(plot.crop);
    var stage = growthStage(plot);
    var cx = rect.x + rect.w / 2;
    var base = rect.y + rect.h - 18;
    ctx.strokeStyle = crop.leafColor;
    ctx.fillStyle = crop.leafColor;
    if (stage === 0) {
      // Seed sprout: two tiny leaves.
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx, base);
      ctx.lineTo(cx, base - 14);
      ctx.stroke();
      drawLeaf(ctx, cx - 7, base - 12, -0.7);
      drawLeaf(ctx, cx + 7, base - 12, 0.7);
    } else if (stage === 1) {
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(cx, base);
      ctx.quadraticCurveTo(cx + 3, base - 22, cx, base - 38);
      ctx.stroke();
      drawLeaf(ctx, cx - 10, base - 22, -0.8);
      drawLeaf(ctx, cx + 10, base - 26, 0.8);
      drawLeaf(ctx, cx - 8, base - 34, -0.5);
    } else if (stage === 2) {
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(cx, base);
      ctx.quadraticCurveTo(cx - 4, base - 30, cx + 2, base - 56);
      ctx.stroke();
      drawLeaf(ctx, cx - 13, base - 28, -0.8);
      drawLeaf(ctx, cx + 13, base - 34, 0.8);
      drawLeaf(ctx, cx - 11, base - 46, -0.6);
      // Bud.
      ctx.fillStyle = crop.color;
      ctx.beginPath();
      ctx.arc(cx + 2, base - 62, 9, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Ripe: full plant with fruit and sparkles.
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(cx, base);
      ctx.quadraticCurveTo(cx - 5, base - 32, cx + 3, base - 60);
      ctx.stroke();
      drawLeaf(ctx, cx - 15, base - 30, -0.8);
      drawLeaf(ctx, cx + 15, base - 36, 0.8);
      drawLeaf(ctx, cx - 12, base - 50, -0.6);
      drawLeaf(ctx, cx + 12, base - 52, 0.6);
      ctx.fillStyle = crop.color;
      var fruits = [
        [cx - 12, base - 58],
        [cx + 12, base - 64],
        [cx + 1, base - 46],
      ];
      for (var i = 0; i < fruits.length; i++) {
        ctx.beginPath();
        ctx.arc(fruits[i][0], fruits[i][1], 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,0.45)";
        ctx.beginPath();
        ctx.arc(fruits[i][0] - 3, fruits[i][1] - 3, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = crop.color;
      }
      // Sparkle.
      var tw = 0.5 + 0.5 * Math.sin(time * 0.006 + cx);
      ctx.fillStyle = "rgba(255,255,120," + (0.5 + 0.5 * tw) + ")";
      drawStar(ctx, cx + 26, base - 72, 7);
      drawStar(ctx, cx - 28, base - 40, 5);
      // "RIPE" tag.
      ctx.fillStyle = "#fff8d0";
      ctx.font = "bold 12px Trebuchet MS, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("RIPE!", cx, rect.y + 16);
    }
  }

  function drawLeaf(ctx, x, y, angle) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.ellipse(0, 0, 10, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawStar(ctx, x, y, r) {
    ctx.beginPath();
    for (var i = 0; i < 8; i++) {
      var a = (i * Math.PI) / 4;
      var rr = i % 2 === 0 ? r : r * 0.4;
      var px = x + Math.cos(a) * rr;
      var py = y + Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  }

  function drawPond(ctx, state, time) {
    var bob = Math.sin(time * 0.002) * 2;
    ctx.fillStyle = "#7ec8e8";
    ctx.beginPath();
    ctx.ellipse(POND.x, POND.y + bob, POND.rx, POND.ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#a5dcf5";
    ctx.beginPath();
    ctx.ellipse(POND.x - 18, POND.y - 12 + bob, POND.rx * 0.55, POND.ry * 0.45, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#5aa8cc";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(POND.x, POND.y + bob, POND.rx, POND.ry, 0, 0, Math.PI * 2);
    ctx.stroke();
    // Reeds.
    ctx.strokeStyle = "#2f7a2e";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(POND.x - 78, POND.y - 30);
    ctx.lineTo(POND.x - 84, POND.y - 62);
    ctx.moveTo(POND.x - 66, POND.y - 34);
    ctx.lineTo(POND.x - 64, POND.y - 66);
    ctx.stroke();
    ctx.fillStyle = "#3d2c17";
    ctx.font = "bold 14px Trebuchet MS, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("💧 Pond — click to refill can", POND.x, POND.y + POND.ry + 22);
    if (state.canWater < CAN_MAX) {
      ctx.fillStyle = "#a06a00";
      ctx.font = "bold 13px Trebuchet MS, sans-serif";
      ctx.fillText("Can is low! (" + state.canWater + "/" + CAN_MAX + ")", POND.x, POND.y + POND.ry + 42);
    }
  }

  function drawButterfly(ctx, time) {
    var bx = 760 + Math.sin(time * 0.0006) * 60;
    var by = 180 + Math.cos(time * 0.0011) * 30;
    var flap = Math.sin(time * 0.02) * 0.6;
    ctx.fillStyle = "#ff9ecf";
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(flap * 0.3);
    ctx.beginPath();
    ctx.ellipse(-6, 0, 8, 5, -0.5 - flap * 0.3, 0, Math.PI * 2);
    ctx.ellipse(6, 0, 8, 5, 0.5 + flap * 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#3d2c17";
    ctx.fillRect(-1, -6, 2, 12);
    ctx.restore();
  }

  function drawWateringCan(ctx, x, y) {
    // The can in hand, drawn at the cursor.
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = "#5b8c5a";
    roundRect(ctx, -16, -14, 34, 26, 6);
    ctx.fill();
    ctx.fillStyle = "#4a7a49";
    ctx.beginPath();
    ctx.moveTo(18, -6);
    ctx.lineTo(34, 2);
    ctx.lineTo(30, 8);
    ctx.lineTo(16, 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#7ec8e8";
    ctx.beginPath();
    ctx.arc(36, 6, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#3d2c17";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(-20, -2, 10, Math.PI * 0.6, Math.PI * 1.7);
    ctx.stroke();
    ctx.restore();
  }

  function drawSplash(ctx, splash, time) {
    if (!splash) return;
    var age = time - splash.at;
    if (age > 700) return;
    var rect = plotRect(splash.col, splash.row);
    var cx = rect.x + rect.w / 2;
    var cy = rect.y + 30;
    ctx.fillStyle = "rgba(126,200,232," + (1 - age / 700) + ")";
    for (var i = 0; i < 8; i++) {
      var dx = Math.sin(i * 1.7) * 22 * (age / 700);
      var dy = (age / 700) * 46 + Math.cos(i * 2.3) * 6;
      ctx.beginPath();
      ctx.arc(cx + dx, cy + dy, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawGarden(ctx, state, ui, time) {
    ctx.clearRect(0, 0, 960, 600);
    drawSky(ctx, state, time);
    drawGrass(ctx, state);
    for (var row = 0; row < GARDEN_ROWS; row++) {
      for (var col = 0; col < GARDEN_COLS; col++) {
        var plot = plotAt(state, col, row);
        var hovered = ui.hover && ui.hover.col === col && ui.hover.row === row;
        drawPlot(ctx, state, plot, plotRect(col, row), hovered, time);
      }
    }
    drawPond(ctx, state, time);
    drawButterfly(ctx, time);
    drawSplash(ctx, ui.splash, time);
    // The tool in hand follows the cursor.
    if (ui.mouse && state.tool === "can") {
      drawWateringCan(ctx, ui.mouse.x + 14, ui.mouse.y - 6);
    } else if (ui.mouse && state.tool === "hand") {
      ctx.font = "26px sans-serif";
      ctx.textAlign = "left";
      ctx.fillText("✋", ui.mouse.x + 8, ui.mouse.y - 8);
    }
  }

  return {
    drawGarden: drawGarden,
    plotFromPoint: plotFromPoint,
    pointInPond: pointInPond,
    POND: POND,
  };
})();
