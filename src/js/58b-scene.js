  /* ================= the scenery on top: real films =================
     Short films of real places in assets/scenery, next to the page: <name>.mp4, <name>-s.mp4 for phones, and <name>.jpg to show
     until the film is there. The end of each melts into its start. Where they're from is in assets/scenery/credits.md.
     After each name: the height to look at in a wide band, and its colours from top to bottom for the very first moment. */
  const SCENES = {
    morning: [["clouds", 40, "#FEFBA9, #9C7A58, #81736D"], ["lake", 42, "#A6B6F4, #4E556A, #62627D"], ["peak", 40, "#717572, #967867, #7A5A50"]],
    day: [["tea", 60, "#B1C0CB, #5C7A69, #4D6E3A"], ["coast", 45, "#73948D, #899089, #69635B"], ["mist", 60, "#CCCCE1, #5E5D6C, #23242A"], ["waves", 45, "#678391, #829BA1, #6F777C"]],
    evening: [["tree", 68, "#314668, #896F6B, #162505"], ["field", 42, "#C48A70, #6A492D, #3A2E18"], ["cliffs", 55, "#9BA5A8, #A29A87, #464241"], ["volcano", 62, "#9F7445, #805427, #583013"]],
    night: [["aurora", 62, "#003635, #044437, #0A2021"], ["galaxy", 62, "#1D4140, #3C5E4F, #131F1A"], ["stars", 60, "#97667C, #BE8671, #252413"]],
  };
  /* The one for now. It moves on every ten minutes, hour or day, at the same moment on all your devices. */
  function sceneNow() {
    const now = new Date(), h = now.getHours(), list = SCENES[h < 5 || h >= 20 ? "night" : h < 10 ? "morning" : h < 17 ? "day" : "evening"];
    return list[(Math.floor((now - now.getTimezoneOffset() * 6e4) / (state.settings.scene.every * 6e4)) + band.skip) % list.length];
  }

