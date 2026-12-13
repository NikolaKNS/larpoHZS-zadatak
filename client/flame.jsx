import { FLAME_INNER, FLAME_OUTER, FLAME_SOLID, streakHint, streakLevel } from '../streak.js';

export function FlameIcon({ level = 0 }) {
  const step = level >= 3 ? 3 : level === 2 ? 2 : level === 1 ? 1 : 0;
  return (
    <svg className={'flame-icon flame-' + step} viewBox="0 0 64 64" aria-hidden="true">
      {step === 3 ? (
        <>
          <path className="outer" d={FLAME_OUTER} />
          <path className="inner" d={FLAME_INNER} />
        </>
      ) : (
        <path d={FLAME_SOLID} />
      )}
    </svg>
  );
}

export function Streak({ streak }) {
  const level = streakLevel(streak);
  return (
    <span className={'streak-block level-' + level}>
      <strong className="streak">
        <FlameIcon level={level} />
        {streak}
      </strong>
      <span className="streak-caption">
        {level > 0 ? <span className="streak-level">Nivo {level}</span> : null}
        <span className="streak-hint">Uzastopni dani</span>
        <span className="streak-hint">{streakHint(streak)}</span>
      </span>
    </span>
  );
}
