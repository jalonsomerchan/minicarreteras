import { Hand, LocateFixed } from "lucide-react";
import { tone, ambience } from "./sound";
import { guidance } from "./tutorial";
import { clip } from "./capture";
import { controller } from "./controller";
import { bundles, limits } from "./rules";
import { x, y } from "./game";
import { useEffectEvent, useEffect, useRef, useState } from "react";
import { create } from "zustand";
import Dexie from "dexie";
import { motion } from "motion/react";
import {
  Play,
  ChevronLeft,
  ChevronRight,
  Settings2,
  Trophy,
  FolderOpen,
  Volume2,
  VolumeX,
  Map,
  ChevronDown,
  Route,
  Pause,
  FastForward,
  Menu,
  X,
  Waypoints,
  TrafficCone,
  Mountain,
  RotateCw,
  Eraser,
  Construction,
  Trash2,
  Camera,
  House,
  Building2,
  Check,
  HelpCircle,
  Flag,
  Clock,
  Infinity as Unlimited,
  Palette,
  Medal,
  Calendar,
  Target,
  ArrowUpRight,
} from "lucide-react";
import { atlas, terrain } from "./maps";
import {
  start,
  step,
  day,
  rush,
  line,
  build,
  modes,
  tools,
  capacity,
  inside,
  type Game,
} from "./game";
import { painter, colors } from "./render";
import "./App.css";
const db = new Dexie("Minicarreteras");
db.version(1).stores({ games: "id" });
type Save = { id: number; date: number; g: Game };
const saves = db.table<Save>("games");
const useUI = create(() => ({
  important: localStorage.important === "true",
  volume: Number(localStorage.volume ?? 0.7),
  auto: localStorage.auto !== "false",
  theme: Number(localStorage.theme || 0),
  sound: localStorage.sound !== "false",
  motion: localStorage.motion !== "false",
}));
const icons = [
  Route,
  Construction,
  Mountain,
  TrafficCone,
  RotateCw,
  Waypoints,
  Eraser,
  House,
  Building2,
];
const modeIcons = [Route, Unlimited, Medal, Palette, Clock, Calendar, Target];
const tips = [
  "Mantén los destinos por debajo de su capacidad.",
  "Crece al completar 8 viajes por semana. Sin derrota.",
  "Las vías se fijan en 8 segundos.",
  "Recursos ilimitados. Toca un edificio para editarlo.",
  "Ciudad diaria con demanda extra. Solo puntúa el primer intento.",
  "Ciudad y semilla de la semana con alta demanda.",
  "Alta demanda y solo 16 piezas de salida.",
];
const records: Record<string, number> = JSON.parse(
  localStorage.records || "{}",
);
const date = Math.floor(Date.now() / 86400000);
const period = (m: number) =>
  m === 4 ? date : m === 5 ? Math.floor((date + 3) / 7) : 0;
const record = (i: number, m: number) => [i, m, period(m)].join("-");
function fresh(i: number, m: number) {
  return start(i, m, terrain(i).tiles, period(m) || i + 42);
}
function Preview({ city }: { city: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const map = terrain(city),
      c = ref.current!.getContext("2d")!;
    c.setTransform(4, 0, 0, 4, 0, 0);
    c.fillStyle = "#b8dca8";
    c.fillRect(0, 0, 32, 20);
    c.fillStyle = c.strokeStyle = "#55b5dc";
    c.lineWidth = 1.1;
    c.fill(map.water, "evenodd");
    c.stroke(map.stream);
    for (const [a, b] of map.peaks) {
      c.fillStyle = "#78998b";
      c.beginPath();
      c.arc(a, b, 1.9, 0, 7);
      c.fill();
    }
  }, [city]);
  return <canvas className="preview" ref={ref} width={128} height={80} />;
}
function App() {
  const [city, setCity] = useState(0),
    [mode, setMode] = useState(0),
    [game, setGame] = useState<Game | null>(null),
    [panel, setPanel] = useState(""),
    [speed, setSpeed] = useState(1),
    [tool, setTool] = useState(0),
    [slots, setSlots] = useState<Save[]>([]),
    [hint, setHint] = useState(""),
    [selected, select] = useState(-1),
    [, refresh] = useState(0);
  const [moving, move] = useState(-1);
  const [cinema, setCinema] = useState(false);
  useEffect(controller, []);
  const canvas = useRef<HTMLCanvasElement>(null),
    cam = useRef({ z: 1, x: 0, y: 0 }),
    dirty = useRef(true),
    timer = useRef(0),
    slot = useRef(0),
    rank = useRef(true);
  const ui = useUI(),
    g = game,
    site = g?.sites.find((s) => s.n === selected);
  const key = record(city, mode),
    best = records[key] || 0;
  const unlocked = (i: number) =>
    i === 0 ||
    Object.keys(records).some((k) => k.startsWith(i + "-")) ||
    Object.values(records).reduce((a, b) => a + b, 0) >= i * limits.city;
  const lock = (i: number, m: number) =>
    m === 2 && (records[record(i, 6)] || 0) < limits.expert
      ? "Consigue " + limits.expert + " en Reto de ciudad"
      : m === 6 && (records[record(i, 0)] || 0) < limits.challenge
        ? "Consigue " + limits.challenge + " en Clásico"
        : m === 0 && !unlocked(i)
          ? "Suma " + i * limits.city + " puntos en récords o prueba Creativo"
          : "";
  function choose(i: number) {
    if (period(mode)) setMode(0);
    setCity(i);
  }
  const prev = () => choose((city + 27) % 28),
    next = () => choose((city + 1) % 28);
  function message(s: string) {
    setHint(s);
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setHint(""), 3700);
  }
  function setting(k: keyof typeof ui, v: boolean | number) {
    localStorage[k] = v;
    useUI.setState({ [k]: v });
  }
  function save() {
    if (g && g.over < 0)
      return saves.put({
        id: slot.current,
        g: structuredClone(g),
        date: Date.now(),
      });
  }
  async function load() {
    setSlots((await saves.toArray()).sort((a, b) => b.date - a.date));
    setPanel("Partidas");
  }
  function play(m = mode, s?: Save) {
    const i = s ? s.g.city : period(m) ? period(m) % 28 : city;
    if (!s) localStorage.sessions = Number(localStorage.sessions || 0) + 1;
    setCity(i);
    setMode(m);
    slot.current = s?.id ?? Date.now();
    rank.current =
      m !== 4 ||
      localStorage[record(i, m)] === String(slot.current) ||
      (!s && !localStorage[record(i, m)]);
    if (m === 4 && rank.current)
      localStorage[record(i, m)] = String(slot.current);
    move(-1);
    setGame(s?.g ?? fresh(i, m));
    setPanel("");
    setSpeed(s ? 0 : 1);
    setTool(0);
    select(-1);
    cam.current = { z: 1, x: 0, y: 0 };
    tone(520);
    message(
      s?.g.guide
        ? "Guía de circulación"
        : s
          ? "En pausa · Pulsa ▶ para seguir"
          : "Arrastra desde cada casa hasta el destino de su color",
    );
  }
  const autosave = useEffectEvent(save);
  const arrow = useEffectEvent((left: boolean) => (left ? prev() : next()));
  async function home() {
    await save();
    setGame(null);
    setPanel("");
    setHint("");
    select(-1);
  }
  useEffect(() => {
    const el = canvas.current!,
      state = g ?? fresh(city, mode),
      view = painter(el, state, !g, ui.theme);
    let frame = 0,
      last = performance.now(),
      acc = 0,
      path: number[] = [],
      erase = false;
    const points = new globalThis.Map<number, number[]>();
    let pinch = 0;
    function render(now: number) {
      const dt = Math.min(200, now - last);
      last = now;
      if (g && !panel && !document.hidden && g.over < 0 && !g.reward) {
        acc += dt * speed;
        while (acc >= 50 && g.over < 0 && !g.reward) {
          const score = g.score,
            count = g.sites.length;
          step(g);
          acc -= 50;
          if (g.sites.length !== count) tone(450);
          if (g.score > score) {
            tone(740);
            localStorage.total = Number(localStorage.total || 0) + 1;
            if (rank.current && ![1, 3].includes(g.mode)) {
              records[key] = Math.max(g.score, records[key] || 0);
              localStorage.records = JSON.stringify(records);
            }
          }
          if (g.tick % 20 === 0) ambience(g.cars.length);
          if (g.tick % 200 === 0) {
            localStorage.week = Math.max(
              g.week,
              Number(localStorage.week || 1),
            );
            void autosave();
          }
          if (g.sites.some((s) => s.heat === 1)) tone(185);
          if (g.tick % 4 === 0 || g.over >= 0 || g.reward)
            refresh((n) => n + 1);
          if (g.over >= 0) {
            tone(115);
            void saves.delete(slot.current);
          }
          if (g.reward) tone(890);
          if (g.reward || g.over >= 0) ambience(0);
        }
      }
      let { z, x: cx, y: cy } = cam.current;
      if (!ui.auto && g && g.mode !== 3) z *= Math.min(1.7, 1 + 0.2 * g.level);
      if (cinema && g) {
        const car = g.cars[0];
        if (car) {
          z = 2.2;
          const a = car.path[car.p],
            b = car.path[car.p + 1],
            portrait = el.clientHeight > el.clientWidth * 1.17,
            scale =
              Math.min(
                (portrait ? el.clientHeight * 0.78 : el.clientWidth) /
                  Math.min(33, g.mode === 3 ? 33 : 19 + 4 * g.level),
                (portrait ? el.clientWidth : el.clientHeight * 0.8) /
                  Math.min(21, g.mode === 3 ? 21 : 13 + 2 * g.level),
              ) * z;
          cx = (15.5 - x(a) - (x(b) - x(a)) * car.t) * scale;
          cy = (9.5 - y(a) - (y(b) - y(a)) * car.t) * scale;
          if (portrait) [cx, cy] = [-cy, cx];
        }
        if (g.reward || g.over >= 0) setCinema(false);
      }
      view.draw(ui.motion ? now : 0, z, cx, cy, path, dirty.current);
      dirty.current = false;
      frame = requestAnimationFrame(render);
    }
    frame = requestAnimationFrame(render);
    function zoom(f: number) {
      cam.current.z = Math.min(4, Math.max(0.7, cam.current.z * f));
    }
    const point = (e: PointerEvent) => view.point(e.clientX, e.clientY);
    el.onwheel = (e) => {
      if (g) {
        e.preventDefault();
        zoom(Math.exp(-e.deltaY * 0.001));
      }
    };
    el.oncontextmenu = (e) => e.preventDefault();
    el.onpointerdown = (e) => {
      if (cinema) {
        setCinema(false);
        return;
      }
      if (!g || panel || g.reward || g.over >= 0) return;
      if (e.isTrusted) el.setPointerCapture(e.pointerId);
      points.set(e.pointerId, [e.clientX, e.clientY]);
      erase = e.button === 2;
      path = points.size === 1 && tool !== -1 && e.button !== 1 && !e.shiftKey ? [point(e)] : [];
      pinch = 0;
    };
    el.onpointermove = (e) => {
      const old = points.get(e.pointerId);
      if (!old) return;
      points.set(e.pointerId, [e.clientX, e.clientY]);
      if (tool === -1 || points.size > 1 || e.buttons === 4 || e.shiftKey) {
        path = [];
        cam.current.x += (e.clientX - old[0]) / points.size;
        cam.current.y += (e.clientY - old[1]) / points.size;
        if (points.size === 2) {
          const [a, b] = [...points.values()],
            d = Math.hypot(a[0] - b[0], a[1] - b[1]);
          if (pinch) zoom(d / pinch);
          pinch = d;
        }
        return;
      }
      const a = path.at(-1),
        b = point(e);
      if (b >= 0 && a !== undefined && a >= 0 && a !== b)
        path = tool === 5 ? [path[0], b] : path.concat(line(a, b).slice(1));
    };
    el.onpointercancel = (e) => {
      points.delete(e.pointerId);
      path = [];
    };
    el.onpointerup = (e) => {
      points.delete(e.pointerId);
      if (!g || !path.length) return;
      const n = path[0],
        k = erase ? 6 : tool;
      if (n < 0) {
        path = [];
        return;
      }
      if (moving >= 0 && g.mode === 3) {
        const s = g.sites.find((s) => s.n === moving);
        if (
          s &&
          !g.tiles[n] &&
          !g.sites.some((h) => h.n === n) &&
          !g.edges.some((e) => e.a === n || e.b === n) &&
          !g.cars.some((c) => c.h === moving || c.d === moving)
        ) {
          s.n = n;
          g.revision++;
          move(-1);
          select(n);
        } else message("Elige una casilla de tierra libre");
        path = [];
        return;
      }
      if (path.length === 1 && g.sites.some((s) => s.n === n) && k !== 6)
        select(n);
      else {
        select(-1);
        if (
          k >= 7 &&
          g.mode === 3 &&
          inside(g, n) &&
          !g.tiles[n] &&
          !g.edges.some((e) => e.a === n || e.b === n) &&
          !g.sites.some((s) => s.n === n)
        )
          g.sites.push({ n, home: k === 7, c: 0, q: 0, heat: 0, big: false });
        else if (k < 7 && build(g, path, k)) {
          dirty.current = true;
          tone(k === 6 ? 230 : 350);
          if (k !== 6)
            localStorage.actions = Number(localStorage.actions || 0) + 1;
        } else if (path.length > 1 || k !== 0)
          message(
            k === 3
              ? "Elige un cruce de tres o más vías"
              : k === 4
                ? "Necesitas 3 × 3 casillas libres"
                : "Revisa el terreno y las piezas disponibles",
          );
      }
      path = [];
      refresh((n) => n + 1);
    };
    function keyboard(e: KeyboardEvent) {
      if (cinema) {
        setCinema(false);
        return;
      }
      if (e.key === "Escape") {
        setPanel(panel ? "" : g ? "Pausa" : "");
        return;
      }
      if (panel) return;
      if (!g) {
        if (e.key === "ArrowLeft") arrow(true);
        if (e.key === "ArrowRight") arrow(false);
        return;
      }
      if (g.reward || g.over >= 0 || e.ctrlKey || e.metaKey || e.altKey) return;
      const keyName = e.key.toLowerCase();
      const dx = Number(["arrowleft","a"].includes(keyName)) - Number(["arrowright","d"].includes(keyName));
      const dy = Number(["arrowup","w"].includes(keyName)) - Number(["arrowdown","s"].includes(keyName));
      if (dx || dy) {
        e.preventDefault();
        path = [];
        cam.current.x += dx * 36;
        cam.current.y += dy * 36;
        return;
      }
      if (e.code === "Space") {
        e.preventDefault();
        setSpeed(speed ? 0 : 1);
      }
      if (e.key === "f") setSpeed(3);
      if (/^[1-7]$/.test(e.key)) setTool(Number(e.key) - 1);
    }
    const pan = (e: Event) => {
      const [u, v] = (e as CustomEvent).detail;
      cam.current.x -= u * 8;
      cam.current.y -= v * 8;
    };
    el.addEventListener("pan", pan);
    window.addEventListener("keydown", keyboard);
    const hide = () => {
      if (document.hidden) {
        ambience(0);
        void autosave();
      }
    };
    document.addEventListener("visibilitychange", hide);
    return () => {
      ambience(0);
      el.removeEventListener("pan", pan);
      cancelAnimationFrame(frame);
      window.removeEventListener("keydown", keyboard);
      document.removeEventListener("visibilitychange", hide);
    };
  }, [
    city,
    g,
    mode,
    panel,
    tool,
    speed,
    ui.theme,
    ui.motion,
    cinema,
    moving,
    ui.auto,
    key,
  ]);
  const Mode = modeIcons[mode];
  const modal =
    g && g.over >= 0
      ? "Ciudad saturada"
      : g?.reward
        ? "Semana " + g.week
        : panel;
  const special = g
    ? [1, 2, 3, 4, 5].filter((k) => k > 2 || g.tiles.includes(k))
    : [];
  const extra = g && g.week > 6 ? bundles.late : 0;
  const bonus = g ? special[(g.week + city) % special.length] : 0;
  function reward(amount: number, k = 0) {
    if (!g) return;
    const stock = [...g.stock];
    stock[0] += amount;
    if (k) stock[k]++;
    setGame({ ...g, stock, reward: false });
    tone(630);
  }
  return (
    <>
      <canvas ref={canvas} aria-label="Mapa urbano" />
      {cinema ? null : !g ? (
        <>
          <header>
            <div className="brand">
              <i>
                <Route />
              </i>
              MINICARRETERAS
            </div>
            <nav>
              <button title="Partidas" onClick={load}>
                <FolderOpen />
              </button>
              <button
                title="Estadísticas"
                onClick={() => setPanel("Estadísticas")}
              >
                <Trophy />
              </button>
              <button
                title="Sonido"
                onClick={() => setting("sound", !ui.sound)}
              >
                {ui.sound ? <Volume2 /> : <VolumeX />}
              </button>
              <button title="Ajustes" onClick={() => setPanel("Ajustes")}>
                <Settings2 />
              </button>
            </nav>
          </header>
          <motion.main
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <div className="selector">
              <button title="Anterior" onClick={prev}>
                <ChevronLeft />
              </button>
              <button className="city" onClick={() => setPanel("Ciudades")}>
                <small>{atlas[city][1]}</small>
                <strong>{atlas[city][0]}</strong>
                <span>
                  <Trophy size={15} /> Récord <b>{best.toLocaleString("es")}</b>
                </span>
              </button>
              <button title="Siguiente" onClick={next}>
                <ChevronRight />
              </button>
            </div>
            <div className="actions">
              <button onClick={() => setPanel("Modo de juego")}>
                <Mode />
                {modes[mode]}
                <ChevronDown size={17} />
              </button>
              <button
                className="primary"
                onClick={() =>
                  lock(city, mode) ? setPanel("Desbloqueo") : play()
                }
              >
                <Play fill="currentColor" size={19} />
                {lock(city, mode) ? "Bloqueado" : "Jugar"}
              </button>
            </div>
          </motion.main>
          <button
            className="corner"
            title="Ciudades"
            onClick={() => setPanel("Ciudades")}
          >
            <Map />
          </button>
          <button
            className="help"
            title="Cómo jugar"
            onClick={() => setPanel("Cómo jugar")}
          >
            <HelpCircle />
          </button>
        </>
      ) : (
        <>
          <header>
            <nav>
              <button title="Menú" onClick={() => setPanel("Pausa")}>
                <Menu />
              </button>
              <div className="pill">
                <Flag size={19} />
                {g.score}
              </div>
            </nav>
            <nav>
              <div className="pill">
                <i style={{ background: colors[rush(g)] }} />
                {["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"][day(g)]} · S
                {g.week}
              </div>
              <button
                title="Pausa"
                onClick={() => setSpeed(speed === 1 ? 0 : 1)}
              >
                {speed === 1 ? <Pause /> : <Play />}
              </button>
              <button
                title="Rápido"
                className={speed === 3 ? "active" : ""}
                onClick={() => setSpeed(speed === 3 ? 1 : 3)}
              >
                <FastForward />
              </button>
            </nav>
          </header>
          <nav className="camera" aria-label="Cámara">
            <button title="Mover mapa" aria-pressed={tool===-1} className={tool===-1?"active":""} onClick={()=>{
              setTool(tool===-1?0:-1);
              message(tool===-1?"Carretera":"Arrastra para mover el mapa");
            }}><Hand/></button>
            <button title="Centrar mapa" onClick={()=>{cam.current={x:0,y:0,z:1}}}><LocateFixed/></button>
          </nav>
          <footer>
            {icons.slice(0, g.mode === 3 ? 9 : 7).map((Icon, i) => (
              <button
                key={i}
                title={tools[i] || ["Casa", "Destino"][i - 7]}
                disabled={
                  (g.mode !== 3 && g.stock[i] === 0) ||
                  (i === 1 && !g.tiles.includes(1)) ||
                  (i === 2 && !g.tiles.includes(2))
                }
                className={tool === i ? "active" : ""}
                onClick={() => {
                  setTool(i);
                  message(tools[i] || ["Casa", "Destino"][i - 7]);
                }}
              >
                <Icon />
                {i < 6 && (g.mode === 3 ? "∞" : g.stock[i])}
              </button>
            ))}
          </footer>
          {site && (
            <aside>
              <button onClick={() => select(-1)}>
                <X />
              </button>
              {site.home
                ? "Casa · " +
                  (2 - g.cars.filter((c) => c.h === selected).length) +
                  " coches libres"
                : "Destino · " +
                  site.q +
                  "/" +
                  capacity(site.big) +
                  " · " +
                  Math.round(site.heat / 5) +
                  "%"}
              <p>
                {
                  g.cars.filter((c) => c.h === selected || c.d === selected)
                    .length
                }{" "}
                rutas activas
              </p>
              {g.mode === 3 &&
                !g.cars.some((c) => c.h === selected || c.d === selected) && (
                  <nav>
                    <button
                      onClick={() => {
                        move(selected);
                        select(-1);
                        message("Toca la nueva ubicación");
                      }}
                    >
                      Mover
                    </button>
                    <button
                      onClick={() => {
                        setGame({
                          ...g,
                          sites: g.sites.map((s) =>
                            s === site
                              ? { ...s, angle: ((s.angle ?? 0) + 1) % 4 }
                              : s,
                          ),
                        });
                      }}
                    >
                      <RotateCw />
                    </button>
                    <button
                      onClick={() => {
                        setGame({
                          ...g,
                          sites: g.sites.map((s) =>
                            s === site ? { ...s, c: (s.c + 1) % 5 } : s,
                          ),
                        });
                      }}
                    >
                      <Palette />
                    </button>
                    <button
                      onClick={() => {
                        setGame({
                          ...g,
                          sites: g.sites.filter((s) => s !== site),
                          revision: g.revision + 1,
                        });
                        select(-1);
                      }}
                    >
                      <Trash2 />
                    </button>
                  </nav>
                )}
            </aside>
          )}
          {(hint || g.guide) && !site && <output>{hint || guidance(g)}</output>}
        </>
      )}
      {modal && (
        <div className="shade" onClick={() => setPanel("")}>
          <motion.section
            initial={{ scale: 0.96 }}
            animate={{ scale: 1 }}
            onClick={(e) => e.stopPropagation()}
          >
            <h2>
              {modal}
              {panel && (
                <button title="Cerrar" onClick={() => setPanel("")}>
                  <X />
                </button>
              )}
            </h2>
            {panel === "Desbloqueo" && <p>{lock(city, mode)}</p>}
            {panel === "Ciudades" &&
              atlas.map(([name, country], i) => (
                <button
                  key={name}
                  onClick={() => {
                    choose(i);
                    setPanel("");
                  }}
                >
                  <Preview city={i} />
                  {name}
                  <em>{unlocked(i) ? country : i * limits.city + " pts"}</em>
                  {i === city && <Check />}
                </button>
              ))}
            {panel === "Modo de juego" &&
              modes.map((name, i) => {
                const Icon = modeIcons[i];
                return (
                  <button
                    key={name}
                    onClick={() => {
                      setMode(i);
                      if (period(i)) setCity(period(i) % 28);
                      setPanel("");
                    }}
                  >
                    <Icon />
                    <div>
                      {name}
                      <p>{lock(city, i) || tips[i]}</p>
                    </div>
                    {mode === i && <Check />}
                  </button>
                );
              })}
            {panel === "Ajustes" && (
              <>
                <button onClick={() => setting("theme", (ui.theme + 1) % 3)}>
                  Paleta · {["Día", "Noche", "Daltonismo"][ui.theme]}
                </button>
                <button onClick={() => setting("sound", !ui.sound)}>
                  Sonido · {ui.sound ? "Sí" : "No"}
                </button>
                <label>
                  Volumen{" "}
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step=".05"
                    value={ui.volume}
                    onChange={(e) => setting("volume", Number(e.target.value))}
                  />
                </label>
                <button onClick={() => setting("important", !ui.important)}>
                  Solo alertas · {ui.important ? "Sí" : "No"}
                </button>
                <button onClick={() => setting("auto", !ui.auto)}>
                  Zoom automático · {ui.auto ? "Sí" : "No"}
                </button>
                <button onClick={() => setting("motion", !ui.motion)}>
                  Animación del menú · {ui.motion ? "Sí" : "No"}
                </button>
                <button onClick={() => setPanel("Cómo jugar")}>
                  Cómo jugar
                  <ArrowUpRight />
                </button>
              </>
            )}
            {panel === "Cómo jugar" && (
              <>
                {!g && (
                  <button
                    className="primary"
                    onClick={() => {
                      const tutorial = fresh(0, 1);
                      tutorial.guide = true;
                      tutorial.stock = [80, 5, 3, 5, 4, 4];
                      play(1, {
                        id: Date.now(),
                        date: Date.now(),
                        g: tutorial,
                      });
                      setSpeed(1);
                    }}
                  >
                    Iniciar guía interactiva
                  </button>
                )}
                <p>
                  Une las casas con los marcadores de su color. Cada casa tiene
                  dos coches. Cada entrega suma un viaje.
                </p>
                <p>
                  El punto junto al día indica el color en hora punta. Si un
                  destino se llena, tienes 25 segundos para aliviarlo.
                </p>
                <p>
                  Arrastra con puente sobre agua o túnel sobre montaña. Traza
                  autopistas entre dos puntos. Coloca semáforos en cruces y
                  rotondas en espacios libres de 3 × 3.
                </p>
                <p>
                  Espacio pausa · F acelera · 1–7 herramientas · Botón derecho
                  borra · Flechas, WASD, Mayús y arrastre o herramienta de mano para mover el mapa · Rueda o pellizco para el zoom.
                </p>
              </>
            )}
            {panel === "Estadísticas" && (
              <>
                <p>
                  Clasificación local · {localStorage.total || 0} viajes totales
                </p>
                <p>
                  {localStorage.sessions || 0} partidas · Mejor semana{" "}
                  {localStorage.week || 1} · {localStorage.actions || 0}{" "}
                  construcciones
                </p>
                {[1, 100, 1000].map((n) => (
                  <p key={n}>
                    {Number(localStorage.total || 0) >= n ? "✓" : "○"} Meta de{" "}
                    {n} viajes
                  </p>
                ))}
                {Object.entries(records)
                  .sort((a, b) => b[1] - a[1])
                  .map(([id, v]) => {
                    const [i, m] = id.split("-").map(Number);
                    return (
                      <p key={id}>
                        {atlas[i][0]} · {modes[m]} · {v}
                      </p>
                    );
                  })}
              </>
            )}
            {panel === "Partidas" &&
              (!slots.length ? (
                <p>Aún no hay partidas guardadas.</p>
              ) : (
                slots.map((s) => (
                  <nav key={s.id}>
                    <button onClick={() => play(s.g.mode, s)}>
                      {atlas[s.g.city][0]} · {modes[s.g.mode]} · {s.g.score}
                      <p>{new Date(s.date).toLocaleString()}</p>
                    </button>
                    <button
                      title="Eliminar"
                      onClick={async () => {
                        if (confirm("¿Eliminar esta partida?")) {
                          await saves.delete(s.id);
                          void load();
                        }
                      }}
                    >
                      <Trash2 />
                    </button>
                  </nav>
                ))
              ))}
            {panel === "Pausa" && g && (
              <>
                <p>
                  {atlas[city][0]} · {modes[g.mode]}
                </p>
                <button className="primary" onClick={() => setPanel("")}>
                  Reanudar
                </button>
                {g.mode === 3 && (
                  <button
                    onClick={() => {
                      setGame({ ...g, rate: (g.rate + 1) % 3 });
                    }}
                  >
                    Crecimiento · {g.rate}×
                  </button>
                )}
                <button onClick={() => setPanel("Ajustes")}>Ajustes</button>
                <button
                  onClick={() => {
                    const a = document.createElement("a");
                    a.download = "ciudad.png";
                    a.href = canvas.current!.toDataURL();
                    a.click();
                  }}
                >
                  <Camera />
                  Captura
                </button>
                <button
                  onClick={() => {
                    setPanel("");
                    setCinema(true);
                    setSpeed(1);
                  }}
                >
                  Cine · Toca para salir
                </button>
                <button
                  onClick={() => {
                    setPanel("");
                    setSpeed(1);
                    message("Grabando 3 segundos…");
                    void clip(canvas.current!);
                  }}
                >
                  Exportar GIF
                </button>
                <button onClick={home}>Guardar y salir</button>
              </>
            )}
            {g?.reward && (
              <>
                <p>{g.score} viajes · Elige suministros</p>
                <button onClick={() => reward(bundles.plain + extra)}>
                  +{bundles.plain + extra} carreteras
                </button>
                {(mode !== 2 || g.week <= 9) && (
                  <button onClick={() => reward(bundles.mixed + extra, bonus)}>
                    +{bundles.mixed + extra} carreteras y 1 {tools[bonus]}
                  </button>
                )}
              </>
            )}
            {g && g.over >= 0 && (
              <>
                <p>
                  {g.score} viajes · Semana {g.week} · Récord {best}
                </p>
                <p>
                  Colapso en la columna {(g.over % 32) + 1}, fila{" "}
                  {Math.floor(g.over / 32) + 1}
                </p>
                <button onClick={() => play()}>Reintentar</button>
                {[1, 3].map((m) => (
                  <button
                    key={m}
                    onClick={() =>
                      play(m, {
                        id: Date.now(),
                        date: Date.now(),
                        g: { ...g, mode: m, over: -1, reward: false },
                      })
                    }
                  >
                    Seguir en {modes[m]}
                  </button>
                ))}
                <button onClick={home}>Inicio</button>
              </>
            )}
          </motion.section>
        </div>
      )}
    </>
  );
}
export default App;
