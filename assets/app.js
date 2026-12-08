(function () {
    'use strict';

    /* =========================================================
     * 配置：想改日子、城市，只需要改这里
     * 注意：JavaScript 的月份从 0 开始，new Date(2018, 1, 25) 是 2 月 25 日
     * ========================================================= */
    var CONFIG = {
        together: new Date(2018, 1, 25),   // 在一起
        married: new Date(2021, 9, 1),     // 结婚
        baby: new Date(2025, 4, 14),       // 小宝出生

        // m 是正常的月份（1-12）
        events: [
            { id: 'wedding', name: '结婚纪念日', m: 10, d: 1, since: 2021, label: function (n) { return '结婚 ' + n + ' 周年'; } },
            { id: 'confess', name: '表白纪念日', m: 2, d: 25, since: 2018, label: function (n) { return '在一起 ' + n + ' 周年'; } },
            { id: 'wenxiu', name: '文秀生日', m: 5, d: 25, since: 1997, label: function (n) { return n + ' 岁生日'; } },
            { id: 'me', name: '浩浩生日', m: 11, d: 1, since: 1998, label: function (n) { return n + ' 岁生日'; } },
            { id: 'baby', name: '小宝的生日', m: 5, d: 14, since: 2025, label: function (n) { return n + ' 岁生日'; } }
        ],

        cities: [
            { name: '北京', en: 'Beijing', tz: 'Asia/Shanghai', lat: 39.9042, lon: 116.4074 },
            { name: '句容', en: 'Jurong', tz: 'Asia/Shanghai', lat: 31.9447, lon: 119.1688 },
            { name: '纽黑文', en: 'New Haven', tz: 'America/New_York', lat: 41.3083, lon: -72.9279 }
        ],
        refTz: 'Asia/Shanghai'               // 时差以北京时间为准
    };

    /* ========================= 工具 ========================= */
    var DAY = 864e5;
    var WEEK = '日一二三四五六';
    var $ = function (s) { return document.querySelector(s); };
    var pad = function (n) { return (n < 10 ? '0' : '') + n; };
    var startOfDay = function (d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate()); };
    var daysBetween = function (a, b) { return Math.round((startOfDay(b) - startOfDay(a)) / DAY); };
    var fmtDate = function (d) { return d.getFullYear() + '年' + (d.getMonth() + 1) + '月' + d.getDate() + '日'; };
    var esc = function (s) {
        return String(s).replace(/[&<>"']/g, function (c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
        });
    };
    var store = {
        get: function (k, fallback) {
            try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : fallback; } catch (e) { return fallback; }
        },
        set: function (k, v) {
            try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* 隐私模式等 */ }
        }
    };

    // 两个日期之间相差几年几个月几天
    function ymd(from, to) {
        var y = to.getFullYear() - from.getFullYear();
        var m = to.getMonth() - from.getMonth();
        var d = to.getDate() - from.getDate();
        if (d < 0) { m--; d += new Date(to.getFullYear(), to.getMonth(), 0).getDate(); }
        if (m < 0) { y--; m += 12; }
        return { y: y, m: m, d: d };
    }

    function fmtYmd(p, yUnit) {
        var s = '';
        if (p.y) s += p.y + ' ' + yUnit + ' ';
        if (p.m) s += p.m + ' 个月 ';
        if (p.d || !s) s += p.d + ' 天';
        return s.trim();
    }

    var toastTimer;
    function toast(msg) {
        var el = $('#toast');
        el.textContent = msg;
        el.classList.add('show');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(function () { el.classList.remove('show'); }, 2600);
    }

    var ua = navigator.userAgent;
    var isWeChat = /MicroMessenger/i.test(ua);
    var isIOS = /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    var isAndroid = /Android/i.test(ua);

    /* ========================= 首页计时 ========================= */
    function tickHero(now) {
        var t = now - CONFIG.together;
        $('#d').textContent = Math.floor(t / DAY);
        $('#h').textContent = pad(Math.floor(t / 36e5) % 24);
        $('#m').textContent = pad(Math.floor(t / 6e4) % 60);
        $('#s').textContent = pad(Math.floor(t / 1e3) % 60);
    }

    function renderHeroInfo(now) {
        var today = startOfDay(now);
        var parts = [];
        if (today >= CONFIG.married) parts.push('结婚 ' + fmtYmd(ymd(CONFIG.married, today), '年'));
        if (today >= CONFIG.baby) parts.push('小宝 ' + fmtYmd(ymd(CONFIG.baby, today), '岁'));
        $('#heroSub').innerHTML = parts.map(esc).join('<span class="dot">·</span>');

        // 下一个特别的天数：整千、1111 这样的重复数字、520、1314
        var days = daysBetween(CONFIG.together, today);
        var specials = [520, 1314, 5200, 13140];
        for (var k = 1; k <= 30; k++) specials.push(k * 1000);
        for (k = 1; k <= 9; k++) specials.push(k * 1111, k * 11111);
        var el = $('#milestone');
        if (specials.indexOf(days) >= 0) {
            el.textContent = '✦ 今天是在一起的第 ' + days + ' 天 ✦';
            el.classList.add('today');
            return;
        }
        var next = Math.min.apply(null, specials.filter(function (n) { return n > days; }));
        var date = new Date(CONFIG.together.getFullYear(), CONFIG.together.getMonth(), CONFIG.together.getDate() + next);
        el.classList.remove('today');
        el.textContent = '下一个特别的日子：第 ' + next + ' 天 · ' + fmtDate(date) + '（还有 ' + (next - days) + ' 天）';
    }

    /* ========================= 重要的日子 ========================= */
    var CAL_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>';

    function occurrence(ev, today) {
        var y = today.getFullYear();
        var next = new Date(y, ev.m - 1, ev.d);
        if (next < today) next = new Date(++y, ev.m - 1, ev.d);
        var prev = new Date(y - 1, ev.m - 1, ev.d);
        var days = daysBetween(today, next);
        var cycle = daysBetween(prev, next);
        return { ev: ev, date: next, n: y - ev.since, days: days, progress: 1 - days / cycle };
    }

    function renderEvents(now) {
        var today = startOfDay(now);
        var list = CONFIG.events.map(function (ev) { return occurrence(ev, today); })
            .sort(function (a, b) { return a.days - b.days; });

        $('#events').innerHTML = list.map(function (o, i) {
            var cls = 'event reveal' + (i === 0 ? ' featured' : '') + (o.days === 0 ? ' is-today' : o.days <= 7 ? ' soon' : '');
            var days = o.days === 0
                ? '<span class="num">就是今天</span>'
                : '<span class="pre">还有</span><span class="num">' + o.days + '</span><span class="unit">天</span>';
            return '<article class="' + cls + '">' +
                '<div class="event-top"><span class="event-name">' + esc(o.ev.name) + '</span>' +
                '<span class="event-tag">' + esc(o.ev.label(o.n)) + '</span></div>' +
                '<div class="event-days">' + days + '</div>' +
                '<div class="event-date">' + fmtDate(o.date) + ' · 星期' + WEEK[o.date.getDay()] + '</div>' +
                '<div class="event-bar"><i style="width:' + (o.progress * 100).toFixed(1) + '%"></i></div>' +
                '<button class="link-btn" type="button" data-ics="' + o.ev.id + '">' + CAL_ICON + '加入日历</button>' +
                '</article>';
        }).join('');
        observeReveal();
    }

    // 生成日历文件（.ics）：每年重复，提前一周和前一天早上 9 点提醒
    function icsDate(y, m, d) { return y + pad(m) + pad(d); }

    function icsEvent(ev) {
        var start = new Date(ev.since, ev.m - 1, ev.d);
        var end = new Date(ev.since, ev.m - 1, ev.d + 1);
        var stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
        var title = ev.name + ' ❤';
        return [
            'BEGIN:VEVENT',
            'UID:' + ev.id + '@xiaoxiuxiu.love',
            'DTSTAMP:' + stamp,
            'DTSTART;VALUE=DATE:' + icsDate(start.getFullYear(), start.getMonth() + 1, start.getDate()),
            'DTEND;VALUE=DATE:' + icsDate(end.getFullYear(), end.getMonth() + 1, end.getDate()),
            'RRULE:FREQ=YEARLY',
            'SUMMARY:' + title,
            'DESCRIPTION:始于 ' + ev.since + ' 年',
            'TRANSP:TRANSPARENT',
            'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:一周后是' + ev.name, 'TRIGGER:-P6DT15H', 'END:VALARM',
            'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:明天是' + ev.name, 'TRIGGER:-PT15H', 'END:VALARM',
            'END:VEVENT'
        ].join('\r\n');
    }

    function downloadIcs(events, filename) {
        if (isWeChat) {
            toast('微信里不能下载，请点右上角「···」在浏览器中打开');
            return;
        }
        var body = [
            'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//xiaoxiuxiu//love//CN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
            events.map(icsEvent).join('\r\n'),
            'END:VCALENDAR'
        ].join('\r\n');
        var blob = new Blob([body], { type: 'text/calendar;charset=utf-8' });
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url;
        a.download = filename + '.ics';
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
        toast('已生成日历文件，打开它即可添加到日历');
    }

    $('#events').addEventListener('click', function (e) {
        var btn = e.target.closest('[data-ics]');
        if (!btn) return;
        var ev = CONFIG.events.filter(function (x) { return x.id === btn.dataset.ics; })[0];
        if (ev) downloadIcs([ev], ev.name);
    });
    $('#icsAll').addEventListener('click', function () { downloadIcs(CONFIG.events, '我们的重要日子'); });

    /* ========================= 城市：时间 + 天气 ========================= */
    var fmtCache = {};
    function partsIn(tz, date) {
        if (!fmtCache[tz]) {
            fmtCache[tz] = new Intl.DateTimeFormat('en-US', {
                timeZone: tz, hourCycle: 'h23',
                year: 'numeric', month: 'numeric', day: 'numeric',
                hour: 'numeric', minute: 'numeric', second: 'numeric', weekday: 'short'
            });
        }
        var o = {};
        fmtCache[tz].formatToParts(date).forEach(function (p) { o[p.type] = p.value; });
        var h = +o.hour % 24;
        return {
            y: +o.year, mo: +o.month, d: +o.day, h: h, mi: +o.minute, s: +o.second,
            wd: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(o.weekday)
        };
    }

    function offsetMin(tz, date) {
        var p = partsIn(tz, date);
        var asUTC = Date.UTC(p.y, p.mo - 1, p.d, p.h, p.mi, p.s);
        return Math.round((asUTC - Math.floor(date / 1000) * 1000) / 6e4);
    }

    function moodFor(h, wd) {
        var weekend = wd === 0 || wd === 6;
        if (h < 5) return '夜深了，大概在睡梦中';
        if (h < 7) return '天刚亮，也许还在赖床';
        if (h < 9) return weekend ? '周末的早晨，可以多睡一会儿' : '早晨，正在准备开始新的一天';
        if (h < 12) return weekend ? '周末的上午，慢慢来' : '上午，正是忙碌的时候';
        if (h < 14) return '午饭时间，记得好好吃饭';
        if (h < 18) return weekend ? '周末的下午，适合出去走走' : '下午，再坚持一下就下班了';
        if (h < 20) return '晚饭时间';
        if (h < 23) return '晚上的空闲时光，适合打个视频';
        return '该睡觉啦，晚安';
    }

    function renderCityShells() {
        $('#cityList').innerHTML = CONFIG.cities.map(function (c, i) {
            return '<article class="city reveal" data-i="' + i + '">' +
                '<header><h3>' + esc(c.name) + '</h3><span class="en">' + esc(c.en) + '</span></header>' +
                '<div class="clock"><span class="hm">--:--</span><span class="sec">:--</span></div>' +
                '<div class="when"></div>' +
                '<div class="weather loading">正在获取天气…</div>' +
                '<p class="mood"></p>' +
                '<p class="care"></p>' +
                '</article>';
        }).join('');
        observeReveal();
    }

    function tickCities(now) {
        var refOff = offsetMin(CONFIG.refTz, now);
        CONFIG.cities.forEach(function (c, i) {
            var el = document.querySelector('.city[data-i="' + i + '"]');
            var p = partsIn(c.tz, now);
            el.querySelector('.hm').textContent = pad(p.h) + ':' + pad(p.mi);
            el.querySelector('.sec').textContent = ':' + pad(p.s);

            var diff = (offsetMin(c.tz, now) - refOff) / 60;
            var rel = diff === 0 ? (c.tz === CONFIG.refTz ? '北京时间' : '与北京时间相同')
                : '比北京' + (diff < 0 ? '慢 ' : '快 ') + Math.abs(diff) + ' 小时';
            el.querySelector('.when').textContent = p.mo + '月' + p.d + '日 星期' + WEEK[p.wd] + ' · ' + rel;
            el.querySelector('.mood').textContent = moodFor(p.h, p.wd);
        });
    }

    // 天气图标（线条风格）
    var CLOUD = 'M7.2 18.5h9.6a3.9 3.9 0 0 0 .5-7.8 5.6 5.6 0 0 0-10.8 1.4A3.2 3.2 0 0 0 7.2 18.5z';
    var ICONS = {
        clear: '<circle class="sun-c" cx="12" cy="12" r="4.2"/><path class="sun-c" d="M12 2.8v2M12 19.2v2M2.8 12h2M19.2 12h2M5.5 5.5l1.4 1.4M17.1 17.1l1.4 1.4M5.5 18.5l1.4-1.4M17.1 6.9l1.4-1.4"/>',
        night: '<path class="sun-c" d="M19.5 14.6A7.6 7.6 0 1 1 9.4 4.5a6.1 6.1 0 0 0 10.1 10.1z"/>',
        partly: '<circle class="sun-c" cx="8.5" cy="8" r="3.2"/><path class="sun-c" d="M8.5 2.3v1.2M3 8h1.2M4.6 4.1l.9.9M12.4 4.1l-.9.9"/><path d="M9 20h8.4a3.4 3.4 0 0 0 .4-6.8 4.9 4.9 0 0 0-9.4 1.2A2.8 2.8 0 0 0 9 20z"/>',
        cloud: '<path d="' + CLOUD + '"/>',
        fog: '<path d="M4 9h16M6 13h12M4 17h16"/>',
        rain: '<g transform="translate(0 -3)"><path d="' + CLOUD + '"/></g><path d="M8.5 18.5l-1 2.5M12.5 18.5l-1 2.5M16.5 18.5l-1 2.5"/>',
        snow: '<g transform="translate(0 -3)"><path d="' + CLOUD + '"/></g><path d="M8 19.5v.01M12 21v.01M16 19.5v.01M10 22v.01M14 22.5v.01" stroke-width="2.2"/>',
        thunder: '<g transform="translate(0 -3)"><path d="' + CLOUD + '"/></g><path d="M12.5 16l-2 3.2h3l-2 3.3"/>'
    };

    var WMO = {
        0: ['晴', 'clear'], 1: ['晴间多云', 'partly'], 2: ['多云', 'partly'], 3: ['阴', 'cloud'],
        45: ['雾', 'fog'], 48: ['雾凇', 'fog'],
        51: ['毛毛雨', 'rain'], 53: ['毛毛雨', 'rain'], 55: ['毛毛雨', 'rain'], 56: ['冻毛毛雨', 'rain'], 57: ['冻毛毛雨', 'rain'],
        61: ['小雨', 'rain'], 63: ['中雨', 'rain'], 65: ['大雨', 'rain'], 66: ['冻雨', 'rain'], 67: ['冻雨', 'rain'],
        71: ['小雪', 'snow'], 73: ['中雪', 'snow'], 75: ['大雪', 'snow'], 77: ['雪粒', 'snow'],
        80: ['阵雨', 'rain'], 81: ['阵雨', 'rain'], 82: ['强阵雨', 'rain'], 85: ['阵雪', 'snow'], 86: ['强阵雪', 'snow'],
        95: ['雷阵雨', 'thunder'], 96: ['雷阵雨伴冰雹', 'thunder'], 99: ['强雷阵雨伴冰雹', 'thunder']
    };

    function careFor(kind, temp, feels) {
        if (kind === 'thunder') return '有雷雨，尽量待在室内';
        if (kind === 'rain') return '有雨，出门记得带伞';
        if (kind === 'snow') return '下雪了，路上小心，注意保暖';
        if (feels <= 0) return '很冷，多穿一点';
        if (feels <= 8) return '有点凉，记得加件外套';
        if (temp >= 33) return '很热，注意防暑多喝水';
        return '';
    }

    function renderWeather(data, fetchedAt) {
        data.forEach(function (w, i) {
            var el = document.querySelector('.city[data-i="' + i + '"]');
            if (!el || !w || !w.current) return;
            var cur = w.current;
            var info = WMO[cur.weather_code] || ['—', 'cloud'];
            var kind = info[1];
            var icon = kind === 'clear' && !cur.is_day ? 'night' : kind === 'partly' && !cur.is_day ? 'cloud' : kind;
            var t = Math.round(cur.temperature_2m);
            var feels = Math.round(cur.apparent_temperature);
            var hi = Math.round(w.daily.temperature_2m_max[0]);
            var lo = Math.round(w.daily.temperature_2m_min[0]);
            var box = el.querySelector('.weather');
            box.classList.remove('loading');
            box.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICONS[icon] + '</svg>' +
                '<span class="temp">' + t + '°</span>' +
                '<span class="desc">' + info[0] + ' · 体感 ' + feels + '°<small>今天 ' + lo + '° ~ ' + hi + '°</small></span>';
            el.querySelector('.care').textContent = careFor(kind, t, feels);
        });
        var d = new Date(fetchedAt);
        $('#wxNote').textContent = '天气数据来自 Open-Meteo · 更新于 ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
    }

    var WX_KEY = 'wx-cache-v1';
    var WX_TTL = 30 * 60 * 1000;

    function loadWeather(force) {
        var cache = store.get(WX_KEY, null);
        if (cache && cache.data) renderWeather(cache.data, cache.t);
        if (!force && cache && Date.now() - cache.t < WX_TTL) return;

        var cs = CONFIG.cities;
        var url = 'https://api.open-meteo.com/v1/forecast' +
            '?latitude=' + cs.map(function (c) { return c.lat; }).join(',') +
            '&longitude=' + cs.map(function (c) { return c.lon; }).join(',') +
            '&current=temperature_2m,apparent_temperature,weather_code,is_day' +
            '&daily=temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=1';

        var ctrl = 'AbortController' in window ? new AbortController() : null;
        var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, 10000);
        fetch(url, ctrl ? { signal: ctrl.signal } : undefined)
            .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
            .then(function (json) {
                var data = Array.isArray(json) ? json : [json];
                var t = Date.now();
                store.set(WX_KEY, { t: t, data: data });
                renderWeather(data, t);
            })
            .catch(function () {
                if (cache && cache.data) return;
                document.querySelectorAll('.weather.loading').forEach(function (el) {
                    el.textContent = '天气暂时获取不到，稍后再试';
                });
            })
            .then(function () { clearTimeout(timer); });
    }

    /* ========================= 悄悄话 ========================= */
    function b64urlEncode(str) {
        var bytes = new TextEncoder().encode(str);
        var bin = '';
        for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
        return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    }

    function b64urlDecode(s) {
        s = s.replace(/-/g, '+').replace(/_/g, '/');
        while (s.length % 4) s += '=';
        var bin = atob(s);
        var bytes = new Uint8Array(bin.length);
        for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        return new TextDecoder().decode(bytes);
    }

    function baseUrl() {
        return location.href.split(/[?#]/)[0];
    }

    var noteText = $('#noteText');
    var noteFrom = $('#noteFrom');
    noteFrom.value = store.get('note-from', '');

    noteText.addEventListener('input', function () {
        $('#noteCount').textContent = noteText.value.length + ' / 300';
        $('#noteResult').hidden = true;
    });
    noteFrom.addEventListener('input', function () { $('#noteResult').hidden = true; });

    function currentNote() {
        var m = noteText.value.trim();
        if (!m) {
            toast('先写点什么吧');
            noteText.focus();
            return null;
        }
        return { m: m, f: noteFrom.value.trim(), t: Date.now() };
    }

    $('#noteMake').addEventListener('click', function () {
        var note = currentNote();
        if (!note) return;
        store.set('note-from', note.f);
        var link = baseUrl() + '?m=' + b64urlEncode(JSON.stringify(note));
        $('#noteLink').value = link;
        $('#noteResult').hidden = false;
        $('#noteShare').hidden = !navigator.share;
    });

    $('#notePreview').addEventListener('click', function () {
        var note = currentNote();
        if (note) openLetter(note, true);
    });

    $('#noteCopy').addEventListener('click', function () {
        var link = $('#noteLink').value;
        var done = function () { toast('已复制，粘贴到微信发给 TA 吧'); };
        if (navigator.clipboard && window.isSecureContext) {
            navigator.clipboard.writeText(link).then(done, fallback);
        } else {
            fallback();
        }
        function fallback() {
            var input = $('#noteLink');
            input.select();
            input.setSelectionRange(0, link.length);
            try { document.execCommand('copy'); done(); } catch (e) { toast('请长按链接手动复制'); }
        }
    });

    $('#noteShare').addEventListener('click', function () {
        navigator.share({ title: '有一句话想对你说', url: $('#noteLink').value }).catch(function () { });
    });

    // 收到过的悄悄话（保存在这台设备上）
    var INBOX_KEY = 'inbox-v1';
    function renderInbox() {
        var list = store.get(INBOX_KEY, []);
        $('#inbox').hidden = !list.length;
        $('#inboxList').innerHTML = list.map(function (n) {
            var d = new Date(n.t);
            var meta = (n.f ? '—— ' + n.f + ' · ' : '') + fmtDate(d) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
            return '<li><p class="msg">' + esc(n.m) + '</p><p class="meta">' + esc(meta) + '</p></li>';
        }).join('');
    }

    function saveToInbox(note) {
        var list = store.get(INBOX_KEY, []);
        var dup = list.some(function (n) { return n.t === note.t && n.m === note.m; });
        if (!dup) {
            list.unshift({ m: note.m, f: note.f || '', t: note.t || Date.now() });
            store.set(INBOX_KEY, list.slice(0, 50));
        }
        renderInbox();
    }

    // 打开小信
    var typingTimer = null;
    var letterNote = null;
    var letterIsPreview = false;
    var reduceMotion = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

    function openLetter(note, preview) {
        letterNote = note;
        letterIsPreview = !!preview;
        $('#letterClosed').hidden = false;
        $('#letterBody').hidden = true;
        $('#letter').hidden = false;
        document.body.style.overflow = 'hidden';
        $('#letterOpen').focus();
    }

    function typeOut() {
        var el = $('#letterText');
        var text = letterNote.m;
        var chars = Array.from(text);
        var i = 0;
        $('#letterFrom').textContent = '';
        el.textContent = '';
        el.classList.add('typing');
        var finish = function () {
            clearTimeout(typingTimer);
            typingTimer = null;
            el.textContent = text;
            el.classList.remove('typing');
            $('#letterFrom').textContent = letterNote.f ? '—— ' + letterNote.f : '';
        };
        if (reduceMotion) { finish(); return; }
        (function step() {
            if (i >= chars.length) { finish(); return; }
            var c = chars[i++];
            el.textContent += c;
            var delay = /[，,、]/.test(c) ? 320 : /[。！？!?…\n]/.test(c) ? 560 : 110;
            typingTimer = setTimeout(step, delay);
        })();
        // 点一下文字可以直接显示全部
        el.onclick = function () { if (typingTimer) finish(); };
    }

    $('#letterOpen').addEventListener('click', function () {
        $('#letterClosed').hidden = true;
        $('#letterBody').hidden = false;
        typeOut();
    });

    $('#letterClose').addEventListener('click', function () {
        clearTimeout(typingTimer);
        $('#letter').hidden = true;
        document.body.style.overflow = '';
        if (!letterIsPreview) {
            saveToInbox(letterNote);
            history.replaceState(null, '', baseUrl() + location.hash);
            toast('已收进「收到过的悄悄话」里');
        }
    });

    function checkIncomingNote() {
        var raw = new URLSearchParams(location.search).get('m');
        if (!raw) return;
        try {
            var note = JSON.parse(b64urlDecode(raw));
            if (note && typeof note.m === 'string' && note.m) openLetter(note, false);
        } catch (e) {
            toast('这个链接好像不完整');
        }
    }

    /* ========================= 添加到主屏幕 ========================= */
    var deferredPrompt = null;
    var isStandalone = (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone;

    window.addEventListener('beforeinstallprompt', function (e) {
        e.preventDefault();
        deferredPrompt = e;
    });

    window.addEventListener('appinstalled', function () {
        deferredPrompt = null;
        setInstalled();
    });

    function setInstalled() {
        $('#installText').textContent = '已经在主屏幕上啦，以后从图标打开就好。';
        $('#installBtn').hidden = true;
    }

    $('#installBtn').addEventListener('click', function () {
        if (deferredPrompt) {
            deferredPrompt.prompt();
            deferredPrompt.userChoice.then(function () { deferredPrompt = null; });
            return;
        }
        var tip;
        if (isWeChat) tip = '微信里不能直接添加：请点右上角「···」→「在浏览器中打开」，再添加到主屏幕。';
        else if (isIOS) tip = '用 Safari 打开本页，点底部的「分享」按钮，再选「添加到主屏幕」。';
        else if (isAndroid) tip = '点浏览器的菜单（右上角 ⋮ 或底部 ☰），选择「添加到主屏幕」或「安装应用」。';
        else tip = '在浏览器地址栏右侧点击「安装」图标，或在浏览器菜单中选择「安装」。';
        $('#installText').textContent = tip;
    });

    if (isStandalone) setInstalled();

    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
        window.addEventListener('load', function () {
            navigator.serviceWorker.register('sw.js').catch(function () { });
        });
    }

    /* ========================= 滚动出现动画 ========================= */
    var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
            if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
        });
    }, { rootMargin: '0px 0px -8% 0px' }) : null;

    function observeReveal() {
        document.querySelectorAll('.reveal:not(.in)').forEach(function (el) {
            if (io) io.observe(el); else el.classList.add('in');
        });
    }

    /* ========================= 启动 ========================= */
    var lastDay = null;
    function tick() {
        var now = new Date();
        tickHero(now);
        tickCities(now);
        var dayKey = now.toDateString();
        if (dayKey !== lastDay) {          // 过了零点就重新计算
            lastDay = dayKey;
            renderHeroInfo(now);
            renderEvents(now);
        }
    }

    renderCityShells();
    tick();
    setInterval(tick, 1000);
    loadWeather();
    setInterval(function () { loadWeather(true); }, WX_TTL);
    document.addEventListener('visibilitychange', function () {
        if (!document.hidden) { tick(); loadWeather(false); }
    });
    renderInbox();
    observeReveal();
    checkIncomingNote();
})();
