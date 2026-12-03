// Đọc to bản phân tích bằng giọng tiếng Việt có sẵn trên máy (Web Speech API của trình duyệt).
// Không gửi nội dung ra ngoài, không tốn lượt gọi API. Android có giọng Google tiếng Việt, iPhone có giọng "Linh",
// Edge trên Windows có HoaiMy/NamMinh. Máy không có giọng tiếng Việt thì báo cho người dùng.
const synth = typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null;
let playing = false;
let onChange: (playing: boolean) => void = () => {};

/** Chọn giọng tiếng Việt, ưu tiên giọng tự nhiên (Natural/Online/Google). */
function vietVoice(): SpeechSynthesisVoice | null {
  const voices = synth?.getVoices().filter(v => v.lang.toLowerCase().startsWith('vi')) ?? [];
  return voices.find(v => /natural|online|google/i.test(v.name)) ?? voices[0] ?? null;
}
// Danh sách giọng nạp chậm trên một số trình duyệt.
synth?.addEventListener?.('voiceschanged', () => {});
export const canSpeakVietnamese = () => !!synth && !!vietVoice();

/** Chia văn bản thành từng câu ngắn: trình duyệt hay dừng giữa chừng khi đọc một đoạn quá dài. */
function chunks(text: string): string[] {
  return text.split(/(?<=[.!?;:])\s+|\n+/).map(s => s.trim()).filter(Boolean)
    .flatMap(s => s.length <= 220 ? [s] : s.match(/.{1,200}(\s|$)/g)!.map(x => x.trim()));
}

export function stopSpeaking() { synth?.cancel(); if (playing) { playing = false; onChange(false); } }

/** Đọc văn bản; trả về false nếu máy không có giọng tiếng Việt. */
export function speak(text: string, changed: (playing: boolean) => void): boolean {
  const voice = vietVoice();
  if (!synth || !voice) return false;
  stopSpeaking();
  onChange = changed;
  const parts = chunks(text);
  parts.forEach((part, i) => {
    const u = new SpeechSynthesisUtterance(part);
    u.voice = voice; u.lang = voice.lang; u.rate = 1;
    if (i === parts.length - 1) u.onend = () => { playing = false; onChange(false); };
    u.onerror = () => { playing = false; onChange(false); };
    synth.speak(u);
  });
  playing = true; onChange(true);
  return true;
}
export const isSpeaking = () => playing;

/** Lấy nội dung cần đọc từ khung kết quả: mức cảnh báo, lý do chính, nên làm gì, dự đoán bước tiếp theo. */
export function resultScript(root: HTMLElement): string {
  const text = (sel: string) => Array.from(root.querySelectorAll<HTMLElement>(sel)).map(e => e.innerText.replace(/\s+/g, ' ').trim()).filter(Boolean);
  const parts: string[] = [];
  const title = text('.verdict h3')[0];
  if (title) parts.push(`Kết quả kiểm tra: ${title}.`, ...text('.verdict > p'));
  parts.push(...text('.pin-replay h4, .pin-replay p, .pin-replay li'));
  const reasons = Array.from(root.querySelectorAll<HTMLElement>('.evidence > article')).slice(0, 3);
  if (reasons.length) {
    parts.push('Lý do chính.');
    for (const a of reasons) { const h = a.querySelector('h5')?.textContent?.trim(); const p = a.querySelector('p')?.textContent?.trim(); if (h) parts.push(h + '.'); if (p) parts.push(p); }
  }
  const steps = text('.next-step li, .next-step p');
  if (steps.length) parts.push('Nên làm gì.', ...steps);
  const forecast = text('.forecast-note h4, .forecast-note li');
  if (forecast.length) parts.push(...forecast.map((s, i) => i === 0 ? s + ':' : s));
  // Bỏ ký hiệu không đọc được thành tiếng.
  return parts.join('\n').replace(/[“”"•·]/g, ' ').replace(/\s{2,}/g, ' ');
}
