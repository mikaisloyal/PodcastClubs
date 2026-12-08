import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { data } from '../api/data';
import Comments from '../components/Comments';
import Player from '../components/Player';
import { Breadcrumb, Card, Cover, ErrorBox, Spinner } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { formatDate, formatTime } from '../utils/format';

const POLL_MS = 15000; // pick up other members' new comments

export default function ClubPlayer() {
  const { clubId, episodeId } = useParams();
  const { user } = useAuth();
  const [club, setClub] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    setClub(null);
    data.getClub(clubId).then(setClub).catch((e) => setError(e.status === 404 ? 'Club not found.' : e.message));
  }, [clubId]);

  if (error) return <ErrorBox>{error}</ErrorBox>;
  if (!club) return <Spinner />;
  if (club.isDeleted) return <ErrorBox>This club was deleted by its admin.</ErrorBox>;
  //changed to strings so we can flip to different episodes
  const episode = club.episodes.find((e) => String(e.id) === String(episodeId)) || club.episodes[0];

  return (
    <>
      <Breadcrumb current={`Open ${club.name}`} />
      {episode
        ? <EpisodeView key={episode.id} club={club} episode={episode} user={user} />
        : (
          <Card>
            <p>This club has no episodes yet. <Link to="/search">Search for a podcast</Link> and add one.</p>
          </Card>
        )}
    </>
  );
}

function EpisodeView({ club, episode, user }) {
  const audioRef = useRef(null);
  const resumeAfterPost = useRef(false);
  const [current, setCurrent] = useState(0);
  const [duration, setDuration] = useState(episode.durationSec || 0);
  const [playing, setPlaying] = useState(false);
  const [audioError, setAudioError] = useState('');
  const [comments, setComments] = useState([]);

  const loadComments = useCallback(
    () => data.listComments(episode.id).then(setComments).catch(() => { /* keep showing the last list; next poll retries */ }),
    [episode.id],
  );

  useEffect(() => {
    loadComments();
    const t = setInterval(loadComments, POLL_MS);
    return () => clearInterval(t);
  }, [loadComments]);

  const audio = () => audioRef.current;

  function toggle() {
    const a = audio();
    if (!a) return;
    if (a.paused) a.play().catch(() => setAudioError('The browser blocked playback. Press play again.'));
    else a.pause();
  }

  function seek(t) {
    const a = audio();
    if (!a) return;
    const next = Math.min(Math.max(0, t), duration || a.duration || 0);
    a.currentTime = next;
    setCurrent(next);
  }

  async function post(comment) {
    await data.postComment(episode.id, comment);
    await loadComments();
    if (resumeAfterPost.current) audio()?.play().catch(() => {});
    resumeAfterPost.current = false;
  }

  async function report(commentId) {
    await data.reportComment(commentId);
    await loadComments();
  }

  async function remove(commentId) {
    await data.deleteComment(episode.id, commentId);
    await loadComments();
  }

  return (
    <div className="player-layout">
      <div className="player-col">
        <div className="episode-head">
          <Cover src={episode.artworkUrl} size={166} />
          <div>
            <p className="episode-podcast"><b>{episode.podcastTitle}.</b> {episode.author}</p>
            <h1 className="episode-title">Ep. {episode.number}: {episode.title}</h1>
            <p className="muted episode-meta">
              {formatTime(duration)} <span>Added by {episode.addedBy}</span>
            </p>
          </div>
        </div>

        <Card className="player-card">
          {/* Audio streams straight from the podcast's own host (Podcast Index enclosure URL). */}
          <audio
            ref={audioRef}
            src={episode.audioUrl}
            preload="metadata"
            onTimeUpdate={(e) => setCurrent(e.currentTarget.currentTime)}
            onLoadedMetadata={(e) => isFinite(e.currentTarget.duration) && setDuration(e.currentTarget.duration)}
            onPlay={() => { setPlaying(true); setAudioError(''); }}
            onPause={() => setPlaying(false)}
            onEnded={() => setPlaying(false)}
            onError={() => setAudioError("Couldn't load this episode from the podcast's host. Try again later.")}
          />
          <Player
            current={current}
            duration={duration}
            playing={playing}
            markers={comments.map((c) => c.timestampSec)}
            onToggle={toggle}
            onSeek={seek}
          />
          {audioError && <p className="compose-error center">{audioError}</p>}
        </Card>

        {club.episodes.length > 0 && (
          <Card className="club-episodes">
            <h2>Club episodes</h2>
            <ul>
              {club.episodes.map((e) => (
                <li key={e.id}>
                  <Link className={e.id === episode.id ? 'active' : ''} to={`/clubs/${club.id}/episodes/${e.id}`}>
                    <b>{e.podcastTitle} - Ep. {e.number}</b> <span>{e.title}</span>
                    <small>{formatDate(e.addedAt, { month: 'short', day: 'numeric' })}</small>
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
        )}
      </div>

      <Comments
        comments={comments}
        current={current}
        playing={playing}
        userId={user?.id}
        onPost={post}
        onDelete={remove}
        onReport={club.isPublic ? report : undefined}
        onSeek={seek}
        onComposeStart={() => {
          const a = audio();
          resumeAfterPost.current = a && !a.paused;
          a?.pause();
        }}
      />
    </div>
  );
}
