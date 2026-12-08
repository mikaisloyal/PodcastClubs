import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { data } from '../api/data';
import { CheckIcon, CopyIcon } from '../components/Icons';
import { Breadcrumb, Button, Card, ErrorBox, RoleBadge, Spinner } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { formatDate } from '../utils/format';

export default function ManageClub() {
  const { clubId } = useParams();
  const { user } = useAuth();
  const [club, setClub] = useState(null);
  const [invite, setInvite] = useState(null);
  const [members, setMembers] = useState(null);
  const [error, setError] = useState('');
  const [uploadOpen, setUploadOpen] = useState(false);

  useEffect(() => {
    Promise.all([data.getClub(clubId), data.getInvite(clubId), data.listMembers(clubId)])
      .then(([c, i, m]) => { setClub(c); setInvite(i); setMembers(m); })
      .catch((e) => setError(e.status === 404 ? 'Club not found.' : e.message));
  }, [clubId]);

  if (error) return <ErrorBox>{error}</ErrorBox>;
  if (!club) return <Spinner />;
  if (club.isDeleted) return <ErrorBox>This club was deleted.</ErrorBox>;
  if (club.role !== 'admin') return <ErrorBox>Only the club admin can manage this club.</ErrorBox>;

  async function remove(member) {
    try {
      await data.removeMember(clubId, member.id);
      setMembers((list) => list.filter((m) => m.id !== member.id));
    } catch (e) {
      setError(e.message);
    }
  }

  return (
    <>
      <Breadcrumb current={`Manage ${club.name}`} />
      <div className="manage-layout">
        <div className="manage-left">
          <InviteCard invite={invite} />
          <Card className="podcasts-card">
            <h2>Club Podcasts</h2>
            <table className="table">
              <thead><tr><th>Name - EpisodeNo</th><th>Added</th></tr></thead>
              <tbody>
                {club.episodes.map((e) => (
                  <tr key={e.id}><td>{e.podcastTitle} - Ep. {e.number}</td><td>{formatDate(e.addedAt, { month: 'short', day: 'numeric' })}</td></tr>
                ))}
                {Array.from({ length: Math.max(0, 4 - club.episodes.length) }, (_, i) => (
                  <tr key={`empty${i}`} className="empty-row"><td /><td /></tr>
                ))}
              </tbody>
            </table>
            {/* FR-35 (wish list): uploading our own audio is not part of the first release. */}
            <Button size="xs" className="upload-btn" onClick={() => setUploadOpen(true)}>Upload Podcast</Button>
          </Card>
        </div>

        <Card className="members-card">
          <h2 className="center">Members ({members.length})</h2>
          <table className="table members-table">
            <thead><tr><th>Name</th><th>Role</th><th>Action</th></tr></thead>
            <tbody>
              {members.map((m) => (
                <tr key={m.id}>
                  <td>{m.displayName}</td>
                  <td className="center"><RoleBadge role={m.role} large /></td>
                  <td className="center">
                    {m.role !== 'admin' && m.id !== user?.id && <RemoveButton member={m} onRemove={remove} />}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </div>
      {!club.isPublic && <DeleteClub club={club} />}
      {uploadOpen && (
        <UploadPodcastModal
          clubId={club.id}
          onClose={() => setUploadOpen(false)}
          onUploaded={(clubEp) => {
            setClub((prev) => ({ ...prev, episodes: [clubEp, ...prev.episodes] }));
            setUploadOpen(false);
          }}
        />
      )}
    </>
  );
}

/** Admin only. Asks once more, then deletes and goes back to My Clubs. */
function DeleteClub({ club }) {
  const navigate = useNavigate();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function remove() {
    setBusy(true);
    setError('');
    try {
      await data.deleteClub(club.id);
      navigate('/clubs', { replace: true });
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  }

  return (
    <div className="delete-club">
      {confirming ? (
        <div className="delete-confirm" role="alertdialog" aria-label="Confirm delete">
          <p>
            Delete <b>{club.name}</b>? Members will see it as deleted in their club list.
            This can't be undone.
          </p>
          <div>
            <button className="btn btn-xs" onClick={() => setConfirming(false)} disabled={busy}>Cancel</button>
            <button className="btn-danger" onClick={remove} disabled={busy}>{busy ? 'Deleting…' : 'Yes, delete'}</button>
          </div>
        </div>
      ) : (
        <button className="btn-danger" onClick={() => setConfirming(true)}>Delete Club</button>
      )}
      <ErrorBox>{error}</ErrorBox>
    </div>
  );
}

function InviteCard({ invite }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(invite.url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch { /* clipboard blocked: the link is still selectable */ }
  }
  return (
    <Card className="invite-card">
      <h2>Invite Link</h2>
      <div className="invite-row">
        <input readOnly value={invite?.url || ''} aria-label="Invite link" onFocus={(e) => e.target.select()} />
        <button className="copy-btn" onClick={copy} aria-label="Copy invite link">
          {copied ? <CheckIcon /> : <CopyIcon />}
        </button>
      </div>
      <p className="small">
        {copied ? 'Copied!' : <>Expires on <b>{formatDate(invite?.expiresAt)}</b> (7 days after creation).</>}
      </p>
    </Card>
  );
}

function RemoveButton({ member, onRemove }) {
  const [confirming, setConfirming] = useState(false);
  useEffect(() => {
    if (!confirming) return;
    const t = setTimeout(() => setConfirming(false), 3000);
    return () => clearTimeout(t);
  }, [confirming]);
  return (
    <button className="btn btn-xs" onClick={() => (confirming ? onRemove(member) : setConfirming(true))}>
      {confirming ? 'Confirm' : 'Remove'}
    </button>
  );
}
/* Uploading Mp3 Files logic */
function UploadPodcastModal({ clubId, onClose, onUploaded }) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [title, setTitle] = useState('');
  const [episodeNumber, setEpisodeNumber] = useState(1);
  const [audioFile, setAudioFile] = useState(null);
  const [durationSeconds, setDurationSeconds] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  function handleFileChange(e) {
    const file = e.target.files?.[0] || null;
    setAudioFile(file);
    if (!file) {
      setDurationSeconds(0);
      return;
    }
    const url = URL.createObjectURL(file);
    const audio = new Audio(url);
    audio.addEventListener('loadedmetadata', () => {
      setDurationSeconds(Math.round(audio.duration || 0));
      URL.revokeObjectURL(url);
    });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!name.trim() || !title.trim() || !audioFile) {
      setError('Podcast name, episode title, and an audio file are required.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const podcast = await data.createPodcast({ name: name.trim(), description: description.trim() });
      const episode = await data.uploadEpisode({
        podcastId: podcast.id,
        title: title.trim(),
        episodeNumber: Number(episodeNumber) || 1,
        audioFile,
        durationSeconds,
      });
      const epId = String(episode.id).startsWith('local-')
        ? episode.id
        : `local-${episode.id}`;
      const clubEp = await data.addEpisodeToClub(clubId, { id: epId });
      onUploaded(clubEp);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Upload Podcast"
      style={{
        position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)',
        display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000,
      }}
    >
      <Card style={{ width: '100%', maxWidth: 440, padding: 20 }}>
        <h2>Upload Podcast</h2>
        <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 12 }}>
          <label>
            Podcast Name
            <input value={name} onChange={(e) => setName(e.target.value)} maxLength={200} required />
          </label>
          <label>
            Description (optional)
            <input value={description} onChange={(e) => setDescription(e.target.value)} />
          </label>
          <label>
            Episode Title
            <input value={title} onChange={(e) => setTitle(e.target.value)} required />
          </label>
          <label>
            Episode Number
            <input
              type="number"
              min={1}
              value={episodeNumber}
              onChange={(e) => setEpisodeNumber(e.target.value)}
              required
            />
          </label>
          <label>
            Audio File
            <input type="file" accept="audio/*" onChange={handleFileChange} required />
          </label>
          <ErrorBox>{error}</ErrorBox>
          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
            <Button type="button" size="xs" onClick={onClose} disabled={busy}>Cancel</Button>
            <Button type="submit" size="xs" disabled={busy}>
              {busy ? 'Uploading…' : 'Upload & Add to Club'}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
