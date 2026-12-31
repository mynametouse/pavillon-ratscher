// planer: where the product film lies that the first page offers („Film ansehen“, src/grund/ablage/film_fenster.js). This is the only place that knows it.
// On GitHub Pages the files come from the branch „filme“ (…/filme/); the sites on Cloudflare get them from erprobung/bauen.py, where one file may have 25 MB at most.
//   da: false   there is no film yet, and no button
export const FILM = {
  da: false,
  datei: '../filme/planer.mp4',
  poster: '../filme/planer.webp',
  dauer: 134, // seconds
  untertitel: [['de', 'Deutsch', '../filme/planer.de.vtt']],
};
