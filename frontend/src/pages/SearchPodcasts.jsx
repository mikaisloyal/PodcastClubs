import { useEffect, useState } from 'react';
import { data } from '../api/data';
import { ArrowLeft, ArrowRight, ChevronDown } from '../components/Icons';
import { Button, Card, Cover, ErrorBox, PageTitle, Spinner, SuccessToast } from '../components/ui';
import { formatDate } from '../utils/format';

const PAGE_SIZE = 4;

export default function SearchPodcasts() {
  const [query, setQuery] = useState('');
  const [clubs, setClubs] = useState([]);
  const [clubId, setClubId] = useState('');
  const [results, setResults] = useState(null); // {count, results}
  const [page, setPage] = useState(1);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    data.listMyClubs().then((all) => {
      const list = all.filter((c) => !c.isDeleted);
      setClubs(list);
      // Default to a club the user runs, then any private club.
      const pick = list.find((c) => c.role === 'admin') || list.find((c) => !c.isPublic) || list[0];
      if (pick) setClubId(pick.id);
    });
  }, []);

  async function runSearch(q, p) {
    if (!q.trim()) return;
    setSearching(true);
    setError('');
    try {
      const res = await data.searchPodcasts(q, p, PAGE_SIZE);
      setResults(res);
      setPage(p);
      if (p === 1) setSelected(res.results[0] || null);
    } catch (err) {
      setError(err.message);
    } finally {
      setSearching(false);
    }
  }

  const pages = results ? Math.max(1, Math.ceil(results.count / PAGE_SIZE)) : 1;
  const club = clubs.find((c) => c.id === clubId);

  return (
    <>
      <PageTitle>Search Podcasts</PageTitle>
      <form className="search-bar" onSubmit={(e) => { e.preventDefault(); runSearch(query, 1); }}>
        <input className="search-input" aria-label="Search podcasts" value={query}
          onChange={(e) => setQuery(e.target.value)} />
        <label className="select-wrap">
          <span>Add to:</span>
          <select value={clubId} onChange={(e) => setClubId(e.target.value)} aria-label="Club to add episodes to">
            {clubs.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <ChevronDown className="select-arrow" />
        </label>
        <Button type="submit" disabled={searching}>Search</Button>
      </form>
      <ErrorBox>{error}</ErrorBox>

      <div className="search-layout">
        <div>
          <Card className="results-card">
            <div className="results-head">
              {searching ? 'Searching…' : results ? `${results.count} podcast${results.count === 1 ? '' : 's'} found` : 'Search for a podcast to begin'}
            </div>
            <ul className="results-list">
              {results?.results.map((p) => (
                <li key={p.id}>
                  <button className={`result ${selected?.id === p.id ? 'active' : ''}`} onClick={() => setSelected(p)}>
                    <Cover src={p.artworkUrl} size={66} />
                    <span><b>{p.title}</b><small>Podcast · {p.author}</small></span>
                  </button>
                </li>
              ))}
            </ul>
          </Card>
          {results && pages > 1 && (
            <div className="pager">
              <button aria-label="Previous page" disabled={page <= 1 || searching} onClick={() => runSearch(query, page - 1)}><ArrowLeft /></button>
              <span>{page} / {pages}</span>
              <button aria-label="Next page" disabled={page >= pages || searching} onClick={() => runSearch(query, page + 1)}><ArrowRight /></button>
            </div>
          )}
        </div>
        <Card className="episodes-card">
          {selected ? <EpisodeTable podcast={selected} club={club} /> : <p className="muted">Pick a podcast to see its episodes.</p>}
        </Card>
      </div>
    </>
  );
}

function EpisodeTable({ podcast, club }) {
  const [episodes, setEpisodes] = useState(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [adding, setAdding] = useState(null);

  useEffect(() => {
    setEpisodes(null);
    setMessage('');
    setError('');
    data.listEpisodes(podcast.id).then(setEpisodes).catch((e) => setError(e.message));
  }, [podcast.id]);

  async function add(ep) {
    if (!club) return setError('Choose a club in "Add to" first.');
    setAdding(ep.id);
    setMessage('');
    setError('');
    try {
      await data.addEpisodeToClub(club.id, ep);
      setMessage(`"${ep.title}" was added to ${club.name}.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setAdding(null);
    }
  }

  return (
    <>
      <h2 className="episodes-title">{podcast.title} - Episodes (newest first)</h2>
      {!episodes && !error && <Spinner />}
      {episodes && (
        <table className="table episodes-table">
          <thead><tr><th>Number</th><th>Episode</th><th>Action</th></tr></thead>
          <tbody>
            {episodes.map((ep) => (
              <tr key={ep.id}>
                <td className="center">{ep.number ? `Ep. ${ep.number}` : '—'}</td>
                <td><b>{ep.title}</b><small>{ep.author}. {formatDate(ep.publishedAt)}</small></td>
                <td className="center">
                  <button className="btn btn-xs" disabled={adding === ep.id} onClick={() => add(ep)}>
                    {adding === ep.id ? 'Adding…' : 'Add to Club'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <SuccessToast>{message}</SuccessToast>
      <ErrorBox>{error}</ErrorBox>
    </>
  );
}
