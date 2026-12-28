/* Tech Hot Topics Feed — template renderer.
   Edition content lives in editions/index.json (manifest) and
   editions/YYYY-MM-DD.html (full edition fragments). Nothing per-edition
   is hardcoded here. */
(function () {
  var editions = [];
  var activeFilter = 'all';
  var input = document.getElementById('searchInput');
  var empty = document.getElementById('emptyState');
  var count = document.getElementById('resultCount');
  var heroEl = document.querySelector('.hero');
  var listView = document.getElementById('listView');
  var detailView = document.getElementById('detailView');

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function dEl(id) { return document.getElementById(id); }

  function storyList(entry) {
    var ol = el('ol', 'storylist');
    entry.stories.forEach(function (html, i) {
      var li = el('li');
      li.appendChild(el('span', 'n', String(i + 1)));
      var p = el('p');
      p.innerHTML = html;
      li.appendChild(p);
      ol.appendChild(li);
    });
    return ol;
  }
  function tagRow(entry) {
    var wrap = el('div', 'tags');
    entry.tags.forEach(function (t) { wrap.appendChild(el('span', 'tag', t)); });
    return wrap;
  }
  function cardLink(article, entry) {
    var body = article.querySelector('.latest-body, .ed-body');
    body.appendChild(el('span', 'readline', 'Open this edition'));
    var a = el('a', 'cardlink');
    a.href = '#/edition/' + entry.date;
    a.setAttribute('aria-label', 'Open the ' + entry.date + ' edition: ' + entry.headline);
    article.appendChild(a);
  }
  function summaryP(entry) {
    var p = el('p', null, entry.summary);
    p.setAttribute('style', 'margin:0 0 4px;font-size:16.5px;color:var(--muted)');
    return p;
  }
  function kicker(entry) {
    var k = el('span', 'kicker', entry.kicker);
    k.setAttribute('style', 'margin-bottom:14px');
    return k;
  }

  function renderLatest(entry) {
    var wrap = dEl('latestWrap');
    wrap.innerHTML = '';
    if (!entry) return;
    var article = el('article', 'latest');
    article.setAttribute('data-date', entry.date);
    var dateBlock = el('div', 'latest-date');
    dateBlock.appendChild(el('span', 'badge', '★ Latest'));
    var inner = el('div');
    inner.appendChild(el('div', 'dow', entry.dowFull));
    inner.appendChild(el('div', 'daynum', entry.day));
    inner.appendChild(el('div', 'month', entry.month));
    dateBlock.appendChild(inner);
    var body = el('div', 'latest-body');
    body.appendChild(kicker(entry));
    body.appendChild(el('h2', null, entry.headline));
    body.appendChild(summaryP(entry));
    body.appendChild(storyList(entry));
    body.appendChild(tagRow(entry));
    article.appendChild(dateBlock);
    article.appendChild(body);
    cardLink(article, entry);
    wrap.appendChild(article);
    dEl('latestSub').textContent =
      entry.dowFull + ' ' + parseInt(entry.day, 10) + ' ' + entry.month +
      ' — today’s brief, as sent at 9:00 AM IST.';
  }

  function renderArchive() {
    var feed = dEl('feed');
    feed.innerHTML = '';
    editions.slice(1).forEach(function (entry) {
      var article = el('article', 'edition');
      article.setAttribute('data-date', entry.date);
      var dateBlock = el('div', 'ed-date' + (entry.color ? ' ' + entry.color : ''));
      dateBlock.appendChild(el('span', 'dow', entry.dow));
      dateBlock.appendChild(el('span', 'num', entry.day));
      dateBlock.appendChild(el('span', 'mon', entry.month));
      var body = el('div', 'ed-body');
      body.appendChild(kicker(entry));
      body.appendChild(el('h3', null, entry.headline));
      body.appendChild(summaryP(entry));
      body.appendChild(storyList(entry));
      body.appendChild(tagRow(entry));
      article.appendChild(dateBlock);
      article.appendChild(body);
      cardLink(article, entry);
      feed.appendChild(article);
    });
  }

  function matches(entry) {
    var q = (input.value || '').trim().toLowerCase();
    var text = (entry.headline + ' ' + entry.summary + ' ' +
      entry.stories.join(' ').replace(/<[^>]+>/g, ' ') + ' ' +
      entry.tags.join(' ') + ' ' + (entry.search || '')).toLowerCase();
    var qOk = !q || text.indexOf(q) > -1;
    var fOk = activeFilter === 'all' || entry.cats.indexOf(activeFilter) > -1;
    return qOk && fOk;
  }
  function apply() {
    var shown = 0;
    editions.forEach(function (entry, i) {
      var ok = matches(entry);
      var node = i === 0
        ? dEl('latestWrap')
        : dEl('feed').querySelector('article[data-date="' + entry.date + '"]');
      if (node) node.classList.toggle('hide', !ok);
      if (ok) shown++;
    });
    empty.classList.toggle('hide', shown > 0);
    count.innerHTML = 'Showing <b>' + shown + '</b> of ' + editions.length +
      ' editions' + (activeFilter !== 'all' || input.value ? ' — filtered' : '');
  }

  function renderDetail(entry) {
    var idx = editions.indexOf(entry);
    var dd = dEl('dDate');
    dd.className = 'detail-date' + (entry.color ? ' ' + entry.color : '');
    dEl('dDow').textContent = entry.dowFull;
    dEl('dNum').textContent = entry.day;
    dEl('dMon').textContent = entry.month;
    dEl('dSent').textContent = 'Sent ' + entry.dowFull + ' ' +
      parseInt(entry.day, 10) + ' ' + entry.month + ' · 9:00 AM IST';
    dEl('dHero').textContent = entry.headline;
    var sw = dEl('dStories');
    sw.innerHTML = '';
    entry.stories.forEach(function (html, i) {
      var box = el('div', 'dstory');
      box.appendChild(el('span', 'n', String(i + 1)));
      var tx = el('div');
      var holder = el('div');
      holder.innerHTML = html;
      var b = holder.querySelector('b');
      tx.appendChild(el('h2', null, b ? b.textContent.trim() : 'Story ' + (i + 1)));
      if (b) b.remove();
      var rest = holder.textContent.trim().replace(/^[—–-]\s*/, '');
      if (rest) tx.appendChild(el('p', null, rest));
      box.appendChild(tx);
      sw.appendChild(box);
    });
    var df = dEl('dFull');
    df.innerHTML = '<p class="sub">Loading the full edition…</p>';
    fetch('editions/' + entry.date + '.html')
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); })
      .then(function (html) { df.innerHTML = html; })
      .catch(function () {
        df.innerHTML = '<p class="sub">The full edition could not be loaded. ' +
          'The top 3 above are complete; try refreshing.</p>';
      });
    var dx = dEl('dExtra');
    dx.innerHTML = entry.extra ? '<div class="extra">' + entry.extra + '</div>' : '';
    var tw = dEl('dTags');
    tw.innerHTML = '';
    entry.tags.forEach(function (t) { tw.appendChild(el('span', 'tag', t)); });
    var older = editions[idx + 1], newer = editions[idx - 1];
    var oA = dEl('dOlder'), nA = dEl('dNewer');
    if (older) {
      oA.classList.remove('hide');
      oA.href = '#/edition/' + older.date;
      oA.querySelector('.t').textContent = older.headline;
    } else { oA.classList.add('hide'); }
    if (newer) {
      nA.classList.remove('hide');
      nA.href = '#/edition/' + newer.date;
      nA.querySelector('.t').textContent = newer.headline;
    } else { nA.classList.add('hide'); }
    document.title = parseInt(entry.day, 10) + ' ' + entry.month +
      ' — Tech Hot Topics Feed';
  }

  function route() {
    var m = (location.hash || '').match(/^#\/edition\/(\d{4}-\d{2}-\d{2})\/?$/);
    var entry = null;
    if (m) {
      editions.forEach(function (e) { if (e.date === m[1]) entry = e; });
    }
    if (entry) {
      renderDetail(entry);
      listView.hidden = true;
      heroEl.hidden = true;
      detailView.hidden = false;
      window.scrollTo(0, 0);
    } else {
      listView.hidden = false;
      heroEl.hidden = false;
      detailView.hidden = true;
      document.title = 'Tech Hot Topics Feed';
    }
  }

  document.querySelectorAll('.filter').forEach(function (btn) {
    btn.addEventListener('click', function () {
      document.querySelectorAll('.filter').forEach(function (b) {
        b.classList.remove('active');
      });
      btn.classList.add('active');
      activeFilter = btn.getAttribute('data-filter');
      apply();
    });
  });
  input.addEventListener('input', apply);

  var copyBtn = document.getElementById('copyBtn');
  if (copyBtn) {
    copyBtn.addEventListener('click', function () {
      var t = "Help me build my own Agent Skills pack this weekend, inspired by GitHub Trending on 11 Nov 2026 (anthropics/skills at #2 and addyosmani/agent-skills at #3): what skills to include for my daily coding workflow, how to structure each skill file, and a 3-hour plan with 5 concrete steps to get a first version working.";
      var msg = document.getElementById('copyMsg');
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(t).then(function () {
          msg.textContent = '✓ Prompt copied — paste it into your notes or Muse.';
        }, function () { msg.textContent = t; });
      } else { msg.textContent = t; }
    });
  }

  fetch('editions/index.json')
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(function (data) {
      editions = data.editions || [];
      var stories = editions.reduce(function (n, e) { return n + e.stories.length; }, 0);
      dEl('statEditions').textContent = editions.length;
      dEl('statStories').textContent = stories;
      if (editions.length) {
        var first = editions[editions.length - 1], last = editions[0];
        dEl('statRange').textContent =
          parseInt(first.day, 10) + ' ' + first.month.split(' ')[0] + ' – ' +
          parseInt(last.day, 10) + ' ' + last.month.split(' ')[0];
        var fr = dEl('footerRange');
        if (fr) {
          fr.textContent = first.dow + ' ' + parseInt(first.day, 10) + ' ' +
            first.month + ' – ' + last.dow + ' ' + parseInt(last.day, 10) +
            ' ' + last.month;
        }
      }
      renderLatest(editions[0]);
      renderArchive();
      apply();
      route();
    })
    .catch(function () {
      count.innerHTML = 'The edition list could not be loaded. Try refreshing.';
    });

  window.addEventListener('hashchange', route);
})();

/* ---------- sticky subscribe (top-right) ---------- */
(function () {
  var btn = document.getElementById('subscribeBtn');
  var panel = document.getElementById('subscribePanel');
  var form = document.getElementById('subscribeForm');
  if (!btn || !panel || !form) return;
  var tzSelect = document.getElementById('subTimezone');
  var msg = document.getElementById('subscribeMsg');
  var submit = document.getElementById('subscribeSubmit');

  var detected = '';
  try { detected = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
  var zones = [];
  try { zones = Intl.supportedValuesOf('timeZone'); } catch (e) {}
  if (!zones.length) {
    zones = ['Asia/Calcutta', 'Asia/Dubai', 'Asia/Singapore', 'Asia/Tokyo',
      'Australia/Sydney', 'Europe/London', 'Europe/Berlin', 'America/New_York',
      'America/Chicago', 'America/Denver', 'America/Los_Angeles', 'UTC'];
  }
  if (detected && zones.indexOf(detected) === -1) zones.unshift(detected);
  zones.forEach(function (z) {
    var o = document.createElement('option');
    o.value = z;
    o.textContent = z.replace(/_/g, ' ');
    if (z === detected) o.selected = true;
    tzSelect.appendChild(o);
  });

  function toggle(open) {
    panel.hidden = !open;
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (open) document.getElementById('subEmail').focus();
  }
  btn.addEventListener('click', function () { toggle(panel.hidden); });
  document.getElementById('subscribeClose').addEventListener('click', function () {
    toggle(false);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !panel.hidden) toggle(false);
  });
  document.addEventListener('click', function (e) {
    if (!panel.hidden && !panel.contains(e.target) && e.target !== btn) toggle(false);
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (document.getElementById('subHoney').value) return; /* bot trap */
    var email = document.getElementById('subEmail').value.trim();
    var time = document.getElementById('subTime').value || '09:00';
    var tz = tzSelect.value;
    submit.disabled = true;
    msg.textContent = 'Subscribing…';
    /* Own backend: Google Apps Script on arnavsharma.muse@gmail.com
       (source in subscribe-backend/Code.gs). text/plain avoids a CORS
       preflight, which Apps Script web apps do not answer. */
    fetch('https://script.google.com/macros/s/AKfycbxlx64TFpXgf3_uJv26MChIweiRqL0LU88MNeysbcTuZ1RTHP-80WrbN-ql8Sh9zcGk/exec', {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        email: email,
        delivery_time: time,
        timezone: tz,
        honey: document.getElementById('subHoney').value
      })
    }).then(function (r) { return r.json(); }).then(function (data) {
      if (data && data.ok === true) {
        msg.textContent = 'You’re in! Your first edition arrives at ' + time +
          ' (' + tz.replace(/_/g, ' ') + ').';
        form.reset();
        tzSelect.value = tz;
        document.getElementById('subTime').value = time;
      } else {
        throw new Error('rejected');
      }
    }).catch(function () {
      msg.textContent = 'That didn’t go through — please try again in a minute.';
    }).then(function () { submit.disabled = false; });
  });
})();
