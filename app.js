/* ============================================================
   文玩核桃图鉴 —— 交互逻辑
   分类筛选 · 关键词搜索 · 详情弹层 · 前后切换
   ============================================================ */

(function () {
  'use strict';

  var state = { cat: 'all', q: '' };
  var visibleList = []; // 当前筛选结果，供弹层前后切换
  var currentId = null;

  var $ = function (sel, root) { return (root || document).querySelector(sel); };

  var catById = {};
  CATEGORIES.forEach(function (c) { catById[c.id] = c; });

  /* ---------------- 分类总览 ---------------- */
  /* 跳转到图鉴区，并写入可分享的深链接（#cat-xxx）；replaceState 不会触发页面跳动 */
  function gotoAtlas(hash) {
    var atlas = $('#atlas');
    if (!atlas) return;
    if (hash) {
      if (history.replaceState) history.replaceState(null, '', hash);
      else location.hash = hash.slice(1);
    }
    atlas.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function renderCatOverview() {
    var grid = $('#catGrid');
    grid.innerHTML = '';

    CATEGORIES.forEach(function (c) {
      var n = WALNUTS.filter(function (w) { return w.category === c.id; }).length;
      grid.appendChild(makeCatCard(Object.assign({}, c, { num: n })));
    });
  }

  function makeCatCard(c) {
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'cat-card' + (state.cat === c.id ? ' is-active' : '');
    btn.dataset.cat = c.id;

    var fam = document.createElement('span');
    fam.className = 'cat-family';
    fam.textContent = c.family || '';
    if (!c.family) fam.hidden = true;

    var num = document.createElement('span');
    num.className = 'cat-num';
    num.innerHTML = '<span>' + c.num + '</span><small> 种</small>';

    var h3 = document.createElement('h3');
    h3.textContent = c.name;

    var sub = document.createElement('p');
    sub.className = 'cat-sub';
    sub.textContent = c.subtitle || '';

    var desc = document.createElement('p');
    desc.className = 'cat-desc';
    desc.textContent = c.desc || '';

    btn.appendChild(fam);
    btn.appendChild(num);
    btn.appendChild(h3);
    btn.appendChild(sub);
    btn.appendChild(desc);

    btn.setAttribute('aria-label', '查看 ' + c.name + ' 分类的品种图鉴');
    btn.addEventListener('click', function () {
      state.cat = c.id;
      renderAll();
      gotoAtlas('#cat-' + c.id);
    });
    return btn;
  }

  /* ---------------- 筛选按钮 ---------------- */
  function renderChips() {
    var box = $('#filterChips');
    box.innerHTML = '';

    var items = [{ id: 'all', name: '全部', n: WALNUTS.length }];
    CATEGORIES.forEach(function (c) {
      items.push({ id: c.id, name: c.name, n: WALNUTS.filter(function (w) { return w.category === c.id; }).length });
    });

    items.forEach(function (it) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip' + (state.cat === it.id ? ' is-active' : '');
      b.setAttribute('role', 'tab');
      b.setAttribute('aria-selected', state.cat === it.id ? 'true' : 'false');
      b.textContent = it.name;
      var em = document.createElement('em');
      em.textContent = it.n;
      b.appendChild(em);
      b.addEventListener('click', function () {
        state.cat = it.id;
        renderAll();
        if (history.replaceState) history.replaceState(null, '', it.id === 'all' ? '#atlas' : '#cat-' + it.id);
      });
      box.appendChild(b);
    });
  }

  /* ---------------- 搜索 ---------------- */
  function haystack(w) {
    return [
      w.name, w.alias || '', w.tagline || '', w.origin || '', w.shape || '',
      (w.tags || []).join(' '),
      (w.features || []).join(' '),
      Object.keys(w.profile || {}).map(function (k) { return k + ' ' + w.profile[k]; }).join(' '),
      w.play || '', w.caution || '',
      catById[w.category] ? catById[w.category].name + ' ' + (catById[w.category].family || '') + ' ' + (catById[w.category].subtitle || '') : ''
    ].join(' ').toLowerCase();
  }

  function getFiltered() {
    var q = state.q.trim().toLowerCase();
    return WALNUTS.filter(function (w) {
      if (state.cat !== 'all' && w.category !== state.cat) return false;
      if (q && haystack(w).indexOf(q) === -1) return false;
      return true;
    });
  }

  /* ---------------- 图鉴渲染 ---------------- */
  function renderAtlas() {
    var body = $('#atlasBody');
    var empty = $('#emptyTip');
    var count = $('#resultCount');
    body.innerHTML = '';

    visibleList = getFiltered();

    if (!visibleList.length) {
      empty.hidden = false;
      count.textContent = '没有匹配的品种';
      return;
    }
    empty.hidden = true;

    var catIds = state.cat === 'all'
      ? CATEGORIES.map(function (c) { return c.id; })
      : [state.cat];

    var groups = 0;
    catIds.forEach(function (cid) {
      var list = visibleList.filter(function (w) { return w.category === cid; });
      if (!list.length) return;
      groups++;
      var c = catById[cid];

      var group = document.createElement('div');
      group.className = 'cat-group';

      var head = document.createElement('div');
      head.className = 'group-head';

      var title = document.createElement('h3');
      title.className = 'group-title';
      if (c.family) {
        var famTag = document.createElement('em');
        famTag.className = 'group-family';
        famTag.textContent = c.family;
        title.appendChild(famTag);
      }
      var titleText = document.createElement('span');
      titleText.textContent = c.name;
      var line = document.createElement('span');
      line.className = 'line';
      var cnt = document.createElement('span');
      cnt.className = 'count';
      cnt.textContent = list.length + ' 个品种';
      title.appendChild(titleText);
      title.appendChild(line);
      title.appendChild(cnt);

      var desc = document.createElement('p');
      desc.className = 'group-desc';
      desc.textContent = c.desc;

      head.appendChild(title);
      head.appendChild(desc);
      group.appendChild(head);

      var grid = document.createElement('div');
      grid.className = 'card-grid';
      list.forEach(function (w) { grid.appendChild(makeCard(w)); });
      group.appendChild(grid);

      body.appendChild(group);
    });

    var total = visibleList.length;
    var catName = state.cat === 'all' ? '全部分类' : catById[state.cat].name;
    count.textContent = '当前：' + catName + (state.q.trim() ? ' · 搜索「' + state.q.trim() + '」' : '') +
      ' · 共 ' + total + ' 个品种' + (state.cat === 'all' && groups > 1 ? '（' + groups + ' 个分组）' : '');
  }

  function makeCard(w) {
    var c = catById[w.category];
    var card = document.createElement('button');
    card.type = 'button';
    card.className = 'card';
    card.dataset.id = w.id;
    card.setAttribute('aria-label', '查看 ' + w.name + ' 详情');

    var media = document.createElement('div');
    media.className = 'card-media';

    var img = document.createElement('img');
    img.src = w.image;
    img.alt = w.name + '（示意图）';
    img.loading = 'lazy';

    var badge = document.createElement('span');
    badge.className = 'badge';
    badge.textContent = c ? c.name : '';

    media.appendChild(img);
    media.appendChild(badge);
    if (w.gallery && w.gallery.length > 1) {
      var gh = document.createElement('span');
      gh.className = 'gallery-hint';
      gh.textContent = w.gallery.length + ' 图 · 可切换';
      media.appendChild(gh);
    }

    var body = document.createElement('div');
    body.className = 'card-body';

    var nameRow = document.createElement('div');
    nameRow.className = 'card-name';
    var h4 = document.createElement('h4');
    h4.textContent = w.name;
    nameRow.appendChild(h4);
    if (w.alias) {
      var al = document.createElement('span');
      al.className = 'card-alias';
      al.textContent = '又名 ' + w.alias;
      nameRow.appendChild(al);
    }

    var tagline = document.createElement('p');
    tagline.className = 'card-tagline';
    tagline.textContent = w.tagline;

    var tagRow = document.createElement('div');
    tagRow.className = 'tag-row';
    (w.tags || []).slice(0, 4).forEach(function (t) {
      var tag = document.createElement('span');
      tag.className = 'tag';
      tag.textContent = t;
      tagRow.appendChild(tag);
    });

    var more = document.createElement('span');
    more.className = 'card-more';
    more.textContent = '查看详细特征';

    body.appendChild(nameRow);
    body.appendChild(tagline);
    body.appendChild(tagRow);
    body.appendChild(more);

    card.appendChild(media);
    card.appendChild(body);

    card.addEventListener('click', function () { openDetail(w.id); });
    return card;
  }

  /* ---------------- 详情弹层 ---------------- */
  var modal, lastFocus = null;
  var gallery = [];        // 当前品种的图集（无 gallery 时退化为单图）
  var galleryIndex = 0;

  /* 切换图集里的第 i 张 */
  function showGallery(i, w) {
    if (!gallery.length) return;
    galleryIndex = (i + gallery.length) % gallery.length;
    var g = gallery[galleryIndex];
    var img = $('#detailImg');
    img.src = g.src;
    img.alt = (w ? w.name : '') + '（示意图）' + (g.label && g.label !== '总览' ? ' · ' + g.label : '');
    img.classList.toggle('is-gallery', gallery.length > 1);
    img.title = gallery.length > 1 ? '点击切换下一张' : '';

    var thumbs = $('#detailGalleryThumbs');
    Array.prototype.forEach.call(thumbs.children, function (b, idx) {
      var on = idx === galleryIndex;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    var cap = $('#detailGalleryCaption');
    if (cap) cap.textContent = g.caption || '';
  }

  function fillDetail(w) {
    var c = catById[w.category];

    gallery = (w.gallery && w.gallery.length) ? w.gallery : [{ src: w.image, label: '', caption: '' }];
    galleryIndex = 0;

    var galBox = $('#detailGallery');
    var thumbs = $('#detailGalleryThumbs');
    thumbs.innerHTML = '';
    if (gallery.length > 1) {
      galBox.hidden = false;
      gallery.forEach(function (g, gi) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'gallery-tab';
        b.textContent = g.label || ('图 ' + (gi + 1));
        b.setAttribute('role', 'tab');
        b.setAttribute('aria-selected', 'false');
        b.addEventListener('click', function () { showGallery(gi, w); });
        thumbs.appendChild(b);
      });
    } else {
      galBox.hidden = true;
    }
    showGallery(0, w);

    $('#detailBadge').textContent = c ? (c.family ? c.family + ' · ' + c.name : c.name) : '';
    $('#detailAlias').textContent = w.alias ? '又名：' + w.alias : '';
    $('#detailName').textContent = w.name;
    $('#detailTagline').textContent = w.tagline;

    var tags = $('#detailTags');
    tags.innerHTML = '';
    (w.tags || []).forEach(function (t) {
      var s = document.createElement('span');
      s.className = 'tag';
      s.textContent = t;
      tags.appendChild(s);
    });

    $('#detailOrigin').textContent = w.origin;
    $('#detailShape').textContent = w.shape;

    var feat = $('#detailFeatures');
    feat.innerHTML = '';
    (w.features || []).forEach(function (f) {
      var li = document.createElement('li');
      li.textContent = f;
      feat.appendChild(li);
    });

    var prof = $('#detailProfile');
    prof.innerHTML = '';
    Object.keys(w.profile || {}).forEach(function (k) {
      var item = document.createElement('dl');
      item.className = 'profile-item';
      var dt = document.createElement('dt');
      dt.textContent = k;
      var dd = document.createElement('dd');
      dd.textContent = w.profile[k];
      item.appendChild(dt);
      item.appendChild(dd);
      prof.appendChild(item);
    });

    $('#detailPlay').textContent = w.play || '';
    $('#detailCaution').textContent = w.caution || '';

    var idx = visibleList.findIndex(function (x) { return x.id === w.id; });
    if (idx === -1) idx = WALNUTS.findIndex(function (x) { return x.id === w.id; });
    $('#prevBtn').disabled = idx <= 0;
    $('#nextBtn').disabled = idx === -1 || idx >= visibleList.length - 1;
    $('#prevBtn').dataset.step = 'prev';
    $('#nextBtn').dataset.step = 'next';

    var body = $('.modal-body', modal);
    if (body) body.scrollTop = 0;

    var panel = $('.modal-panel', modal);
    if (panel) panel.scrollTop = 0;
  }

  function openDetail(id) {
    var w = WALNUTS.find(function (x) { return x.id === id; });
    if (!w) return;
    currentId = id;
    lastFocus = document.activeElement;
    modal.hidden = false;
    document.body.style.overflow = 'hidden';
    fillDetail(w);
    $('.modal-close', modal).focus();
  }

  function closeDetail() {
    modal.hidden = true;
    document.body.style.overflow = '';
    currentId = null;
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  function stepDetail(step) {
    if (!currentId) return;
    var list = visibleList.length ? visibleList : WALNUTS;
    var idx = list.findIndex(function (x) { return x.id === currentId; });
    if (idx === -1) return;
    var next = list[idx + step];
    if (!next) return;
    currentId = next.id;
    fillDetail(next);
    // 同步卡片可见时的滚动位置：弹层打开时锁定 body 滚动，仅更新内容
  }

  function bindModal() {
    modal = $('#detailModal');
    modal.addEventListener('click', function (e) {
      if (e.target && e.target.dataset && e.target.dataset.close === '1') closeDetail();
    });
    $('#prevBtn').addEventListener('click', function () { stepDetail(-1); });
    $('#nextBtn').addEventListener('click', function () { stepDetail(1); });

    // 多图品种：点击示意图切换到下一张
    $('#detailImg').addEventListener('click', function () {
      if (gallery.length > 1) {
        var w = WALNUTS.find(function (x) { return x.id === currentId; });
        showGallery(galleryIndex + 1, w);
      }
    });

    document.addEventListener('keydown', function (e) {
      if (modal.hidden) return;
      if (e.key === 'Escape') { closeDetail(); }
      else if (e.key === 'ArrowLeft') { stepDetail(-1); }
      else if (e.key === 'ArrowRight') { stepDetail(1); }
    });
  }

  /* ---------------- 盘玩入门 ---------------- */
  function renderTips() {
    var grid = $('#tipGrid');
    grid.innerHTML = '';
    TIPS.forEach(function (t) {
      var card = document.createElement('div');
      card.className = 'tip-card';
      var h = document.createElement('h3');
      h.textContent = t.title;
      var p = document.createElement('p');
      p.textContent = t.text;
      card.appendChild(h);
      card.appendChild(p);
      grid.appendChild(card);
    });
  }

  /* ---------------- 初始化 ---------------- */
  function renderAll() {
    renderCatOverview();
    renderChips();
    renderAtlas();
  }

  function init() {
    $('#statTotal').textContent = WALNUTS.length;
    renderTips();
    bindModal();
    renderAll();

    // 支持直接定位某个品种：index.html#walnut-baishizi
    // 支持直达某个分类的图鉴分组：index.html#cat-guanmao
    var hash = location.hash || '';
    if (hash.indexOf('#walnut-') === 0) {
      openDetail(hash.slice(8));
    } else if (hash.indexOf('#cat-') === 0 && catById[hash.slice(5)]) {
      state.cat = hash.slice(5);
      renderAll();
      setTimeout(function () { gotoAtlas(''); }, 60);
    }

    var input = $('#searchInput');
    var timer = null;
    input.addEventListener('input', function () {
      clearTimeout(timer);
      timer = setTimeout(function () {
        state.q = input.value || '';
        renderAtlas();
        renderCatOverview();
      }, 160);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();