// Kiểm tra độ đồng nhất của chữ trong ảnh (thử nghiệm).
// Ý tưởng: chữ bị chèn bằng Canva/AI thường khác chữ lân cận ở cỡ chữ, đường chân chữ, độ dày nét, màu chữ,
// độ sắc của viền chữ (khử răng cưa, nén JPEG) và nền ngay quanh chữ (mảng màu phẳng che chữ cũ).
// Module chạy thuần trên mảng điểm ảnh RGBA nên dùng được cả trên trình duyệt lẫn Node (test, script chấm điểm).
// Kết quả là TÍN HIỆU cần xem lại, không phải kết luận ảnh giả: chữ đậm, chữ màu, logo hợp lệ cũng có thể bị đánh dấu.

export type Box = { x: number; y: number; w: number; h: number };
export type Raster = { width: number; height: number; data: Uint8ClampedArray | Uint8Array };
/** Từ do OCR đọc (ví dụ Google Vision), tọa độ theo đúng ảnh đưa vào phân tích. */
export type OcrWord = { text: string; box: Box };
export type Field = 'account' | 'amount' | 'name';
export type Signal = 'height' | 'baseline' | 'stroke' | 'color' | 'edge' | 'noise' | 'patch';
export type Flag = { box: Box; text?: string; field?: Field; score: number; signals: { signal: Signal; z: number }[]; reasons: string[] };
export type Report = { status: 'ok' | 'little_text'; words: number; lines: number; flags: Flag[]; source: 'ocr' | 'pixels' };
export type Options = { hit?: number; strong?: number; minHits?: number; maxFlags?: number; debug?: (row: { box: Box; f: unknown; z: Record<string, number> }) => void };

type Comp = { x0: number; y0: number; x1: number; y1: number; n: number };
type Feat = { h: number; base: number | null; stroke: number | null; color: number[] | null; soft: number | null; noise: number | null; patch: number | null };
type W = { box: Box; line: number; text?: string; comps: Comp[]; f?: Feat };

const median = (a: number[]) => { if (!a.length) return NaN; const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const ch = (c: Comp) => c.y1 - c.y0 + 1, cw = (c: Comp) => c.x1 - c.x0 + 1;
const T = 28; // chênh lệch độ sáng tối thiểu để coi là nét chữ

/** Gắn loại trường cho một từ OCR: số tài khoản, số tiền hoặc tên (chữ in hoa). */
export function fieldOf(text?: string): Field | undefined {
  if (!text) return;
  const t = text.trim();
  if (/^\d[\d .-]{5,22}\d$/.test(t) && t.replace(/\D/g, '').length >= 6 && !/^\d{1,3}([.,]\d{3})+$/.test(t)) return 'account';
  if (/^[+-]?\d{1,3}([.,]\d{3})+(\s?(đ|d|vnd|VND))?$/i.test(t) || /^\d+(k|tr|đ|vnd)$/i.test(t)) return 'amount';
  if (t.length >= 2 && /^[A-ZĐÀ-Ỹ]+$/u.test(t) && t === t.toUpperCase()) return 'name';
}

export function analyzeTextConsistency(img: Raster, ocr?: OcrWord[] | null, opt: Options = {}): Report {
  const { width: Wd, height: Ht, data } = img, N = Wd * Ht;
  const hit = opt.hit ?? 3.5, strong = opt.strong ?? 6, minHits = opt.minHits ?? 2, maxFlags = opt.maxFlags ?? 6;
  // ---- Độ sáng và trung bình cục bộ (ảnh tích phân).
  const g = new Uint8Array(N);
  for (let i = 0, p = 0; i < N; i++, p += 4) g[i] = (data[p] * 299 + data[p + 1] * 587 + data[p + 2] * 114) / 1000;
  const S = new Float64Array((Wd + 1) * (Ht + 1));
  for (let y = 0; y < Ht; y++) { let row = 0; for (let x = 0; x < Wd; x++) { row += g[y * Wd + x]; S[(y + 1) * (Wd + 1) + x + 1] = S[y * (Wd + 1) + x + 1] + row; } }
  const R = Math.max(12, Math.min(48, Math.round(Math.max(Wd, Ht) / 40)));
  const meanAt = (x: number, y: number, r = R) => {
    const x0 = Math.max(0, x - r), y0 = Math.max(0, y - r), x1 = Math.min(Wd, x + r + 1), y1 = Math.min(Ht, y + r + 1);
    return (S[y1 * (Wd + 1) + x1] - S[y0 * (Wd + 1) + x1] - S[y1 * (Wd + 1) + x0] + S[y0 * (Wd + 1) + x0]) / ((x1 - x0) * (y1 - y0));
  };
  // d > 0: điểm ảnh lệch về phía nét chữ (chữ tối trên nền sáng, hoặc chữ sáng trên nền tối).
  // Chiều chữ theo từng ô: tách hai nhóm sáng/tối bằng Otsu, nhóm đông hơn là nền.
  // (Nếu chỉ dùng độ sáng trung bình, lỗ trong chữ số trắng to trên nền màu sẽ bị coi là nét chữ tối.)
  const TS = Math.max(32, 2 * R), tw = Math.ceil(Wd / TS), th = Math.ceil(Ht / TS), pol = new Int8Array(tw * th), darkN = new Float64Array(tw * th), allN = new Float64Array(tw * th);
  for (let ty = 0; ty < th; ty++) for (let tx = 0; tx < tw; tx++) {
    const hist = new Uint32Array(256); let n = 0, sum = 0;
    for (let y = ty * TS; y < Math.min(Ht, (ty + 1) * TS); y++) for (let x = tx * TS; x < Math.min(Wd, (tx + 1) * TS); x++) { const v = g[y * Wd + x]; hist[v]++; n++; sum += v; }
    let wB = 0, sB = 0, best = -1, t = 128;
    for (let v = 0; v < 256; v++) { wB += hist[v]; if (!wB || wB === n) continue; sB += v * hist[v]; const mB = sB / wB, mF = (sum - sB) / (n - wB), bv = wB * (n - wB) * (mB - mF) ** 2; if (bv > best) { best = bv; t = v; } }
    let dark = 0; for (let v = 0; v <= t; v++) dark += hist[v];
    // Ô gần như một màu (chỉ có nền) vẫn được tính: nền sáng hay tối là điều cần biết.
    darkN[ty * tw + tx] = best > 0 && sum / n < 255 ? dark : (sum / n < 110 ? n : 0); allN[ty * tw + tx] = n;
  }
  // Đa số trên cụm 3×3 ô, để dòng số đậm dày đặc trong một ô không làm đảo chiều.
  for (let ty = 0; ty < th; ty++) for (let tx = 0; tx < tw; tx++) {
    let d = 0, n = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const x = tx + i, y = ty + j; if (x < 0 || y < 0 || x >= tw || y >= th) continue; const wgt = i || j ? 1 : 2; d += wgt * darkN[y * tw + x]; n += wgt * allN[y * tw + x]; }
    pol[ty * tw + tx] = d * 2 > n ? -1 : 1; // nền tối → chữ sáng
  }
  const dAt = (i: number) => { const x = i % Wd, y = (i / Wd) | 0, m = meanAt(x, y); return pol[((y / TS) | 0) * tw + ((x / TS) | 0)] > 0 ? m - g[i] : g[i] - m; };
  const ink = new Uint8Array(N);
  for (let i = 0; i < N; i++) if (dAt(i) > T) ink[i] = 1;

  // ---- Thành phần liên thông (mỗi ký tự hoặc dấu là một thành phần).
  const lab = new Int32Array(N).fill(-1), stack = new Int32Array(N);
  const comps: Comp[] = [];
  for (let s = 0; s < N; s++) {
    if (!ink[s] || lab[s] >= 0) continue;
    const id = comps.length, c: Comp = { x0: Wd, y0: Ht, x1: 0, y1: 0, n: 0 };
    let sp = 0; stack[sp++] = s; lab[s] = id;
    while (sp) {
      const i = stack[--sp], x = i % Wd, y = (i / Wd) | 0; c.n++;
      if (x < c.x0) c.x0 = x; if (x > c.x1) c.x1 = x; if (y < c.y0) c.y0 = y; if (y > c.y1) c.y1 = y;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= Wd || ny >= Ht) continue;
        const j = ny * Wd + nx; if (ink[j] && lab[j] < 0) { lab[j] = id; stack[sp++] = j; }
      }
    }
    comps.push(c);
  }
  const glyphs = comps.filter(c => { const h = ch(c), w = cw(c); return c.n >= 6 && h >= 3 && h <= Ht / 5 && w <= Wd / 2 && !(w > 6 * h && h <= 4) && !(c.n / (w * h) > 0.92 && w > 3 * h) && !(h >= 8 && w >= 0.6 * h && c.n / (w * h) > 0.85); });

  // ---- Gom thành dòng và từ.
  let words: W[] = [];
  let nLines = 0;
  if (ocr?.length) {
    const ws = ocr.filter(o => o.box.w > 2 && o.box.h > 4).map(o => ({ box: clip(o.box, Wd, Ht), text: o.text, line: -1, comps: [] as Comp[] }));
    for (const c of glyphs) { const cx = (c.x0 + c.x1) / 2, cy = (c.y0 + c.y1) / 2; const w = ws.find(w => cx >= w.box.x && cx < w.box.x + w.box.w && cy >= w.box.y && cy < w.box.y + w.box.h); if (w) w.comps.push(c); }
    const sorted = [...ws].sort((a, b) => a.box.y + a.box.h / 2 - (b.box.y + b.box.h / 2));
    const bands: { y0: number; y1: number }[] = [];
    for (const w of sorted) {
      const k = bands.findIndex(b => Math.min(b.y1, w.box.y + w.box.h) - Math.max(b.y0, w.box.y) >= 0.5 * Math.min(b.y1 - b.y0, w.box.h));
      if (k >= 0) { w.line = k; bands[k].y0 = Math.min(bands[k].y0, w.box.y); bands[k].y1 = Math.max(bands[k].y1, w.box.y + w.box.h); }
      else { w.line = bands.length; bands.push({ y0: w.box.y, y1: w.box.y + w.box.h }); }
    }
    words = ws; nLines = bands.length;
  } else {
    type L = { h: number; y0: number; y1: number; body: Comp[]; marks: Comp[] };
    const lines: L[] = [];
    for (const c of [...glyphs].sort((a, b) => ch(b) * cw(b) - ch(a) * cw(a) || ch(b) - ch(a))) {
      const h = ch(c);
      let best: L | null = null, mark = false;
      for (const l of lines) {
        const ov = Math.min(l.y1, c.y1) - Math.max(l.y0, c.y0);
        if (ov >= 0.5 * Math.min(h, l.h) && h >= 0.45 * l.h && h <= 2.2 * l.h) { best = l; mark = false; break; }
        // Dấu thanh, dấu mũ, dấu chấm: nhỏ và nằm sát trên/dưới dòng.
        if (!best && h < 0.6 * l.h && c.y1 >= l.y0 - 0.8 * l.h && c.y0 <= l.y1 + 0.4 * l.h) { best = l; mark = true; }
      }
      if (!best) lines.push({ h, y0: c.y0, y1: c.y1, body: [c], marks: [] });
      else if (mark) best.marks.push(c);
      else { best.body.push(c); best.y0 = Math.min(best.y0, c.y0); best.y1 = Math.max(best.y1, c.y1); }
    }
    lines.forEach((l, li) => {
      const mh = median(l.body.map(ch));
      const all = [...l.body.map(c => ({ c, body: true })), ...l.marks.map(c => ({ c, body: false }))].sort((a, b) => a.c.x0 - b.c.x0);
      let cur: { c: Comp; body: boolean }[] = [], right = -1e9;
      const flush = () => {
        const body = cur.filter(x => x.body).map(x => x.c);
        if (body.length) {
          const x0 = Math.min(...cur.map(x => x.c.x0)), x1 = Math.max(...cur.map(x => x.c.x1)), y0 = Math.min(...cur.map(x => x.c.y0)), y1 = Math.max(...cur.map(x => x.c.y1));
          words.push({ box: { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 }, line: li, comps: body });
        }
        cur = [];
      };
      for (const it of all) { if (cur.length && it.c.x0 - right > 0.55 * mh) flush(); cur.push(it); right = Math.max(right, it.c.x1); }
      flush();
    });
    nLines = lines.length;
  }
  words = words.filter(w => w.comps.length || w.text);
  if (words.length < 6) return { status: 'little_text', words: words.length, lines: nLines, flags: [], source: ocr?.length ? 'ocr' : 'pixels' };

  // ---- Đặc trưng của từng từ.
  const nearInk = (x: number, y: number) => { for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const nx = x + dx, ny = y + dy; if (nx >= 0 && ny >= 0 && nx < Wd && ny < Ht && ink[ny * Wd + nx]) return true; } return false; };
  const byLine = new Map<number, W[]>();
  for (const w of words) { (byLine.get(w.line) ?? byLine.set(w.line, []).get(w.line)!).push(w); }
  for (const w of words) {
    const h = w.comps.length ? median(w.comps.map(ch)) : w.box.h;
    const base = w.comps.length >= 2 ? median(w.comps.map(c => c.y1)) : null; // tọa độ chân chữ, so với từ khác cùng dòng
    const pad = Math.max(2, Math.round(0.3 * h));
    const inner = clip({ x: w.box.x - pad, y: w.box.y - pad, w: w.box.w + 2 * pad, h: w.box.h + 2 * pad }, Wd, Ht);
    const outer = clip({ x: inner.x - pad - 2, y: inner.y - pad - 2, w: inner.w + 2 * pad + 4, h: inner.h + 2 * pad + 4 }, Wd, Ht);
    let maxD = 0;
    for (let y = w.box.y; y < w.box.y + w.box.h; y++) for (let x = w.box.x; x < w.box.x + w.box.w; x++) { const i = y * Wd + x; if (ink[i]) maxD = Math.max(maxD, dAt(i)); }
    const bg = [0, 0, 0, 0], ring = [0, 0, 0, 0], core = [0, 0, 0, 0], ringPx: number[] = []; let lap = 0, nl = 0, bgG = 0;
    for (let y = outer.y; y < outer.y + outer.h; y++) for (let x = outer.x; x < outer.x + outer.w; x++) {
      const i = y * Wd + x, p = i * 4, inIn = x >= inner.x && x < inner.x + inner.w && y >= inner.y && y < inner.y + inner.h;
      if (ink[i]) { if (inIn && dAt(i) >= 0.6 * maxD) { core[0] += data[p]; core[1] += data[p + 1]; core[2] += data[p + 2]; core[3]++; } continue; }
      if (dAt(i) > T / 3 || nearInk(x, y)) continue;
      const acc = inIn ? bg : ring; acc[0] += data[p]; acc[1] += data[p + 1]; acc[2] += data[p + 2]; acc[3]++;
      if (!inIn) ringPx.push(data[p], data[p + 1], data[p + 2]);
      if (inIn) { bgG += g[i]; if (x > 0 && y > 0 && x < Wd - 1 && y < Ht - 1) { lap += Math.abs(4 * g[i] - g[i - 1] - g[i + 1] - g[i - Wd] - g[i + Wd]) / 4; nl++; } }
    }
    const avg = (a: number[]) => a[3] ? [a[0] / a[3], a[1] / a[3], a[2] / a[3]] : null;
    const cBg = avg(bg), cCore = core[3] >= 4 ? avg(core) : null;
    let cRing: number[] | null = null;
    if (cBg) { const near = [0, 0, 0, 0]; for (let k = 0; k < ringPx.length; k += 3) if (Math.abs(ringPx[k] - cBg[0]) + Math.abs(ringPx[k + 1] - cBg[1]) + Math.abs(ringPx[k + 2] - cBg[2]) <= 24) { near[0] += ringPx[k]; near[1] += ringPx[k + 1]; near[2] += ringPx[k + 2]; near[3]++; } if (near[3] >= 12) cRing = avg(near); }
    // Độ mềm của viền: tỉ lệ điểm ảnh chuyển tiếp (20–80% giữa nền và lõi nét) so với điểm lõi.
    let soft: number | null = null, stroke: number | null = null;
    if (cBg && cCore && bg[3] >= 8) {
      const bG = bgG / bg[3], kG = (cCore[0] * 299 + cCore[1] * 587 + cCore[2] * 114) / 1000;
      if (Math.abs(bG - kG) >= 40) {
        let mid = 0, full = 0;
        for (let y = w.box.y; y < w.box.y + w.box.h; y++) for (let x = w.box.x; x < w.box.x + w.box.w; x++) {
          const t = (bG - g[y * Wd + x]) / (bG - kG);
          if (t >= 0.8) full++; else if (t > 0.2) mid++;
        }
        if (full >= 4) soft = mid / full;
      }
      let runs = 0, inkN = 0;
      for (let y = w.box.y; y < w.box.y + w.box.h; y++) { let on = false; for (let x = w.box.x; x < w.box.x + w.box.w; x++) { const v = ink[y * Wd + x]; if (v) { inkN++; if (!on) runs++; } on = !!v; } }
      if (runs >= 4) stroke = inkN / runs / h;
    }
    w.f = { h, base, stroke, color: cCore, soft, noise: nl >= 10 ? lap / nl : null, patch: cBg && cRing ? dist(cBg, cRing) : null };
  }

  // ---- So mỗi từ với các từ lân cận (thống kê bền: trung vị và độ lệch tuyệt đối trung vị).
  const rz = (x: number | null, peers: (number | null)[], floor: number, min: number) => {
    const p = peers.filter((v): v is number => v != null && Number.isFinite(v));
    if (x == null || p.length < min) return 0;
    const m = median(p), mad = 1.4826 * median(p.map(v => Math.abs(v - m)));
    return (x - m) / Math.max(mad, floor);
  };
  const flags: Flag[] = [];
  const noiseLevel = median(words.map(w => w.f!.noise).filter((v): v is number => v != null));
  for (const w of words) {
    const f = w.f!, line = (byLine.get(w.line) ?? []).filter(o => o !== w);
    const lineH = median(line.map(o => o.f!.h));
    const cy = w.box.y + w.box.h / 2;
    const size = words.filter(o => o !== w && o.f!.h >= 0.8 * f.h && o.f!.h <= 1.25 * f.h && Math.abs(o.box.y + o.box.h / 2 - cy) <= 10 * Math.max(f.h, lineH || 0));
    const sameSize = [...new Set([...line, ...size])];
    const image = words.filter(o => o !== w && o.f!.h >= 0.6 * f.h && o.f!.h <= 1.6 * f.h);
    const colorPeers = sameSize.map(o => o.f!.color).filter((c): c is number[] => !!c);
    const z: Record<Signal, number> = {
      // Cỡ chữ so với chữ cùng cỡ quanh đó (nhãn và giá trị cùng dòng thường khác cỡ hợp lệ).
      height: rz(Math.log(f.h), size.map(o => Math.log(o.f!.h)), 0.06, 3),
      // Chân chữ so với các từ cùng dòng (nhãn và giá trị cùng dòng vẫn chung chân chữ).
      baseline: rz(f.base, line.map(o => o.f!.base), 0.05 * Math.max(f.h, lineH || 0), 1),
      stroke: rz(f.stroke && Math.log(f.stroke), sameSize.map(o => o.f!.stroke && Math.log(o.f!.stroke)), 0.12, 3),
      // Màu chữ: chỉ đáng ngờ khi không từ nào cùng cỡ xung quanh có màu gần giống.
      color: f.color && colorPeers.length >= 3 ? Math.max(0, (Math.min(...colorPeers.map(c => dist(c, f.color!))) - 6) / 8) : 0,
      edge: rz(f.soft == null ? null : Math.log(f.soft + 0.05), image.map(o => o.f!.soft == null ? null : Math.log(o.f!.soft + 0.05)), 0.2, 5),
      // Nhiễu nền: ảnh đã qua nén có nhiễu nhỏ đều khắp nơi; mảng che bằng màu trơn thì gần như không có. Ảnh sạch (PNG chụp màn hình) bỏ qua.
      noise: noiseLevel < 0.3 ? 0 : rz(f.noise == null ? null : Math.log(f.noise + 0.15), image.map(o => o.f!.noise == null ? null : Math.log(o.f!.noise + 0.15)), 0.25, 5),
      patch: Math.max(0, rz(f.patch, image.map(o => o.f!.patch), 0.4, 5)),
    };
    opt.debug?.({ box: w.box, f, z });
    const hits = (Object.keys(z) as Signal[]).filter(k => Math.abs(z[k]) >= hit);
    const strongHit = hits.some(k => ['baseline', 'edge', 'noise', 'patch'].includes(k) && Math.abs(z[k]) >= strong);
    if ((hits.length < minHits && !strongHit) || hits.every(k => k === 'color')) continue;
    const signals = hits.map(k => ({ signal: k, z: Math.round(z[k] * 10) / 10 })).sort((a, b) => Math.abs(b.z) - Math.abs(a.z));
    flags.push({ box: w.box, text: w.text, field: fieldOf(w.text), score: Math.round(hits.reduce((s, k) => s + Math.abs(z[k]) - hit + 1, 0) * 10) / 10, signals, reasons: signals.map(s => reason(s.signal, s.z)) });
  }
  flags.sort((a, b) => Number(!!b.field) - Number(!!a.field) || b.score - a.score);
  return { status: 'ok', words: words.length, lines: nLines, flags: mergeFlags(flags).slice(0, maxFlags), source: ocr?.length ? 'ocr' : 'pixels' };
}

function reason(s: Signal, z: number): string {
  const up = z > 0;
  switch (s) {
    case 'height': return up ? 'Chữ cao hơn các chữ cùng dòng' : 'Chữ thấp hơn các chữ cùng dòng';
    case 'baseline': return up ? 'Chữ nằm thấp hơn đường chân chữ của dòng' : 'Chữ nằm cao hơn đường chân chữ của dòng';
    case 'stroke': return up ? 'Nét chữ dày hơn chữ cùng cỡ xung quanh' : 'Nét chữ mảnh hơn chữ cùng cỡ xung quanh';
    case 'color': return 'Màu chữ khác chữ cùng cỡ xung quanh';
    case 'edge': return up ? 'Viền chữ mờ hơn phần còn lại của ảnh' : 'Viền chữ sắc hơn phần còn lại của ảnh';
    case 'noise': return up ? 'Nền quanh chữ nhiễu hơn phần còn lại của ảnh' : 'Nền quanh chữ phẳng hơn phần còn lại của ảnh';
    case 'patch': return 'Nền ngay quanh chữ có mảng màu khác nền bên ngoài';
  }
}
function clip(b: Box, W: number, H: number): Box { const x = Math.max(0, Math.round(b.x)), y = Math.max(0, Math.round(b.y)); return { x, y, w: Math.max(1, Math.min(W, Math.round(b.x + b.w)) - x), h: Math.max(1, Math.min(H, Math.round(b.y + b.h)) - y) }; }
function dist(a: number[], b: number[]) { return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); }
/** Gộp các từ bị đánh dấu nằm liền nhau trên cùng dòng (ví dụ cả họ tên bị thay) thành một vùng. */
function mergeFlags(flags: Flag[]): Flag[] {
  const out: Flag[] = [];
  for (const f of [...flags].sort((a, b) => a.box.y - b.box.y || a.box.x - b.box.x)) {
    const o = out.find(o => Math.min(o.box.y + o.box.h, f.box.y + f.box.h) - Math.max(o.box.y, f.box.y) > 0.5 * Math.min(o.box.h, f.box.h) && f.box.x - (o.box.x + o.box.w) < 1.2 * f.box.h && o.box.x - (f.box.x + f.box.w) < 1.2 * f.box.h);
    if (!o) { out.push({ ...f, signals: [...f.signals], reasons: [...f.reasons] }); continue; }
    const x0 = Math.min(o.box.x, f.box.x), y0 = Math.min(o.box.y, f.box.y), x1 = Math.max(o.box.x + o.box.w, f.box.x + f.box.w), y1 = Math.max(o.box.y + o.box.h, f.box.y + f.box.h);
    o.box = { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }; o.score = Math.max(o.score, f.score); o.field = o.field ?? f.field;
    if (f.text) o.text = o.text ? `${o.text} ${f.text}` : f.text;
    for (const r of f.reasons) if (!o.reasons.includes(r)) o.reasons.push(r);
  }
  return out.sort((a, b) => Number(!!b.field) - Number(!!a.field) || b.score - a.score);
}
