import { useState, useEffect } from "react";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";

const STORAGE_KEY = "moodlog_v3";
const API_KEY = process.env.REACT_APP_ANTHROPIC_API_KEY || "";

const todayStr = () => new Date().toISOString().split("T")[0];
const fmtDate = (s) => { const d = new Date(s); return `${d.getMonth()+1}/${d.getDate()}`; };

const MOODS = [
  { id: "elated",    label: "最高！",   score: 5 },
  { id: "happy",     label: "嬉しい",   score: 5 },
  { id: "motivated", label: "やる気",   score: 5 },
  { id: "calm",      label: "穏やか",   score: 4 },
  { id: "content",   label: "満足",     score: 4 },
  { id: "normal",    label: "ふつう",   score: 3 },
  { id: "tired",     label: "疲れた",   score: 2 },
  { id: "gloomy",    label: "どんより", score: 2 },
  { id: "anxious",   label: "不安",     score: 2 },
  { id: "irritable", label: "イライラ", score: 2 },
  { id: "sad",       label: "悲しい",   score: 1 },
  { id: "heavy",     label: "しんどい", score: 1 },
  { id: "numb",      label: "無気力",   score: 1 },
  { id: "lonely",    label: "孤独感",   score: 1 },
];

const EXERCISE_OPTS = ["なし", "軽め（散歩など）", "中程度（30分以上）", "ハード"];
const SOCIAL_OPTS   = ["一人で過ごした", "少し人と関わった", "たくさん人と会った"];
const ALCOHOL_OPTS  = ["なし", "少量", "適量", "多め"];
const CAFFEINE_OPTS = ["なし", "1〜2杯", "3杯以上"];
const TOBACCO_OPTS  = ["吸わなかった", "少なめ", "いつも通り", "多め"];

async function fetchWeather(lat, lon) {
  const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code,surface_pressure&timezone=auto`);
  const d = await r.json();
  const c = d.current;
  return { temp: Math.round(c.temperature_2m), pressure: Math.round(c.surface_pressure), weatherCode: c.weather_code };
}

function weatherLabel(code) {
  if (code === 0) return "快晴";
  if (code <= 2) return "晴れ時々曇り";
  if (code <= 48) return "曇り";
  if (code <= 67) return "雨";
  if (code <= 77) return "雪";
  if (code <= 82) return "にわか雨";
  return "雷雨";
}

const Chips = ({ options, value, onChange }) => (
  <div style={{ display: "flex", flexWrap: "wrap", gap: 7 }}>
    {options.map(opt => {
      const active = value === opt;
      return (
        <button key={opt} onClick={() => onChange(active ? null : opt)} style={{
          padding: "8px 14px", borderRadius: 20, fontSize: 13, cursor: "pointer",
          border: `1.5px solid ${active ? "#1a1a18" : "#e8e4de"}`,
          background: active ? "#1a1a18" : "#fff",
          color: active ? "#fff" : "#5a5550",
          fontWeight: active ? 600 : 400, transition: "all 0.12s",
          WebkitTapHighlightColor: "transparent",
        }}>{opt}</button>
      );
    })}
  </div>
);

const Section = ({ title, children }) => (
  <div style={{ background: "#fff", borderRadius: 16, padding: "16px 18px", marginBottom: 10, border: "1px solid #eeeae4" }}>
    <div style={{ fontSize: 12, fontWeight: 700, color: "#1a1a18", marginBottom: 12, letterSpacing: "0.03em" }}>{title}</div>
    {children}
  </div>
);

export default function App() {
  const [entries, setEntries] = useState([]);
  const [screen, setScreen] = useState("home");
  const [weather, setWeather] = useState(null);
  const [weatherErr, setWeatherErr] = useState(false);
  const [saving, setSaving] = useState(false);
  const [aiText, setAiText] = useState("");
  const [aiLoading, setAiLoading] = useState(false);

  const [moodId, setMoodId] = useState(null);
  const [sleep, setSleep] = useState("");
  const [meals, setMeals] = useState("");
  const [exercise, setExercise] = useState(null);
  const [social, setSocial] = useState(null);
  const [alcohol, setAlcohol] = useState(null);
  const [caffeine, setCaffeine] = useState(null);
  const [tobacco, setTobacco] = useState(null);
  const [freeNote, setFreeNote] = useState("");

  // localStorage からロード
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setEntries(JSON.parse(raw));
    } catch (_) {}
  }, []);

  // 天気取得
  useEffect(() => {
    navigator.geolocation?.getCurrentPosition(
      async ({ coords }) => {
        try { setWeather(await fetchWeather(coords.latitude, coords.longitude)); }
        catch { setWeatherErr(true); }
      },
      () => setWeatherErr(true)
    );
  }, []);

  const resetForm = () => {
    setMoodId(null); setSleep(""); setMeals("");
    setExercise(null); setSocial(null); setAlcohol(null);
    setCaffeine(null); setTobacco(null); setFreeNote("");
  };

  const loadTodayIntoForm = (e) => {
    setMoodId(e.moodId || null);
    setSleep(e.sleep || "");
    setMeals(e.meals || "");
    setExercise(e.exercise || null);
    setSocial(e.social || null);
    setAlcohol(e.alcohol || null);
    setCaffeine(e.caffeine || null);
    setTobacco(e.tobacco || null);
    setFreeNote(e.freeNote || "");
  };

  const save = async () => {
    if (!moodId) return;
    setSaving(true);
    const mood = MOODS.find(m => m.id === moodId);
    const entry = {
      date: todayStr(), moodId: mood.id, moodLabel: mood.label, score: mood.score,
      sleep, meals, exercise, social, alcohol, caffeine, tobacco, freeNote,
      weather: weather || null, ts: Date.now(),
    };
    const updated = [entry, ...entries.filter(e => e.date !== todayStr())];
    setEntries(updated);
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(updated)); } catch (_) {}
    setTimeout(() => { setSaving(false); setScreen("home"); resetForm(); }, 700);
  };

  const analyze = async () => {
    if (entries.length < 3) return;
    setAiText(""); setAiLoading(true);

    const getSeason = (dateStr) => {
      const m = new Date(dateStr).getMonth() + 1;
      if (m >= 3 && m <= 5) return "春";
      if (m >= 6 && m <= 8) return "夏";
      if (m >= 9 && m <= 11) return "秋";
      return "冬";
    };
    const DOW = ["日","月","火","水","木","金","土"];

    const lines = entries.slice(0, 14).map(e => {
      const w = e.weather;
      const wStr = w ? `気温${w.temp}℃ 気圧${w.pressure}hPa ${weatherLabel(w.weatherCode)}` : "";
      const d = new Date(e.date);
      const parts = [
        `${e.date}(${getSeason(e.date)}・${DOW[d.getDay()]}曜): 気分「${e.moodLabel}」(${e.score}/5)`,
        e.sleep ? `睡眠${e.sleep}h` : "",
        e.meals ? `食事:${e.meals}` : "",
        e.exercise ? `運動:${e.exercise}` : "",
        e.social ? `社会:${e.social}` : "",
        e.alcohol && e.alcohol !== "なし" ? `飲酒:${e.alcohol}` : "",
        e.caffeine && e.caffeine !== "なし" ? `カフェイン:${e.caffeine}` : "",
        e.tobacco && e.tobacco !== "吸わなかった" ? `タバコ:${e.tobacco}` : "",
        wStr,
        e.freeNote ? `メモ:${e.freeNote}` : "",
      ].filter(Boolean);
      return parts.join(" / ");
    }).join("\n");

    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": API_KEY,
          "anthropic-version": "2023-06-01",
          "anthropic-dangerous-allow-browser": "true",
        },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 1200,
          system: `あなたは優しくて洞察力のあるウェルネスコーチです。
ユーザーの気分・生活習慣・天気の記録を分析し、日本語で答えてください。
以下の観点を考慮して：
・睡眠時間と翌日の気分の相関
・食事内容・カフェイン・飲酒・タバコと気分の関係
・運動量・社会的接触と気分への影響
・天気（気圧・気温）の影響
・季節（春夏秋冬）による気分の傾向
・曜日パターン（週始め・週末など）
・全体的なパターンや傾向

構成：①気づいた傾向（2〜3点）②具体的な改善アクション（2〜3点）③励ましの一言
簡潔に、押しつけがましくなく。`,
          messages: [{ role: "user", content: `直近の記録:\n${lines}\n\n私の気分に何が影響しているか分析してください。` }]
        })
      });
      const data = await res.json();
      setAiText(data.content?.map(c => c.text || "").join("") || "分析できませんでした。");
    } catch {
      setAiText("分析中にエラーが発生しました。APIキーを確認してください。");
    }
    setAiLoading(false);
  };

  const today = entries.find(e => e.date === todayStr());
  const chartData = [...entries]
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-14)
    .map(e => ({
      date: fmtDate(e.date),
      気分: e.score,
      睡眠: e.sleep ? Math.min(parseFloat(e.sleep) || 0, 10) / 2 : null,
      気圧: e.weather?.pressure ? +(((e.weather.pressure - 1010) / 6 + 3).toFixed(1)) : null,
    }));

  const S = {
    page: { padding: "env(safe-area-inset-top, 32px) 18px 0", paddingTop: "max(32px, env(safe-area-inset-top))" },
    card: { background: "#fff", borderRadius: 16, padding: "15px 18px", marginBottom: 10, border: "1px solid #eeeae4" },
    back: { background: "none", border: "none", color: "#a09888", fontSize: 13, cursor: "pointer", marginBottom: 22, padding: 0, WebkitTapHighlightColor: "transparent" },
    primary: { width: "100%", padding: "16px 0", background: "#1a1a18", color: "#fff", border: "none", borderRadius: 14, fontSize: 15, fontWeight: 600, cursor: "pointer", WebkitTapHighlightColor: "transparent" },
    ghost: { width: "100%", padding: "14px 0", background: "#f0ede8", color: "#5a5550", border: "none", borderRadius: 14, fontSize: 14, cursor: "pointer", marginTop: 10, WebkitTapHighlightColor: "transparent" },
    textarea: { width: "100%", padding: "12px", fontSize: 14, color: "#1a1a18", background: "#f9f7f4", border: "1px solid #e8e4de", borderRadius: 12, resize: "none", outline: "none", fontFamily: "inherit", boxSizing: "border-box", lineHeight: 1.7 },
    numInput: { width: 72, padding: "9px 12px", fontSize: 15, color: "#1a1a18", background: "#f9f7f4", border: "1px solid #e8e4de", borderRadius: 10, outline: "none", fontFamily: "inherit", textAlign: "center" },
  };

  return (
    <div style={{ minHeight: "100vh", background: "#f7f4f0", fontFamily: "'Hiragino Sans', 'Noto Sans JP', sans-serif", maxWidth: 430, margin: "0 auto", paddingBottom: "calc(80px + env(safe-area-inset-bottom))" }}>

      {/* HOME */}
      {screen === "home" && (
        <div style={S.page}>
          <div style={{ ...S.card, padding: "12px 18px" }}>
            {weatherErr
              ? <span style={{ fontSize: 13, color: "#a09888" }}>位置情報を許可すると天気を取得できます</span>
              : weather
                ? <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span style={{ fontSize: 15, fontWeight: 700, color: "#1a1a18" }}>{weather.temp}℃ · {weatherLabel(weather.weatherCode)}</span>
                    <span style={{ fontSize: 12, color: "#a09888" }}>気圧 {weather.pressure} hPa</span>
                  </div>
                : <span style={{ fontSize: 13, color: "#a09888" }}>天気取得中…</span>
            }
          </div>

          {today
            ? <div style={S.card}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                  <div>
                    <div style={{ fontSize: 11, color: "#a09888", marginBottom: 4 }}>今日</div>
                    <div style={{ fontSize: 22, fontWeight: 700, color: "#1a1a18", marginBottom: 8 }}>{today.moodLabel}</div>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
                      {today.sleep && <span style={{ fontSize: 11, background: "#f0ede8", padding: "3px 9px", borderRadius: 10, color: "#7a7068" }}>睡眠 {today.sleep}h</span>}
                      {today.exercise && today.exercise !== "なし" && <span style={{ fontSize: 11, background: "#f0ede8", padding: "3px 9px", borderRadius: 10, color: "#7a7068" }}>{today.exercise}</span>}
                      {today.social && <span style={{ fontSize: 11, background: "#f0ede8", padding: "3px 9px", borderRadius: 10, color: "#7a7068" }}>{today.social}</span>}
                    </div>
                  </div>
                  <button onClick={() => { loadTodayIntoForm(today); setScreen("log"); }} style={{ background: "none", border: "1px solid #eeeae4", borderRadius: 10, padding: "7px 14px", fontSize: 13, color: "#7a7068", cursor: "pointer", whiteSpace: "nowrap", WebkitTapHighlightColor: "transparent" }}>更新</button>
                </div>
              </div>
            : <button onClick={() => setScreen("log")} style={{ ...S.primary, marginBottom: 10, borderRadius: 16 }}>今日のログを記録する</button>
          }

          {chartData.length >= 2 && (
            <div style={S.card}>
              <div style={{ fontSize: 11, color: "#a09888", marginBottom: 10 }}>気分の流れ（直近14日）</div>
              <ResponsiveContainer width="100%" height={100}>
                <LineChart data={chartData} margin={{ top: 4, right: 4, left: -28, bottom: 0 }}>
                  <XAxis dataKey="date" tick={{ fontSize: 9, fill: "#c0b8ae" }} axisLine={false} tickLine={false} />
                  <YAxis domain={[1, 5]} hide />
                  <Tooltip contentStyle={{ background: "#1a1a18", border: "none", borderRadius: 8, padding: "6px 10px" }} labelStyle={{ color: "#888", fontSize: 11 }} itemStyle={{ color: "#fff", fontSize: 12 }} />
                  <Line type="monotone" dataKey="気分" stroke="#1a1a18" strokeWidth={2} dot={{ r: 3, fill: "#1a1a18" }} activeDot={{ r: 5 }} />
                  <Line type="monotone" dataKey="睡眠" stroke="#7db9c0" strokeWidth={1.5} dot={false} strokeDasharray="4 3" />
                </LineChart>
              </ResponsiveContainer>
              <div style={{ display: "flex", gap: 14, marginTop: 6 }}>
                {[["#1a1a18","気分"], ["#7db9c0","睡眠（相対）"]].map(([col, lbl]) => (
                  <div key={lbl} style={{ display: "flex", alignItems: "center", gap: 4 }}>
                    <div style={{ width: 14, height: 2, background: col }} />
                    <span style={{ fontSize: 10, color: "#b0a898" }}>{lbl}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {entries.length >= 3
            ? <button onClick={() => { setScreen("analysis"); analyze(); }} style={S.ghost}>✦ AIで気分の要因を分析する</button>
            : <p style={{ textAlign: "center", color: "#c0b8ae", fontSize: 13, marginTop: 18 }}>3日分記録するとAI分析が使えます</p>
          }
        </div>
      )}

      {/* LOG */}
      {screen === "log" && (
        <div style={{ ...S.page, paddingBottom: 100 }}>
          <button onClick={() => { setScreen("home"); resetForm(); }} style={S.back}>← 戻る</button>

          {weather && (
            <div style={{ ...S.card, padding: "10px 16px", marginBottom: 16 }}>
              <span style={{ fontSize: 13, color: "#7a7068" }}>{weather.temp}℃ · {weatherLabel(weather.weatherCode)} · {weather.pressure} hPa</span>
            </div>
          )}

          <Section title="気分">
            <div style={{ display: "flex", flexWrap: "wrap", gap: 7 }}>
              {MOODS.map(m => {
                const active = moodId === m.id;
                return (
                  <button key={m.id} onClick={() => setMoodId(active ? null : m.id)} style={{
                    padding: "9px 15px", borderRadius: 20, fontSize: 13, cursor: "pointer",
                    border: `1.5px solid ${active ? "#1a1a18" : "#e8e4de"}`,
                    background: active ? "#1a1a18" : "#fff",
                    color: active ? "#fff" : "#5a5550",
                    fontWeight: active ? 600 : 400, transition: "all 0.12s",
                    WebkitTapHighlightColor: "transparent",
                  }}>{m.label}</button>
                );
              })}
            </div>
          </Section>

          <Section title="睡眠">
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <input type="number" min="0" max="24" step="0.5" value={sleep} onChange={e => setSleep(e.target.value)} placeholder="7.5" style={S.numInput} />
              <span style={{ fontSize: 14, color: "#5a5550" }}>時間</span>
            </div>
          </Section>

          <Section title="食事">
            <textarea value={meals} onChange={e => setMeals(e.target.value)} placeholder="例：朝ごはん抜き、昼は定食、夜は鍋…" rows={2} style={S.textarea} />
          </Section>

          <Section title="運動・活動">
            <Chips options={EXERCISE_OPTS} value={exercise} onChange={setExercise} />
          </Section>

          <Section title="人との関わり">
            <Chips options={SOCIAL_OPTS} value={social} onChange={setSocial} />
          </Section>

          <Section title="飲酒・カフェイン・タバコ">
            <div style={{ fontSize: 11, color: "#a09888", marginBottom: 6 }}>飲酒</div>
            <Chips options={ALCOHOL_OPTS} value={alcohol} onChange={setAlcohol} />
            <div style={{ fontSize: 11, color: "#a09888", marginBottom: 6, marginTop: 14 }}>カフェイン</div>
            <Chips options={CAFFEINE_OPTS} value={caffeine} onChange={setCaffeine} />
            <div style={{ fontSize: 11, color: "#a09888", marginBottom: 6, marginTop: 14 }}>タバコ</div>
            <Chips options={TOBACCO_OPTS} value={tobacco} onChange={setTobacco} />
          </Section>

          <Section title="その他メモ">
            <textarea value={freeNote} onChange={e => setFreeNote(e.target.value)} placeholder="出来事、気づき、なんでも…" rows={3} style={S.textarea} />
          </Section>

          <button onClick={save} disabled={!moodId} style={{ ...S.primary, opacity: moodId ? 1 : 0.35, cursor: moodId ? "pointer" : "default", marginTop: 4 }}>
            {saving ? "✓ 保存しました" : "記録する"}
          </button>
        </div>
      )}

      {/* ANALYSIS */}
      {screen === "analysis" && (
        <div style={S.page}>
          <button onClick={() => setScreen("home")} style={S.back}>← 戻る</button>

          {chartData.length >= 2 && (
            <div style={{ ...S.card, marginBottom: 12 }}>
              <div style={{ fontSize: 11, color: "#a09888", marginBottom: 10 }}>気分・睡眠・気圧の比較</div>
              <ResponsiveContainer width="100%" height={130}>
                <LineChart data={chartData} margin={{ top: 4, right: 4, left: -28, bottom: 0 }}>
                  <XAxis dataKey="date" tick={{ fontSize: 9, fill: "#c0b8ae" }} axisLine={false} tickLine={false} />
                  <YAxis domain={[1, 5]} hide />
                  <Tooltip contentStyle={{ background: "#1a1a18", border: "none", borderRadius: 8, padding: "6px 10px" }} labelStyle={{ color: "#888", fontSize: 11 }} itemStyle={{ fontSize: 12 }} />
                  <Line type="monotone" dataKey="気分" stroke="#1a1a18" strokeWidth={2} dot={{ r: 3, fill: "#1a1a18" }} />
                  <Line type="monotone" dataKey="睡眠" stroke="#7db9c0" strokeWidth={1.5} dot={false} strokeDasharray="4 3" />
                  <Line type="monotone" dataKey="気圧" stroke="#c0956c" strokeWidth={1.5} dot={false} strokeDasharray="2 4" />
                </LineChart>
              </ResponsiveContainer>
              <div style={{ display: "flex", gap: 14, marginTop: 8 }}>
                {[["#1a1a18","気分"], ["#7db9c0","睡眠"], ["#c0956c","気圧"]].map(([col, lbl]) => (
                  <div key={lbl} style={{ display: "flex", alignItems: "center", gap: 4 }}>
                    <div style={{ width: 14, height: 2, background: col }} />
                    <span style={{ fontSize: 10, color: "#b0a898" }}>{lbl}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div style={S.card}>
            {aiLoading
              ? <div style={{ color: "#a09888", fontSize: 14, textAlign: "center", padding: "24px 0" }}>分析中…</div>
              : <p style={{ fontSize: 14, color: "#2a2520", lineHeight: 1.9, margin: 0, whiteSpace: "pre-wrap" }}>{aiText}</p>
            }
          </div>

          {!aiLoading && aiText && <button onClick={analyze} style={S.ghost}>再分析する</button>}
        </div>
      )}

      {/* BOTTOM NAV */}
      <div style={{ position: "fixed", bottom: 0, left: "50%", transform: "translateX(-50%)", width: "100%", maxWidth: 430, background: "#f7f4f0", borderTop: "1px solid #eeeae4", display: "flex", padding: "10px 0", paddingBottom: "calc(10px + env(safe-area-inset-bottom))" }}>
        {[["home","ホーム","◎"], ["log","記録","＋"], ["analysis","分析","✦"]].map(([id, lbl, icon]) => (
          <button key={id}
            onClick={() => { setScreen(id); if (id === "analysis" && entries.length >= 3) analyze(); }}
            style={{ flex: 1, background: "none", border: "none", cursor: "pointer", display: "flex", flexDirection: "column", alignItems: "center", gap: 2, padding: "6px 0", WebkitTapHighlightColor: "transparent" }}
          >
            <span style={{ fontSize: 16, color: screen === id ? "#1a1a18" : "#c0b8ae" }}>{icon}</span>
            <span style={{ fontSize: 10, color: screen === id ? "#1a1a18" : "#c0b8ae", fontWeight: screen === id ? 700 : 400 }}>{lbl}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
