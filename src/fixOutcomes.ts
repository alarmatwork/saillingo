// What was done with a reviewer's comment, by fix id (the id in the #fixes JSON). Comments often
// carry synonyms or facts that were taken into other places than the text the fix was made on,
// so the #fixes page and its PDF report show this note next to the comment.
// "Taken: …" when something from the comment is now in the app, "Not taken: …" with the reason.
export const FIX_OUTCOMES: Record<string, string> = {
  // Sven, 1 Dec 2026
  CcU3ESr8HnpKQBupDaIG: 'Taken: the gybe description now says a spinnaker or gennaker does not change sides by itself and has to be reset.',
  oRUIONosbNUk8EcrY5md: 'Taken: the running description now warns of an accidental gybe when the wind comes from right astern.',
  clHSPC7orlaPLnCawZ2s: 'Taken: the luff description now says it runs along the mast on the mainsail and along the stay on a headsail; "taagiliik" is accepted as an answer (Mereviki: "taagi- ehk eesliik").',
  aropoTba4XCFncnlTRlr: 'Taken: "kaiots" is shown as another name, and the list of lines became the new topic Mooring lines (vööriots, ahtriots, põikotsad, vöörispring, ahtrispring; pikiotsad and vedrutamine as search words).',
  hWPVAfdQoTc9I6FfhKKO: 'Taken: the fender description now says fenders can be made of rubber, plastic or cork.',
  OPNhAPsJtdos98GzuRU3: 'Taken: "leitvaagen" is shown as another name for the traveler.',
  ir5kUxcmqG4QFry3Edg4: 'Taken: the anchor chain description now says it is made of 25–27.5 m lengths called seekel, and the paid-out length is counted in them (Mereviki).',
  '7KUzPlpm7EdiGRaYmjVJ': 'Taken: checking "parduun" showed it is a fixed topmast stay in the dictionaries, so the running backstays are now "pakstaagid" and "parduun" is no longer used.',
  LOUgfgqmAA84EgokLZec: 'Not taken: the safety remark does not fit a one-line description of what the cockpit is.',
  QkbXpDLQuMpIU2P46G36: 'Not taken: "murdtaglas" and "topitaglas" are in no dictionary or term base.',
  wVbGGYZiC5syq81ThDEe: 'Not taken: a nice fact, but it does not help to learn the term.',
  '9E5AyKKZJjF8HJnrgOxJ': 'Taken: the mast description now says each mast of a boat with several masts has its own name, e.g. fokkmast, grootmast, besaanmast.',
  P1X1rEnR0Q54yikRxiut: 'Not taken: a nice fact, but it does not help to learn the term.',
  ztI6qh7GbrLso3JBAvmX: 'Taken: the figurehead (käilakuju) is now a sea fact with a drawing and a question, in the new topic "Kas teadsid? Vanad laevad".',
};
