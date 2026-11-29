/* Built-in pinyin IME for the arcade keyboard (dictionary: AOSP PinyinIME rawdict, Apache-2.0). */
(function () {
  const IME = {
    ready: false,
    keys: [],          // sorted pinyin keys
    map: new Map(),    // key -> [words]
    user: {},          // learned picks: key -> {word: count}
    async load(url) {
      try { this.user = JSON.parse(localStorage.getItem('duo.ime.user') || '{}'); } catch { this.user = {}; }
      const text = await (await fetch(url)).text();
      for (const line of text.split('\n')) {
        const tab = line.indexOf('\t');
        if (tab < 1) continue;
        const key = line.slice(0, tab);
        this.map.set(key, line.slice(tab + 1).split(' '));
        this.keys.push(key);
      }
      this.ready = true;
    },
    lowerBound(prefix) {
      let lo = 0, hi = this.keys.length;
      while (lo < hi) { const mid = (lo + hi) >> 1; if (this.keys[mid] < prefix) lo = mid + 1; else hi = mid; }
      return lo;
    },
    ranked(key, words) {
      const u = this.user[key];
      if (!u) return words;
      return [...words].sort((a, b) => (u[b] || 0) - (u[a] || 0));
    },
    /** Candidates for a pinyin buffer: [{word, len}] where len = buffer chars consumed. */
    candidates(buf, max = 60) {
      if (!this.ready || !buf) return [];
      const out = [], seen = new Set();
      const add = (word, len) => { if (!seen.has(word)) { seen.add(word); out.push({ word, len }); } };
      // 1) whole-buffer exact phrase
      if (this.map.has(buf)) this.ranked(buf, this.map.get(buf)).forEach(w => add(w, buf.length));
      // 2) phrases that complete the buffer (last syllable typed partially)
      if (buf.length >= 2) {
        let i = this.lowerBound(buf), n = 0;
        while (i < this.keys.length && this.keys[i].startsWith(buf) && n < 40) {
          const k = this.keys[i++];
          if (k === buf) continue;
          const words = this.map.get(k);
          if (words[0].length >= 2 || k.length - buf.length <= 4) { add(words[0], buf.length); n++; }
        }
      }
      // 3) longest leading segments, longer first
      for (let L = buf.length - 1; L >= 1 && out.length < max; L--) {
        const k = buf.slice(0, L);
        if (this.map.has(k)) this.ranked(k, this.map.get(k)).slice(0, L === 1 ? 6 : 12).forEach(w => add(w, L));
      }
      // 4) single char by first-syllable prefix (e.g. "zh" -> 中)
      if (out.length < 8) {
        let i = this.lowerBound(buf[0]), n = 0;
        while (i < this.keys.length && this.keys[i].startsWith(buf) && n < 20) {
          const w = this.map.get(this.keys[i++]).find(x => x.length === 1);
          if (w) { add(w, buf.length); n++; }
        }
      }
      return out.slice(0, max);
    },
    learn(buf, cand) {
      const key = buf.slice(0, cand.len);
      const u = this.user[key] || (this.user[key] = {});
      u[cand.word] = (u[cand.word] || 0) + 1;
      try { localStorage.setItem('duo.ime.user', JSON.stringify(this.user)); } catch { /* full */ }
    },
  };
  window.IME = IME;
})();
