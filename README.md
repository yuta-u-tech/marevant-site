# marevant-site

3D エンジン Marevant の公式サイト。GitHub Pages が `main` をそのまま配る。組み立ての道具は要らない。

- 手元で見る: `python3 -m http.server -d .`
- 文章を変えたら書体を作り直す: `tools/assets.py` の先頭を見る
- `privacy.html` と `app.html` は、Google の認証のためのページ。消さない。トップページにはアプリの話を書かない
- 書体は Zen Kaku Gothic New（`assets/fonts/OFL.txt`）。映像と絵はすべて Marevant で作ったもの
- `assets/wheel/` は「枚数-ねじれ」ごとに描いたホイール。描画は materia-works の `site-wheel` ブランチ（`WHEEL=11,0.62 forma still site-wheel --quality final`、中央の 1000x1000 を切り出す）。値を変えるなら `home.js` の `BLADES` と `SWEEPS` も直す
- `assets/gem/` は、光をたどる道のりの数（`max_depth`）ごとに描いたダイヤモンド。描画は materia-works の `cargo run --release -p crystals --features gpu -- traced`。数を変えるなら `home.js` の `LIGHTS` も直す
