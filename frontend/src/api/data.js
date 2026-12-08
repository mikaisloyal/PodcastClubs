import { api } from './client';
import { MOCK_DATA } from './config';
import * as db from './mockData';

/*
 * Every screen talks to the backend only through these functions.
 * MOCK_DATA=true -> sample data in mockData.js; false -> Django (docs/API_CONTRACT.md).
 * Field names on the frontend are camelCase; the real version converts from Django's snake_case.
 */

let me = { id: 'me', displayName: 'Me' };
export function setDataUser(user) { if (user) me = user; }

const wait = (ms = 250) => new Promise((r) => setTimeout(r, ms));
const clone = (x) => JSON.parse(JSON.stringify(x));
const fixMe = (x) => JSON.parse(JSON.stringify(x).replaceAll(`"${db.ME}"`, JSON.stringify(me.id)));
const notFound = () => { const e = new Error('Not found'); e.status = 404; throw e; };
const findClub = (id) => db.clubs.find((c) => c.id === id) || notFound();

/* ---------------- mock implementation ---------------- */

const mock = {
  async listMyClubs() {
    await wait();
    return db.clubs.map(({ episodes, members, invite, ...c }) => ({
      ...c,
      nowListening: episodes[0] ? { podcastTitle: episodes[0].podcastTitle, number: episodes[0].number } : null,
    }));
  },
  async createClub(name) {
    await wait();
    const club = {
      id: db.newId('c'), name, isPublic: false, role: 'admin', memberCount: 1, episodes: [],
      invite: { url: `${location.origin}/join/${Math.random().toString(16).slice(2, 12)}`, expiresAt: new Date(Date.now() + 7 * 864e5).toISOString() },
      members: [{ id: db.ME, displayName: me.displayName, role: 'admin' }],
    };
    db.clubs.push(club);
    return clone(club);
  },
  async joinByInvite(code) {
    await wait();
    if (!/^[a-z0-9]{6,}$/i.test(code)) throw new Error('This invite link is invalid or has expired.');
    const club = db.clubs.find((c) => c.invite?.url.endsWith(code));
    if (!club) throw new Error('This invite link is invalid or has expired.');
    return clone(club);
  },
  async getClub(clubId) {
    await wait();
    return fixMe(findClub(clubId));
  },
  async deleteClub(clubId) {
    await wait();
    const club = findClub(clubId);
    if (club.role !== 'admin') throw new Error('Only the club admin can delete this club.');
    club.isDeleted = true;
    club.deletedAt = new Date().toISOString();
  },
  async getInvite(clubId) {
    await wait();
    return clone(findClub(clubId).invite);
  },
  async listMembers(clubId) {
    await wait();
    return fixMe(findClub(clubId).members);
  },
  async removeMember(clubId, userId) {
    await wait();
    const club = findClub(clubId);
    club.members = club.members.filter((m) => m.id !== userId);
    club.memberCount = club.members.length;
  },
  async searchPodcasts(q, page = 1, pageSize = 4) {
    await wait(400);
    const hits = db.podcasts.filter((p) => p.title.toLowerCase().includes(q.trim().toLowerCase()));
    return { count: hits.length, page, pageSize, results: clone(hits.slice((page - 1) * pageSize, page * pageSize)) };
  },
  async listEpisodes(podcastId) {
    await wait();
    const p = db.podcasts.find((x) => x.id === podcastId);
    return clone(db.episodesByPodcast[podcastId] || [])
      .map((e) => ({ ...e, author: p.author, podcastTitle: p.title }))
      .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
  },
  async addEpisodeToClub(clubId, episode) {
    await wait();
    const club = findClub(clubId);
    if (club.episodes.some((e) => e.episodeId === episode.id)) {
      throw new Error(`"${episode.title}" is already in ${club.name}.`);
    }
    club.episodes.unshift({ ...episode, id: `ce-${episode.id}`, episodeId: episode.id, addedBy: me.displayName, addedAt: new Date().toISOString() });
    return clone(club.episodes[0]);
  },
  async listComments(clubEpisodeId) {
    await wait();
    const mark = (c) => ({ ...c, reportedByMe: db.reported.has(c.id), replies: (c.replies || []).map(mark) });
    return fixMe((db.comments[clubEpisodeId] || []).map(mark));
  },
  async reportComment(commentId) {
    await wait(150);
    db.reported.add(commentId);
  },
  async postComment(clubEpisodeId, { text, timestampSec, parentId }) {
    await wait(150);
    const comment = { id: db.newId('k'), author: { id: db.ME, displayName: me.displayName }, timestampSec, text, createdAt: new Date().toISOString(), replies: [] };
    const list = (db.comments[clubEpisodeId] ??= []);
    if (parentId) {
      const parent = list.find((c) => c.id === parentId);
      comment.timestampSec = parent.timestampSec;
      parent.replies.push(comment);
    } else {
      list.push(comment);
    }
    return fixMe(comment);
  },
  async deleteComment(clubEpisodeId, commentId) {
    await wait(150);
    const list = db.comments[clubEpisodeId] || [];
    db.comments[clubEpisodeId] = list
      .filter((c) => c.id !== commentId)
      .map((c) => ({ ...c, replies: c.replies.filter((r) => r.id !== commentId) }));
  },
};

/* ---------------- real implementation (Django) ---------------- */

const toCamel = (x) =>
  Array.isArray(x) ? x.map(toCamel)
    : x && typeof x === 'object'
      ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k.replace(/_([a-z])/g, (_, ch) => ch.toUpperCase()), toCamel(v)]))
      : x;
// Django sends "username"; screens show "displayName". Copy it over wherever it appears.
const withNames = (x) =>
  Array.isArray(x) ? x.map(withNames)
    : x && typeof x === 'object'
      ? Object.fromEntries(Object.entries({ ...x, ...(x.username && !x.displayName ? { displayName: x.username } : {}) })
        .map(([k, v]) => [k, withNames(v)]))
      : x;
const get = async (path) => withNames(toCamel(await api(path)));
const send = async (path, method, body) => withNames(toCamel(await api(path, { method, body })));

const real = {
  listMyClubs: () => get('/api/clubs/'),
  createClub: (name) => send('/api/clubs/', 'POST', { name }),
  joinByInvite: (code) => send('/api/invites/join/', 'POST', { code }),
  getClub: (clubId) => get(`/api/clubs/${clubId}/`),
  deleteClub: (clubId) => api(`/api/clubs/${clubId}/`, { method: 'DELETE' }),
  getInvite: (clubId) => get(`/api/clubs/${clubId}/invite/`),
  listMembers: (clubId) => get(`/api/clubs/${clubId}/members/`),
  removeMember: (clubId, userId) => api(`/api/clubs/${clubId}/members/${userId}/`, { method: 'DELETE' }),
  searchPodcasts: (q, page = 1) => get(`/api/podcasts/search/?q=${encodeURIComponent(q)}&page=${page}`),
  createPodcast: ({ name, description = '' }) =>
  send('/api/podcasts/', 'POST', { name, description }),
  uploadEpisode: ({ podcastId, title, episodeNumber, audioFile, durationSeconds = 0 }) => {
    const form = new FormData();
    form.append('podcast', String(podcastId).replace(/^local-/, ''));
    form.append('title', title);
    form.append('number', episodeNumber);
    form.append('audio_file', audioFile);
    form.append('duration_sec', durationSeconds);
    return send('/api/episodes/', 'POST', form);
  },
  listEpisodes: (podcastId) => get(`/api/podcasts/${podcastId}/episodes/`),
  addEpisodeToClub: (clubId, episode) => send(`/api/clubs/${clubId}/episodes/`, 'POST', { episode_id: episode.id }),
  listComments: (clubEpisodeId) => get(`/api/club-episodes/${clubEpisodeId}/comments/`),
  postComment: (clubEpisodeId, { text, timestampSec, parentId }) =>
    send(`/api/club-episodes/${clubEpisodeId}/comments/`, 'POST', { text, timestamp_sec: timestampSec, parent_id: parentId ?? null }),
  reportComment: (commentId) => api(`/api/comments/${commentId}/report/`, { method: 'POST', body: {} }),
  deleteComment: (_clubEpisodeId, commentId) => api(`/api/comments/${commentId}/`, { method: 'DELETE' }),
};

export const data = MOCK_DATA ? mock : real;
