// Sunpetal Garden — garden state and rules.
// Plots hold a crop, its growth in watered days, and soil moisture that
// carries between days: watered soil stays damp into tomorrow.

var GARDEN_COLS = 6;
var GARDEN_ROWS = 4;
var CAN_MAX = 12;

function createGardenState() {
  var plots = [];
  for (var i = 0; i < GARDEN_COLS * GARDEN_ROWS; i++) {
    plots.push({ crop: null, growth: 0, moisture: 0 });
  }
  return {
    coins: 20,
    day: 1,
    seasonIndex: 0,
    dayInSeason: 1,
    seeds: { sunberry: 6, starcarrot: 4, moonmelon: 2, cloudbean: 2 },
    basket: { sunberry: 0, starcarrot: 0, moonmelon: 0, cloudbean: 0 },
    plots: plots,
    canWater: CAN_MAX,
    tool: "can",
    selectedSeed: "sunberry",
    earnedThisSeason: 0,
    totalHarvested: 0,
    totalEarned: 0,
    message: "Welcome to Sunpetal Garden! Plant a seed to begin.",
    yearDone: false,
  };
}

function plotAt(state, col, row) {
  if (col < 0 || col >= GARDEN_COLS || row < 0 || row >= GARDEN_ROWS) return null;
  return state.plots[row * GARDEN_COLS + col];
}

function plantSeed(state, col, row) {
  var plot = plotAt(state, col, row);
  if (!plot) return { ok: false, text: "That is outside the beds." };
  if (plot.crop) return { ok: false, text: "Something already grows here." };
  var cropId = state.selectedSeed;
  if ((state.seeds[cropId] || 0) <= 0) {
    return { ok: false, text: "Out of " + cropById(cropId).name + " seeds — buy a seed pack!" };
  }
  state.seeds[cropId] -= 1;
  plot.crop = cropId;
  plot.growth = 0;
  AudioGarden.plant();
  return { ok: true, text: "Planted a " + cropById(cropId).name + " seed. Keep it watered!" };
}

function waterPlot(state, col, row) {
  var plot = plotAt(state, col, row);
  if (!plot) return { ok: false, text: "That is outside the beds." };
  if (state.canWater <= 0) {
    return { ok: false, text: "The can is empty — click the pond to refill it!" };
  }
  if (plot.moisture >= 2) return { ok: false, text: "This soil is already soaked." };
  state.canWater -= 1;
  plot.moisture = 2;
  AudioGarden.water();
  if (!plot.crop) return { ok: true, text: "Watered the soil. Now plant a seed in it!" };
  return { ok: true, text: "Watered the " + cropById(plot.crop).name + ". It will grow tonight." };
}

function harvestPlot(state, col, row) {
  var plot = plotAt(state, col, row);
  if (!plot) return { ok: false, text: "That is outside the beds." };
  if (!plot.crop) return { ok: false, text: "Nothing grows here yet." };
  if (!isRipe(plot)) {
    return { ok: false, text: "Not ripe yet — stage " + (growthStage(plot) + 1) + " of 4. Water it and wait." };
  }
  var cropId = plot.crop;
  state.basket[cropId] = (state.basket[cropId] || 0) + 1;
  state.totalHarvested += 1;
  plot.crop = null;
  plot.growth = 0;
  AudioGarden.harvest();
  return { ok: true, text: "Harvested a " + cropById(cropId).name + "! It is in your basket." };
}

function refillCan(state) {
  if (state.canWater >= CAN_MAX) return { ok: false, text: "The can is already full." };
  state.canWater = CAN_MAX;
  AudioGarden.water();
  return { ok: true, text: "Can refilled at the pond. Fresh water, ready to pour!" };
}

function buySeedPack(state) {
  if (state.coins < 5) return { ok: false, text: "A seed pack costs 5 🪙 — sell some harvest first!" };
  state.coins -= 5;
  for (var i = 0; i < CROP_ORDER.length; i++) {
    state.seeds[CROP_ORDER[i]] = (state.seeds[CROP_ORDER[i]] || 0) + 2;
  }
  AudioGarden.coins();
  return { ok: true, text: "Bought a seed pack: +2 of every seed!" };
}

function basketValue(state) {
  var total = 0;
  for (var i = 0; i < CROP_ORDER.length; i++) {
    total += (state.basket[CROP_ORDER[i]] || 0) * sellPriceOf(state, CROP_ORDER[i]);
  }
  return total;
}

function sellBasket(state) {
  var value = basketValue(state);
  if (value <= 0) return { ok: false, text: "Your basket is empty — harvest something ripe first!" };
  state.coins += value;
  state.earnedThisSeason += value;
  state.totalEarned += value;
  for (var i = 0; i < CROP_ORDER.length; i++) state.basket[CROP_ORDER[i]] = 0;
  AudioGarden.coins();
  var goal = state.earnedThisSeason >= SEASON_GOAL_COINS ? " Season goal reached! 🎉" : "";
  return { ok: true, text: "Sold the harvest for " + value + " 🪙." + goal };
}

// Advance one day: watered crops grow, moisture fades by one, the season
// rolls over every 7 days, and the can is topped up at dawn.
function endDay(state) {
  var grew = 0;
  var ripened = 0;
  for (var i = 0; i < state.plots.length; i++) {
    var plot = state.plots[i];
    if (plot.crop && plot.moisture > 0) {
      var wasRipe = isRipe(plot);
      plot.growth += 1;
      grew += 1;
      if (!wasRipe && isRipe(plot)) ripened += 1;
    }
    if (plot.moisture > 0) plot.moisture -= 1;
  }
  state.day += 1;
  state.dayInSeason += 1;
  if (state.dayInSeason > DAYS_PER_SEASON) {
    state.dayInSeason = 1;
    state.seasonIndex += 1;
    state.earnedThisSeason = 0;
    if (state.seasonIndex >= SEASONS.length) {
      state.seasonIndex = 0;
      state.yearDone = true;
    }
  }
  state.canWater = Math.min(CAN_MAX, state.canWater + 4);
  AudioGarden.day();
  var season = seasonOf(state);
  var text = "Day " + state.day + " — " + season.name + ". ";
  if (grew > 0) text += grew + " crop" + (grew > 1 ? "s" : "") + " grew overnight. ";
  if (ripened > 0) text += ripened + " ripened! Harvest them with the hand. ";
  if (grew === 0) text += "Nothing grew — dry soil does not grow crops. Water them! ";
  text += season.starCrop ? "This season's ★ crop is " + cropById(season.starCrop).name + " (+50%)." : "";
  if (state.yearDone) text += " A full year of gardening — you did it! 🌻";
  return { ok: true, text: text };
}
