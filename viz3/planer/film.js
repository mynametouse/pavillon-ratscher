// planer: where the product film lies that the first page offers („Film ansehen“, src/grund/ablage/film_fenster.js). This is the only place that knows it.
// Its files are too large for the code: they lie on a branch of their own, filme-planer, and are put beside the pages when the planner goes live, as planer/film/
// (.github/workflows/planer-live.yml; the sites on Cloudflare: erprobung.yml and erprobung/bauen.py, where one file may have 25 MB at most). How to change it: docs/planer/produktfilm.md
//   da: false   no film, and no button
export const FILM = {
  da: true,
  datei: 'film/planer.mp4',
  klein: 'film/planer-klein.mp4', // for a small screen, and for somebody who saves data
  poster: 'film/planer.webp',
  dauer: 134, // seconds
  // where one can jump to on the landing page (erprobung/startseite/setzen.py writes the buttons)
  kapitel: [
    [12, 'Adresse eingeben'],
    [36, 'Fertige Gärten'],
    [54, 'Hindurchgehen'],
    [66, 'Umbauen'],
    [75, 'Ein Bild mitbringen'],
    [96, 'Vier Jahreszeiten'],
    [108, 'Kosten und Plan'],
  ],
  untertitel: [
    ['de', 'Deutsch', 'film/planer.de.vtt'],
    ['en', 'English', 'film/planer.en.vtt'],
  ],
};
