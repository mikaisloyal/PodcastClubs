import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { data } from '../api/data';
import { Button, Card, Cover, ErrorBox, PageTitle, RoleBadge, Spinner } from '../components/ui';
import { formatDate, inviteCode } from '../utils/format';

export default function MyClubs() {
  const navigate = useNavigate();
  const [clubs, setClubs] = useState(null);
  const [loadError, setLoadError] = useState('');

  // Active clubs first; clubs deleted by their admin move to the bottom.
  const load = () => data.listMyClubs()
    .then((list) => setClubs([...list].sort((a, b) => Number(!!a.isDeleted) - Number(!!b.isDeleted))))
    .catch((e) => setLoadError(e.message));
  useEffect(() => { load(); }, []);

  return (
    <>
      <PageTitle>My Clubs</PageTitle>
      <div className="clubs-layout">
        <div className="club-list">
          {loadError && <ErrorBox>{loadError}</ErrorBox>}
          {!clubs && !loadError && <Spinner />}
          {clubs?.length === 0 && <Card><p>You are not in any club yet. Create one or join with an invite link.</p></Card>}
          {clubs?.map((club) => <ClubRow key={club.id} club={club} />)}
        </div>
        <aside className="clubs-side">
          <CreateClub onCreated={(club) => navigate(`/clubs/${club.id}/manage`)} />
          <JoinWithLink onJoined={(club) => navigate(`/clubs/${club.id}`)} />
        </aside>
      </div>
    </>
  );
}

function ClubRow({ club }) {
  const navigate = useNavigate();
  const isAdmin = club.role === 'admin';
  if (club.isDeleted) {
    return (
      <Card className="club-row club-deleted" aria-label={`${club.name} (deleted)`}>
        <Cover src={club.artworkUrl} size={96} />
        <div className="club-info">
          <h2>{club.name} <span className="badge badge-deleted">Deleted</span></h2>
          <p>This club was deleted by its admin{club.deletedAt ? ` on ${formatDate(club.deletedAt)}` : ''}.</p>
        </div>
      </Card>
    );
  }
  return (
    <Card className="club-row">
      <Cover src={club.artworkUrl} size={96} />
      <div className="club-info">
        <h2>{club.name} <RoleBadge role={club.role} /></h2>
        <p className="muted">{club.isPublic ? 'Public' : 'Private'}: <span>{club.memberCount} members</span></p>
        <p>
          {club.nowListening
            ? <>Now listening: {club.nowListening.podcastTitle} - Ep. {club.nowListening.number}</>
            : <span className="muted">No episodes yet</span>}
        </p>
      </div>
      <div className={`club-actions ${isAdmin ? 'stacked' : ''}`}>
        <Button size={isAdmin ? 'sm' : 'md'} onClick={() => navigate(`/clubs/${club.id}`)}>Open Club</Button>
        {isAdmin && <Button size="sm" onClick={() => navigate(`/clubs/${club.id}/manage`)}>Manage</Button>}
      </div>
    </Card>
  );
}

function CreateClub({ onCreated }) {
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    const clean = name.trim();
    if (clean.length < 1 || clean.length > 50) return setError('Club name must be 1 to 50 characters.');
    setBusy(true);
    setError('');
    try { onCreated(await data.createClub(clean)); } catch (err) { setError(err.message); setBusy(false); }
  }

  return (
    <Card className="side-card">
      <h2>Create a Club</h2>
      <form onSubmit={submit} className="stack">
        <label htmlFor="club-name">Club name (1 - 50 characters)</label>
        <input id="club-name" maxLength={50} value={name} onChange={(e) => setName(e.target.value)} />
        <Button type="submit" disabled={busy}>Create</Button>
        <ErrorBox>{error}</ErrorBox>
      </form>
    </Card>
  );
}

function JoinWithLink({ onJoined }) {
  const [link, setLink] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try { onJoined(await data.joinByInvite(inviteCode(link))); } catch (err) { setError(err.message); setBusy(false); }
  }

  return (
    <Card className="side-card">
      <h2>Have an Invite Link?</h2>
      <form onSubmit={submit} className="stack">
        <input aria-label="Invite link" required value={link} onChange={(e) => setLink(e.target.value)} />
        <Button type="submit" disabled={busy}>Join</Button>
        <ErrorBox>{error}</ErrorBox>
      </form>
    </Card>
  );
}

/** /join/:code — opened from a shared invite link. */
export function JoinInvite() {
  const navigate = useNavigate();
  const { code } = useParams();
  const [error, setError] = useState('');
  useEffect(() => {
    data.joinByInvite(code).then((club) => navigate(`/clubs/${club.id}`, { replace: true })).catch((e) => setError(e.message));
  }, [code, navigate]);
  return (
    <>
      <PageTitle>Joining club…</PageTitle>
      {error ? <ErrorBox>{error}</ErrorBox> : <Spinner label="Checking your invite link…" />}
    </>
  );
}
