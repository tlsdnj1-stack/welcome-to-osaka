export function createMapMusic({audio, button, volume, getLang, gestureTarget = document, gestureAutoplay = true, prepare = null}) {
  let playing = false, blocked = false, error = null;
  let wanted = gestureAutoplay, pending = null, attempt = 0;
  audio.volume = .18;
  audio.muted = false;

  function getState() { return {playing, blocked, volume: audio.volume, error, wanted}; }

  function updateLanguage() {
    const ja = getLang() === 'ja';
    const label = playing
      ? (ja ? '音楽を一時停止' : '음악 일시정지')
      : error
        ? (ja ? '音楽を再試行' : '음악 다시 재생')
        : blocked
          ? (ja ? '音楽を再生 · タップしてください' : '음악 재생 · 눌러 주세요')
          : (ja ? '音楽を再生' : '음악 재생');
    button.textContent = label;
    button.title = error
      ? (ja ? '音楽を再生できませんでした。タップして再試行してください。' : '음악을 재생하지 못했습니다. 눌러서 다시 시도해 주세요.')
      : blocked
        ? (ja ? '自動再生がブロックされました。タップして再生してください。' : '자동 재생이 차단되었습니다. 눌러서 음악을 켜 주세요.')
        : label;
    button.setAttribute('aria-label', button.title);
    button.setAttribute('aria-pressed', String(playing));
    volume.value = String(audio.volume);
    volume.setAttribute('aria-label', ja ? '音楽の音量' : '음악 볼륨');
    volume.title = ja ? '音楽の音量' : '음악 볼륨';
  }

  function start() {
    wanted = true;
    if (pending) return pending;
    if (playing) return Promise.resolve(getState());
    const current = ++attempt;
    blocked = false;
    error = null;
    updateLanguage();
    let result;
    // 기본 경로는 제스처에서 바로 재생하고, 로컬 파일 준비가 필요할 때만 기다려.
    try { result = prepare ? Promise.resolve(prepare()).then(() => current === attempt && wanted ? audio.play() : undefined) : audio.play(); }
    catch (failure) { result = Promise.reject(failure); }
    pending = (async () => {
      try {
        await result;
        if (current === attempt) playing = !audio.paused;
        else if (!wanted) audio.pause();
      } catch (failure) {
        if (current === attempt) {
          playing = false;
          blocked = failure?.name === 'NotAllowedError';
          error = blocked ? null : (failure?.name || 'PlaybackError');
        }
      } finally {
        if (current === attempt) pending = null;
        updateLanguage();
      }
      return getState();
    })();
    return pending;
  }

  button.addEventListener('click', () => {
    if (playing || pending) {
      wanted = false;
      attempt++;
      pending = null;
      audio.pause();
      playing = false;
      blocked = false;
      updateLanguage();
    } else void start();
  });

  const retryOnGesture = event => {
    // Controls handle their own click/input; retrying here would toggle twice.
    if (button.contains(event.target) || volume.contains(event.target)) return;
    if (event.button > 0 || event.isPrimary === false || event.repeat) return;
    if (wanted && !playing && !pending && !error) void start();
  };
  gestureTarget.addEventListener('pointerdown', retryOnGesture);
  gestureTarget.addEventListener('keydown', retryOnGesture);

  audio.addEventListener('playing', () => {
    if (!wanted) { audio.pause(); return; }
    playing = true;
    blocked = false;
    error = null;
    updateLanguage();
  });
  audio.addEventListener('pause', () => { playing = false; updateLanguage(); });
  audio.addEventListener('error', () => {
    attempt++;
    pending = null;
    audio.pause();
    playing = false;
    blocked = false;
    error = `MediaError:${audio.error?.code ?? 0}`;
    updateLanguage();
  });
  volume.addEventListener('input', () => {
    const next = Number(volume.value);
    if (Number.isFinite(next)) audio.volume = Math.max(0, Math.min(1, next));
    updateLanguage();
  });
  audio.addEventListener('volumechange', updateLanguage);
  updateLanguage();
  return {start, updateLanguage, getState};
}
