(() => {
  'use strict';
  const $ = (q, el = document) => el.querySelector(q);
  const $$ = (q, el = document) => [...el.querySelectorAll(q)];
  const html = document.documentElement;
  const pages = $$('.page');
  const narrow = matchMedia('(max-width: 760px)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const two = (n) => String(n).padStart(2, '0');
  const media = (key) => 'edition/cinema/' + key + '.mp4';
  const thumb = (key) => 'edition/' + key + '.webp';
  const calm = () => html.classList.contains('still');
  const contents = $('#contents'),
    theatre = $('#theatre'),
    player = $('#projector');
  const grid = $('#films');
  const selves = $('#selves');
  const isModal = () => contents.open || theatre.open || selves.open;
  const motion = $('.motion');
  const bar = $('.count strong');
  const cue = $('.scroll');
  const cover = $('.runway');
  const phoneCover = matchMedia('(max-width: 760px) and (orientation: portrait)');
  function sizeCover() {
    const lead = $('video', cover);
    const source = phoneCover.matches ? 'cover-s' : 'cover';
    if (lead.dataset.loop === source) return;
    lead.dataset.loop = source;
    lead.poster = thumb(source);
    if (lead.hasAttribute('src')) {
      lead.pause();
      lead.removeAttribute('src');
      lead.load();
      updateVideos();
    }
  }
  sizeCover();
  phoneCover.addEventListener('change', sizeCover);
  let active = -1,
    lastFocus,
    queued = false,
    needsMeasure = true,
    positions = [];
  let chosen = 'recent',
    pendingPage = null;
  // Title, running time, one line from the editor, and optional separate preview.
  const posts = {
    smoke: '2132518057340002592',
    blink: '2132037800031838630',
    catch: '2133932379064746372',
    stride: '2135047563569144195',
    radius: '2124508880889843758',
    tint: '2112886864084631788',
    autumn: '2109389131751338071',
    pantone: '2086756155557290253',
    yearend: '2124940472087204151',
    breakfast: '2116287172085199325',
    bighat: '2111402351869456613',
    migration: '2114765838180057172',
    rain: '2120509758658773402',
    glass: '2120202627086786949',
    pedestrian: '2092660669699223728',
    half: '2120885524387037358',
    letter: '2121645326251831459',
    ama: '2127415315323924796',
    seat: '2107115092060131412',
    sound: '2086508514789425523',
    firstphoto: '2121946656182874185',
    gift: '2115429394101768320',
    flash: '2116773128974262597',
    photo: '2099111173300052092',
    destination: '2111116781805035637',
    everyone: '2084603004305453431',
    skyline: '2096321696026501608',
    tea: '2098060690321993803',
    watergun: '2098735336797155613',
    lime: '2099863761234358534',
    diary: '2120173378376282602',
    backstage: '2131797712106639781',
  };
  const films = {
    smoke: [
      'Smoke Screen',
      '00:45',
      '後ろ姿から始まるワンカット。二色の煙を抜けて正面に回ると、今度は前髪が邪魔をする。',
    ],
    blink: [
      'Still Life in Pink',
      '00:45',
      'モデルへの注文は、まばたき以外は動かないこと。45秒ぶん、カメラに働いてもらいました。',
    ],
    catch: ['Catch', '00:15', 'コート、赤いバッグ、白い花。スタイリングが、画面の外から飛んでくる。'],
    stride: ['In Stride', '00:13', '歩く。少しだけ走る。また歩く。コートの裾が、一拍遅れてついてくる。'],
    radius: [
      'The Radius of Color',
      '01:00',
      '色があるのは、彼女の半径3メートルだけ。雨の東京を、色のついた円が歩く。',
    ],
    tint: ['Still Red', '00:30', '色は移らない。恋は、移る。架空のティントルージュの30秒。'],
    autumn: ['Autumn Mood', '00:33', '晴れたら、色を着る。窓の光から始まる秋の着替え。'],
    pantone: ['Pantone', '00:30', '印刷の4色では出ない蛍光色を、モデルに着せてみました。'],
    yearend: ['Year-End Cleaning', '00:40', '大掃除を始めると、手を止めたくなるものばかり出てくる。'],
    breakfast: [
      'A Bite of the Perfect Breakfast?',
      '00:40',
      '海辺のテーブルに、切り口まで完璧なサンドイッチ。さて、ひと口。',
    ],
    bighat: ['The Big Hat', '00:58', '証明写真におさまりきらない、大きな帽子。'],
    migration: [
      'When Autumn Comes',
      '00:50',
      '都会で迎えた初めての秋。彼女のところにだけ、コートが飛んでこない。',
    ],
    rain: ['Wearing the Rain Home', '00:29', '傘を閉じても、雨の線は彼女の肩に残っている。'],
    glass: ['What We Wanted Was Each Other', '00:26', 'ショーウィンドウの向こうでも、同じことを思っていた。'],
    pedestrian: ['Pedestrian', '00:30', '足元を見下ろすカメラ。雨。傘。それから、見上げる人。'],
    half: ['Better Half', '00:52', '靴下が片方ない朝。プリントされた犬が、前半分だけで相方を探しにいく。'],
    letter: ['Tupper Letter', '01:00', 'お隣のおばあさんと、ひと冬かけて往復する、おすそ分けの容器。'],
    ama: ['The Ama Who Snipped It', '01:08', '海女とロボットが、情報漏洩の元を断ちに海へ。'],
    seat: ['One Seat', '00:52', '喫茶店に来たロボットに、次々と仕事が回ってくる。あの、今日は……。'],
    sound: [
      'The Lost Sound Office',
      '02:03',
      'なくした音が届く場所。古い映画館のような手触りの、市営遺失物センター。',
    ],
    firstphoto: [
      'The First Photo',
      '00:27',
      'いつも撮っている人の写真は、一枚もない。モデルが隣の椅子を叩くまでは。',
    ],
    gift: ['A House to Go', '00:55', '孫へのお持たせに、おばあちゃんは実家を丸ごと風呂敷に包んだ。'],
    flash: [
      'A Single Flash',
      '00:29',
      '金屏風を近くで見ると、金箔の継ぎ目が見える。雨の東京で、光を一枚ずつ。',
    ],
    photo: ['4:10 ID Photo', '01:26', '四時十分。地方の町の証明写真と、ふたりの女性の話。'],
    destination: ['One Destination Is Enough', '01:24', '行き先をひとつしか選べない、タイムマシンの広告。'],
    everyone: ['Everyone She’s Been', '01:51', 'ひとりの男の台所に、妻の40年分が、いっぺんにいる。'],
    naohisa: [
      'Naohisa Fukuda',
      '01:03',
      'Apple本社の元副社長、福田尚久さんのイメージビデオ。映像制作　福田京平',
    ],
    skyline: ['Skyline', '00:13', '手のひらでレンズをふさぐ。手をどけたら、スカイツリーの横に、私の顔。'],
    tea: [
      'A Date at Gong cha',
      '00:10',
      'エッグタルトをかじって、ひと口。向かいの席に座っていたのは、私です。',
    ],
    watergun: [
      'Water Pistol',
      '00:10',
      '角で待つ。飛び出す。水鉄砲を構える。私よりも、AIのほうがちょっと気が早い。',
    ],
    lime: [
      'Lime Sour',
      '00:16',
      '公園のベンチで白いボールを絞る。ワンカットの芝居が、9カットのライムサワーに。',
    ],
    diary: ['Nobok’s Color Diary', '00:28', '東京の毎日を、1日1色。AIモデル、ノボクの色日記。'],
    backstage: [
      'Double Take',
      '00:45',
      'ショー直前、鏡の前でお化粧直し。フラッシュをたいたスナップが、一コマずつ踊り出す。',
    ],
    typo: ['Typo Chic', '01:14', '人がタイポグラフィーを着たら？　大阪・関西万博 上映作品', 'cover'],
    green: ['Meet Me on Green', '03:12', 'ROBOT CARNIVAL 2026 ロング部門 ノミネート選考対象作品'],
    dress: [
      'Dress Code',
      '00:50',
      'SousakuAI HALLOWEEN CREATION CUP 2026　動画「異世界からの挨拶」部門 優秀賞',
    ],
    sept: ['September Issue', '00:30', '冬のファー、5つのルック。モデルはノボク。'],
    merry: ['Merry-Go-Round', '00:30', '回転木馬がひと回りするたびに、彼女の服が変わる。'],
    mismatch: ['A Perfect Mismatch', '03:13', '同じ柄が繰り返す布の上で、会えそうで会えないふたり。'],
    monster: [
      'Monster Sole',
      '00:45',
      '世界でいちばん静かなかいじゅう　／　AZ8 Creative Ad Challenge 2026 優秀賞',
    ],
    season: ['Out of Season', '02:01', '雪国を走る列車の、窓一枚ぶんの春。'],
    coat: ['Going-Out Clothes', '01:30', '街へ出られない彼女は、ロボットを着飾らせて送り出す。'],
    zine: ['Zine Video', '00:15', 'ZINE VIDEO'],
    waterflower: ['Underwater Flowers', '01:04', '水中花', 'flower'],
    kimono_skate: ['Kimono Skate', '00:30', '着物スケボー'],
    swirl: ['Swirling Light', '00:05', '渦中　／　無音作品'],
    oiran_rap: ['Oiran Rap', '00:15', '花魁ラップ'],
    shadow: ['Shadow', '00:49', 'Double Exposure'],
    impulse: ['Impulse', '00:05', '衝動　／　無音作品'],
    osharenger: ['10 Rangers', '00:46', '10レンジャー'],
  };
  const shelves = {
    recent: ['smoke', 'blink', 'catch', 'radius', 'tint', 'stride'],
    collection: ['merry', 'autumn', 'monster', 'pantone', 'yearend', 'breakfast'],
    vertical: ['sept', 'bighat', 'glass', 'rain', 'migration', 'pedestrian'],
    stories: ['mismatch', 'half', 'seat', 'letter', 'ama', 'green'],
    cinema: ['season', 'coat', 'dress', 'firstphoto', 'gift', 'sound'],
    motion: ['zine', 'waterflower', 'flash', 'impulse', 'shadow', 'swirl'],
    archive: ['everyone', 'destination', 'photo', 'kimono_skate', 'oiran_rap', 'osharenger'],
  };
  const filmIds = Object.values(shelves).flat();
  // One playback policy for the runway, the index of films and the comparison.
  const visible = new Set();
  const pair = $('#pair'),
    pairView = $('#pair-stage'),
    pairScrub = $('#pair-time'),
    pairToggle = $('#pair-toggle');
  const takes = $$('#previs [data-episode]');
  const firstCue = $('#pair-cue').textContent;
  let pairOverride = null;
  let pendingSeek = null;

  function refreshPairButton() {
    pairToggle.classList.toggle('playing', !pair.paused);
    pairToggle.setAttribute('aria-label', pair.paused ? '比較映像を再生' : '比較映像を一時停止');
  }
  function paintSeek(t) {
    pairScrub.value = t;
    pairScrub.style.setProperty('--done', (100 * t) / Number(pairScrub.max) + '%');
    pairScrub.setAttribute('aria-valuetext', t.toFixed(2) + '秒 / ' + pairScrub.max + '秒');
  }
  function seekPair() {
    if (pendingSeek === null || pair.readyState < 1) return;
    pair.currentTime = Math.min(pendingSeek, pair.duration - 1 / 24);
    pendingSeek = null;
  }
  function runPair() {
    if (!document.hidden && !isModal() && (pairOverride ?? !calm())) playLoop(pair);
    else pair.pause();
    refreshPairButton();
  }
  pair.addEventListener('play', refreshPairButton);
  pair.addEventListener('pause', refreshPairButton);
  pair.addEventListener('loadedmetadata', seekPair);
  pair.addEventListener('timeupdate', () => {
    if (pendingSeek === null) paintSeek(pair.currentTime);
  });
  pairScrub.addEventListener('input', () => {
    pairOverride = false;
    pair.pause();
    pendingSeek = pairScrub.valueAsNumber;
    paintSeek(pendingSeek);
    if (!pair.hasAttribute('src')) {
      pair.src = 'edition/' + pair.dataset.loop + '.mp4';
      pair.preload = 'auto';
      pair.load();
    }
    seekPair();
    refreshPairButton();
  });
  pairToggle.addEventListener('click', () => {
    pairOverride = pair.paused;
    runPair();
  });

  function showTake(choice) {
    const key = choice.dataset.episode;
    if (choice.getAttribute('aria-pressed') === 'true') return;
    const [title, duration, note] = films[key];
    takes.forEach((b) => b.setAttribute('aria-pressed', String(b === choice)));
    pair.pause();
    pendingSeek = null;
    pairOverride = null;
    pairView.dataset.layout = key === 'tea' ? 'side' : 'stack';
    pair.setAttribute(
      'aria-label',
      (key === 'tea' ? '左は福田京平の演技、右はAI版。' : '上は福田京平の演技、下はAI版。') + title,
    );
    pair.dataset.loop = 'pair-' + key;
    pair.poster = thumb(pair.dataset.loop);
    pair.removeAttribute('src');
    pair.load();
    pairScrub.max = Number(duration.slice(-2));
    paintSeek(0);
    $('#pair-length').textContent = duration;
    const film = $('[data-play]', pairView),
      post = $('.pair-post', pairView);
    film.dataset.play = key;
    film.href = media(key);
    film.setAttribute('aria-label', title + ' 本編を再生');
    post.href = 'https://x.com/not_fukuda/status/' + posts[key];
    post.setAttribute('aria-label', title + ' のX投稿を見る');
    $('#pair-cue').textContent = key === 'tea' ? firstCue : note;
    if (visible.has(pair)) runPair();
    else refreshPairButton();
    measureLater();
  }
  takes.forEach((b) => b.addEventListener('click', () => showTake(b)));
  paintSeek(0);

  function playLoop(v) {
    if (v.closest('.leaf[aria-hidden=true]')) {
      v.pause();
      return;
    }
    if (!v.hasAttribute('src') && v.dataset.loop) v.src = 'edition/' + v.dataset.loop + '.mp4';
    v.muted = true;
    if (v.paused) v.play().catch(() => {});
  }
  function updateVideos() {
    updatePreview();
    syncAir();
    roll();
    const animate = !document.hidden && !calm() && !isModal();
    syncCover(animate && visible.has(runwayFilm));
    visible.forEach((v) => (v === pair ? runPair() : animate ? playLoop(v) : v.pause()));
    labCycle();
  }
  const observer = new IntersectionObserver(
    (records) => {
      for (const r of records) {
        if (r.target.isConnected && r.isIntersecting && r.intersectionRatio > 0.015) visible.add(r.target);
        else {
          visible.delete(r.target);
          r.target.pause();
        }
      }
      updateVideos();
    },
    { threshold: [0, 0.02, 0.1] },
  );
  function discard(v) {
    observer.unobserve(v);
    visible.delete(v);
    v.pause();
    v.removeAttribute('src');
    v.load();
  }
  function setMotion(enabled, manual = false) {
    pairOverride = null;
    renderAuto(enabled);
    if (manual) html.classList.toggle('manual-motion', enabled);
    html.classList.toggle('still', !enabled);
    motion.setAttribute('aria-pressed', String(enabled));
    motion.setAttribute('aria-label', enabled ? '誌面の動きを止める' : '誌面の動きを再開する');
    $('span', motion).textContent = enabled ? 'Motion on' : 'Motion off';
    if (!enabled) cover.style.removeProperty('--drift');
    updateVideos();
    requestPaint();
  }
  motion.addEventListener('click', () => setMotion(calm(), true));
  reduced.addEventListener('change', () => setMotion(!reduced.matches));
  document.addEventListener('visibilitychange', updateVideos);
  document.addEventListener('pointerdown', () => updateVideos(), { once: true });

  function selectShelf(shelf) {
    if (!shelves[shelf]) return;
    const previousTop = grid.getBoundingClientRect().top;
    const animateTiles = grid.childElementCount && previousTop > 0 && previousTop < innerHeight;
    chosen = shelf;
    $$('.loop', grid).forEach(discard);
    grid.replaceChildren();
    grid.className = 'film-grid catalogue';
    grid.dataset.group = shelf;
    const start = filmIds.indexOf(shelves[shelf][0]);
    grid.style.counterReset = 'film ' + start;
    for (const key of shelves[shelf]) {
      const [title, duration, , preview = key] = films[key];
      const link = document.createElement('a');
      link.href = media(key);
      link.dataset.play = key;
      link.dataset.film = key;
      link.className = 'tile';
      link.setAttribute('aria-label', title + ' 本編を再生 ' + duration);
      link.innerHTML =
        '<span class="screen"><video class="loop" muted loop playsinline preload="none" aria-hidden="true"></video><i><svg aria-hidden="true"><use href="#triangle"/></svg></i></span><span class="film-info"><span></span><small></small></span>';
      $('.film-info span', link).textContent = title;
      $('.film-info small', link).textContent = duration;
      const loop = $('video', link);
      loop.poster = thumb(preview);
      loop.dataset.loop = preview;
      grid.append(link);
      observer.observe(loop);
    }
    $$('.modes button').forEach((btn) =>
      btn.setAttribute('aria-pressed', String(btn.dataset.shelf === chosen)),
    );
    $('#filmCount').textContent =
      two(start + 1) + '–' + two(start + shelves[shelf].length) + ' / ' + filmIds.length + ' Films';
    if (animateTiles && !calm())
      $$('.tile', grid).forEach((link, i) =>
        link.animate(
          [
            { opacity: 0.3, transform: 'translateY(15px)' },
            { opacity: 1, transform: 'translateY(0)' },
          ],
          { duration: 360, delay: i * 28, easing: 'ease-out', fill: 'backwards' },
        ),
      );
    measureLater();
  }
  $$('.modes button').forEach((button) =>
    button.addEventListener('click', () => {
      if (button.dataset.shelf !== chosen) selectShelf(button.dataset.shelf);
    }),
  );

  // Dialogs return keyboard focus to their exact entry point and release the film.
  function openDialog(d, from) {
    lastFocus = from;
    d.showModal();
    html.classList.add('modal');
    updateVideos();
  }
  function showFilm(key, from) {
    if (!films[key] || isModal()) return;
    const [title, , note, preview = key] = films[key];
    $('#film-title').textContent = title;
    const post = $('#film-post');
    post.hidden = !posts[key];
    if (posts[key]) post.href = 'https://x.com/not_fukuda/status/' + posts[key];
    else post.removeAttribute('href');
    $('.theatre-foot p').textContent = note;
    $('.theatre-foot a').href = media(key);
    player.poster = thumb(preview);
    player.setAttribute('aria-label', title);
    openDialog(theatre, from);
    player.src = media(key);
    player.play().catch(() => {});
  }
  player.addEventListener('error', () => {
    if (theatre.open && player.hasAttribute('src'))
      $('.theatre-foot p').textContent = '読み込めませんでした。「別タブで見る」をお試しください。';
  });
  for (const dlg of [theatre, contents, selves]) {
    $('.close', dlg).addEventListener('click', () => dlg.close());
    dlg.addEventListener('close', () => {
      if (dlg === theatre) {
        player.pause();
        player.removeAttribute('src');
        player.removeAttribute('poster');
        player.load();
      }
      html.classList.remove('modal');
      lastFocus?.focus({ preventScroll: true });
      lastFocus = null;
      updateVideos();
      measureLater();
      if (pendingPage !== null) {
        const next = pendingPage;
        pendingPage = null;
        goTo(next);
      }
    });
  }
  document.addEventListener('click', (e) => {
    const target = e.target.closest('[data-play]');
    if (!target || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    showFilm(target.dataset.play, target);
  });

  // One muted preview in the desktop contents. The pages behind the dialog stay paused.
  const art = $('.index-art'),
    indexClip = $('video', art),
    indexImage = $('img', art);
  let chapter = null,
    waitFrame = 0;
  function stopPreview() {
    cancelAnimationFrame(waitFrame);
    waitFrame = 0;
    art.classList.remove('playing');
    if (indexClip.hasAttribute('src')) {
      indexClip.pause();
      indexClip.removeAttribute('src');
      indexClip.load();
    }
  }
  function updatePreview() {
    if (!contents.open || !chapter || document.hidden || calm() || narrow.matches) {
      stopPreview();
      return;
    }
    const film = $('.leaf:not([aria-hidden]) video', chapter) || $('video.loop', chapter);
    const key = film?.dataset.loop;
    if (!key) {
      stopPreview();
      return;
    }
    const src = 'edition/' + key + '.mp4';
    if (indexClip.getAttribute('src') === src && !indexClip.paused) return;
    stopPreview();
    waitFrame = requestAnimationFrame(() => {
      waitFrame = 0;
      if (!contents.open || narrow.matches || calm() || document.hidden) return;
      indexClip.muted = true;
      indexClip.src = src;
      indexClip.play().catch(() => {});
    });
  }
  indexClip.addEventListener('playing', () => {
    if (contents.open && !indexClip.paused) art.classList.add('playing');
  });
  indexClip.addEventListener('error', () => art.classList.remove('playing'));
  narrow.addEventListener('change', updatePreview);
  function previewChapter(page) {
    chapter = page;
    art.dataset.chapter = page.id;
    indexImage.src = thumb(page.dataset.img);
    updatePreview();
  }
  contents.addEventListener('close', () => {
    chapter = null;
    stopPreview();
  });

  const menuLinks = pages.map((page, n) => {
    const a = document.createElement('a');
    a.href = '#' + page.id;
    a.innerHTML =
      '<span>' + two(n + 1) + '</span>' + page.dataset.name + '<small>' + page.dataset.jp + '</small>';
    const preview = () => previewChapter(page);
    a.addEventListener('pointerenter', preview);
    a.addEventListener('focus', preview);
    $('nav', contents).append(a);
    return a;
  });
  $$('[aria-controls="contents"]').forEach((b) =>
    b.addEventListener('click', () => {
      previewChapter(pages[Math.max(0, active)]);
      openDialog(contents, b);
    }),
  );

  function goTo(n, instant = false) {
    hidePeek();
    n = Math.max(0, Math.min(pages.length - 1, n));
    if (contents.open || selves.open) {
      pendingPage = n;
      (contents.open ? contents : selves).close();
      return;
    }
    if (theatre.open) return;
    const to = pages[n];
    if (
      !instant &&
      document.activeElement?.matches(
        'main a:focus-visible, .masthead a:focus-visible, .masthead button:focus-visible',
      )
    ) {
      to.tabIndex = -1;
      to.focus({ preventScroll: true });
    }
    const top = to.offsetTop;
    const direct = Math.abs(n - active) > 1;
    if (direct && !instant && !calm() && typeof document.startViewTransition === 'function') {
      // A resize (including rotation) can cancel the browser screenshot.
      // The navigation itself still runs, using the destination's new position.
      const transition = document.startViewTransition(() => {
        window.scrollTo({ top: to.offsetTop, behavior: 'instant' });
        paint();
      });
      if (transition) {
        const skip = () => transition.skipTransition();
        const cleanup = () => removeEventListener('resize', skip);
        addEventListener('resize', skip, { once: true });
        transition.ready.catch((err) => {
          if (!['AbortError', 'InvalidStateError'].includes(err.name)) throw err;
          measureLater();
        });
        transition.finished.then(cleanup, cleanup);
      }
    } else {
      window.scrollTo({ top, behavior: instant || calm() || direct ? 'instant' : 'smooth' });
    }
    if (location.hash !== '#' + to.id) {
      try {
        history.replaceState(null, '', '#' + to.id);
      } catch {}
    }
    requestPaint();
  }
  const peek = $('.peek');
  function hidePeek() {
    peek.classList.remove('show');
  }
  function showPeek(offset) {
    if (narrow.matches || isModal() || active < 0) return;
    const number = (active + offset + pages.length) % pages.length;
    const p = pages[number];
    $('img', peek).src = thumb(p.dataset.img);
    $('span', peek).textContent = two(number + 1) + '　' + (voices[p.id] || p.dataset.jp);
    peek.classList.add('show');
  }
  for (const [button, offset] of [
    [$('.prev'), -1],
    [$('.next'), 1],
  ]) {
    button.addEventListener('pointerenter', (e) => {
      if (e.pointerType === 'mouse') showPeek(offset);
    });
    button.addEventListener('pointerleave', hidePeek);
    button.addEventListener('focus', () => {
      if (button.matches(':focus-visible')) showPeek(offset);
    });
    button.addEventListener('blur', hidePeek);
  }
  const prev = () => goTo(active > 0 ? active - 1 : pages.length - 1);
  const next = () => goTo((active + 1) % pages.length);
  $('.prev').addEventListener('click', prev);
  $('.next').addEventListener('click', next);
  cue.addEventListener('click', next);
  const pageFor = (hash) => pages.findIndex((p) => p.id === hash.slice(1));
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
    const n = pageFor(a.hash);
    if (n >= 0) {
      e.preventDefault();
      goTo(n);
    }
  });

  // Foreground, facing page ink and paper follow the section even after a reorder.
  const ink = '#0a0a0a',
    cream = '#ffffff';
  const palettes = {
    cover: [cream, cream, 'transparent'],
    ip: [cream, cream, '#300916'],
    editor: ['#0a0a0a', '#0a0a0a', '#ffffff'],
    sauna: ['#0a0a0a', '#0a0a0a', '#e4e4e4'],
    onair: [cream, ink, '#ffffff'],
    1406: [cream, cream, '#101010'],
    fashion: [cream, cream, '#090909'],
    latest: [cream, cream, '#090909'],
    btc: [ink, ink, '#ffffff'],
    previs: ['#ffffff', '#ffffff', '#191819'],
    seeing: [cream, cream, '#161616'],
    fdc: ['#ffffff', '#ffffff', '#090909'],
    awards: ['#0a0a0a', '#0a0a0a', '#fafafa'],
    cpp: [cream, cream, '#590b21'],
    menu: [ink, ink, '#ffffff'],
    contact: [cream, cream, '#090909'],
  };
  $('.count span').textContent = two(pages.length);
  function setInk(n) {
    const id = pages[n].id;
    const [base, right, rail] = palettes[id];
    const mobile = narrow.matches;
    const needsFade =
      mobile || (!['fashion', 'contact'].includes(id) && pages[n].offsetHeight > innerHeight + 8);
    html.style.setProperty('--top-ink', mobile && id === 'contact' ? cream : base);
    html.style.setProperty('--low-ink', mobile && id === 'onair' ? ink : base);
    html.style.setProperty('--right-ink', right);
    html.style.setProperty('--fade', needsFade ? rail : 'transparent');
    if (mobile && ['contact', 'fashion', 'onair'].includes(id))
      $('.masthead').style.setProperty('--fade', '#12090ccc');
    else $('.masthead').style.removeProperty('--fade');
    $('meta[name="theme-color"]').content = id === 'cover' ? '#0a0a0a' : rail;
  }

  function mark(n) {
    hidePeek();
    active = n;
    document.body.dataset.current = pages[n].id;
    signPage(n);
    bar.textContent = two(n + 1);
    html.style.setProperty('--progress', ((n + 1) / pages.length) * 100 + '%');
    const last = n === pages.length - 1;
    cue.classList.toggle('up', last);
    cue.setAttribute('aria-label', last ? '表紙へ戻る' : '次のページへ');
    $('span', cue).textContent = last ? 'Top' : 'Scroll';
    menuLinks.concat($$('.nav a')).forEach((a) => {
      if (a.hash === '#' + pages[n].id) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
    setInk(n);
    syncAir();
    labCycle();
  }
  // The sheet moves across the screen during the last viewport of a spread.
  // The reader can stay on a long page and scroll its text before turning it.
  const paper = document.createElement('div');
  paper.className = 'paper-turn';
  paper.setAttribute('aria-hidden', 'true');
  paper.innerHTML = '<i><span class="leaf-sign"><b>福田京平</b></span></i>';
  paper.hidden = true;
  document.body.append(paper);
  pages.forEach((p, i) => {
    p.style.zIndex = pages.length - i;
  });
  // A fragment jump may fire scrollend before the frame that changes the
  // folio. Write the URL with the same page index that is actually painted.
  let syncPageLink = false;
  addEventListener('scrollend', () => {
    if (!location.hash || isModal()) return;
    syncPageLink = true;
    requestPaint();
  });
  function pin(p) {
    if (p.used) return;
    p.spread.parentElement.style.height = p.height + 'px';
    p.spread.classList.add('turn-surface');
    p.used = true;
  }
  function unpin(p) {
    if (!p.used) return;
    p.spread.parentElement.style.removeProperty('height');
    p.spread.classList.remove('turn-surface');
    p.spread.style.removeProperty('transform');
    p.spread.style.removeProperty('clip-path');
    p.spread.style.removeProperty('will-change');
    p.used = false;
  }
  function paint() {
    queued = false;
    const y = scrollY,
      H = innerHeight,
      W = innerWidth;
    const fresh = needsMeasure;
    if (fresh) {
      positions.forEach(unpin);
      positions = pages.map((p) => ({
        top: p.offsetTop,
        height: p.offsetHeight,
        spread: $('.spread', p),
        used: false,
      }));
      needsMeasure = false;
    }
    let n = 0,
      edge = false;
    const still = calm();
    positions.forEach((p, i) => {
      const dy = p.top - y;
      const remaining = p.height + dy;
      if (dy <= H * 0.49) n = i;
      if (still || dy >= H - 0.5 || remaining <= 0.5) {
        unpin(p);
        return;
      }
      // The facing page starts just below the scroll area and rises behind the outgoing sheet.
      if (dy > 0.5 && i > 0) {
        pin(p);
        p.spread.style.transform = 'translate3d(0,0,0)';
        p.spread.style.clipPath = '';
        return;
      }
      if (remaining >= H - 0.5 || i === positions.length - 1) {
        unpin(p);
        return;
      }
      const f = Math.max(0, Math.min(1, 1 - remaining / H));
      const lift = Math.min(0, H - p.height),
        pressure = Math.sin(f * Math.PI);
      const slope = Math.min(16, (11 * W) / H) * pressure;
      const deviation = 0.5 * H * Math.tan((slope * Math.PI) / 180);
      const x = (1 - f) * W;
      const upper = x + deviation + Math.max(0, p.height - H) * Math.tan((slope * Math.PI) / 180);
      const lower = x - deviation;
      p.spread.style.transform = 'translate3d(0,' + lift.toFixed(2) + 'px,0)';
      p.spread.style.clipPath =
        'polygon(0 0,' + upper.toFixed(1) + 'px 0,' + lower.toFixed(1) + 'px 100%,0 100%)';
      p.spread.style.willChange = 'clip-path,transform';
      pin(p);
      edge = true;
      const width = Math.min(358, W * 0.4) * pressure;
      paper.firstElementChild.style.width = width.toFixed(2) + 'px';
      paper.firstElementChild.style.transform =
        'translate3d(' + (x - width * 0.83).toFixed(2) + 'px,0,0) rotate(' + slope.toFixed(2) + 'deg)';
    });
    paper.hidden = !edge;
    if (n !== active) mark(n);
    else if (fresh) setInk(n);
    if (syncPageLink) {
      syncPageLink = false;
      const hash = '#' + pages[n].id;
      if (!isModal() && location.hash && location.hash !== hash) {
        try {
          history.replaceState(null, '', hash);
        } catch {}
      }
    }
    if (fresh) place();
    writeNote();
    roll();
  }

  function requestPaint() {
    if (!queued) {
      queued = true;
      requestAnimationFrame(paint);
    }
  }
  function measureLater() {
    needsMeasure = true;
    requestPaint();
  }
  addEventListener('scroll', requestPaint, { passive: true });
  addEventListener('resize', measureLater, { passive: true });
  addEventListener('pageshow', measureLater);
  const sizes = new ResizeObserver(measureLater);
  pages.forEach((p) => sizes.observe(p));
  document.addEventListener('keydown', (e) => {
    if (
      isModal() ||
      e.altKey ||
      e.metaKey ||
      e.ctrlKey ||
      e.target.closest?.('input,textarea,select,[contenteditable]')
    )
      return;
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      next();
    }
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      prev();
    }
    if (e.key === 'Home') {
      e.preventDefault();
      goTo(0);
    }
    if (e.key === 'End') {
      e.preventDefault();
      goTo(pages.length - 1);
    }
    if (e.key === 'PageDown' || e.key === 'PageUp') {
      const page = pages[active];
      const rect = page.getBoundingClientRect();
      if (e.key === 'PageDown' && rect.bottom <= innerHeight + 2 && active < pages.length - 1) {
        e.preventDefault();
        next();
      }
      if (e.key === 'PageUp' && rect.top >= -2 && active > 0) {
        e.preventDefault();
        prev();
      }
    }
  });
// The running head is a sentence that travels with the reader.
const voices = {
  cover: '私をめくる',
  latest: 'まず、私の映像から。',
  editor: '編集長でした。',
  btc: 'ラフが、プロンプトに。',
  previs: '私が、絵コンテ。',
  fashion: '一日で、ブランドのHPを。',
  ip: 'ふたりを育てています。',
  awards: '万博のスクリーンに。',
  cpp: 'つくりながら、試す。',
  seeing: 'カメラもつくりました。',
  fdc: '現場に入ります。',
  menu: '来シーズンの一着を。',
  1406: '関内で、14時06分。',
  sauna: '仮アルバイト見習い。',
  onair: '出て、ツッコんで、編集。',
  contact: '次は、ご一緒に。',
};
const byline = $('.fold-trigger');
const voice = $('.aside-voice', byline);
// Four encounters, kept just for the current reading. Never infer the missing pages
// from a high folio number: jumping to Contact must not fill an unread portrait.
const encounters = new Map([
  ['editor', 0],
  ['latest', 1],
  ['seeing', 2],
  ['onair', 3],
]);
const readSides = new Set();
const miniLeaves = $$('.fold-icon i', byline);
function signPage(n) {
  delta = 0;
  clearTimeout(peekTimer);
  const id = pages[n].id;
  const seen = encounters.get(id);
  if (seen !== undefined) {
    readSides.delete(seen);
    readSides.add(seen);
  }
  miniLeaves.forEach((leaf, i) => leaf.classList.toggle('read', readSides.has(i)));
  const line =
    id === 'contact' && readSides.size === 4 ? '四つとも、私です。' : voices[id] || pages[n].dataset.jp;
  voice.textContent = line;
  byline.setAttribute('aria-label', '福田京平をめくる　' + line);
  if (calm()) return;
  $$('.kanji span, .fold-icon i', $('.masthead')).forEach((el, i) => {
    el.animate(
      [
        { transform: 'perspective(250px) rotateY(-94deg)' },
        { transform: 'perspective(250px) rotateY(0deg)' },
      ],
      { duration: 385, delay: (i % 4) * 53, fill: 'backwards', easing: 'cubic-bezier(.19,.85,.2,1)' },
    );
  });
  voice.animate(
    [
      { transform: 'translateY(.65em)', opacity: 0 },
      { transform: 'translateY(0)', opacity: 1 },
    ],
    { duration: 330, delay: 95, fill: 'backwards', easing: 'ease-out' },
  );
}

// The four leaves stay turned independently. Last touched side owns the caption.
const sides = [
  ['顔にはかけたくない。服も見せたい。', ['editor', '『JELLY』の頃'], ['btc', 'ラフとAI']],
  ['とうとう、文字を着せてしまいました。', ['latest', 'AI Films'], ['awards', '上映・受賞歴']],
  ['好きな写りを、次も撮れるようにする。', ['seeing', 'カメラをつくる'], ['fdc', 'ブランドの現場へ']],
  ['出るのも、編集するのも、私です。', ['previs', '自分プリビズ'], ['onair', 'サウナで出演']],
];
const faces = $$('.face', selves);
const sideText = $('.fold-copy p', selves);
const sideLinks = $('.fold-jumps', selves);
const firstLine = sideText.textContent;
let opened = [];
const selectClip = $('.verso video', selves);
function playSide() {
  if (selves.open && !document.hidden && !calm() && faces[0].classList.contains('speaking')) {
    playLoop(selectClip);
  } else {
    selectClip.pause();
  }
}
function turnFace(i) {
  if (i == null) {
    opened = pages[active]?.id === 'cover' ? [] : [...readSides];
    const here = encounters.get(pages[active]?.id);
    if (here !== undefined) opened = opened.filter((index) => index !== here).concat(here);
  } else if (i === opened.at(-1)) {
    opened.pop();
  } else {
    opened = opened.filter((index) => index !== i).concat(i);
  }
  showFaces();
}
function showFaces() {
  const focus = opened.at(-1);
  faces.forEach((face, index) => {
    face.setAttribute('aria-pressed', String(opened.includes(index)));
    face.classList.toggle('speaking', index === focus);
  });
  const [copy, ...links] = sides[focus] || [firstLine];
  sideText.replaceChildren();
  for (const part of copy.match(/[^、。]+[、。]?/g) || [copy]) {
    const phrase = document.createElement('span');
    phrase.textContent = part;
    sideText.append(phrase);
  }
  sideLinks.replaceChildren();
  if (!links.length) {
    const hint = document.createElement('span');
    hint.className = 'drag-hint';
    hint.textContent = '名前を横になぞっても、めくれます。';
    sideLinks.append(hint);
  }
  for (const [id, label] of links) {
    const a = document.createElement('a');
    a.href = '#' + id;
    a.textContent = label + '　→';
    sideLinks.append(a);
  }
  playSide();
}
// One stroke can turn the entire name. A stroke beginning on a picture folds it back.
const portrait = $('.portrait', selves);
let stroke = null;
let ignoreClickUntil = -Infinity;
function releaseStroke() {
  if (stroke && portrait.hasPointerCapture?.(stroke.id)) portrait.releasePointerCapture(stroke.id);
  stroke = null;
  portrait.classList.remove('drawing');
}
portrait.addEventListener('pointerdown', (e) => {
  if (e.isPrimary === false || e.button !== 0) return releaseStroke();
  const i = faces.indexOf(e.target.closest('.face'));
  if (i < 0) return;
  ignoreClickUntil = -Infinity;
  stroke = {
    id: e.pointerId,
    x: e.clientX,
    y: e.clientY,
    start: i,
    last: i,
    started: false,
    rect: portrait.getBoundingClientRect(),
    reveal: !opened.includes(i),
  };
});
portrait.addEventListener('pointermove', (e) => {
  const s = stroke;
  if (!s || e.pointerId !== s.id || !s.rect.width) return;
  if (!e.buttons && e.pointerType === 'mouse') return releaseStroke();
  const x = e.clientX - s.x;
  const y = e.clientY - s.y;
  const here = Math.min(3, Math.max(0, Math.floor((4 * (e.clientX - s.rect.left)) / s.rect.width)));
  const first = !s.started;
  if (first) {
    if (Math.abs(y) > 12 && Math.abs(y) > Math.abs(x)) return releaseStroke();
    if (Math.abs(x) < 12 || Math.abs(x) < 1.35 * Math.abs(y)) return;
    s.started = true;
    portrait.setPointerCapture?.(e.pointerId);
    portrait.classList.add('drawing');
  } else if (s.last === here) return;
  const step = here >= s.last ? 1 : -1;
  for (let i = first ? s.start : s.last + step; i !== here + step; i += step) {
    opened = opened.filter((index) => index !== i);
    if (s.reveal) opened.push(i);
  }
  s.last = here;
  showFaces();
});
portrait.addEventListener('pointerup', (e) => {
  if (stroke?.started) ignoreClickUntil = e.timeStamp + 400;
  releaseStroke();
});
portrait.addEventListener('pointercancel', releaseStroke);
portrait.addEventListener('lostpointercapture', (e) => {
  if (e.target === portrait && e.pointerId === stroke?.id) releaseStroke();
});
selves.addEventListener('close', () => {
  releaseStroke();
  playSide();
});
document.addEventListener('visibilitychange', playSide);
faces.forEach((face, i) =>
  face.addEventListener('click', (e) => {
    if (!e.detail || e.timeStamp > ignoreClickUntil) turnFace(i);
  }),
);
byline.addEventListener('click', () => {
  if (isModal()) return;
  hidePeek();
  turnFace(null);
  openDialog(selves, byline);
  playSide();
  selves.scrollTop = 0;
});

// Keep the reading order; secondary credits unfold in place on a phone.
const backgroundNotes = $('.background-notes');
function layoutNotes() {
  backgroundNotes.open = !narrow.matches;
  measureLater();
}
layoutNotes();
narrow.addEventListener('change', layoutNotes);
backgroundNotes.addEventListener('toggle', measureLater);

const main = $('main');
function roomToRead(n, direction) {
  const box = pages[n].getBoundingClientRect();
  return direction > 0 ? box.bottom - innerHeight : -box.top;
}
function followEdge(n, direction) {
  const to = pages[n + direction];
  if (!to) return;
  // Scroll back to the bottom of a long article, where the reader left it.
  if (direction < 0 && to.offsetHeight > innerHeight + 2) {
    hidePeek();
    window.scrollTo({
      top: to.offsetTop + to.offsetHeight - innerHeight,
      behavior: calm() ? 'instant' : 'smooth',
    });
    requestPaint();
  } else goTo(n + direction);
}
const zoomed = () => (window.visualViewport?.scale ?? 1) > 1.01;
const formField = 'input,textarea,select,[contenteditable]';
let delta = 0,
  lastWheel = -Infinity,
  lastTurn = -Infinity,
  peekTimer = 0;
// Accumulate a short wheel gesture at a boundary. An isolated nudge gets a preview.
addEventListener(
  'wheel',
  (e) => {
    if (
      !e.cancelable ||
      e.defaultPrevented ||
      active < 0 ||
      isModal() ||
      zoomed() ||
      e.metaKey ||
      e.ctrlKey ||
      e.shiftKey ||
      e.altKey ||
      calm() ||
      Math.abs(e.deltaY) <= Math.abs(e.deltaX) ||
      e.target.closest?.(formField + ',.manuscript,[role="slider"]')
    )
      return;
    const now = e.timeStamp;
    const gap = now - lastWheel;
    const dir = Math.sign(e.deltaY);
    lastWheel = now;
    if (now - lastTurn < 490 || (now - lastTurn < 1450 && gap < 155)) {
      e.preventDefault();
      return;
    }
    lastTurn = -Infinity;
    const pixels = e.deltaY * (e.deltaMode === 1 ? 24 : e.deltaMode === 2 ? innerHeight : 1);
    const remaining = roomToRead(active, dir);
    if (!pages[active + dir] || remaining > 2) {
      delta = 0;
      // A large last wheel tick may finish a paragraph, but should not skip the page edge.
      if (remaining > 2 && Math.abs(pixels) > remaining && pages[active + dir]) {
        e.preventDefault();
        window.scrollTo({ top: scrollY + dir * remaining, behavior: 'instant' });
      }
      return;
    }
    e.preventDefault();
    if (gap > 610 || Math.sign(delta) !== dir) delta = 0;
    delta += pixels;
    clearTimeout(peekTimer);
    if (Math.abs(delta) >= 126) {
      lastTurn = now;
      delta = 0;
      followEdge(active, dir);
    } else if (Math.abs(delta) >= 5) {
      showPeek(dir);
      peekTimer = setTimeout(() => {
        delta = 0;
        hidePeek();
      }, 710);
    }
  },
  { passive: false },
);

// Finger motion inside an article remains native. The start page, not the
// page under the finger at release, determines the single destination.
const localControls = '.air-desk,.pressroom,.pair-controls,.finder,.negative,.orbit,.keytag';
let swipe = null;
main.addEventListener(
  'touchstart',
  (e) => {
    swipe = null;
    if (e.touches.length !== 1 || isModal() || zoomed() || active < 0 || e.target.closest(formField)) return;
    const finger = e.touches[0];
    if (finger.clientX < 16 || finger.clientX > innerWidth - 16) return;
    swipe = {
      x: finger.clientX,
      y: finger.clientY,
      n: active,
      local: !!e.target.closest(localControls),
      top: roomToRead(active, -1) <= 3,
      end: roomToRead(active, 1) <= 3,
    };
  },
  { passive: true },
);
main.addEventListener(
  'touchend',
  (e) => {
    const origin = swipe;
    swipe = null;
    if (!origin || isModal() || zoomed() || e.defaultPrevented || active !== origin.n) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - origin.x,
      dy = t.clientY - origin.y;
    const x = Math.abs(dx),
      y = Math.abs(dy);
    const horizontal = !origin.local && x >= 36 && x > 1.5 * y;
    const vertical =
      y >= Math.max(42, Math.min(56, innerHeight * 0.06)) &&
      y > 1.5 * x &&
      (dy < 0 ? origin.end : origin.top);
    if (!horizontal && !vertical) return;
    const dir = (horizontal ? dx : dy) < 0 ? 1 : -1;
    if (!pages[origin.n + dir]) return;
    if (e.cancelable) e.preventDefault();
    if (horizontal) goTo(origin.n + dir);
    else followEdge(origin.n, dir);
  },
  { passive: false },
);
main.addEventListener('touchcancel', () => {
  swipe = null;
});
  $('#cover').addEventListener(
    'pointermove',
    (e) => {
      if (calm() || e.pointerType !== 'mouse' || active !== 0) return;
      cover.style.setProperty('--drift', ((e.clientX / innerWidth - 0.5) * 18).toFixed(1) + 'px');
    },
    { passive: true },
  );
  $('#cover').addEventListener('pointerleave', () => cover.style.removeProperty('--drift'));

  // A few letters leave the hem as the pointer passes across it.
  const trail = $('.type-trail');
  let lastStamp = 0,
    lastX = -100,
    lastY = -100,
    letter = 0;
  $('.cover-hit').addEventListener(
    'pointermove',
    (e) => {
      if (
        e.pointerType !== 'mouse' ||
        narrow.matches ||
        calm() ||
        active !== 0 ||
        isModal() ||
        !trail.animate
      )
        return;
      if (e.timeStamp - lastStamp < 95 || Math.hypot(lastX - e.clientX, lastY - e.clientY) < 32) return;
      lastStamp = e.timeStamp;
      lastX = e.clientX;
      lastY = e.clientY;
      const g = document.createElement('span');
      g.textContent = '福田京平TypoChic'[letter % 12];
      g.style.left = lastX + 'px';
      g.style.top = lastY + 'px';
      trail.append(g);
      const spin = letter++ % 2 ? 1 : -1;
      const ani = g.animate(
        [
          { opacity: 0, transform: 'translate(-8px,0) rotate(0) scale(.48)' },
          {
            opacity: 0.95,
            transform: 'translate(1px,-19px) rotate(' + spin * 11 + 'deg) scale(1)',
            offset: 0.23,
          },
          { opacity: 0, transform: 'translate(45px,-67px) rotate(' + spin * 41 + 'deg) scale(.65)' },
        ],
        { duration: 930, easing: 'ease-out' },
      );
      ani.onfinish = () => g.remove();
    },
    { passive: true },
  );
  motion.addEventListener('click', () => trail.replaceChildren());

  // Editor's marginalia. The coordinates refer to each subject, not a screen size.
  const notes = {
    ip: [
      '一枚先の、ノボク。',
      '「そのイス、わらって」。撮影現場では「片づけて」の意味です。東京に来たばかりのノボクは、イスに向かって笑ってしまう。さて、次の一枚。どんな顔でイスを運ぶだろう。',
      '.ip-nobok .ip-frame',
      0.48,
      0.35,
      0.35,
      0.28,
    ],
    editor: [
      'おまけのほうが先。',
      '付録のコスメの色を決める。それでどんな顔がつくれるかを考える。すると、雑誌の中にもうひとつ企画ができる。',
      '.booklet',
      0.5,
      0.55,
      0.43,
      0.38,
    ],
    sauna: [
      'こにちわ！',
      'サ活はいつも「こにちわ！」で始めて「せば！」で締める。間は好き放題です。一日の出来事を時刻で並べた日も、「あ」を44回並べた日もあります。',
      '.keytag',
      0.57,
      0.67,
      0.39,
      0.22,
    ],
    onair: [
      'チャンネル登録は、誰が頼む？',
      '普通なら、ひと言で済むお願いです。どっちが言うかでもめ始めると、そっちのほうを見せたくなる。',
      '.episodes div:last-child',
      0.46,
      0.47,
      0.43,
      0.49,
    ],
    1406: [
      '行き先は、横須賀。',
      'まさるくんに何度も言われていたのに、私が気になったのは、深津さんの「仕事はないかもしれない」のほうでした。',
      '.clock-window',
      0.69,
      0.52,
      0.15,
      0.46,
    ],

    cover: [
      'プリントは、やめる。',
      '布に文字を刷ると、柄になる。文字を一つ抜いたら、ドレスに穴があく。そこまでやって、やっと「文字を着る」。',
      '.runway',
      0.44,
      0.55,
      0.14,
      0.14,
    ],
    fashion: [
      'モデルは、ひとり。',
      'ノボクというモデルをつくった。服が替わっても、朝が夜になっても、同じ彼女が着る。一人のクローゼットをのぞくような店にしたかった。',
      '.brand-art',
      0.49,
      0.35,
      0.25,
      0.2,
    ],
    latest: [
      '彼女には、動かないでもらった。',
      '写真なら、モデルがじっとしているのは当たり前。じゃあ、そのまま45秒の映画にしたら？　いちばん小さな動きが、妙に気になる。',
      '[data-film=blink] .screen',
      0.5,
      0.48,
      0.42,
      0.42,
    ],
    btc: [
      '丸をつけなかったコマ。',
      'ベタ焼きに赤鉛筆で丸をつけて、雑誌に載せる一枚を選ぶ。じゃあ、丸をつけなかったコマも、順番に見せたら？',
      '.street-film',
      0.72,
      0.53,
      0.27,
      0.24,
    ],
    previs: [
      '小道具は、白いボール。',
      'ライムを切って、搾って、飲む。公園のベンチで私が手にしていたのは、おもちゃのボールです。',
      '#previs [data-episode=lime]',
      0.5,
      0.55,
      0.24,
      0.59,
    ],
    seeing: [
      '青にも、いろいろ。',
      '空のカットで、コンパクトと一眼レフを行ったり来たり。雲の白いところと、そのすぐ脇の青を見てみてください。',
      '.negative button:nth-child(2)',
      0.5,
      0.48,
      0.47,
      0.28,
    ],
    fdc: [
      'この赤、どの赤？',
      '「この赤、うちの赤と違うよね」。たとえば、色だけは人の目で確かめたい。そんな現場なら、担当者がOKを出すまで投稿を待つ仕組みにします。',
      '.color-stack video',
      0.5,
      0.47,
      0.28,
      0.31,
    ],
    awards: [
      '耳に、若い頃の印を。',
      '『Dress Code』のおばあさんは、実はノボク。年齢を重ねた彼女にも、いつもの金のフープピアスを残した。',
      '.proofs a[data-play=dress]',
      0.5,
      0.5,
      0.51,
      0.53,
    ],
    cpp: [
      '着替えは、柱のかげで。',
      '回転木馬の柱がレンズの前を通る。ほんの一瞬、モデルの姿が隠れる。そこが、着替えどきです。',
      '.orbit',
      0.5,
      0.5,
      0.195,
      0.22,
    ],
    menu: [
      'まず、一着。',
      '来シーズン、いちばん着てほしいのはどの服ですか。背中がきれいなワンピースなら、最初のカットは後ろ姿にします。',
      '.rates h3',
      0.46,
      0.48,
      0.5,
      0.69,
    ],
    contact: [
      'で、次は何を着せよう。',
      '文字を着せた。ロボットも着飾らせた。今度は、あなたのブランドだったらどうだろう。まだ企画になる前の話から、聞かせてください。',
      '.contact-movie',
      0.54,
      0.45,
      0.23,
      0.17,
    ],
  };
  const margin = $('#margin-note'),
    pen = $('.pencil'),
    slip = $('.manuscript', margin);
  const ring = $('.mark-ring', margin),
    line = $('.mark-line', margin);
  let press = null,
    suppressClick = false,
    noteKey = '';
  function writeNote() {
    if (margin.hidden || active < 0) return;
    const id = pages[active].id;
    const variants = {
      collection: [
        '人を着替えさせる。',
        '回転木馬の柱がレンズを横切る。隠れるのはほんの一瞬。そこで着替えれば、カットを割らずに何着も見せられる。',
        '[data-film=merry] .screen',
        0.5,
        0.48,
        0.42,
        0.42,
      ],
      vertical: [
        '帽子のほうが大きい。',
        '証明写真は、枠も顔の大きさも決まっている。そこへ、とてもおさまらない帽子を持ち込んでみたら。',
        '[data-film=bighat] .screen',
        0.5,
        0.48,
        0.42,
        0.42,
      ],
      stories: [
        '柄の端で、すれ違う。',
        '『A Perfect Mismatch』の二人は、同じ布に描かれている。隣の柄まで行けないとしたら、どこを縫えば、二人は会えるだろう。',
        '[data-film=mismatch] .screen',
        0.5,
        0.48,
        0.42,
        0.42,
      ],
      cinema: [
        '撮っている人は、どこにいる？',
        '撮影が終わると、モデルの写真はたくさん残る。じゃあ、ずっとこちらを見ていた人の写真は、誰が撮るんだろう。',
        '[data-film=firstphoto] .screen',
        0.5,
        0.48,
        0.42,
        0.42,
      ],
      motion: [
        '雑誌の、次の一枚。',
        '見開きの右と左、どの絵を隣に置くか。映像で変わったのは、その二枚のあいだに時間が流れること。',
        '[data-film=zine] .screen',
        0.5,
        0.48,
        0.42,
        0.42,
      ],
      archive: [
        '40年を、一つの台所に。',
        '若い頃の彼女も、年を重ねた彼女も、同じ台所にいる。時間を巻き戻すかわりに、全員にそこにいてもらった。',
        '[data-film=everyone] .screen',
        0.5,
        0.48,
        0.42,
        0.42,
      ],
    };
    const [title, body, selector, x, y, rx, ry] = (id === 'latest' && variants[chosen]) || notes[id];
    const key = id + title;
    const fresh = noteKey !== key;
    if (fresh) {
      noteKey = key;
      $('.label', slip).textContent = 'Editor’s note   /   ' + two(active + 1);
      $('h3', slip).textContent = title;
      $('p', slip).textContent = body;
      margin.classList.remove('write');
    }
    const subject = $(selector, pages[active]);
    if (!subject) return;
    const r = subject.getBoundingClientRect(),
      W = innerWidth,
      H = innerHeight;
    const small = narrow.matches;
    const centerX = r.left + r.width * x,
      centerY = r.top + r.height * y;
    const A = Math.min(r.width * rx, W * 0.235),
      B = Math.min(r.height * ry, H * 0.167);
    const sw = slip.offsetWidth,
      sh = slip.offsetHeight;
    const right = centerX < W / 2;
    const px =
      id === 'cover' && !small && W > 980
        ? W * 0.26 - sw / 2
        : small
          ? (W - sw) / 2
          : right
            ? W * 0.9 - sw
            : W * 0.1;
    const py =
      id === 'cover' && W > 980 && H >= 640
        ? H * 0.87 - sh
        : H < 520
          ? (H - sh) / 2
          : small
            ? centerY > H * 0.52
              ? H * 0.15
              : H * 0.855 - sh
            : centerY > H * 0.6
              ? H * 0.24
              : H * 0.79 - sh;
    slip.style.left = px + 'px';
    slip.style.top = py + 'px';
    const visibleTarget = centerY > H * 0.088 && centerY < H * 0.9;
    const X = centerX,
      Y = centerY;
    const Q = (u, v) => (X + u * A).toFixed(1) + ' ' + (Y + v * B).toFixed(1);
    ring.setAttribute(
      'd',
      visibleTarget
        ? 'M' +
            Q(0.56, -0.94) +
            ' C' +
            Q(-0.1, -1.22) +
            ' ' +
            Q(-1.06, -0.65) +
            ' ' +
            Q(-1, 0.1) +
            ' S' +
            Q(-0.36, 1.24) +
            ' ' +
            Q(0.33, 0.84) +
            ' S' +
            Q(1.28, -0.25) +
            ' ' +
            Q(0.8, -0.78) +
            ' Q' +
            Q(0.34, -1.32) +
            ' ' +
            Q(-0.5, -0.68)
        : '',
    );
    const sx = px + sw * (small ? 0.39 : right ? 0.05 : 0.95),
      sy = py + sh * 0.49;
    const theta = Math.atan2((sy - Y) / Math.max(B, 1), (sx - X) / Math.max(A, 1));
    const ex = X + A * Math.cos(theta),
      ey = Y + B * Math.sin(theta);
    line.setAttribute(
      'd',
      visibleTarget
        ? 'M' +
            sx +
            ' ' +
            sy +
            ' Q' +
            (sx * 0.62 + ex * 0.38 + (small ? 50 : 0)) +
            ' ' +
            (ey * 0.96 + sy * 0.04) +
            ' ' +
            ex +
            ' ' +
            ey
        : '',
    );
    if (fresh) margin.classList.add('write');
  }
  function annotate(on) {
    margin.hidden = !on;
    pen.setAttribute('aria-pressed', String(on));
    pen.setAttribute('aria-label', on ? '編集長の赤字を隠す' : '編集長の赤字を見る');
    $('span', pen).textContent = on ? '赤字を隠す' : '赤字を見る';
    noteKey = '';
    writeNote();
  }
  pen.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || !e.isPrimary) return;
    suppressClick = false;
    if (!margin.hidden) return;
    press = e.timeStamp;
    pen.setPointerCapture?.(e.pointerId);
    annotate(true);
  });
  pen.addEventListener('pointerup', (e) => {
    if (press === null) return;
    if (e.timeStamp - press > 510) annotate(false);
    press = null;
    suppressClick = true;
  });
  pen.addEventListener('pointercancel', () => {
    if (press !== null) annotate(false);
    press = null;
  });
  pen.addEventListener('click', (e) => {
    if (!suppressClick || !e.detail) annotate(margin.hidden);
    suppressClick = false;
  });
  $('.close', margin).addEventListener('click', () => {
    annotate(false);
    pen.focus({ preventScroll: true });
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !isModal() && !margin.hidden) annotate(false);
  });

  // Move the contact prints on an ellipse. The far side passes behind the lettering.
  const orbit = $('.orbit'),
    prints = $$('a', orbit);
  const step = (Math.PI * 2) / prints.length;
  let angle = 0.1,
    speed = 0,
    throwBy = 0,
    lastTime = 0,
    spinId = null,
    dragging = null,
    hoverPause = false,
    clickBlock = 0;
  function place() {
    const mobile = narrow.matches;
    const W = orbit.clientWidth,
      H = orbit.clientHeight;
    const rx = W * (mobile ? 0.254 : 0.335),
      ry = H * (mobile ? 0.321 : 0.274);
    prints.forEach((card, i) => {
      const a = angle + step * i,
        z = Math.cos(a),
        x = Math.sin(a);
      const scale = (mobile ? 0.84 : 0.83) + 0.17 * z;
      card.style.transform =
        'translate(-50%, -50%) translate3d(' +
        (rx * x).toFixed(2) +
        'px,' +
        (ry * z).toFixed(2) +
        'px,0) rotate(' +
        (x * -9 + Math.cos(2 * a) * 3.5).toFixed(2) +
        'deg) scale(' +
        scale.toFixed(4) +
        ')';
      card.style.zIndex = String(z > 0 ? 11 + Math.round(8 * z) : 9 + Math.round(8 * z));
    });
  }
  const running = () => pages[active]?.id === 'cpp' && !document.hidden && !isModal() && !calm();
  function stepOrbit(t) {
    spinId = null;
    if (!running()) return;
    const dt = Math.min((t - lastTime) / 1000, 0.05) || 0;
    lastTime = t;
    if (!dragging) {
      let d = throwBy * (1 - Math.exp(-8 * dt));
      throwBy -= d;
      if (!hoverPause && !orbit.contains(document.activeElement)) d += dt * (0.153 + speed);
      speed *= Math.exp(-4.1 * dt);
      if (Math.abs(d) > 0.00001) {
        angle += d;
        place();
      }
    }
    spinId = requestAnimationFrame(stepOrbit);
  }
  function roll() {
    if (running()) {
      if (spinId === null) {
        lastTime = 0;
        spinId = requestAnimationFrame(stepOrbit);
      }
    } else {
      if (spinId !== null) cancelAnimationFrame(spinId);
      spinId = null;
      speed = 0;
      throwBy = 0;
    }
  }
  for (const card of prints) {
    card.draggable = false;
    card.addEventListener('pointerenter', (e) => {
      if (e.pointerType === 'mouse' && !dragging) hoverPause = true;
    });
    card.addEventListener('pointerleave', () => (hoverPause = false));
  }
  orbit.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || !e.isPrimary) return;
    clickBlock = 0;
    speed = 0;
    throwBy = 0;
    dragging = { id: e.pointerId, x: e.clientX, t: e.timeStamp, moved: false };
  });
  window.addEventListener(
    'pointermove',
    (e) => {
      if (!dragging || dragging.id !== e.pointerId) return;
      const dx = e.clientX - dragging.x;
      if (!dragging.moved && Math.abs(dx) < 6) return;
      if (!dragging.moved) {
        orbit.setPointerCapture?.(e.pointerId);
        dragging.moved = true;
        orbit.classList.add('turning');
      }
      const da = (dx * 4) / Math.max(1, orbit.clientWidth);
      const v = (1000 * da) / Math.max(12, e.timeStamp - dragging.t);
      speed = calm() ? 0 : Math.max(-3, Math.min(3, v));
      angle += da;
      place();
      dragging.t = e.timeStamp;
      dragging.x = e.clientX;
    },
    { passive: true },
  );
  function drop(e) {
    if (!dragging || dragging.id !== e.pointerId) return;
    if (dragging.moved) {
      clickBlock = e.timeStamp + 350;
      hoverPause = false;
    }
    if (e.timeStamp - dragging.t > 140) speed = 0;
    dragging = null;
    orbit.classList.remove('turning');
  }
  window.addEventListener('pointerup', drop);
  window.addEventListener('pointercancel', drop);
  orbit.addEventListener(
    'click',
    (e) => {
      if (e.detail && e.timeStamp < clickBlock) {
        e.stopPropagation();
        e.preventDefault();
      }
    },
    true,
  );
  $$('.rotate-controls button').forEach((button, i) =>
    button.addEventListener('click', () => {
      const delta = i ? step : -step;
      if (!running()) {
        angle += delta;
        place();
      } else {
        speed = 0;
        throwBy += delta;
      }
    }),
  );
  place();

  // The name is also the story index. The four characters respond separately.
  const lead = $('#cover');
  const chars = $$('.nameplate a');
  // Let the model turn between the halves of the name. The central gap stays
  // open even if a slow player delivers timeupdate after the cut.
  function titleFit(t) {
    const ramp = (from, to) => Math.max(0, Math.min(1, (t - from) / (to - from)));
    const pass = (enter, at, leave, out) => ramp(enter, at) - ramp(leave, out);
    return [
      0.918 -
        0.06 * pass(2.42, 3.59, 4.37, 5.1) -
        0.07 * pass(7.76, 8.93, 9.65, 10.51) -
        0.072 * pass(13.2, 14.05, 14.52, 15),
      0.93 -
        0.08 * pass(0.48, 1.93, 2.7, 3.35) -
        0.05 * pass(5.71, 7.21, 7.44, 8.21) -
        0.078 * pass(10.28, 11.5, 12.52, 13.67),
    ];
  }

  // The first shot is also a small animated print. It can run before the MP4
  // has buffered and in browsers that reserve video playback for a gesture.
  const runwayFilm = $('video', cover);
  const firstTurn = $('.first-turn', cover);
  runwayFilm.defaultMuted = true;
  runwayFilm.muted = true;
  runwayFilm.playsInline = true;
  let coverEnabled = false;
  let shotPlaying = false;
  function showFirstTurn() {
    const show = coverEnabled && !shotPlaying;
    if (show) {
      const path = thumb(runwayFilm.dataset.loop + '-start');
      if (firstTurn.getAttribute('src') !== path) firstTurn.src = path;
    }
    firstTurn.hidden = !show;
    cover.classList.toggle('on-paper', show && firstTurn.naturalWidth > 0);
  }
  function syncCover(enabled) {
    coverEnabled = enabled;
    if (!enabled) shotPlaying = false;
    if (runwayFilm.autoplay !== enabled) runwayFilm.autoplay = enabled;
    showFirstTurn();
  }
  firstTurn.addEventListener('load', showFirstTurn);
  firstTurn.addEventListener('error', () => cover.classList.remove('on-paper'));
  for (const event of ['emptied', 'waiting', 'pause', 'error']) {
    runwayFilm.addEventListener(event, () => {
      shotPlaying = false;
      showFirstTurn();
    });
  }
  runwayFilm.addEventListener('playing', () => {
    if (!coverEnabled) return runwayFilm.pause();
    shotPlaying = true;
    showFirstTurn();
  });
  addEventListener('pageshow', updateVideos);

  function frameTitle() {
    const [l, r] = titleFit(runwayFilm.currentTime || 0);
    lead.style.setProperty('--left-fit', l.toFixed(4));
    lead.style.setProperty('--right-fit', r.toFixed(4));
  }
  runwayFilm.addEventListener('timeupdate', frameTitle);
  runwayFilm.addEventListener('seeked', frameTitle);
  frameTitle();
  function settle() {
    for (const a of chars) for (const k of ['--lx', '--ly', '--lr']) a.style.removeProperty(k);
    cover.style.removeProperty('--drift');
  }
  lead.addEventListener(
    'pointermove',
    (e) => {
      if (calm() || e.pointerType !== 'mouse' || active !== 0) return;
      const dx = e.clientX / innerWidth - 0.5,
        dy = e.clientY / innerHeight - 0.5;
      chars.forEach((a, i) => {
        const distance = Math.hypot(dx - (i < 2 ? i * 0.22 - 0.38 : i * 0.22 - 0.28), dy + 0.22);
        const near = Math.max(0, 1 - distance * 3.4);
        a.style.setProperty('--lx', (-dx * (i % 2 ? 28 : 17)).toFixed(1) + 'px');
        a.style.setProperty('--ly', (dy * (i % 2 ? 31 : -23) - near * 12).toFixed(1) + 'px');
        a.style.setProperty('--lr', ((i % 2 ? -1 : 1) * (near * 6 + 1.9 * dx)).toFixed(1) + 'deg');
      });
    },
    { passive: true },
  );
  lead.addEventListener('pointerleave', settle);
  motion.addEventListener('click', settle);
  // The cover and its cinema link always refer to the same title.
  const book = $('.booklet');
  const leaves = $$('.leaf', book);
  const flipper = $('.turn-leaf');
  const featureLink = $('.cover-feature');
  const autoButton = $('.leaf-auto');
  let leafIndex = 0,
    leafMotion = null,
    autoLeaf = true;
  function renderAuto(enabled) {
    autoButton.disabled = !enabled;
    autoButton.setAttribute('aria-pressed', String(enabled && autoLeaf));
    autoButton.title = !enabled
      ? '誌面の動きを再開すると使えます'
      : autoLeaf
        ? '自動めくりを止める'
        : '自動めくりを再開する';
  }
  function bindCover() {
    leaves.forEach((sheet, i) => {
      const order = (i - leafIndex + leaves.length) % leaves.length;
      sheet.style.zIndex = String(leaves.length - order);
      sheet.tabIndex = order === 0 ? 0 : -1;
      if (order === 0) sheet.removeAttribute('aria-hidden');
      else sheet.setAttribute('aria-hidden', 'true');
    });
    const front = leaves[leafIndex];
    const key = front.dataset.filmKey;
    const [title, time] = films[key];
    $('b', flipper).textContent = two(leafIndex + 1) + ' / ' + two(leaves.length);
    featureLink.dataset.play = key;
    featureLink.href = media(key);
    featureLink.setAttribute('aria-label', title + ' 本編を再生 ' + time);
    $('em', featureLink).textContent = title;
    $('span', featureLink).textContent = time;
  }
  function turnLeaf(dir = 1) {
    const previous = leaves[leafIndex];
    const focus = previous === document.activeElement;
    leafMotion?.cancel?.();
    $('video', previous).pause();
    leafIndex = (leafIndex + dir + leaves.length) % leaves.length;
    const front = leaves[leafIndex];
    const video = $('video', front);
    if (video.readyState > 0) video.currentTime = 0;
    video.dataset.last = '0';
    bindCover();
    if (focus) front.focus({ preventScroll: true });
    if (!calm() && previous.animate) {
      const target = dir === 1 ? previous : front;
      const z = String(leaves.length + 2);
      leafMotion = target.animate(
        [
          { zIndex: z, transform: 'rotateY(0) skewY(0)', filter: 'brightness(1)' },
          { zIndex: z, transform: 'rotateY(-48deg) skewY(1.7deg)', filter: 'brightness(.88)', offset: 0.55 },
          { zIndex: z, transform: 'rotateY(-95deg) skewY(3.4deg)', filter: 'brightness(.54)' },
        ],
        { duration: 640, easing: 'cubic-bezier(.23,.61,.24,1)', direction: dir === 1 ? 'normal' : 'reverse' },
      );
    }
    if (visible.has(video) && !calm() && !isModal() && !document.hidden) playLoop(video);
  }
  bindCover();
  flipper.addEventListener('click', () => turnLeaf());
  $('.prev-leaf').addEventListener('click', () => turnLeaf(-1));
  autoButton.addEventListener('click', () => {
    autoLeaf = !autoLeaf;
    renderAuto(!calm());
  });
  motion.addEventListener('click', () => leafMotion?.cancel?.());
  let bookTouch = null,
    blockTap = 0;
  book.addEventListener(
    'touchstart',
    (e) => {
      bookTouch = e.touches.length === 1 ? e.touches[0] : null;
    },
    { passive: true },
  );
  book.addEventListener('touchcancel', () => {
    bookTouch = null;
  });
  book.addEventListener(
    'touchend',
    (e) => {
      if (!bookTouch) return;
      const dx = e.changedTouches[0].clientX - bookTouch.clientX;
      const dy = e.changedTouches[0].clientY - bookTouch.clientY;
      bookTouch = null;
      if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy) * 1.45) {
        blockTap = e.timeStamp + 450;
        turnLeaf(dx < 0 ? 1 : -1);
      }
    },
    { passive: true },
  );
  leaves.forEach((sheet, i) => {
    const clip = $('video', sheet);
    sheet.addEventListener('click', (e) => {
      if (i === leafIndex && (!e.detail || e.timeStamp >= blockTap)) turnLeaf();
    });
    clip.addEventListener('timeupdate', () => {
      if (i !== leafIndex) return;
      const now = clip.currentTime;
      const t = Number(clip.dataset.last || 0);
      clip.dataset.last = String(now);
      if (
        !autoLeaf ||
        document.hidden ||
        bookTouch ||
        calm() ||
        isModal() ||
        clip.paused ||
        !visible.has(clip) ||
        pages[active]?.id !== 'editor' ||
        document.activeElement === featureLink ||
        sheet.matches(':focus-visible') ||
        featureLink.matches(':hover')
      )
        return;
      if (now >= clip.duration - 0.14 || (now < 0.6 && t > clip.duration - 0.6)) turnLeaf();
    });
  });

  const keytag = $('.keytag');
  const pool = $('.pool');
  let rippleTime = 0;
  function splash(x, y) {
    if (calm() || !pool.animate) return;
    const r = document.createElement('i');
    r.className = 'wave';
    r.style.left = x + 'px';
    r.style.top = y + 'px';
    pool.append(r);
    const movement = r.animate(
      [
        { opacity: 0.93, transform: 'translate(-50%,-50%) scale(.3)' },
        { opacity: 0, transform: 'translate(-50%,-50%) scale(6.8)' },
      ],
      { duration: 1680, easing: 'ease-out' },
    );
    movement.onfinish = () => r.remove();
    movement.oncancel = () => r.remove();
  }
  const flipHint = $('.flip-hint'),
    hintDefault = flipHint.innerHTML;
  keytag.addEventListener('click', () => {
    const turned = keytag.getAttribute('aria-pressed') !== 'true';
    keytag.setAttribute('aria-pressed', String(turned));
    keytag.setAttribute('aria-label', turned ? '14時06分。ロッカーキーを表に戻す' : 'ロッカーキーを裏返す');
    flipHint.innerHTML = turned ? '関内で、Xを開いた時刻です。' : hintDefault;
    const r = keytag.getBoundingClientRect(),
      p = pool.getBoundingClientRect();
    splash(r.left - p.left + r.width / 2, r.top - p.top + r.height * 0.7);
  });
  $('#sauna').addEventListener(
    'pointermove',
    (e) => {
      if (calm() || e.timeStamp - rippleTime < 145) return;
      rippleTime = e.timeStamp;
      const r = pool.getBoundingClientRect();
      splash(e.clientX - r.left, e.clientY - r.top);
    },
    { passive: true },
  );
  const clock = $('.clock-window');
  clock.addEventListener('click', () => {
    const open = clock.getAttribute('aria-expanded') !== 'true';
    clock.setAttribute('aria-expanded', String(open));
    clock.setAttribute('aria-label', open ? '14時06分の表示に戻る' : '14時06分の向こうの映像をひらく');
    $('.clock-legend span').textContent = open ? 'もう一度触れて、時計に戻る' : '数字に触れて、映像をひらく';
  });

  // The inline comparison shows the actual sRGB colour tables from photo_fukuda.
  const viewer = $('.lab-view');
  const albums = $$('.negative button', viewer);
  const modes = $$('[data-look]', viewer);
  const lookPhotos = $$('.finder img', viewer);
  const finder = $('.finder', viewer);
  let labTimer = 0,
    labTouched = false;
  function chooseLook(mode) {
    viewer.dataset.mode = mode;
    modes.forEach((el) => el.setAttribute('aria-pressed', String(el.dataset.look === mode)));
    lookPhotos.forEach((el, i) => el.setAttribute('aria-hidden', String(modes[i].dataset.look !== mode)));
    finder.setAttribute(
      'aria-label',
      mode === 'compact' ? '一眼レフの色に切り替える' : 'コンパクトの色に切り替える',
    );
  }
  function invertLook() {
    chooseLook(viewer.dataset.mode === 'slr' ? 'compact' : 'slr');
  }
  function labCycle() {
    clearTimeout(labTimer);
    if (
      !labTouched &&
      !document.hidden &&
      !calm() &&
      !isModal() &&
      document.body.dataset.current === 'seeing'
    ) {
      labTimer = setTimeout(() => {
        invertLook();
        labCycle();
      }, 3500);
    }
  }
  function stopLab() {
    labTouched = true;
    clearTimeout(labTimer);
  }
  viewer.addEventListener('focusin', stopLab);
  modes.forEach((button) =>
    button.addEventListener('click', () => {
      stopLab();
      chooseLook(button.dataset.look);
    }),
  );
  finder.addEventListener('click', () => {
    stopLab();
    invertLook();
  });
  albums.forEach((button) =>
    button.addEventListener('click', () => {
      stopLab();
      const take = button.dataset.take;
      albums.forEach((el) => el.setAttribute('aria-pressed', String(el === button)));
      $('.lab-name b', viewer).textContent = '0' + take;
      lookPhotos.forEach((print, i) => {
        print.alt = button.dataset.subject + '。' + modes[i].textContent + 'の色';
        print.src = thumb('roll' + take + '-' + modes[i].dataset.look);
      });
      if (!calm()) finder.animate([{ opacity: 0.45 }, { opacity: 1 }], { duration: 330, easing: 'ease-out' });
    }),
  );
  chooseLook('compact');

  // The same 18-second folio runs at two editorial tempos. A manual turn
  // also works before playback or when the reader has disabled motion.
  $$('.ip-frame').forEach((frame) => {
    const video = $('video', frame),
      counter = $('.ip-count b', frame);
    const count = Number(frame.dataset.frames),
      seconds = 18 / count;
    const index = () => Math.min(count - 1, Math.floor(video.currentTime / seconds));
    let pending = null;
    function updateCount() {
      const label = two((pending ?? index()) + 1);
      if (counter.textContent !== label) counter.textContent = label;
    }
    function seek() {
      if (pending === null || video.readyState < 1) return;
      video.currentTime = pending * seconds;
      pending = null;
      updateCount();
    }
    video.addEventListener('timeupdate', updateCount);
    video.addEventListener('loadedmetadata', seek);
    frame.addEventListener('click', () => {
      pending = ((pending ?? index()) + 1) % count;
      updateCount();
      if (!video.hasAttribute('src')) video.src = 'edition/' + video.dataset.loop + '.mp4';
      if (video.readyState >= 1) seek();
      else if (video.preload === 'none') {
        video.preload = 'auto';
        video.load();
      }
    });
  });

  // One official player for both episodes. The timestamp links work without it.
  const syncAir = (() => {
    const desk = $('.air-desk');
    const screen = $('.air-screen', desk);
    const poster = $('.air-poster', desk);
    const sound = $('.air-sound', desk);
    const direct = $('.air-direct', desk);
    const switches = $$('[data-cut-no]', desk);
    const clips = $$('.ep', $('#onair')).map((link) => {
      const u = new URL(link.href);
      return {
        link,
        id: u.pathname.slice(1),
        start: Number(u.searchParams.get('t')),
        clock: $('small', link).textContent.slice(0, 5),
        lines: link.dataset.phrase.split('|'),
      };
    });
    let current = 0,
      onScreen = false,
      running = false,
      ready = false,
      pinned = false;
    let instance = null,
      timer = 0,
      timeout = 0,
      scriptRequested = false,
      generation = 0;
    let offline = !/^https?:$/.test(location.protocol);
    const unavailable = new Set();
    function captions(n) {
      current = n;
      const item = clips[n];
      poster.href = direct.href = item.link.href;
      $('.air-clock', poster).textContent = item.clock;
      $('.retort', poster).replaceChildren(
        ...item.lines.map((line) => {
          const b = document.createElement('b');
          b.textContent = line;
          return b;
        }),
      );
      switches.forEach((button, i) => button.setAttribute('aria-pressed', String(n === i)));
      clips.forEach((clip, i) => clip.link.setAttribute('aria-current', String(n === i)));
    }
    function resetPlayer() {
      ++generation;
      clearTimeout(timeout);
      clearInterval(timer);
      ready = false;
      const old = instance;
      instance = null;
      try {
        old?.destroy();
      } catch {}
      screen.querySelectorAll('iframe,.embed-slot').forEach((el) => el.remove());
      poster.hidden = false;
      sound.hidden = true;
      sound.textContent = '音を出す';
    }
    function permitted() {
      return (
        onScreen && document.body.dataset.current === 'onair' && !document.hidden && !calm() && !isModal()
      );
    }
    function fallback() {
      resetPlayer();
      if (running && !pinned)
        timer = setInterval(() => {
          if (!permitted() || desk.contains(document.activeElement) || desk.matches(':hover')) return;
          const next = 1 - current;
          if (!offline && window.YT?.Player && !unavailable.has(next)) select(next, false);
          else captions(next);
        }, 5400);
    }
    function select(n, manual) {
      pinned = manual;
      captions(n);
      if (!running) return;
      if (offline || unavailable.has(n)) {
        fallback();
        return;
      }
      if (!ready) {
        resetPlayer();
        connect();
        return;
      }
      const clip = clips[n];
      instance.mute();
      sound.textContent = '音を出す';
      instance.loadVideoById({ videoId: clip.id, startSeconds: clip.start });
    }
    function watch() {
      if (!ready || !permitted()) return;
      const muted = instance.isMuted();
      sound.textContent = muted ? '音を出す' : '音を消す';
      if (!muted) pinned = true;
      if (pinned || instance.getPlayerState() !== 1) return;
      const time = instance.getCurrentTime();
      if (time >= clips[current].start + 14 && time < clips[current].start + 24) {
        select(1 - current, false);
      }
    }
    function mount() {
      if (!running || !permitted() || instance || offline) return;
      if (unavailable.has(current)) {
        fallback();
        return;
      }
      clearInterval(timer);
      clearTimeout(timeout);
      const token = ++generation;
      const slot = document.createElement('div');
      slot.className = 'embed-slot';
      screen.append(slot);
      const valid = () => generation === token && running;
      const fail = () => {
        if (!valid()) return;
        unavailable.add(current);
        fallback();
      };
      const clip = clips[current];
      timeout = setTimeout(fail, 12000);
      try {
        instance = new window.YT.Player(slot, {
          host: 'https://www.youtube-nocookie.com',
          width: '100%',
          height: '100%',
          videoId: clip.id,
          playerVars: {
            autoplay: 0,
            controls: 1,
            playsinline: 1,
            rel: 0,
            start: clip.start,
            origin: location.origin,
          },
          events: {
            onReady(event) {
              if (!valid() || !permitted()) return;
              clearTimeout(timeout);
              ready = true;
              poster.hidden = true;
              event.target.mute();
              event.target.playVideo();
              sound.hidden = false;
              timer = setInterval(watch, 400);
            },
            onStateChange(event) {
              if (!valid() || !ready) return;
              if (!permitted()) {
                resetPlayer();
                return;
              }
              if (event.data === 0 && event.target.isMuted() && !pinned) select(1 - current, false);
            },
            onAutoplayBlocked() {
              // Keep the official play control available for browsers requiring a tap.
              if (valid()) poster.hidden = true;
            },
            onError: fail,
          },
        });
        const frame = instance.getIframe();
        frame.title = 'オールドルーキーサウナ公式YouTube｜福田京平 出演・編集';
        frame.referrerPolicy = 'strict-origin-when-cross-origin';
      } catch {
        fail();
      }
    }
    function connect() {
      if (!running) return;
      if (offline) {
        fallback();
        return;
      }
      if (window.YT?.Player) {
        mount();
        return;
      }
      if (!scriptRequested) {
        scriptRequested = true;
        const previous = window.onYouTubeIframeAPIReady;
        window.onYouTubeIframeAPIReady = () => {
          previous?.();
          offline = false;
          if (running) mount();
        };
        const script = document.createElement('script');
        script.src = 'https://www.youtube.com/iframe_api';
        script.async = true;
        script.referrerPolicy = 'strict-origin-when-cross-origin';
        script.onerror = () => {
          offline = true;
          fallback();
        };
        document.head.append(script);
      }
      clearTimeout(timeout);
      timeout = setTimeout(() => {
        offline = true;
        fallback();
      }, 8500);
    }
    function sync() {
      const next = permitted();
      if (next === running) return;
      running = next;
      if (running) connect();
      else {
        resetPlayer();
        pinned = false;
      }
    }
    switches.forEach((button, n) => button.addEventListener('click', () => select(n, true)));
    sound.addEventListener('click', () => {
      if (!ready || !permitted()) return;
      if (instance.isMuted()) {
        pinned = true;
        instance.seekTo(clips[current].start, true);
        instance.unMute();
        instance.playVideo();
      } else instance.mute();
      watch();
    });
    clips.forEach((clip, n) =>
      clip.link.addEventListener('click', (e) => {
        if (!ready || !permitted() || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
        e.preventDefault();
        select(n, true);
      }),
    );
    captions(0);
    const visibility = new IntersectionObserver(
      (entries) => {
        const entry = entries[entries.length - 1];
        onScreen = entry.isIntersecting && entry.intersectionRatio > 0.5;
        sync();
      },
      { threshold: [0, 0.5, 0.55, 1] },
    );
    visibility.observe(screen);
    addEventListener('pagehide', () => {
      running = false;
      resetPlayer();
    });
    addEventListener('pageshow', sync);
    addEventListener('online', () => {
      if (!/^https?:$/.test(location.protocol)) return;
      offline = false;
      unavailable.clear();
      if (!window.YT?.Player) scriptRequested = false;
      if (running && !ready) {
        resetPlayer();
        connect();
      }
    });
    return sync;
  })();

  // Start the first spread during initial layout, before any observer or input.
  if (pageFor(location.hash) <= 0 && scrollY < innerHeight * .8) visible.add(runwayFilm);
  setMotion(!reduced.matches);
  $$('.loop').forEach((v) => observer.observe(v));
  selectShelf(chosen);
  paint();
  const start = pageFor(location.hash);
  if (start >= 0) goTo(start, true);
})();
