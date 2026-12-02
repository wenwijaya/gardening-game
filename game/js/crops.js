// Sunpetal Garden — crop and season definitions.
// Every crop pays off on its own schedule; the season's star crop sells for +50%.

var CROPS = {
  sunberry: {
    id: "sunberry",
    name: "Sunberry",
    emoji: "🍓",
    seedCost: 2,
    growDays: 2,
    sellPrice: 6,
    color: "#e8543f",
    darkColor: "#b03226",
    leafColor: "#3f9e4d",
    starSeason: "spring",
    blurb: "Fast · 2 days · 6 🪙",
  },
  starcarrot: {
    id: "starcarrot",
    name: "Starcarrot",
    emoji: "🥕",
    seedCost: 3,
    growDays: 3,
    sellPrice: 11,
    color: "#f08a1d",
    darkColor: "#b25e08",
    leafColor: "#4d8f3a",
    starSeason: "autumn",
    blurb: "Steady · 3 days · 11 🪙",
  },
  moonmelon: {
    id: "moonmelon",
    name: "Moonmelon",
    emoji: "🍈",
    seedCost: 6,
    growDays: 4,
    sellPrice: 20,
    color: "#7bc96f",
    darkColor: "#4d8f3a",
    leafColor: "#2f7a2e",
    starSeason: "summer",
    blurb: "Slow · 4 days · 20 🪙",
  },
  cloudbean: {
    id: "cloudbean",
    name: "Cloudbean",
    emoji: "🫘",
    seedCost: 8,
    growDays: 5,
    sellPrice: 28,
    color: "#c9a86a",
    darkColor: "#8a6d3b",
    leafColor: "#5b8c5a",
    starSeason: "winter",
    blurb: "Patient · 5 days · 28 🪙",
  },
};

var CROP_ORDER = ["sunberry", "starcarrot", "moonmelon", "cloudbean"];

var SEASONS = [
  { id: "spring", name: "Spring", emoji: "🌱", skyTop: "#aee2ff", skyBottom: "#e8f7d9", grass: "#7cc46a", starCrop: "sunberry" },
  { id: "summer", name: "Summer", emoji: "☀️", skyTop: "#8fd4ff", skyBottom: "#fdf3c0", grass: "#69b455", starCrop: "moonmelon" },
  { id: "autumn", name: "Autumn", emoji: "🍂", skyTop: "#ffd9a0", skyBottom: "#f7e3c0", grass: "#a8a04e", starCrop: "starcarrot" },
  { id: "winter", name: "Winter", emoji: "❄️", skyTop: "#cfe4f7", skyBottom: "#f2f6fa", grass: "#b9c9a8", starCrop: "cloudbean" },
];

var DAYS_PER_SEASON = 7;
var SEASON_GOAL_COINS = 120;

function cropById(id) {
  return CROPS[id] || null;
}

function seasonById(id) {
  for (var i = 0; i < SEASONS.length; i++) {
    if (SEASONS[i].id === id) return SEASONS[i];
  }
  return SEASONS[0];
}

function seasonOf(state) {
  return SEASONS[state.seasonIndex % SEASONS.length];
}

function isStarCrop(state, cropId) {
  return seasonOf(state).starCrop === cropId;
}

function sellPriceOf(state, cropId) {
  var crop = cropById(cropId);
  if (!crop) return 0;
  if (isStarCrop(state, cropId)) return Math.round(crop.sellPrice * 1.5);
  return crop.sellPrice;
}

// Growth stage of a plot: 0 seed, 1 sprout, 2 growing, 3 ripe.
function growthStage(plot) {
  if (!plot.crop) return -1;
  var crop = cropById(plot.crop);
  var frac = plot.growth / crop.growDays;
  if (frac >= 1) return 3;
  if (frac >= 0.66) return 2;
  if (frac >= 0.33) return 1;
  return 0;
}

function isRipe(plot) {
  return plot.crop !== null && growthStage(plot) === 3;
}
