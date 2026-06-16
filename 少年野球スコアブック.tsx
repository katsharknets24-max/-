import React, { useState, useEffect, useRef, useMemo } from "react";
import {
  Plus, Trash2, ArrowLeft, ChevronUp, ChevronDown, X, BarChart3,
  Loader2, Check, ChevronRight
} from "lucide-react";

/* ============================== DESIGN TOKENS ============================== */
const COLORS = {
  paper: "#F3EEDD",
  paperDark: "#E8DFC4",
  ledger: "#CDBE8E",
  ink: "#1F2A38",
  inkSoft: "#5B6B7A",
  grass: "#2F5233",
  grassLight: "#7FA065",
  grassPale: "#C9D9B8",
  clay: "#A8431F",
  clayPale: "#E7C2AE",
  gold: "#C2932F",
  goldPale: "#EFD99B",
  navy: "#16202C",
};

const FontStyle = () => (
  <style>{`
    @import url('https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@400;500;700;900&family=Teko:wght@500;600;700&display=swap');
    .sb-font-jp { font-family: 'Noto Sans JP', sans-serif; }
    .sb-font-display { font-family: 'Teko', 'Noto Sans JP', sans-serif; }
    .sb-scrollbar::-webkit-scrollbar { height: 8px; width: 8px; }
    .sb-scrollbar::-webkit-scrollbar-thumb { background: ${COLORS.ledger}; border-radius: 4px; }
    .sb-tap { -webkit-tap-highlight-color: transparent; touch-action: manipulation; }
  `}</style>
);

/* ============================== DOMAIN DATA ============================== */
const POSITIONS = [
  { num: 1, short: "投", full: "投手", x: 50, y: 60 },
  { num: 2, short: "捕", full: "捕手", x: 50, y: 90 },
  { num: 3, short: "一", full: "一塁手", x: 76, y: 52 },
  { num: 4, short: "二", full: "二塁手", x: 61, y: 32 },
  { num: 5, short: "三", full: "三塁手", x: 24, y: 52 },
  { num: 6, short: "遊", full: "遊撃手", x: 39, y: 32 },
  { num: 7, short: "左", full: "左翼手", x: 13, y: 12 },
  { num: 8, short: "中", full: "中堅手", x: 50, y: 4 },
  { num: 9, short: "右", full: "右翼手", x: 87, y: 12 },
];

const RESULT_GROUPS = [
  { id: "hit", label: "安打", color: COLORS.grass },
  { id: "out", label: "アウト(凡打)", color: COLORS.inkSoft },
  { id: "k", label: "三振", color: COLORS.clay },
  { id: "bb", label: "四球・死球", color: COLORS.gold },
  { id: "special", label: "特殊", color: COLORS.inkSoft },
];

const RESULT_TYPES = [
  { key: "1B", label: "単打", code: "安", group: "hit", base: 1, isAB: true, isHit: true, isOut: false, maxPos: 1 },
  { key: "2B", label: "二塁打", code: "二", group: "hit", base: 2, isAB: true, isHit: true, isOut: false, maxPos: 1 },
  { key: "3B", label: "三塁打", code: "三", group: "hit", base: 3, isAB: true, isHit: true, isOut: false, maxPos: 1 },
  { key: "HR", label: "本塁打", code: "本", group: "hit", base: 4, isAB: true, isHit: true, isOut: false, maxPos: 1 },
  { key: "GO", label: "ゴロアウト", code: "ゴロ", group: "out", base: 0, isAB: true, isHit: false, isOut: true, maxPos: 3 },
  { key: "FO", label: "フライアウト", code: "飛", group: "out", base: 0, isAB: true, isHit: false, isOut: true, maxPos: 1 },
  { key: "LO", label: "ライナーアウト", code: "直", group: "out", base: 0, isAB: true, isHit: false, isOut: true, maxPos: 1 },
  { key: "DP", label: "併殺打", code: "併殺", group: "out", base: 0, isAB: true, isHit: false, isOut: true, maxPos: 3 },
  { key: "SAC", label: "犠打(バント)", code: "犠打", group: "out", base: 0, isAB: false, isHit: false, isOut: true, maxPos: 1 },
  { key: "SF", label: "犠飛", code: "犠飛", group: "out", base: 0, isAB: false, isHit: false, isOut: true, maxPos: 1 },
  { key: "SOS", label: "三振(振り)", code: "振", group: "k", base: 0, isAB: true, isHit: false, isOut: true, maxPos: 0 },
  { key: "SOL", label: "三振(見逃し)", code: "見", group: "k", base: 0, isAB: true, isHit: false, isOut: true, maxPos: 0 },
  { key: "BB", label: "四球", code: "四", group: "bb", base: 1, isAB: false, isHit: false, isOut: false, maxPos: 0 },
  { key: "HBP", label: "死球", code: "死", group: "bb", base: 1, isAB: false, isHit: false, isOut: false, maxPos: 0 },
  { key: "E", label: "失策で進塁", code: "失", group: "special", base: 1, isAB: true, isHit: false, isOut: false, maxPos: 1 },
  { key: "OTH", label: "その他(メモ)", code: "他", group: "special", base: 0, isAB: false, isHit: false, isOut: false, maxPos: 0, freeText: true },
];
const RESULT_MAP = Object.fromEntries(RESULT_TYPES.map((r) => [r.key, r]));

const INNING_PRESETS = [5, 6, 7, 9];

/* ============================== HELPERS ============================== */
const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
const clone = (o) => JSON.parse(JSON.stringify(o));
const blankEntry = () => ({ id: uid(), result: "", positions: [], rbi: 0, scored: false, note: "" });

function fmt3(v) {
  if (!isFinite(v)) return "---";
  if (v >= 1) return v.toFixed(3);
  const s = v.toFixed(3);
  return s.startsWith("0") ? s.slice(1) : s;
}

function paDisplayLevel(pa) {
  const rt = RESULT_MAP[pa.result];
  if (!rt) return { level: 0, out: false, empty: true };
  const level = pa.scored ? 4 : rt.base;
  return { level, out: rt.isOut, empty: false };
}

function paCode(pa) {
  const rt = RESULT_MAP[pa.result];
  if (!rt) return "";
  if (rt.freeText) return pa.note ? pa.note.slice(0, 6) : rt.code;
  let txt = rt.code;
  if (pa.positions && pa.positions.length) txt += pa.positions.join("-");
  return txt;
}

function aggregatePAs(paList) {
  let ab = 0, h = 0, d2 = 0, d3 = 0, hr = 0, bb = 0, hbp = 0, so = 0, rbi = 0, r = 0, sf = 0;
  paList.forEach((pa) => {
    const rt = RESULT_MAP[pa.result];
    if (!rt) return;
    if (rt.isAB) ab++;
    if (rt.isHit) h++;
    if (rt.key === "2B") d2++;
    if (rt.key === "3B") d3++;
    if (rt.key === "HR") hr++;
    if (rt.key === "BB") bb++;
    if (rt.key === "HBP") hbp++;
    if (rt.key === "SOS" || rt.key === "SOL") so++;
    if (rt.key === "SF") sf++;
    rbi += pa.rbi || 0;
    if (pa.scored) r++;
  });
  const avg = ab ? h / ab : NaN;
  const obpDenom = ab + bb + hbp + sf;
  const obp = obpDenom ? (h + bb + hbp) / obpDenom : NaN;
  return { pa: paList.length, ab, h, d2, d3, hr, bb, hbp, so, rbi, r, avg, obp };
}

function playerPAsInGame(game, playerId) {
  const list = [];
  Object.entries(game.pa || {}).forEach(([key, arr]) => {
    if (key.startsWith(playerId + "__")) arr.forEach((pa) => list.push(pa));
  });
  return list;
}

function teamRunsByInning(game) {
  const arr = Array.from({ length: game.innings }, () => 0);
  Object.entries(game.pa || {}).forEach(([key, paArr]) => {
    const inning = parseInt(key.split("__")[1], 10);
    if (inning >= 1 && inning <= game.innings) {
      paArr.forEach((pa) => { if (pa.scored) arr[inning - 1]++; });
    }
  });
  return arr;
}
function teamHitsByInning(game) {
  const arr = Array.from({ length: game.innings }, () => 0);
  Object.entries(game.pa || {}).forEach(([key, paArr]) => {
    const inning = parseInt(key.split("__")[1], 10);
    if (inning >= 1 && inning <= game.innings) {
      paArr.forEach((pa) => { const rt = RESULT_MAP[pa.result]; if (rt && rt.isHit) arr[inning - 1]++; });
    }
  });
  return arr;
}

function gameFinalScores(game) {
  const mine = teamRunsByInning(game).reduce((a, b) => a + b, 0);
  const opp = (game.oppRuns || []).reduce((a, b) => a + (b || 0), 0);
  return { mine, opp };
}

/* ============================== STORAGE ============================== */
const IDX_KEY = "sb_games_index";
const gameKey = (id) => "sb_game_" + id;

async function storageGetJSON(key, fallback) {
  try {
    const r = await window.storage.get(key, false);
    return r ? JSON.parse(r.value) : fallback;
  } catch (e) {
    return fallback;
  }
}
async function storageSetJSON(key, value) {
  try { await window.storage.set(key, JSON.stringify(value), false); } catch (e) { console.error(e); }
}
async function storageGetText(key, fallback) {
  try {
    const r = await window.storage.get(key, false);
    return r ? r.value : fallback;
  } catch (e) {
    return fallback;
  }
}
async function storageSetText(key, value) {
  try { await window.storage.set(key, value, false); } catch (e) { console.error(e); }
}
async function storageDelete(key) {
  try { await window.storage.delete(key, false); } catch (e) {}
}

function summarizeGame(game) {
  const { mine, opp } = gameFinalScores(game);
  return { id: game.id, date: game.date, opponent: game.opponent, myTeam: game.myTeam, mine, opp, updatedAt: Date.now() };
}

/* ============================== SMALL UI PRIMITIVES ============================== */
function Btn({ children, onClick, variant = "default", className = "", disabled, type = "button" }) {
  const base = "sb-tap sb-font-jp inline-flex items-center justify-center gap-1 rounded-lg font-medium transition-colors disabled:opacity-40";
  const styles = {
    default: { backgroundColor: COLORS.ink, color: COLORS.paper },
    grass: { backgroundColor: COLORS.grass, color: "#fff" },
    clay: { backgroundColor: COLORS.clay, color: "#fff" },
    ghost: { backgroundColor: "transparent", color: COLORS.ink, border: `1px solid ${COLORS.ledger}` },
    paper: { backgroundColor: COLORS.paperDark, color: COLORS.ink },
  };
  return (
    <button type={type} disabled={disabled} onClick={onClick} className={`${base} px-3 py-2 text-sm ${className}`} style={styles[variant]}>
      {children}
    </button>
  );
}

function Stepper({ value, onChange, min = 0, max = 9, label }) {
  return (
    <div className="flex items-center gap-2">
      {label && <span className="text-xs sb-font-jp" style={{ color: COLORS.inkSoft }}>{label}</span>}
      <button className="sb-tap w-7 h-7 rounded-full flex items-center justify-center text-sm font-bold" style={{ backgroundColor: COLORS.paperDark, color: COLORS.ink }}
        onClick={() => onChange(Math.max(min, value - 1))}>−</button>
      <span className="sb-font-display text-xl w-6 text-center" style={{ color: COLORS.ink }}>{value}</span>
      <button className="sb-tap w-7 h-7 rounded-full flex items-center justify-center text-sm font-bold" style={{ backgroundColor: COLORS.paperDark, color: COLORS.ink }}
        onClick={() => onChange(Math.min(max, value + 1))}>＋</button>
    </div>
  );
}

/* ============================== DIAMOND GRAPHICS ============================== */
function MiniDiamond({ level = 0, out = false, size = 26 }) {
  const pts = { home: [50, 92], first: [82, 58], second: [50, 24], third: [18, 58] };
  const seg = (a, b, active) => (
    <line x1={pts[a][0]} y1={pts[a][1]} x2={pts[b][0]} y2={pts[b][1]}
      stroke={active ? COLORS.grass : COLORS.ledger} strokeWidth={active ? 6 : 4} strokeLinecap="round" />
  );
  return (
    <svg width={size} height={size} viewBox="0 0 100 100">
      {seg("home", "first", level >= 1)}
      {seg("first", "second", level >= 2)}
      {seg("second", "third", level >= 3)}
      {seg("third", "home", level >= 4)}
      <circle cx={pts.home[0]} cy={pts.home[1]} r="7" fill={level >= 4 ? COLORS.gold : COLORS.paper} stroke={COLORS.ink} strokeWidth="2" />
      {out && (
        <g stroke={COLORS.clay} strokeWidth="9" strokeLinecap="round">
          <line x1="35" y1="40" x2="65" y2="70" />
          <line x1="65" y1="40" x2="35" y2="70" />
        </g>
      )}
    </svg>
  );
}

function PositionPicker({ selected, maxPos, onToggle }) {
  if (maxPos === 0) return null;
  return (
    <div className="flex flex-col items-center gap-2">
      <svg width="180" height="180" viewBox="0 0 100 100" className="sb-tap">
        <polygon points="50,92 82,58 50,24 18,58" fill={COLORS.grassPale} stroke={COLORS.grass} strokeWidth="1.5" />
        <path d="M 8,30 A 70 70 0 0 1 92,30" fill="none" stroke={COLORS.grass} strokeWidth="1.5" opacity="0.5" />
        {POSITIONS.map((p) => {
          const idx = selected.indexOf(p.num);
          const active = idx !== -1;
          return (
            <g key={p.num} transform={`translate(${p.x},${p.y})`} onClick={() => onToggle(p.num)} style={{ cursor: "pointer" }}>
              <circle r="8.5" fill={active ? COLORS.clay : "#fff"} stroke={COLORS.ink} strokeWidth="1.5" />
              <text textAnchor="middle" dy="3.2" fontSize="8" fontWeight="700" fill={active ? "#fff" : COLORS.ink}>{p.num}</text>
              {active && selected.length > 1 && (
                <text textAnchor="middle" dy="-11" fontSize="7" fontWeight="700" fill={COLORS.clay}>{idx + 1}</text>
              )}
            </g>
          );
        })}
      </svg>
      <div className="text-xs sb-font-jp" style={{ color: COLORS.inkSoft }}>
        {selected.length ? `選択順: ${selected.join(" → ")}` : "守備位置をタップ(任意)"}
      </div>
    </div>
  );
}

/* ============================== AT-BAT MODAL ============================== */
function AtBatModal({ open, onClose, playerName, inning, entries, onSave }) {
  const [local, setLocal] = useState([]);
  const [active, setActive] = useState(0);

  useEffect(() => {
    if (open) {
      setLocal(entries && entries.length ? clone(entries) : [blankEntry()]);
      setActive(0);
    }
  }, [open, entries]);

  if (!open) return null;
  const cur = local[active] || blankEntry();

  const patch = (changes) => {
    setLocal((prev) => prev.map((e, i) => (i === active ? { ...e, ...changes } : e)));
  };
  const selectResult = (key) => {
    const rt = RESULT_MAP[key];
    patch({ result: key, positions: [], scored: key === "HR" ? true : cur.scored });
  };
  const togglePos = (num) => {
    const rt = RESULT_MAP[cur.result];
    if (!rt) return;
    const max = rt.maxPos;
    setLocal((prev) => prev.map((e, i) => {
      if (i !== active) return e;
      const sel = e.positions || [];
      if (sel.includes(num)) return { ...e, positions: sel.filter((p) => p !== num) };
      if (max === 1) return { ...e, positions: [num] };
      if (sel.length >= max) return e;
      return { ...e, positions: [...sel, num] };
    }));
  };
  const addEntry = () => { setLocal((p) => [...p, blankEntry()]); setActive(local.length); };
  const removeEntry = (i) => {
    setLocal((p) => p.filter((_, idx) => idx !== i));
    setActive((a) => Math.max(0, a >= i ? a - 1 : a));
  };
  const handleSave = () => {
    const cleaned = local.filter((e) => e.result);
    onSave(cleaned);
    onClose();
  };

  const rt = RESULT_MAP[cur.result];

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center" style={{ backgroundColor: "rgba(22,32,44,0.55)" }}>
      <div className="sb-font-jp w-full sm:max-w-md sm:rounded-2xl rounded-t-2xl max-h-[92vh] overflow-y-auto sb-scrollbar"
        style={{ backgroundColor: COLORS.paper }}>
        <div className="sticky top-0 flex items-center justify-between px-4 py-3 border-b" style={{ backgroundColor: COLORS.paper, borderColor: COLORS.ledger }}>
          <div>
            <div className="text-xs" style={{ color: COLORS.inkSoft }}>{inning}回 打席記録</div>
            <div className="font-bold" style={{ color: COLORS.ink }}>{playerName}</div>
          </div>
          <button onClick={onClose} className="sb-tap p-1 rounded-full" style={{ color: COLORS.inkSoft }}><X size={20} /></button>
        </div>

        <div className="flex items-center gap-2 px-4 py-2 overflow-x-auto sb-scrollbar">
          {local.map((e, i) => (
            <button key={e.id} onClick={() => setActive(i)} className="sb-tap shrink-0 flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-bold"
              style={{ backgroundColor: i === active ? COLORS.grass : COLORS.paperDark, color: i === active ? "#fff" : COLORS.ink }}>
              {i + 1}打席目 {e.result ? `(${paCode(e)})` : ""}
            </button>
          ))}
          <button onClick={addEntry} className="sb-tap shrink-0 flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-bold" style={{ backgroundColor: COLORS.paperDark, color: COLORS.grass }}>
            <Plus size={14} /> 追加
          </button>
        </div>

        <div className="px-4 pb-4 flex flex-col gap-4">
          {RESULT_GROUPS.map((g) => (
            <div key={g.id}>
              <div className="text-xs font-bold mb-1.5" style={{ color: g.color }}>{g.label}</div>
              <div className="flex flex-wrap gap-1.5">
                {RESULT_TYPES.filter((r) => r.group === g.id).map((r) => (
                  <button key={r.key} onClick={() => selectResult(r.key)}
                    className="sb-tap px-2.5 py-1.5 rounded-md text-sm font-medium border"
                    style={{
                      backgroundColor: cur.result === r.key ? g.color : "#fff",
                      color: cur.result === r.key ? "#fff" : COLORS.ink,
                      borderColor: g.color,
                    }}>
                    {r.label}
                  </button>
                ))}
              </div>
            </div>
          ))}

          {rt && rt.freeText && (
            <input value={cur.note} onChange={(e) => patch({ note: e.target.value })} placeholder="例: 振り逃げ、走塁妨害など"
              className="w-full px-3 py-2 rounded-md border text-sm" style={{ borderColor: COLORS.ledger }} />
          )}

          {rt && rt.maxPos > 0 && (
            <div className="flex justify-center py-1">
              <PositionPicker selected={cur.positions || []} maxPos={rt.maxPos} onToggle={togglePos} />
            </div>
          )}

          {rt && (
            <div className="flex items-center justify-between rounded-lg px-3 py-2" style={{ backgroundColor: COLORS.paperDark }}>
              <Stepper label="打点" value={cur.rbi || 0} onChange={(v) => patch({ rbi: v })} max={4} />
              {rt.key !== "HR" ? (
                <label className="flex items-center gap-2 text-sm font-medium" style={{ color: COLORS.ink }}>
                  <input type="checkbox" checked={!!cur.scored} onChange={(e) => patch({ scored: e.target.checked })} className="w-4 h-4" />
                  生還した
                </label>
              ) : (
                <span className="text-sm font-bold" style={{ color: COLORS.gold }}>生還 確定</span>
              )}
            </div>
          )}

          <div className="flex items-center gap-2 pt-1">
            {local.length > 0 && (
              <Btn variant="ghost" onClick={() => removeEntry(active)} className="text-xs"><Trash2 size={14} />この打席を削除</Btn>
            )}
            <div className="flex-1" />
            <Btn variant="ghost" onClick={onClose}>キャンセル</Btn>
            <Btn variant="grass" onClick={handleSave}><Check size={16} />保存</Btn>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ============================== SCORE SCREEN ============================== */
function Cell({ entries, onTap }) {
  const has = entries && entries.length > 0;
  const first = has ? entries[0] : null;
  const disp = first ? paDisplayLevel(first) : null;
  return (
    <button onClick={onTap} className="sb-tap relative flex flex-col items-center justify-center gap-0.5 w-14 h-16 shrink-0 border rounded-md"
      style={{ borderColor: COLORS.ledger, backgroundColor: has ? "#fff" : COLORS.paperDark }}>
      {has ? (
        <>
          <MiniDiamond level={disp.level} out={disp.out} size={24} />
          <span className="text-[10px] font-bold leading-none sb-font-jp" style={{ color: COLORS.ink }}>{paCode(first)}</span>
          {entries.length > 1 && (
            <span className="absolute top-0.5 right-0.5 text-[9px] font-bold rounded-full w-3.5 h-3.5 flex items-center justify-center"
              style={{ backgroundColor: COLORS.clay, color: "#fff" }}>+{entries.length - 1}</span>
          )}
        </>
      ) : (
        <span className="text-xs" style={{ color: COLORS.ledger }}>―</span>
      )}
    </button>
  );
}

function ScoreScreen({ game, onUpdateGame, onBack, onAddInning }) {
  const [modal, setModal] = useState(null); // {playerId, playerName, inning}

  const commit = (updated, immediate) => {
    onUpdateGame(updated, immediate);
  };

  const setCell = (playerId, inning, newEntries) => {
    const updated = clone(game);
    const key = `${playerId}__${inning}`;
    if (newEntries.length) updated.pa[key] = newEntries;
    else delete updated.pa[key];
    commit(updated, true);
  };

  const setOppRun = (idx, val) => {
    const updated = clone(game);
    const n = val === "" ? 0 : Math.max(0, parseInt(val, 10) || 0);
    updated.oppRuns[idx] = n;
    commit(updated, false);
  };

  const runsByInning = useMemo(() => teamRunsByInning(game), [game]);
  const hitsByInning = useMemo(() => teamHitsByInning(game), [game]);
  const { mine, opp } = useMemo(() => gameFinalScores(game), [game]);
  const totalHits = hitsByInning.reduce((a, b) => a + b, 0);

  return (
    <div className="min-h-full sb-font-jp" style={{ backgroundColor: COLORS.paper }}>
      <div className="sticky top-0 z-20" style={{ backgroundColor: COLORS.navy }}>
        <div className="flex items-center gap-2 px-3 pt-3">
          <button onClick={onBack} className="sb-tap p-1.5 rounded-full" style={{ color: COLORS.paper }}><ArrowLeft size={20} /></button>
          <div className="flex-1 text-center">
            <div className="text-xs" style={{ color: COLORS.goldPale }}>{game.date}</div>
          </div>
          <div className="w-8" />
        </div>
        <div className="flex items-center justify-center gap-4 px-3 pb-3 pt-1">
          <div className="text-right flex-1">
            <div className="text-sm font-bold truncate" style={{ color: COLORS.paper }}>{game.myTeam || "自チーム"}</div>
          </div>
          <div className="sb-font-display flex items-center gap-2 text-4xl font-bold" style={{ color: COLORS.goldPale }}>
            <span>{mine}</span><span style={{ color: COLORS.ledger }}>-</span><span>{opp}</span>
          </div>
          <div className="text-left flex-1">
            <div className="text-sm font-bold truncate" style={{ color: COLORS.paper }}>{game.opponent || "相手チーム"}</div>
          </div>
        </div>
      </div>

      <div className="overflow-x-auto sb-scrollbar">
        <div className="inline-block min-w-full">
          {/* header row */}
          <div className="flex sticky top-0 z-10" style={{ backgroundColor: COLORS.paperDark }}>
            <div className="sticky left-0 z-10 w-28 shrink-0 flex items-center px-2 py-2 text-xs font-bold border-r" style={{ backgroundColor: COLORS.paperDark, color: COLORS.ink, borderColor: COLORS.ledger }}>打順 / 選手</div>
            {Array.from({ length: game.innings }, (_, i) => i + 1).map((inn) => (
              <div key={inn} className="w-14 shrink-0 flex items-center justify-center py-2 text-sm font-bold border-r" style={{ color: COLORS.ink, borderColor: COLORS.ledger }}>{inn}</div>
            ))}
            <div className="w-20 shrink-0 flex items-center justify-center py-2 text-xs font-bold" style={{ color: COLORS.ink }}>合計</div>
          </div>

          {/* player rows */}
          {game.lineup.map((p, idx) => {
            const pas = playerPAsInGame(game, p.id);
            const stats = aggregatePAs(pas);
            return (
              <div key={p.id} className="flex border-b" style={{ borderColor: COLORS.ledger }}>
                <div className="sticky left-0 z-10 w-28 shrink-0 flex items-center gap-2 px-2 py-1" style={{ backgroundColor: COLORS.paper, borderRight: `1px solid ${COLORS.ledger}` }}>
                  <span className="sb-font-display text-base font-bold w-5 text-center shrink-0" style={{ color: COLORS.grass }}>{idx + 1}</span>
                  <span className="text-sm font-medium truncate" style={{ color: COLORS.ink }}>{p.name || "(未入力)"}</span>
                </div>
                {Array.from({ length: game.innings }, (_, i) => i + 1).map((inn) => {
                  const key = `${p.id}__${inn}`;
                  const entries = game.pa[key] || [];
                  return (
                    <div key={inn} className="flex items-center justify-center p-0.5 border-r" style={{ borderColor: COLORS.ledger }}>
                      <Cell entries={entries} onTap={() => setModal({ playerId: p.id, playerName: p.name || `${idx + 1}番`, inning: inn })} />
                    </div>
                  );
                })}
                <div className="w-20 shrink-0 flex flex-col items-center justify-center text-xs" style={{ color: COLORS.ink }}>
                  <span className="font-bold">{stats.h}-{stats.ab}</span>
                  <span style={{ color: COLORS.inkSoft }}>打点{stats.rbi} 得点{stats.r}</span>
                </div>
              </div>
            );
          })}

          {/* team runs row */}
          <div className="flex border-b-2" style={{ borderColor: COLORS.grass }}>
            <div className="sticky left-0 z-10 w-28 shrink-0 px-2 py-2 text-xs font-bold" style={{ backgroundColor: COLORS.grassPale, color: COLORS.grass, borderRight: `1px solid ${COLORS.ledger}` }}>得点</div>
            {runsByInning.map((r, i) => (
              <div key={i} className="w-14 shrink-0 flex items-center justify-center py-2 font-bold sb-font-display text-lg border-r" style={{ backgroundColor: COLORS.grassPale, color: COLORS.grass, borderColor: COLORS.ledger }}>{r}</div>
            ))}
            <div className="w-20 shrink-0 flex items-center justify-center font-bold sb-font-display text-lg" style={{ backgroundColor: COLORS.grassPale, color: COLORS.grass }}>{mine}</div>
          </div>
          <div className="flex border-b" style={{ borderColor: COLORS.ledger }}>
            <div className="sticky left-0 z-10 w-28 shrink-0 px-2 py-1.5 text-xs" style={{ backgroundColor: COLORS.paper, color: COLORS.inkSoft, borderRight: `1px solid ${COLORS.ledger}` }}>安打数</div>
            {hitsByInning.map((h, i) => (
              <div key={i} className="w-14 shrink-0 flex items-center justify-center py-1.5 text-sm border-r" style={{ color: COLORS.inkSoft, borderColor: COLORS.ledger }}>{h}</div>
            ))}
            <div className="w-20 shrink-0 flex items-center justify-center text-sm" style={{ color: COLORS.inkSoft }}>{totalHits}</div>
          </div>

          {/* opponent row */}
          <div className="flex">
            <div className="sticky left-0 z-10 w-28 shrink-0 px-2 py-2 text-xs font-bold truncate" style={{ backgroundColor: COLORS.clayPale, color: COLORS.clay, borderRight: `1px solid ${COLORS.ledger}` }}>{game.opponent || "相手"} 得点</div>
            {game.oppRuns.map((v, i) => (
              <div key={i} className="w-14 shrink-0 flex items-center justify-center py-1 border-r" style={{ backgroundColor: COLORS.clayPale, borderColor: COLORS.ledger }}>
                <input value={v || ""} onChange={(e) => setOppRun(i, e.target.value)} inputMode="numeric" placeholder="0"
                  className="w-9 text-center font-bold sb-font-display text-lg rounded bg-transparent" style={{ color: COLORS.clay }} />
              </div>
            ))}
            <div className="w-20 shrink-0 flex items-center justify-center font-bold sb-font-display text-lg" style={{ backgroundColor: COLORS.clayPale, color: COLORS.clay }}>{opp}</div>
          </div>
        </div>
      </div>

      <div className="flex justify-center py-4">
        <Btn variant="ghost" onClick={onAddInning}><Plus size={16} />延長イニングを追加</Btn>
      </div>

      {modal && (
        <AtBatModal
          open={!!modal}
          onClose={() => setModal(null)}
          playerName={modal.playerName}
          inning={modal.inning}
          entries={game.pa[`${modal.playerId}__${modal.inning}`] || []}
          onSave={(entries) => setCell(modal.playerId, modal.inning, entries)}
        />
      )}
    </div>
  );
}

/* ============================== SETUP SCREEN ============================== */
function SetupScreen({ defaultTeam, onCancel, onStart }) {
  const todayStr = new Date().toISOString().slice(0, 10);
  const [date, setDate] = useState(todayStr);
  const [myTeam, setMyTeam] = useState(defaultTeam || "");
  const [opponent, setOpponent] = useState("");
  const [innings, setInnings] = useState(6);
  const [lineup, setLineup] = useState(Array.from({ length: 9 }, () => ({ id: uid(), name: "" })));

  const updateName = (i, name) => setLineup((prev) => prev.map((p, idx) => (idx === i ? { ...p, name } : p)));
  const addRow = () => setLineup((prev) => [...prev, { id: uid(), name: "" }]);
  const removeRow = (i) => setLineup((prev) => prev.filter((_, idx) => idx !== i));
  const move = (i, dir) => setLineup((prev) => {
    const next = [...prev];
    const j = i + dir;
    if (j < 0 || j >= next.length) return prev;
    [next[i], next[j]] = [next[j], next[i]];
    return next;
  });

  const canStart = lineup.some((p) => p.name.trim());

  const handleStart = () => {
    const cleanedLineup = lineup.filter((p) => p.name.trim()).map((p) => ({ id: p.id, name: p.name.trim() }));
    const game = {
      id: uid(),
      date, myTeam: myTeam.trim(), opponent: opponent.trim(),
      innings, lineup: cleanedLineup,
      pa: {}, oppRuns: Array.from({ length: innings }, () => 0),
    };
    onStart(game);
  };

  return (
    <div className="min-h-full sb-font-jp pb-8" style={{ backgroundColor: COLORS.paper }}>
      <div className="flex items-center gap-2 px-4 py-3" style={{ backgroundColor: COLORS.navy }}>
        <button onClick={onCancel} className="sb-tap p-1" style={{ color: COLORS.paper }}><ArrowLeft size={20} /></button>
        <span className="font-bold" style={{ color: COLORS.paper }}>新しい試合</span>
      </div>

      <div className="px-4 py-4 flex flex-col gap-4">
        <div className="grid grid-cols-2 gap-3">
          <label className="flex flex-col gap-1 text-xs font-bold" style={{ color: COLORS.inkSoft }}>
            試合日
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="px-2 py-2 rounded-md border text-sm" style={{ borderColor: COLORS.ledger }} />
          </label>
          <label className="flex flex-col gap-1 text-xs font-bold" style={{ color: COLORS.inkSoft }}>
            イニング数
            <div className="flex gap-1.5 flex-wrap pt-1">
              {INNING_PRESETS.map((n) => (
                <button key={n} onClick={() => setInnings(n)} className="sb-tap w-9 h-9 rounded-full text-sm font-bold"
                  style={{ backgroundColor: innings === n ? COLORS.grass : COLORS.paperDark, color: innings === n ? "#fff" : COLORS.ink }}>{n}</button>
              ))}
            </div>
          </label>
        </div>

        <label className="flex flex-col gap-1 text-xs font-bold" style={{ color: COLORS.inkSoft }}>
          自チーム名
          <input value={myTeam} onChange={(e) => setMyTeam(e.target.value)} placeholder="例: さくらリトル"
            className="px-3 py-2 rounded-md border text-sm" style={{ borderColor: COLORS.ledger }} />
        </label>
        <label className="flex flex-col gap-1 text-xs font-bold" style={{ color: COLORS.inkSoft }}>
          相手チーム名
          <input value={opponent} onChange={(e) => setOpponent(e.target.value)} placeholder="例: ひまわり野球クラブ"
            className="px-3 py-2 rounded-md border text-sm" style={{ borderColor: COLORS.ledger }} />
        </label>

        <div>
          <div className="text-xs font-bold mb-2" style={{ color: COLORS.inkSoft }}>打順・選手名</div>
          <div className="flex flex-col gap-1.5">
            {lineup.map((p, i) => (
              <div key={p.id} className="flex items-center gap-1.5">
                <span className="sb-font-display text-base font-bold w-5 text-center" style={{ color: COLORS.grass }}>{i + 1}</span>
                <input value={p.name} onChange={(e) => updateName(i, e.target.value)} placeholder={`${i + 1}番の名前`}
                  className="flex-1 px-3 py-2 rounded-md border text-sm" style={{ borderColor: COLORS.ledger }} />
                <button onClick={() => move(i, -1)} disabled={i === 0} className="sb-tap p-1.5 rounded disabled:opacity-30" style={{ color: COLORS.inkSoft }}><ChevronUp size={16} /></button>
                <button onClick={() => move(i, 1)} disabled={i === lineup.length - 1} className="sb-tap p-1.5 rounded disabled:opacity-30" style={{ color: COLORS.inkSoft }}><ChevronDown size={16} /></button>
                <button onClick={() => removeRow(i)} className="sb-tap p-1.5 rounded" style={{ color: COLORS.clay }}><Trash2 size={16} /></button>
              </div>
            ))}
          </div>
          <button onClick={addRow} className="sb-tap mt-2 flex items-center gap-1 text-sm font-bold" style={{ color: COLORS.grass }}><Plus size={16} />選手を追加</button>
        </div>

        <Btn variant="grass" onClick={handleStart} disabled={!canStart} className="mt-2 py-3 text-base">この打順で試合開始</Btn>
      </div>
    </div>
  );
}

/* ============================== HOME SCREEN ============================== */
function HomeScreen({ games, loading, onNewGame, onOpenGame, onOpenStats, onDeleteGame }) {
  return (
    <div className="min-h-full sb-font-jp pb-8" style={{ backgroundColor: COLORS.paper }}>
      <div className="px-5 pt-7 pb-5" style={{ backgroundColor: COLORS.navy }}>
        <div className="sb-font-display text-3xl font-bold tracking-wide" style={{ color: COLORS.goldPale }}>少年野球スコアブック</div>
        <div className="text-xs mt-1" style={{ color: COLORS.ledger }}>打順とその場の入力だけで、標準的なスコア記録ができます</div>
      </div>

      <div className="px-4 pt-4 flex gap-2">
        <Btn variant="grass" onClick={onNewGame} className="flex-1 py-3 text-base"><Plus size={18} />新しい試合を記録</Btn>
        <Btn variant="ghost" onClick={onOpenStats} className="py-3"><BarChart3 size={18} />成績</Btn>
      </div>

      <div className="px-4 pt-5">
        <div className="text-xs font-bold mb-2" style={{ color: COLORS.inkSoft }}>試合の記録</div>
        {loading ? (
          <div className="flex items-center justify-center py-10" style={{ color: COLORS.inkSoft }}><Loader2 className="animate-spin" size={20} /></div>
        ) : games.length === 0 ? (
          <div className="text-sm rounded-lg border border-dashed p-5 text-center" style={{ color: COLORS.inkSoft, borderColor: COLORS.ledger }}>
            まだ試合がありません。「新しい試合を記録」から始めましょう。
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {games.slice().sort((a, b) => (a.date < b.date ? 1 : -1)).map((g) => (
              <div key={g.id} className="flex items-center gap-2 rounded-lg border px-3 py-3" style={{ borderColor: COLORS.ledger, backgroundColor: "#fff" }}>
                <button onClick={() => onOpenGame(g.id)} className="sb-tap flex-1 text-left flex items-center justify-between gap-3">
                  <div>
                    <div className="text-xs" style={{ color: COLORS.inkSoft }}>{g.date}</div>
                    <div className="text-sm font-bold" style={{ color: COLORS.ink }}>{g.myTeam || "自チーム"} <span style={{ color: COLORS.inkSoft }}>vs</span> {g.opponent || "相手"}</div>
                  </div>
                  <div className="sb-font-display text-xl font-bold flex items-center gap-1" style={{ color: COLORS.grass }}>
                    {g.mine}<span style={{ color: COLORS.ledger }}>-</span>{g.opp}
                  </div>
                  <ChevronRight size={18} style={{ color: COLORS.ledger }} />
                </button>
                <button onClick={() => onDeleteGame(g.id)} className="sb-tap p-1.5" style={{ color: COLORS.clay }}><Trash2 size={16} /></button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/* ============================== STATS SCREEN ============================== */
function StatsScreen({ onBack }) {
  const [loading, setLoading] = useState(true);
  const [rows, setRows] = useState([]);
  const [sortKey, setSortKey] = useState("avg");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const idx = await storageGetJSON(IDX_KEY, []);
      const byName = {};
      for (const g of idx) {
        const game = await storageGetJSON(gameKey(g.id), null);
        if (!game) continue;
        const gamesByPlayer = new Set();
        (game.lineup || []).forEach((p) => {
          const name = (p.name || "").trim();
          if (!name) return;
          const pas = playerPAsInGame(game, p.id);
          if (!byName[name]) byName[name] = { name, games: new Set(), pas: [] };
          byName[name].pas.push(...pas);
          if (pas.length) byName[name].games.add(game.id);
        });
      }
      if (!cancelled) {
        setRows(Object.values(byName).map((r) => ({ name: r.name, gameCount: r.games.size, ...aggregatePAs(r.pas) })));
        setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const sorted = useMemo(() => {
    const copy = [...rows];
    copy.sort((a, b) => {
      const av = isNaN(a[sortKey]) ? -1 : a[sortKey];
      const bv = isNaN(b[sortKey]) ? -1 : b[sortKey];
      return bv - av;
    });
    return copy;
  }, [rows, sortKey]);

  const Th = ({ k, children }) => (
    <th onClick={() => setSortKey(k)} className="px-2 py-2 text-xs font-bold cursor-pointer whitespace-nowrap" style={{ color: sortKey === k ? COLORS.grass : COLORS.inkSoft }}>{children}</th>
  );

  return (
    <div className="min-h-full sb-font-jp pb-8" style={{ backgroundColor: COLORS.paper }}>
      <div className="flex items-center gap-2 px-4 py-3" style={{ backgroundColor: COLORS.navy }}>
        <button onClick={onBack} className="sb-tap p-1" style={{ color: COLORS.paper }}><ArrowLeft size={20} /></button>
        <span className="font-bold" style={{ color: COLORS.paper }}>成績(全試合の合計)</span>
      </div>
      {loading ? (
        <div className="flex items-center justify-center py-14" style={{ color: COLORS.inkSoft }}><Loader2 className="animate-spin" size={20} /></div>
      ) : sorted.length === 0 ? (
        <div className="m-4 text-sm rounded-lg border border-dashed p-5 text-center" style={{ color: COLORS.inkSoft, borderColor: COLORS.ledger }}>
          まだ打席データがありません。
        </div>
      ) : (
        <div className="overflow-x-auto sb-scrollbar px-2 pt-3">
          <table className="min-w-full text-center" style={{ color: COLORS.ink }}>
            <thead>
              <tr className="border-b" style={{ borderColor: COLORS.ledger }}>
                <th className="px-2 py-2 text-xs font-bold text-left" style={{ color: COLORS.inkSoft }}>選手</th>
                <Th k="gameCount">試合</Th>
                <Th k="ab">打数</Th>
                <Th k="h">安打</Th>
                <Th k="hr">本塁打</Th>
                <Th k="rbi">打点</Th>
                <Th k="r">得点</Th>
                <Th k="bb">四球</Th>
                <Th k="so">三振</Th>
                <Th k="avg">打率</Th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((r) => (
                <tr key={r.name} className="border-b text-sm" style={{ borderColor: COLORS.ledger }}>
                  <td className="px-2 py-2 text-left font-bold whitespace-nowrap">{r.name}</td>
                  <td className="px-2 py-2">{r.gameCount}</td>
                  <td className="px-2 py-2">{r.ab}</td>
                  <td className="px-2 py-2">{r.h}</td>
                  <td className="px-2 py-2">{r.hr}</td>
                  <td className="px-2 py-2">{r.rbi}</td>
                  <td className="px-2 py-2">{r.r}</td>
                  <td className="px-2 py-2">{r.bb}</td>
                  <td className="px-2 py-2">{r.so}</td>
                  <td className="px-2 py-2 font-bold sb-font-display text-base" style={{ color: COLORS.grass }}>{fmt3(r.avg)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

/* ============================== ROOT APP ============================== */
export default function App() {
  const [view, setView] = useState("home"); // home | setup | score | stats
  const [games, setGames] = useState([]);
  const [loadingGames, setLoadingGames] = useState(true);
  const [currentGame, setCurrentGame] = useState(null);
  const [lastTeam, setLastTeam] = useState("");
  const saveTimer = useRef(null);

  useEffect(() => {
    (async () => {
      const idx = await storageGetJSON(IDX_KEY, []);
      setGames(idx);
      const t = await storageGetText("sb_last_team", "");
      setLastTeam(t);
      setLoadingGames(false);
    })();
  }, []);

  const persistGame = (game, immediate) => {
    setCurrentGame(game);
    const summary = summarizeGame(game);
    let nextIndex;
    setGames((prev) => {
      nextIndex = [...prev.filter((g) => g.id !== game.id), summary];
      return nextIndex;
    });
    storageSetJSON(IDX_KEY, nextIndex);
    if (saveTimer.current) clearTimeout(saveTimer.current);
    if (immediate) {
      storageSetJSON(gameKey(game.id), game);
    } else {
      saveTimer.current = setTimeout(() => storageSetJSON(gameKey(game.id), game), 500);
    }
  };

  const handleStartGame = (game) => {
    storageSetJSON(gameKey(game.id), game);
    storageSetJSON(IDX_KEY, [...games, summarizeGame(game)]);
    storageSetText("sb_last_team", game.myTeam || "");
    setGames((prev) => [...prev, summarizeGame(game)]);
    setLastTeam(game.myTeam || "");
    setCurrentGame(game);
    setView("score");
  };

  const handleOpenGame = async (id) => {
    const game = await storageGetJSON(gameKey(id), null);
    if (game) { setCurrentGame(game); setView("score"); }
  };

  const handleDeleteGame = async (id) => {
    await storageDelete(gameKey(id));
    const next = games.filter((g) => g.id !== id);
    setGames(next);
    await storageSetJSON(IDX_KEY, next);
  };

  const handleAddInning = () => {
    if (!currentGame) return;
    const updated = clone(currentGame);
    updated.innings += 1;
    updated.oppRuns.push(0);
    persistGame(updated, true);
  };

  return (
    <div className="w-full min-h-screen sb-font-jp" style={{ backgroundColor: COLORS.paper }}>
      <FontStyle />
      {view === "home" && (
        <HomeScreen games={games} loading={loadingGames} onNewGame={() => setView("setup")}
          onOpenGame={handleOpenGame} onOpenStats={() => setView("stats")} onDeleteGame={handleDeleteGame} />
      )}
      {view === "setup" && (
        <SetupScreen defaultTeam={lastTeam} onCancel={() => setView("home")} onStart={handleStartGame} />
      )}
      {view === "score" && currentGame && (
        <ScoreScreen game={currentGame} onUpdateGame={persistGame} onBack={() => setView("home")} onAddInning={handleAddInning} />
      )}
      {view === "stats" && <StatsScreen onBack={() => setView("home")} />}
    </div>
  );
}
