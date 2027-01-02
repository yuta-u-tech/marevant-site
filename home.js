// スクロールの位置に合わせて、車が組み上がるコマを描く。
// 動きを減らす設定の人には、完成した車の静止画だけを見せる。
const FRAMES = 95
const NARROW = 760

function startStage(stage) {
  const canvas = stage.querySelector('canvas')
  const pen = canvas.getContext('2d')
  const [first, last] = stage.querySelectorAll('.say')
  const folder = innerWidth <= NARROW ? 'build-s' : 'build'
  const ready = new Map()
  let asked = -1

  const progress = () => {
    const room = stage.offsetHeight - innerHeight
    return Math.min(1, Math.max(0, (scrollY - stage.offsetTop) / room))
  }

  // まだ届いていないコマは、いちばん近いコマで代える
  const nearest = (wanted) => {
    for (let away = 0; away < FRAMES; away += 1) {
      const found = ready.get(wanted - away) ?? ready.get(wanted + away)
      if (found) return found
    }
    return null
  }

  const draw = () => {
    asked = -1
    const at = progress()
    first.classList.toggle('away', at > 0.12)
    last.classList.toggle('away', at < 0.86)
    const picture = nearest(Math.round(Math.min(1, at / 0.86) * (FRAMES - 1)))
    if (!picture) return
    const { width, height } = canvas
    // 横長では画面を埋め、見出しの分だけ上へずらす。縦長では車の両端が切れない大きさにして、少し上に置く
    const tall = height > width
    const scale = tall
      ? (width * 1.18) / picture.width
      : Math.max(width / picture.width, height / picture.height)
    const wide = picture.width * scale
    const high = picture.height * scale
    const top = tall ? height * 0.42 - high / 2 : (height - high) / 2 - height * 0.08
    pen.fillStyle = '#000'
    pen.fillRect(0, 0, width, height)
    pen.drawImage(picture, (width - wide) / 2, top, wide, high)
    // 絵の下の端を黒へ溶かす
    const from = top + high * 0.7
    const fade = pen.createLinearGradient(0, from, 0, top + high)
    fade.addColorStop(0, 'rgba(0,0,0,0)')
    fade.addColorStop(1, '#000')
    pen.fillStyle = fade
    pen.fillRect(0, from, width, high * 0.3 + 2)
  }

  const ask = () => {
    if (asked < 0) asked = requestAnimationFrame(draw)
  }

  const fit = () => {
    const dense = Math.min(devicePixelRatio, 2)
    canvas.width = Math.round(canvas.clientWidth * dense)
    canvas.height = Math.round(canvas.clientHeight * dense)
    ask()
  }

  const load = (number) =>
    new Promise((done) => {
      const picture = new Image()
      picture.onload = () => {
        ready.set(number, picture)
        ask()
        done()
      }
      picture.onerror = done // 欠けたコマは近いコマで代わる
      picture.src = `assets/${folder}/${String(number).padStart(3, '0')}.webp`
    })

  // 粗く全体をそろえてから、間を埋める
  const order = [8, 4, 2, 1].flatMap((step) =>
    Array.from({ length: FRAMES }, (_, n) => n).filter(
      (n) => n % step === 0 && (step === 8 || n % (step * 2) !== 0),
    ),
  )
  const worker = async (queue) => {
    for (const number of queue) await load(number)
  }

  document.documentElement.classList.add('scrub')
  fit()
  addEventListener('scroll', ask, { passive: true })
  addEventListener('resize', fit)
  load(0).then(() => {
    const queue = order.filter((n) => n !== 0).values()
    for (let n = 0; n < 6; n += 1) worker(queue)
  })
}

// 押されるまで YouTube には接続しない
function startFilm(link) {
  link.addEventListener('click', (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey) return
    event.preventDefault()
    const player = document.createElement('iframe')
    player.src = `https://www.youtube-nocookie.com/embed/${link.dataset.video}?autoplay=1&rel=0`
    player.title = link.dataset.title
    player.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'
    player.referrerPolicy = 'strict-origin-when-cross-origin'
    link.replaceWith(player)
    player.focus()
  })
}

// 近づいたら全部読んでおき、つまみにすぐ付いてくるようにする
function readEarly(bench, files) {
  const watch = new IntersectionObserver((seen) => {
    if (!seen.some((entry) => entry.isIntersecting)) return
    watch.disconnect()
    files.forEach((name) => { new Image().src = name })
  }, { rootMargin: '600px' })
  watch.observe(bench)
}

// コードの中の数字をつまみで変え、その値で描いておいたホイールに替える
const BLADES = [5, 8, 11, 14]
const SWEEPS = ['0', '0.3', '0.62', '1']

function startBench(bench) {
  const [blades, sweep] = ['blades', 'sweep'].map((id) => bench.querySelector(`#${id}`))
  const made = bench.querySelector('.made')
  const file = (b, s) => `assets/wheel/${b}-${s}.webp`
  const show = (name, text) => {
    bench.querySelector(`[data-show="${name}"]`).textContent = text
  }

  const change = () => {
    const [b, s] = [BLADES[blades.value], SWEEPS[sweep.value]]
    show('blades', `${b}.0`)
    show('sweep', s.includes('.') ? s : `${s}.0`)
    blades.setAttribute('aria-valuetext', `${b} 枚`)
    sweep.setAttribute('aria-valuetext', s)
    made.src = file(b, s)
    made.alt = `羽根が ${b} 枚、ねじれが ${s} のホイール`
  }

  bench.addEventListener('input', change)
  bench.querySelector('form').addEventListener('submit', (event) => event.preventDefault())
  change() // 戻ってきたときに、ブラウザが覚えていたつまみの位置へ合わせる

  readEarly(bench, BLADES.flatMap((b) => SWEEPS.map((s) => file(b, s))))
}

// 光をたどる道のりの数と、その絵で見えるもの
const LIGHTS = [
  [2, '石の表面で跳ねた光だけです。中は暗いままです。'],
  [4, '石の中で 1 回跳ねて出てくる光が加わります。まだほとんど見えません。'],
  [5, '石の中で 2 回跳ねて、上へ抜ける光が加わります。ここで急に輝きます。'],
  [7, '石の中で 4 回まで跳ねた光が加わります。'],
  [8, '石の中で 5 回まで跳ねた光が加わり、暗かった所が埋まっていきます。'],
  [12, '石の中で 9 回まで跳ねた光が加わり、模様が細かくなります。'],
  [32, '長く跳ね続けた光も届き、細かなきらめきと色がそろいます。'],
]

function startGem(bench) {
  const knob = bench.querySelector('#depth')
  const made = bench.querySelector('.made')
  const [count, seen] = ['strong', '#seen'].map((name) => bench.querySelector(name))
  const file = (depth) => `assets/gem/${depth}.webp`

  const change = () => {
    const [depth, text] = LIGHTS[knob.value]
    const times = `面に ${depth - 1} 回当たるまで`
    bench.querySelector('[data-show="depth"]').textContent = depth
    knob.setAttribute('aria-valuetext', times)
    count.textContent = times
    seen.replaceChildren(count, text)
    made.src = file(depth)
    made.alt = `光を${times}たどって描いたダイヤモンド`
  }

  bench.addEventListener('input', change)
  bench.querySelector('form').addEventListener('submit', (event) => event.preventDefault())
  change()
  readEarly(bench, LIGHTS.map(([depth]) => file(depth)))
}

if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  startStage(document.querySelector('.stage'))
}
document.querySelectorAll('.play').forEach(startFilm)
startBench(document.querySelector('.bench'))
startGem(document.querySelector('.gem'))
