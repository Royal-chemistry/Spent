/* Themes. Each one is ten colours per mode plus a few type and shape settings; every other token is derived from those.
   This runs before the page is drawn, so a returning visitor never sees a flash of the wrong theme. */
(() => {
  const SYS = '-apple-system, BlinkMacSystemFont, "SF Pro Display", "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';
  const GEIST = '"Geist", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';
  const INTER = '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';
  const ARCHIVO = '"Archivo", "Helvetica Neue", Arial, sans-serif';
  const INSTRUMENT = '"Instrument Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  const BRICOLAGE = '"Bricolage Grotesque", "Trebuchet MS", "Segoe UI", sans-serif';
  const SERIF = '"Fraunces", "Iowan Old Style", Georgia, "Times New Roman", serif';
  const MONO = '"JetBrains Mono", ui-monospace, "SF Mono", Menlo, Consolas, monospace';

  const rgb = (hex) => { const n = parseInt(hex.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
  const alpha = (hex, a) => `rgba(${rgb(hex).join(", ")}, ${a})`;
  /* The two-colour themes share one recipe: a soft haze of both colours behind see-through cards.
     `deep` darkens the cards, `tint` lights the edges, `haze` runs down the page and `glow` holds the soft lights in it. */
  const duo = (d, l) => ({
    dark: {
      "--bg-raise": alpha(d.deep, .4), "--bg-card": alpha(d.deep, .5), "--bg-hover": alpha(d.tint, .13),
      "--line": alpha(d.tint, .14), "--line-strong": alpha(d.tint, .3), "--glass": alpha(d.deep, .6), "--scrim": alpha(d.deep, .62),
      "--field": alpha(d.deep, .46), "--sheet-bg": alpha(d.sheet, .88), "--opt-bg": d.sheet, "--series-2": d.mid,
      "--glass-edge": alpha(d.tint, .2), "--glass-hi": alpha(d.tint, .14),
      "--tint": "42%", "--tint-top": "26%", "--tint-ico": "62%", "--poster-floor": "rgba(255, 255, 255, .02)",
      "--mist-a": d.haze[0], "--mist-b": d.haze[1], "--mist-c": d.haze[2], "--mist-d": d.haze[3],
      "--mist-shaft": alpha(d.glow[0], .32), "--mist-shaft-2": alpha(d.tint, .12), "--mist-lav": alpha(d.glow[1], .34),
      "--mist-low": alpha(d.glow[0], .2), "--mist-ray": alpha(d.tint, .08), "--mist-vig": alpha(d.deep, .74), "--grain": ".26", "--grain-blend": "overlay",
    },
    light: {
      "--bg-raise": "rgba(255, 255, 255, .46)", "--bg-card": "rgba(255, 255, 255, .6)", "--bg-hover": "rgba(255, 255, 255, .8)",
      "--line": alpha(l.ink, .13), "--line-strong": alpha(l.ink, .28), "--glass": alpha(l.haze[3], .7), "--scrim": alpha(l.ink, .38),
      "--field": "rgba(255, 255, 255, .66)", "--sheet-bg": alpha(l.sheet, .92), "--opt-bg": "#FFFFFF", "--series-2": l.mid,
      "--good": "#066B40", "--good-soft": "rgba(6, 107, 64, .12)",
      "--glass-edge": "rgba(255, 255, 255, .7)", "--glass-hi": "rgba(255, 255, 255, .8)",
      "--tint": "86%", "--tint-top": "76%", "--tint-ico": "86%", "--poster-floor": alpha(l.ink, .46),
      "--mist-a": l.haze[0], "--mist-b": l.haze[1], "--mist-c": l.haze[2], "--mist-d": l.haze[3],
      "--mist-shaft": "rgba(255, 255, 255, .72)", "--mist-shaft-2": "rgba(255, 255, 255, .5)", "--mist-lav": alpha(l.glow[0], .36),
      "--mist-low": alpha(l.glow[1], .36), "--mist-ray": "rgba(255, 255, 255, .38)", "--mist-vig": alpha(l.glow[0], .24), "--grain": ".36", "--grain-blend": "soft-light",
    },
  });

  // Colour order: page, raised, card, hover, text, text 2, text 3, accent, accent hover, text on accent.
  const SKINS = [
    { id: "oat", name: "Oat & Forest", note: "Oat milk and forest green", display: SERIF, text: INSTRUMENT, ls: .3, hero: 500, head: 500, brand: 700, numw: .58, r: [12, 18, 24], glass: true, duo: ["#F3EADB", "#1F4A31"],
      glow: { dark: ["rgba(96, 140, 104, .75)", "rgba(200, 178, 130, .4)"], light: ["rgba(255, 255, 255, .95)", "rgba(132, 158, 126, .7)"] },
      dark: ["#0C1811", "#16281D", "#1F3628", "#294433", "#F8F0E1", "#E5DECB", "#C9C7B3", "#EBDDBF", "#F8EED9", "#12251A"],
      light: ["#F3EADB", "#FBF6EC", "#E6DAC3", "#DACBAF", "#14261B", "#344839", "#47594B", "#1F4A31", "#2B6142", "#FBF5E9"],
      extra: duo({ deep: "#08130D", tint: "#EBDDBF", sheet: "#16281D", mid: "#8FAE93", haze: ["#0F2016", "#1F3D2B", "#183022", "#08130D"], glow: ["#6A9A74", "#3C6E4E"] },
        { ink: "#14261B", sheet: "#FBF6EC", mid: "#5F7A62", haze: ["#FBF6EC", "#E9DEC9", "#EBE3D0", "#F6EFE1"], glow: ["#86A080", "#C9B588"] }) },
    { id: "midnight", name: "Navy & Powder", note: "Midnight navy and powder blue", display: INSTRUMENT, text: INSTRUMENT, ls: .5, hero: 600, head: 600, brand: 700, numw: .6, r: [12, 18, 24], glass: true, duo: ["#B5D3EC", "#15284C"],
      glow: { dark: ["rgba(108, 154, 203, .7)", "rgba(52, 80, 143, .7)"], light: ["rgba(255, 255, 255, .95)", "rgba(132, 168, 214, .75)"] },
      dark: ["#070E1D", "#121D38", "#1B2A4C", "#25375F", "#F0F6FD", "#D4E1F0", "#B9CADF", "#B5D3EC", "#D2E5F6", "#0A1730"],
      light: ["#E4EEF7", "#F4F9FD", "#C9DCEE", "#B9D0E6", "#0C1A33", "#2C3E5B", "#40526F", "#15284C", "#21407A", "#EDF5FC"],
      extra: duo({ deep: "#050B19", tint: "#C3DCF1", sheet: "#121D38", mid: "#6F96C9", haze: ["#0A1429", "#13244A", "#0F1E3D", "#050B19"], glow: ["#6C9ACB", "#34508F"] },
        { ink: "#0C1A33", sheet: "#F1F7FC", mid: "#5B7AA6", haze: ["#F3F8FD", "#C8DBED", "#D2E2F1", "#E9F2FA"], glow: ["#7C9FD0", "#9DBEE0"] }) },
    { id: "blush", name: "Blush & Ink", note: "Blush pink and charcoal ink", display: BRICOLAGE, text: INSTRUMENT, ls: .6, hero: 700, head: 600, brand: 800, numw: .58, r: [12, 20, 28], glass: true, duo: ["#F6D3D3", "#2B2832"],
      glow: { dark: ["rgba(240, 170, 178, .6)", "rgba(150, 110, 130, .5)"], light: ["rgba(255, 255, 255, .95)", "rgba(236, 168, 176, .75)"] },
      dark: ["#121115", "#201D24", "#2C2831", "#38333E", "#FDF3F2", "#E9DBDD", "#D0C0C4", "#F4BEC1", "#FBD6D7", "#2A1B21"],
      light: ["#FAE9E8", "#FFF7F6", "#F3D3D3", "#EBC3C4", "#242229", "#47424C", "#5A535E", "#2B2832", "#443F4E", "#FDEDEC"],
      extra: duo({ deep: "#0D0C0F", tint: "#F7CFD1", sheet: "#201D24", mid: "#B08A93", haze: ["#1A171C", "#342C34", "#2A242B", "#0E0D10"], glow: ["#E89AA4", "#8A6676"] },
        { ink: "#242229", sheet: "#FFF4F3", mid: "#8A6B74", haze: ["#FFF5F4", "#F6D0D1", "#F8DCDB", "#FFF0EF"], glow: ["#E08F9C", "#F0B4B2"] }) },
    { id: "cinema", name: "Cinema", note: "Black, red and wide headlines", display: ARCHIVO, text: INSTRUMENT,
      dark: ["#09090B", "#131317", "#1C1C22", "#25252D", "#F4F4F6", "#A9A9B4", "#85858F", "#E11D2E", "#F43F4F", "#FFFFFF"],
      light: ["#FFFFFF", "#F4F4F6", "#EAEAEF", "#E2E2E9", "#0B0B10", "#52525E", "#6B6B77", "#D8102C", "#EE1F3A", "#FFFFFF"] },
    { id: "cupertino", name: "Cupertino", note: "Calm greys, blue and system type", display: SYS, text: SYS, ls: .5, hero: 700, head: 600, brand: 800, numw: .6, r: [10, 18, 26],
      dark: ["#000000", "#1C1C1E", "#2C2C2E", "#3A3A3C", "#F5F5F7", "#AEAEB2", "#8E8E93", "#0071E3", "#2B8DF5", "#FFFFFF"],
      light: ["#F5F5F7", "#FFFFFF", "#E8E8ED", "#DEDEE4", "#1D1D1F", "#515154", "#6A6A70", "#0068D1", "#0A7BF0", "#FFFFFF"] },
    { id: "aurora", name: "Aurora", note: "Deep green with a mint glow", display: BRICOLAGE, text: INSTRUMENT, ls: .6, numw: .58,
      dark: ["#06100D", "#0D1A16", "#14251F", "#1C3229", "#ECF7F2", "#9FBDB1", "#7D9A8E", "#34D399", "#5EE4B0", "#04130D"],
      light: ["#F3FAF6", "#FFFFFF", "#E1F0E8", "#D3E7DC", "#0A1F17", "#3F5B50", "#566E63", "#0B7A4B", "#0E9459", "#FFFFFF"] },
    { id: "ultraviolet", name: "Ultraviolet", note: "Indigo night, violet light", display: ARCHIVO, text: INSTRUMENT,
      dark: ["#0B0814", "#151026", "#1F1836", "#2A2147", "#F1EEFB", "#B1A9CC", "#8D85AB", "#7C4DEE", "#946BF5", "#FFFFFF"],
      light: ["#F7F5FF", "#FFFFFF", "#EBE6FB", "#DFD8F6", "#150F2B", "#4C4468", "#665E84", "#6D3FE0", "#7C4DEE", "#FFFFFF"] },
    { id: "ember", name: "Ember", note: "Warm charcoal and orange", display: BRICOLAGE, text: INSTRUMENT, ls: .6, numw: .58,
      dark: ["#100B08", "#1A130E", "#261C15", "#33261C", "#FBF3EC", "#C7B3A3", "#9E8A7A", "#FF8A3D", "#FFA366", "#1F0E02"],
      light: ["#FFF8F2", "#FFFFFF", "#F6E9DD", "#EEDCCC", "#23140A", "#5E4A3C", "#756051", "#C2500A", "#D9601A", "#FFFFFF"] },
    { id: "ledger", name: "Ledger", note: "Ink on paper, serif figures", display: SERIF, text: INSTRUMENT, ls: .3, hero: 600, head: 600, brand: 700, numw: .56, r: [4, 8, 12],
      dark: ["#11100C", "#1A1813", "#25221B", "#312D24", "#F3EEE1", "#BDB5A2", "#968E7B", "#8FD4B4", "#A9E2C7", "#0A1A12"],
      light: ["#F6F3EA", "#FFFDF7", "#EBE6D8", "#E0DACA", "#1B1A16", "#565243", "#6E6957", "#1F5F4A", "#287A5F", "#FFFFFF"] },
    { id: "terminal", name: "Terminal", note: "Green phosphor, monospace", display: MONO, text: MONO, ls: 0, hero: 700, head: 700, brand: 800, numw: .66, r: [3, 5, 8],
      dark: ["#040704", "#0A100A", "#111A11", "#182418", "#D8F5D8", "#8FBF8F", "#709A70", "#3DDC84", "#6BE9A3", "#021207"],
      light: ["#F1F6EE", "#FBFDF9", "#E2EBDD", "#D5E0CF", "#0B1A0B", "#3C553C", "#536B53", "#0B6E32", "#0E8A3F", "#FFFFFF"] },
    { id: "sakura", name: "Sakura", note: "Soft pink, rounder corners", display: BRICOLAGE, text: INSTRUMENT, ls: .6, numw: .58, r: [12, 20, 30],
      dark: ["#130A0F", "#1E1118", "#2A1822", "#37202D", "#FBEFF4", "#CDAEBC", "#A68998", "#F472B6", "#F892C6", "#2A0A1A"],
      light: ["#FFF5F9", "#FFFFFF", "#FAE4EE", "#F3D5E3", "#2A0F1C", "#6B4658", "#825D70", "#C2256E", "#D63B83", "#FFFFFF"] },
    { id: "graphite", name: "Graphite", note: "No colour, just contrast", display: ARCHIVO, text: INSTRUMENT,
      dark: ["#0C0C0C", "#161616", "#202020", "#2B2B2B", "#F2F2F2", "#ABABAB", "#878787", "#F2F2F2", "#FFFFFF", "#0C0C0C"],
      light: ["#FAFAFA", "#FFFFFF", "#EDEDED", "#E2E2E2", "#111111", "#555555", "#6B6B6B", "#111111", "#333333", "#FFFFFF"] },
    /* Glass: a fixed, grainy blue haze behind see-through surfaces. The colour arrays here are for previews and for
       the few places that need a solid colour; `extra` replaces the surface tokens with translucent ones. */
    { id: "mist", name: "Mist", note: "Grainy blue haze, frosted glass", display: INSTRUMENT, text: INSTRUMENT, ls: .5, hero: 600, head: 600, brand: 700, numw: .6, r: [12, 18, 24], glass: true,
      glow: { dark: ["rgba(104, 142, 186, .8)", "rgba(112, 106, 162, .6)"], light: ["rgba(255, 255, 255, .95)", "rgba(186, 180, 224, .75)"] },
      dark: ["#090D14", "#1B2535", "#2A3850", "#33425A", "#F4F7FB", "#DAE2EB", "#C2CCD8", "#E4ECF7", "#FFFFFF", "#0B1220"],
      light: ["#E8EDF3", "#F4F7FA", "#D5DEE8", "#C9D4E0", "#0D1622", "#2C3746", "#3F4A56", "#1B2E47", "#26405F", "#FFFFFF"],
      extra: {
        dark: {
          "--bg-raise": "rgba(9, 14, 22, .38)", "--bg-card": "rgba(9, 14, 22, .52)", "--bg-hover": "rgba(255, 255, 255, .1)",
          "--line": "rgba(255, 255, 255, .13)", "--line-strong": "rgba(255, 255, 255, .26)", "--glass": "rgba(8, 12, 19, .5)", "--scrim": "rgba(2, 4, 8, .5)",
          "--field": "rgba(4, 8, 14, .4)", "--sheet-bg": "rgba(13, 19, 30, .68)", "--opt-bg": "#121A27", "--series-2": "#6F98CF",
          "--glass-edge": "rgba(255, 255, 255, .17)", "--glass-hi": "rgba(255, 255, 255, .12)",
          "--tint": "42%", "--tint-top": "26%", "--tint-ico": "62%", "--poster-floor": "rgba(255, 255, 255, .02)",
          "--mist-a": "#0A0F17", "--mist-b": "#1A2638", "--mist-c": "#152031", "--mist-d": "#07090E",
          "--mist-shaft": "rgba(104, 142, 186, .4)", "--mist-shaft-2": "rgba(122, 158, 200, .24)", "--mist-lav": "rgba(112, 106, 162, .34)",
          "--mist-low": "rgba(84, 104, 150, .26)", "--mist-ray": "rgba(158, 190, 228, .11)", "--mist-vig": "rgba(3, 5, 9, .8)", "--grain": ".32", "--grain-blend": "overlay",
        },
        light: {
          "--bg-raise": "rgba(255, 255, 255, .42)", "--bg-card": "rgba(255, 255, 255, .58)", "--bg-hover": "rgba(255, 255, 255, .72)",
          "--line": "rgba(16, 28, 46, .12)", "--line-strong": "rgba(16, 28, 46, .24)", "--glass": "rgba(236, 241, 247, .6)",
          "--field": "rgba(255, 255, 255, .58)", "--sheet-bg": "rgba(240, 244, 249, .76)", "--opt-bg": "#FFFFFF", "--series-2": "#5E7798",
          "--good": "#066B40", "--good-soft": "rgba(6, 107, 64, .12)", "--bad": "#BC0F2B",
          "--glass-edge": "rgba(255, 255, 255, .6)", "--glass-hi": "rgba(255, 255, 255, .7)",
          "--tint": "86%", "--tint-top": "76%", "--tint-ico": "86%", "--poster-floor": "rgba(12, 18, 28, .46)",
          "--mist-a": "#EEF2F7", "--mist-b": "#D3DDE9", "--mist-c": "#DAE1EB", "--mist-d": "#EDF0F5",
          "--mist-shaft": "rgba(255, 255, 255, .72)", "--mist-shaft-2": "rgba(255, 255, 255, .5)", "--mist-lav": "rgba(186, 180, 224, .42)",
          "--mist-low": "rgba(170, 190, 222, .35)", "--mist-ray": "rgba(255, 255, 255, .4)", "--mist-vig": "rgba(118, 136, 164, .3)", "--grain": ".42", "--grain-blend": "soft-light",
        },
      } },
    /* The planner's own look: deep magenta with softly glowing cards and italic serif headings. */
    { id: "magenta", name: "Magenta", note: "Deep pink glow, soft serif headings", display: SERIF, text: INSTRUMENT, ls: .3, hero: 500, head: 500, brand: 700, numw: .58, r: [14, 20, 26], glass: true,
      glow: { dark: ["rgba(255, 92, 168, .75)", "rgba(150, 60, 190, .55)"], light: ["rgba(255, 255, 255, .95)", "rgba(255, 160, 204, .75)"] },
      dark: ["#2B0A1F", "#3D1230", "#4A1438", "#5C1E47", "#FFF6FB", "#F0CFE0", "#DDB0C8", "#FFD9EA", "#FFFFFF", "#4A0E33"],
      light: ["#FDEAF3", "#FFF7FB", "#F9D9E8", "#F3C9DD", "#3A0B26", "#6B2A4C", "#7D3C5E", "#A3195B", "#BF2670", "#FFFFFF"],
      extra: {
        dark: {
          "--rose": "#FF6FAF", "--rose-ink": "#3A0624", "--head-style": "italic", "--lf-edge": "rgba(255, 150, 200, .26)", "--lf-glow": "0 14px 44px -22px rgba(255, 86, 160, .5)", "--lf-card-solid": "#4A1438",
          "--bg-raise": "rgba(50, 9, 35, .5)", "--bg-card": "rgba(255, 140, 195, .13)", "--bg-hover": "rgba(255, 176, 214, .17)",
          "--line": "rgba(255, 200, 226, .14)", "--line-strong": "rgba(255, 200, 226, .34)", "--glass": "rgba(43, 10, 31, .62)", "--scrim": "rgba(20, 2, 13, .6)",
          "--field": "rgba(32, 4, 22, .42)", "--sheet-bg": "rgba(66, 16, 49, .86)", "--opt-bg": "#3D1230", "--series-2": "#C58AAE",
          "--glass-edge": "rgba(255, 170, 212, .26)", "--glass-hi": "rgba(255, 214, 234, .16)",
          "--tint": "42%", "--tint-top": "26%", "--tint-ico": "62%", "--poster-floor": "rgba(255, 255, 255, .02)",
          "--mist-a": "#3A0B2A", "--mist-b": "#5A1240", "--mist-c": "#430D31", "--mist-d": "#240617",
          "--mist-shaft": "rgba(226, 58, 138, .42)", "--mist-shaft-2": "rgba(255, 120, 182, .2)", "--mist-lav": "rgba(142, 52, 170, .34)",
          "--mist-low": "rgba(214, 48, 118, .3)", "--mist-ray": "rgba(255, 168, 210, .07)", "--mist-vig": "rgba(22, 2, 14, .66)", "--grain": ".2", "--grain-blend": "overlay",
        },
        light: {
          "--rose": "#C2256E", "--rose-ink": "#FFFFFF", "--head-style": "italic", "--lf-edge": "rgba(194, 37, 110, .2)", "--lf-glow": "0 14px 40px -24px rgba(194, 37, 110, .4)", "--lf-card-solid": "#FBE3EE",
          "--bg-raise": "rgba(255, 255, 255, .5)", "--bg-card": "rgba(255, 255, 255, .62)", "--bg-hover": "rgba(255, 255, 255, .86)",
          "--line": "rgba(122, 20, 74, .13)", "--line-strong": "rgba(122, 20, 74, .32)", "--glass": "rgba(253, 234, 243, .72)",
          "--field": "rgba(255, 255, 255, .7)", "--sheet-bg": "rgba(255, 243, 249, .92)", "--opt-bg": "#FFFFFF", "--series-2": "#A8648A",
          "--good": "#066B40", "--good-soft": "rgba(6, 107, 64, .12)",
          "--glass-edge": "rgba(255, 255, 255, .7)", "--glass-hi": "rgba(255, 255, 255, .8)",
          "--tint": "86%", "--tint-top": "76%", "--tint-ico": "86%", "--poster-floor": "rgba(40, 6, 26, .46)",
          "--mist-a": "#FFF1F7", "--mist-b": "#FBD3E5", "--mist-c": "#FBDDEA", "--mist-d": "#FFF0F6",
          "--mist-shaft": "rgba(255, 255, 255, .7)", "--mist-shaft-2": "rgba(255, 255, 255, .5)", "--mist-lav": "rgba(224, 176, 236, .4)",
          "--mist-low": "rgba(255, 158, 200, .32)", "--mist-ray": "rgba(255, 255, 255, .35)", "--mist-vig": "rgba(214, 120, 166, .22)", "--grain": ".3", "--grain-blend": "soft-light",
        },
      } },
  ];

  /* The two themes that change the whole app, not only its colours (`whole`). Their layout is in dash.css. */
  SKINS.push(
    { id: "lifeos", whole: true, name: "Life OS", note: "Dark dashboard with warm orange", display: GEIST, text: GEIST, ls: .9, hero: 600, head: 600, brand: 700, numw: .6, r: [12, 18, 24],
      dark: ["#0E0D0C", "#1A1816", "#1C1A18", "#2A2724", "#F6F2ED", "#BDB5AC", "#9D958B", "#FF8A3D", "#FFA566", "#1F0E02"],
      light: ["#F8F5F2", "#FFFFFF", "#FFFFFF", "#F1EBE5", "#1D1814", "#574E46", "#6E645B", "#BE4C09", "#D65B13", "#FFFFFF"],
      extra: { dark: { "--field": "#131210", "--sheet-bg": "#1A1816", "--opt-bg": "#1A1816" }, light: { "--field": "#FFFFFF" } } },
    { id: "crm", whole: true, name: "Emberwell CRM", note: "Clean business dashboard", display: INTER, text: INTER, ls: .8, hero: 650, head: 620, brand: 700, numw: .6, r: [8, 10, 14],
      dark: ["#0F1012", "#17181B", "#17181B", "#232529", "#F3F4F6", "#B4B8C0", "#959AA4", "#FF7D47", "#FF9A6E", "#260D02"],
      light: ["#F6F6F7", "#FFFFFF", "#FFFFFF", "#F0F0F2", "#16171A", "#4C505A", "#646974", "#C9430D", "#E04F13", "#FFFFFF"],
      extra: { dark: { "--field": "#121316", "--sheet-bg": "#17181B", "--opt-bg": "#17181B" }, light: { "--field": "#FFFFFF" } } },
  );

  /* Night is each theme's dark side in lamplight: warmer, dimmer, and with its quieter text lifted so it stays readable. */
  const LAMP = [.78, .66, .52];
  const lamp = (c) => c.map((v, i) => { const l = v / 255, lin = (l <= .04045 ? l / 12.92 : ((l + .055) / 1.055) ** 2.4) * LAMP[i]; return Math.round(255 * (lin <= .0031308 ? lin * 12.92 : 1.055 * lin ** (1 / 2.4) - .055)); });
  const toNight = (v) => String(v).replace(/#[\dA-F]{6}\b/gi, (h) => "#" + lamp(rgb(h)).map((n) => n.toString(16).padStart(2, "0")).join("").toUpperCase())
    .replace(/rgba\((\d+), (\d+), (\d+),/g, (_, r, g, b) => `rgba(${lamp([+r, +g, +b]).join(", ")},`);
  const mix = (a, b, t) => "#" + rgb(a).map((v, i) => Math.round(v + (rgb(b)[i] - v) * t).toString(16).padStart(2, "0")).join("").toUpperCase();
  for (const k of SKINS) {
    const d = k.dark;
    k.night = [...d.slice(0, 5), mix(d[5], d[4], .5), mix(d[6], d[4], .45), mix(d[7], d[4], .15), mix(d[8], d[4], .15)].map(toNight).concat(d[9]);
    if (k.glow) k.glow.night = k.glow.dark.map(toNight);
  }
  function tokens(c, mode) {
    const [bg, raise, card, hover, fg, fg2, fg3, accent, accentHi, ink] = c;
    const dark = mode === "dark";
    return {
      "--bg": bg, "--bg-raise": raise, "--bg-card": card, "--bg-hover": hover,
      "--line": alpha(fg, dark ? .09 : .1), "--line-strong": alpha(fg, dark ? .22 : .24),
      "--fg": fg, "--fg-2": fg2, "--fg-3": fg3,
      "--accent": accent, "--accent-hi": accentHi, "--accent-ink": ink, "--accent-soft": alpha(accent, dark ? .2 : .12),
      "--good": dark ? "#42D893" : "#066B40", "--good-soft": dark ? "rgba(66, 216, 147, .14)" : "rgba(8, 122, 73, .1)",
      "--warn": dark ? "#F7B538" : "#8F5000", "--warn-soft": dark ? "rgba(247, 181, 56, .15)" : "rgba(200, 120, 0, .13)",
      "--bad": dark ? "#FF6B7A" : "#C8102E", "--bad-soft": dark ? "rgba(255, 107, 122, .16)" : "rgba(200, 16, 46, .1)", "--bad-ink": dark ? "#2A0509" : "#FFFFFF",
      "--glass": alpha(bg, dark ? .74 : .8), "--scrim": dark ? "rgba(0, 0, 0, .6)" : "rgba(10, 10, 20, .4)",
      "--shadow": dark ? "0 28px 60px -22px rgba(0, 0, 0, .85)" : "0 28px 60px -26px rgba(20, 20, 45, .35)",
      "--field": bg, "--sheet-bg": raise, "--opt-bg": raise, "--series-2": fg3,
    };
  }
  function skinCSS(k) {
    const sel = `:root[data-skin="${k.id}"]`;
    const list = (o, end) => Object.entries(o).map(([p, v]) => `${p}:${v}`).join(";") + end;
    const colours = (mode) => list({ ...tokens(k[mode], mode), ...(k.extra?.[mode] || {}) }, `;color-scheme:${mode}`);
    const night = () => {
      const o = tokens(k.dark, "dark"), n = tokens(k.night, "dark"), out = { ...o, ...(k.extra?.dark || {}) };
      for (const p in out) out[p] = toNight(out[p]);
      for (const p of ["--good", "--warn", "--bad"]) out[p] = toNight(mix(o[p], "#FFFFFF", .2));
      for (const p of ["--fg-2", "--fg-3", "--accent", "--accent-hi", "--accent-ink", "--accent-soft"]) out[p] = n[p];
      return list({ ...out, "--tint": "32%", "--tint-top": "19%", "--tint-ico": "48%" }, ";color-scheme:dark");
    };
    const r = k.r || [8, 14, 22];
    const shape = `--font-display:${k.display};--font-text:${k.text};--ls:${k.ls ?? 1};--w-hero:${k.hero || 800};--w-head:${k.head || 700};--w-brand:${k.brand || 900};--num-w:${k.numw || .64};--r-s:${r[0]}px;--r-m:${r[1]}px;--r-l:${r[2]}px`;
    return `${sel}{${shape};${colours("dark")}}\n@media (prefers-color-scheme: light){${sel}:not([data-theme="dark"]){${colours("light")}}}\n${sel}[data-theme="light"]{${colours("light")}}\n${sel}[data-theme="dark"]{${colours("dark")}}\n${sel}[data-night]{${night()}}`;
  }

  const style = document.createElement("style");
  style.id = "skins";
  style.textContent = SKINS.map(skinCSS).join("\n");
  document.currentScript.insertAdjacentElement("afterend", style);

  // The fonts load without holding up the page, and are used once they're here
  const fonts = document.querySelector('link[media="print"]');
  const useFonts = () => { fonts.media = "all"; };
  if (fonts.sheet) useFonts(); else fonts.addEventListener("load", useFonts);

  const root = document.documentElement;
  const hostTheme = root.getAttribute("data-theme");
  let settings = {}, saved = {};
  try { saved = JSON.parse(localStorage.getItem("spent.v2") || "null") || {}; settings = saved.settings || {}; } catch { settings = {}; }
  // Which of the three themes. Kaizen has its own colours, planner look and mode below; the other two are one look each, with a mode of their own (see THEMES in 10-model.js)
  const ui = settings.look >= 3 && ["kaizen", "crm"].includes(settings.ui) ? settings.ui : "lifeos";
  // In Kaizen the default look is Mist in dark mode, also for anyone still on the old default (Cinema, matching the device)
  const oldDefault = !settings.look && (settings.skin || "cinema") === "cinema" && (settings.mode || "system") === "system";
  const mist = SKINS.find((k) => k.id === "mist") || SKINS[0];
  const planner = !/^#(home|activity|expenses|recurring|wallet|plan|invest|insights|add)(\/|$)/.test(location.hash) && saved.life?.set?.look !== "app" && SKINS.find((k) => k.id === "magenta");
  const skin = SKINS.find((k) => k.id === ui) || planner || (oldDefault ? mist : SKINS.find((k) => k.id === settings.skin && !k.whole) || mist);
  const mode = ui !== "kaizen" ? settings.uim?.[ui] || (ui === "crm" ? "light" : "dark") : oldDefault ? "dark" : settings.mode;
  root.setAttribute("data-ui", ui);
  root.setAttribute("data-skin", skin.id);
  if (skin.glass) root.setAttribute("data-glass", "");
  if (mode === "dark" || mode === "light") root.setAttribute("data-theme", mode);
  if (mode === "night") { root.setAttribute("data-theme", "dark"); root.setAttribute("data-night", ""); }
  window.__spent = { SKINS, tokens, hostTheme };
})();
