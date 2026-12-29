// Přehrávač YouTube: smyčka vybraného úseku bez zvuku.
let apiPromise = null;

function loadApi() {
  if (window.YT?.Player) return Promise.resolve();
  if (apiPromise) return apiPromise;
  apiPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    const timer = setTimeout(() => fail(), 10000);
    const fail = () => {
      clearTimeout(timer);
      script.remove();
      apiPromise = null; // příště zkusit znovu
      reject(new Error('YouTube nedostupné'));
    };
    window.onYouTubeIframeAPIReady = () => { clearTimeout(timer); resolve(); };
    script.src = 'https://www.youtube.com/iframe_api';
    script.onerror = fail;
    document.head.append(script);
  });
  return apiPromise;
}

// onState: 'loading' | 'playing' | 'paused' | 'error'
export function createVideo(host, report) {
  let failed = false;
  // Po chybě už nic nepřebije hlášku, dokud se nenačte jiné video.
  const onState = (state) => {
    if (failed && state !== 'loading') return;
    failed = state === 'error';
    report(state);
  };
  let player = null;
  let ready = false;
  let clip = null;
  let rate = 1;
  let destroyed = false;
  let loop = null;
  let watchdog = null;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const start = () => {
    const opts = { videoId: clip.id, startSeconds: clip.start };
    if (still) { player.cueVideoById(opts); onState('paused'); } else player.loadVideoById(opts);
  };
  const guard = () => {
    clearTimeout(watchdog);
    watchdog = setTimeout(() => { if (!ready) onState('error'); }, 12000);
  };

  async function show(video) {
    if (clip?.id === video.id && ready) return;
    clip = video;
    onState('loading');
    if (ready) { start(); return; }
    if (player) return; // vytváří se, onReady použije aktuální clip
    guard();
    try {
      await loadApi();
    } catch {
      clearTimeout(watchdog);
      if (!destroyed) onState('error');
      return;
    }
    if (destroyed || player) return;
    const mount = document.createElement('div');
    host.replaceChildren(mount);
    player = new YT.Player(mount, {
      host: 'https://www.youtube-nocookie.com',
      width: '100%',
      height: '100%',
      playerVars: { playsinline: 1, controls: 0, rel: 0, disablekb: 1, iv_load_policy: 3, fs: 0, mute: 1, origin: location.origin },
      events: {
        onReady: () => {
          if (destroyed) return;
          ready = true;
          clearTimeout(watchdog);
          player.mute();
          player.getIframe().title = 'Video ukázka cviku';
          start();
        },
        onStateChange: ({ data }) => {
          if (destroyed) return;
          if (data === YT.PlayerState.PLAYING) {
            player.setPlaybackRate(rate);
            player.unloadModule?.('captions'); // anglické titulky přes cvik jen překážejí
            onState('playing');
          }
          else if (data === YT.PlayerState.PAUSED) onState('paused');
          else if (data === YT.PlayerState.ENDED) { player.seekTo(clip.start, true); player.playVideo(); }
          // Když prohlížeč zakáže automatické spuštění, nabídnout tlačítko.
          else if (data === YT.PlayerState.UNSTARTED || data === YT.PlayerState.CUED) {
            setTimeout(() => {
              const st = !destroyed && player.getPlayerState?.();
              if (st === YT.PlayerState.UNSTARTED || st === YT.PlayerState.CUED) onState('paused');
            }, 2500);
          }
        },
        onError: () => { if (!destroyed) onState('error'); },
      },
    });
    loop = setInterval(() => {
      if (!ready || player.getPlayerState() !== YT.PlayerState.PLAYING) return;
      const t = player.getCurrentTime();
      if (t >= clip.end || t < clip.start - 1) player.seekTo(clip.start, true);
    }, 120);
  }

  return {
    show,
    toggle() {
      if (!ready) return;
      if (player.getPlayerState() === YT.PlayerState.PLAYING) player.pauseVideo();
      else player.playVideo();
    },
    slow(on) {
      rate = on ? 0.5 : 1;
      if (ready) player.setPlaybackRate(rate);
    },
    destroy() {
      destroyed = true;
      clearInterval(loop);
      clearTimeout(watchdog);
      player?.destroy?.();
      player = null;
    },
  };
}
