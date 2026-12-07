// Sample data used while the Django club/episode/comment endpoints are being built.
// Audio files are public sample MP3s so the player can be tested end to end.
const sample = (n) => `https://www.soundhelix.com/examples/mp3/SoundHelix-Song-${n}.mp3`;
const days = (n) => new Date(Date.now() - n * 864e5).toISOString();
const inDays = (n) => new Date(Date.now() + n * 864e5).toISOString();

export const ME = '__me__'; // replaced by the logged-in user at read time

export const podcasts = [
  { id: 'p1', title: 'Hardcore History', author: 'Goalhanger' },
  { id: 'p2', title: 'World History', author: 'Open Lectures' },
  { id: 'p3', title: 'Central Asian History', author: 'Steppe Stories' },
  { id: 'p4', title: 'The History of Wars', author: 'Battle Notes' },
  { id: 'p5', title: 'The Rest is History', author: 'Goalhanger' },
  { id: 'p6', title: 'History Extra', author: 'Immediate Media' },
  { id: 'p7', title: 'Serial', author: 'Serial Productions' },
  { id: 'p8', title: 'Science Fridays', author: 'WNYC' },
  { id: 'p9', title: 'Hidden Brain', author: 'Hidden Brain Media' },
];

export const episodesByPodcast = {
  p1: [
    { id: 'e12', number: 2, title: 'The Silk Road. Part 2', publishedAt: '2026-10-30', durationSec: 2832, audioUrl: "https://traffic.libsyn.com/secure/christianhistoryalmanac/CHA_2026_Nov30.mp3?dest-id=1192955" },
    { id: 'e11', number: 1, title: 'The Silk Road. Part 1', publishedAt: '2026-09-20', durationSec: 2710, audioUrl: "https://podtrac.com/pts/redirect.mp3/traffic.omny.fm/d/clips/e73c998e-6e60-432f-8610-ae210140c5b1/58e85be7-dbb5-4043-afed-af80014dc0b3/cf3856ce-4bb7-44c9-a660-b5140052ea23/audio.mp3?utm_source=Podcast&in_playlist=27143354-63aa-4ac5-965d-af80014dc0d3" },
  ],
  p5: [
    { id: 'e51', number: 16, title: 'The Fall of Constantinople', publishedAt: '2026-10-28', durationSec: 3120, audioUrl: "https://episodes.captivate.fm/episode/b1e393c1-188e-416b-a287-4b87f0225cbc.mp3" },
    { id: 'e50', number: 15, title: 'Genghis Khan', publishedAt: '2026-10-14', durationSec: 2990, audioUrl: "https://traffic.libsyn.com/secure/wintoday/522_MIX.mp3?dest-id=354435" },
  ],
  p7: [
    { id: 'e71', number: 3, title: 'Leakin Park', publishedAt: '2026-08-02', durationSec: 2400, audioUrl: "https://mcdn.podbean.com/mf/web/pmby9eauj5uxfg2w/Cooking_Your_Way_Through_Perfect_Thanksgiving_9u45z.m4a" },
  ],
};
// Every other podcast gets two generic episodes.
podcasts.forEach((p, i) => {
  episodesByPodcast[p.id] ??= [
    { id: `${p.id}e2`, number: 2, title: `${p.title}: Episode 2`, publishedAt: '2026-11-01', durationSec: 1800, audioUrl: sample(6 + (i % 4)) },
    { id: `${p.id}e1`, number: 1, title: `${p.title}: Episode 1`, publishedAt: '2026-10-01', durationSec: 1750, audioUrl: sample(6 + (i % 4)) },
  ];
});

const ep = (podcastId, episodeId, addedBy, addedAt) => {
  const p = podcasts.find((x) => x.id === podcastId);
  const e = episodesByPodcast[podcastId].find((x) => x.id === episodeId);
  return { ...e, id: `ce-${episodeId}`, episodeId: e.id, podcastTitle: p.title, author: p.author, addedBy, addedAt };
};

export const clubs = [
  {
    id: 'community', name: 'Community', isPublic: true, role: 'member', memberCount: 1240,
    episodes: [ep('p1', 'e11', 'Moderator', days(30))],
    members: [],
  },
  {
    id: 'c2', name: 'True Crime Junkies', isPublic: false, role: 'member', memberCount: 6,
    episodes: [ep('p7', 'e71', 'Tony', days(12))],
    members: [],
  },
  {
    id: 'c3', name: 'History Buffs', isPublic: false, role: 'admin', memberCount: 6,
    invite: { url: `${location.origin}/join/8234bf0a1c`, expiresAt: inDays(7) },
    episodes: [ep('p1', 'e12', 'Jasmine', days(5)), ep('p5', 'e51', 'Jasmine', days(13))],
    members: [
      { id: ME, displayName: 'Jasmine Tuiachieva', role: 'admin' },
      { id: 'u2', displayName: 'Tony Cervantes', role: 'member' },
      { id: 'u3', displayName: 'Bryan', role: 'member' },
      { id: 'u4', displayName: 'Chris Peredereyev', role: 'member' },
      { id: 'u5', displayName: 'Aida K', role: 'member' },
      { id: 'u6', displayName: 'Sam Patel', role: 'member' },
    ],
  },

  {
    // Example of a club its admin deleted: members still see it, greyed out, at the bottom.
    id: 'c4', name: 'Science Fridays', isPublic: false, role: 'member', memberCount: 4,
    isDeleted: true, deletedAt: days(2),
    episodes: [],
    members: [],
  },

];

let nextId = 100;
export const newId = (prefix) => `${prefix}${nextId++}`;

const c = (id, name, t, text, replies = []) => ({ id, author: { id: name === 'Me' ? ME : name, displayName: name }, timestampSec: t, text, createdAt: days(1), replies });

// Comments per club episode. Timestamps fall inside the sample MP3 (about 6 minutes)
// so hidden/visible behaviour can be seen while testing.
export const reported = new Set(); // comment ids the current user has reported

export const comments = {
  // Community club (public): other people's comments show a red report flag.
  'ce-e11': [
    c('m1', 'Hist_teacher154', 25, 'So interesting to learn!'),
    c('m2', 'Ali', 60, "I didn't know he was born there", [c('m3', 'Aida', 60, 'same, wow!')]),
    c('m4', 'Me', 95, 'I like learning history too!'),
    c('m5', 'Aida', 140, 'This intro music is so good'),
    c('m6', 'Sam', 230, 'Who else is listening on the train?'),
  ],

  'ce-e12': [
    c('k1', 'Aida', 20, 'This intro music is so good'),
    c('k2', 'Me', 45, 'Yeah, I liked it too'),
    c('k3', 'Sam', 70, "I didn't see that coming!", [c('k4', 'Aida', 70, 'same, wow!')]),
    c('k5', 'Tony', 150, 'The part about the caravans is wild'),
    c('k6', 'Bryan', 200, 'Wait, they traded silk for horses??'),
    c('k7', 'Aida', 300, 'Best episode so far'),
  ],
};
