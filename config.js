/* VG Cup page settings. Edit this file, then publish.
   The page only reads what ATMOS publishes (no login, nothing is written). */
export default {
  /* The event link from ATMOS: Scheduler → Event page → copy the link.
     Just the last part works too, e.g. 'vgcup2026'. */
  event: 'https://picklemanage.app/events/vgcup2026',

  /* The Firebase project of each ATMOS instance that runs a day of the event (its courts and live scores are there).
     Copy the two values from that instance's .env: VITE_FIREBASE_PROJECT_ID and VITE_FIREBASE_API_KEY.
     Days on more than one instance: add one line per instance, e.g. atmos2: { projectId: '…', apiKey: '…' }.
     Left empty, the page shows sample data on your computer, and "not set up yet" once published. */
  firebase: {
    atmos1: { projectId: 'atmos1-de74a', apiKey: 'AIzaSyCupkYOlxAvsJ4ZihmP4WxJ_zLVYbRdqZ0' },
    atmos2: { projectId: 'atmos2-551ba', apiKey: 'AIzaSyDMjJQL1rJB6t5szQW1afgnbZ6xd7yUDmw' },
  },

  /* Results sheet (results.html): the first game number printed for each day, in date order.
     Games inside a day are numbered 1, 2, 3… from there, in ATMOS order. A day left out continues from the day before. */
  gameNumberStarts: [1, 69, 213],

  /* Days whose schedule and scores are kept in a file (when ATMOS no longer publishes them).
     Standings and brackets still come live from that day's ATMOS session. */
  frozenDays: [
    // Day 3 was published into the Day 2 session and replaced its schedule; Day 2 was saved from the ATMOS game logs.
    { label: 'Day 2', date: '2026-12-12', instance: 'atmos2', sessionId: 'IlQEFSLjWw3qFuVFN3Is', file: 'data/day2.json' },
  ],
};
