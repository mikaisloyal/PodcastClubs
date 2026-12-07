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
            <Button size="xs" className="upload-btn" disabled title="Planned feature (wish list)">Upload Podcast</Button>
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
