// ===================== planer: the film „Wozu Pflöcke?“ – where it lies and how long it is (PFLOCKFILM) =====================
// Falko, 1.1.2027: he had never worked with a plan or with pegs and did not know what they are good for. So the film stands where the question comes up: in „So geht's“ (zeigen.js) and above
// the list to tick off on the phone (planer/abstecken.js). Its files lie in viz3/planer/schau/pflock/ (not beside the pictures of the loading
// screen: each .webp there is a chapter of it), the addresses are those of a page in …/planer/. How it is made: docs/planer/zeigen.md
//   dauer    in seconds, as it stands on the button; extra/planer-zeigen checks it against the file
export const PFLOCKFILM = {
  datei: 'schau/pflock/pflock.mp4',
  klein: 'schau/pflock/pflock-klein.mp4', // for a small screen, and for somebody who saves data
  poster: 'schau/pflock/pflock.webp',
  dauer: 28,
  untertitel: [
    ['de', 'Deutsch', 'schau/pflock/pflock.de.vtt'],
    ['en', 'English', 'schau/pflock/pflock.en.vtt'],
  ],
};
