import { useEffect, useRef, useState } from 'react';
import flagIcon from '../assets/flag.svg';
import { formatTime } from '../utils/format';

const MAX_LENGTH = 500;

/**
 * Spoiler-free comments: only comments whose timestamp is at or before the listener's
 * current position are shown. The rest are counted in the "N comments hidden" pill.
 */
export default function Comments({ comments, current, playing, userId, onPost, onDelete, onReport, onSeek, onComposeStart, onComposeEnd }) {
  const [text, setText] = useState('');
  const [replyTo, setReplyTo] = useState(null);
  const [composing, setComposing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [frozenTime, setFrozenTime] = useState(0);
  const listRef = useRef(null);
  const inputRef = useRef(null);

  const sorted = [...comments].sort((a, b) => a.timestampSec - b.timestampSec);
  const visible = sorted.filter((c) => c.timestampSec <= current);
  const hidden = sorted.length - visible.length;

  // Keep the newest visible comment in view as the episode plays.
  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [visible.length]);

  // If playback is resumed with an empty box, the user gave up on commenting.
  useEffect(() => {
    if (playing && composing && !text.trim()) { setComposing(false); setReplyTo(null); }
  }, [playing]); // eslint-disable-line react-hooks/exhaustive-deps

  function startCompose() {
    if (!composing) {
      setComposing(true);
      setFrozenTime(Math.floor(current));
      onComposeStart?.();
    }
  }

  function stopCompose() {
    setComposing(false);
    setReplyTo(null);
    onComposeEnd?.();
  }

  async function submit(e) {
    e.preventDefault();
    const clean = text.trim();
    if (!clean) return;
    setBusy(true);
    setError('');
    try {
      await onPost({ text: clean, timestampSec: frozenTime, parentId: replyTo?.id });
      setText('');
      stopCompose();
      inputRef.current?.blur();
    } catch (err) {
      setError(err.message || 'Could not post the comment.');
    } finally {
      setBusy(false);
    }
  }

  function reply(c) {
    setReplyTo(c);
    inputRef.current?.focus();
  }

  return (
    <section className="card comments-card">
      <div className="card-inner">
        <header className="comments-head">
          <h2>Comments</h2>
          {hidden > 0 && (
            <span className="hidden-pill" title="Comments later in the episode stay hidden until you reach them">
              {hidden} comment{hidden === 1 ? '' : 's'} hidden
            </span>
          )}
        </header>

        <div className="comments-list" ref={listRef}>
          {visible.length === 0 && <p className="muted center">No comments yet at this point. Be the first!</p>}
          {visible.map((c) => (
            <Bubble key={c.id} c={c} mine={c.author.id === userId} userId={userId}
              onReply={() => reply(c)} onDelete={onDelete} onReport={onReport} onSeek={onSeek} />
          ))}
        </div>

        <form className="comment-form" onSubmit={submit}>
          {replyTo && (
            <div className="replying">
              Replying to <b>{replyTo.author.displayName}</b>
              <button type="button" className="link-button" onClick={() => setReplyTo(null)}>Cancel</button>
            </div>
          )}
          <div className="comment-box">
            <input
              ref={inputRef}
              value={text}
              maxLength={MAX_LENGTH}
              onFocus={startCompose}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => e.key === 'Escape' && (setText(''), stopCompose(), e.currentTarget.blur())}
              placeholder="Type your comment …"
              aria-label="Comment"
            />
            <button className="btn btn-sm" disabled={busy || !text.trim()}>Post</button>
          </div>
          {composing && (
            <p className="compose-note">
              {!playing && <>Audio paused.<br /></>}
              {replyTo ? 'Reply will be saved with the comment above.' : <>Comment will be saved at <b>{formatTime(frozenTime)}</b></>}
            </p>
          )}
          {error && <p className="compose-error">{error}</p>}
        </form>
      </div>
    </section>
  );
}

function Bubble({ c, mine, userId, onReply, onDelete, onReport, onSeek }) {
  const [confirming, setConfirming] = useState(false);
  const [reporting, setReporting] = useState(null); // comment being reported (this one or a reply)
  useEffect(() => {
    if (!confirming) return;
    const t = setTimeout(() => setConfirming(false), 3000);
    return () => clearTimeout(t);
  }, [confirming]);

  return (
    <div className={`bubble-row ${mine ? 'mine' : ''}`}>
      <article className={`bubble ${mine ? 'bubble-mine' : ''}`}>
        <header>
          <span className="bubble-name">{mine ? 'Me' : c.author.displayName}</span>
          <button className="bubble-time" onClick={() => onSeek(c.timestampSec)} title="Jump to this moment">
            {formatTime(c.timestampSec)}
          </button>
          <span className="bubble-actions">
            {!mine && onReport && <FlagButton comment={c} onClick={() => setReporting(c)} />}
            {mine ? (
              <button className="bubble-action delete" onClick={() => (confirming ? onDelete(c.id) : setConfirming(true))}>
                {confirming ? 'Sure?' : 'Delete'}
              </button>
            ) : (
              <button className="bubble-action" onClick={onReply}>Reply</button>
            )}
          </span>
        </header>
        <p>{c.text}</p>
        {c.replies?.map((r) => (
          <div key={r.id} className="reply">
            <b>{r.author.id === userId ? 'Me' : r.author.displayName}:</b> {r.text}
            {r.author.id === userId ? (
              <button className="bubble-action delete small" onClick={() => onDelete(r.id)}>Delete</button>
            ) : (
              onReport && <FlagButton comment={r} small onClick={() => setReporting(r)} />
            )}
          </div>
        ))}
        {reporting && (
          <ReportConfirm
            comment={reporting}
            onCancel={() => setReporting(null)}
            onReport={async () => { await onReport(reporting.id); setReporting(null); }}
          />
        )}
      </article>
    </div>
  );
}

/** Red flag (team icon). Community club only; becomes the word "Reported" once you have reported the comment. */
function FlagButton({ comment, small = false, onClick }) {
  if (comment.reportedByMe) {
    return <span className={`reported-label ${small ? 'small' : ''}`} title="You reported this comment">Reported</span>;
  }
  return (
    <button
      className={`flag-btn ${small ? 'small' : ''}`}
      onClick={onClick}
      title="Report this comment"
      aria-label={`Report comment by ${comment.author.displayName}`}
    >
      <img src={flagIcon} alt="" />
    </button>
  );
}

function ReportConfirm({ comment, onCancel, onReport }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function go() {
    setBusy(true);
    try { await onReport(); } catch (e) { setError(e.message || 'Could not send the report.'); setBusy(false); }
  }
  return (
    <div className="report-confirm" role="alertdialog" aria-label="Report comment">
      <span>Report {comment.author.displayName}&apos;s comment to the moderators?</span>
      <button className="link-button report-yes" onClick={go} disabled={busy}>{busy ? 'Sending…' : 'Report'}</button>
      <button className="link-button" onClick={onCancel} disabled={busy}>Cancel</button>
      {error && <span className="report-error">{error}</span>}
    </div>
  );
}
