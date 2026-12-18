"use client";

import { useEffect, useMemo, useRef, useState } from "react";

type Screen = "home" | "players" | "roles" | "reveal" | "done";

type Role = {
  id: string;
  name: string;
  color: string;
  description: string;
};

type Assignment = {
  player: string;
  roleId: string;
};

type StoredGame = {
  screen: Screen;
  players: string[];
  roleCounts: Record<string, number>;
  assignments: Assignment[];
  revealIndex: number;
  soundOn: boolean;
};

const roles: Role[] = [
  {
    id: "crewmate",
    name: "Crewmate",
    color: "from-sky-300 to-cyan-500",
    description: "Finish tasks, share clues, and help the team find the sneaky players.",
  },
  {
    id: "impostor",
    name: "Impostor",
    color: "from-rose-400 to-red-600",
    description: "Secretly cause chaos and try not to get caught during meetings.",
  },
  {
    id: "engineer",
    name: "Engineer",
    color: "from-orange-300 to-amber-500",
    description: "Fix problems fast and use your special shortcut once per round.",
  },
  {
    id: "scientist",
    name: "Scientist",
    color: "from-lime-300 to-emerald-500",
    description: "Check on the crew and use careful facts to guide the discussion.",
  },
  {
    id: "tracker",
    name: "Tracker",
    color: "from-indigo-300 to-blue-600",
    description: "Watch one player closely and remember where they go.",
  },
  {
    id: "guardian",
    name: "Guardian Angel",
    color: "from-yellow-200 to-fuchsia-400",
    description: "Protect a friend at the perfect moment and keep hope floating.",
  },
  {
    id: "noisemaker",
    name: "Noisemaker",
    color: "from-teal-200 to-violet-500",
    description: "If you are tagged, make a loud alert so everyone knows something happened.",
  },
  {
    id: "shapeshifter",
    name: "Shapeshifter",
    color: "from-purple-300 to-pink-600",
    description: "Pretend to be someone else for a short time and mix up the clues.",
  },
  {
    id: "jester",
    name: "Jester",
    color: "from-green-300 to-yellow-400",
    description: "Act suspicious and try to get voted out to win your own silly mission.",
  },
];

const roleMap = Object.fromEntries(roles.map((role) => [role.id, role]));
const storageKey = "among-us-irl-role-generator-state-v1";

const defaultCounts = roles.reduce<Record<string, number>>((counts, role) => {
  counts[role.id] = role.id === "crewmate" ? 3 : role.id === "impostor" ? 1 : 0;
  return counts;
}, {});

function shuffle<T>(items: T[]) {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [copy[index], copy[swapIndex]] = [copy[swapIndex], copy[index]];
  }
  return copy;
}

function playTone(soundOn: boolean, kind: "button" | "reveal" | "alarm" | "success") {
  if (!soundOn || typeof window === "undefined") return;

  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return;

  const audio = new AudioContextClass();
  const master = audio.createGain();
  master.gain.value = 0.08;
  master.connect(audio.destination);

  const notes = {
    button: [420, 560],
    reveal: [320, 520, 760],
    alarm: [220, 140, 220],
    success: [520, 660, 880],
  }[kind];

  notes.forEach((frequency, noteIndex) => {
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    oscillator.type = kind === "alarm" ? "sawtooth" : "square";
    oscillator.frequency.setValueAtTime(frequency, audio.currentTime + noteIndex * 0.08);
    gain.gain.setValueAtTime(0.0001, audio.currentTime + noteIndex * 0.08);
    gain.gain.exponentialRampToValueAtTime(0.7, audio.currentTime + noteIndex * 0.08 + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + noteIndex * 0.08 + 0.15);
    oscillator.connect(gain);
    gain.connect(master);
    oscillator.start(audio.currentTime + noteIndex * 0.08);
    oscillator.stop(audio.currentTime + noteIndex * 0.08 + 0.17);
  });
};

declare global {
  interface Window {
    webkitAudioContext?: typeof AudioContext;
  }
}

export default function Home() {
  const [screen, setScreen] = useState<Screen>("home");
  const [players, setPlayers] = useState<string[]>(["Captain", "Nova", "Zippy", "Comet"]);
  const [newPlayer, setNewPlayer] = useState("");
  const [roleCounts, setRoleCounts] = useState<Record<string, number>>(defaultCounts);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [revealIndex, setRevealIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [soundOn, setSoundOn] = useState(true);
  const [hydrated, setHydrated] = useState(false);
  const [showEmergency, setShowEmergency] = useState(false);
  const roleCardRef = useRef<HTMLDivElement>(null);

  const cleanPlayers = useMemo(
    () => players.map((player) => player.trim()).filter(Boolean),
    [players],
  );
  const totalRoles = useMemo(
    () => Object.values(roleCounts).reduce((total, count) => total + count, 0),
    [roleCounts],
  );
  const totalPlayers = cleanPlayers.length;
  const difference = totalRoles - totalPlayers;
  const currentAssignment = assignments[revealIndex];
  const currentRole = currentAssignment ? roleMap[currentAssignment.roleId] : undefined;

  useEffect(() => {
    const stored = localStorage.getItem(storageKey);
    if (stored) {
      try {
        const parsed = JSON.parse(stored) as StoredGame;
        setScreen(parsed.screen ?? "home");
        setPlayers(parsed.players?.length ? parsed.players : ["Captain", "Nova", "Zippy", "Comet"]);
        setRoleCounts({ ...defaultCounts, ...parsed.roleCounts });
        setAssignments(parsed.assignments ?? []);
        setRevealIndex(parsed.revealIndex ?? 0);
        setSoundOn(parsed.soundOn ?? true);
      } catch {
        localStorage.removeItem(storageKey);
      }
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    const state: StoredGame = {
      screen,
      players,
      roleCounts,
      assignments,
      revealIndex,
      soundOn,
    };
    localStorage.setItem(storageKey, JSON.stringify(state));
  }, [assignments, hydrated, players, revealIndex, roleCounts, screen, soundOn]);

  function sound(kind: "button" | "reveal" | "alarm" | "success") {
    playTone(soundOn, kind);
  }

  function go(nextScreen: Screen) {
    sound("button");
    setScreen(nextScreen);
  }

  function addPlayer() {
    const trimmed = newPlayer.trim();
    if (!trimmed) return;
    sound("button");
    setPlayers((current) => [...current, trimmed]);
    setNewPlayer("");
  }

  function removePlayer(index: number) {
    sound("button");
    setPlayers((current) => current.filter((_, playerIndex) => playerIndex !== index));
  }

  function changeRoleCount(roleId: string, amount: number) {
    sound("button");
    setRoleCounts((current) => ({
      ...current,
      [roleId]: Math.max(0, (current[roleId] ?? 0) + amount),
    }));
  }

  function startAssignments() {
    if (totalRoles !== totalPlayers || totalPlayers < 2) {
      sound("alarm");
      setShowEmergency(true);
      return;
    }

    const roleDeck = roles.flatMap((role) => Array.from({ length: roleCounts[role.id] ?? 0 }, () => role.id));
    const shuffledRoles = shuffle(roleDeck);
    const shuffledPlayers = shuffle(cleanPlayers);
    setAssignments(shuffledPlayers.map((player, index) => ({ player, roleId: shuffledRoles[index] })));
    setRevealIndex(0);
    setRevealed(false);
    setScreen("reveal");
    sound("success");
  }

  function revealRole() {
    setRevealed(true);
    sound("reveal");
    roleCardRef.current?.animate(
      [
        { transform: "rotateY(90deg) scale(.9)", opacity: 0 },
        { transform: "rotateY(0) scale(1)", opacity: 1 },
      ],
      { duration: 420, easing: "cubic-bezier(.2,1.4,.4,1)" },
    );
  }

  function nextPlayer() {
    sound("button");
    if (revealIndex >= assignments.length - 1) {
      setScreen("done");
      setRevealed(false);
      sound("success");
      return;
    }
    setRevealIndex((current) => current + 1);
    setRevealed(false);
  }

  function resetGame() {
    sound("button");
    setScreen("home");
    setPlayers(["Captain", "Nova", "Zippy", "Comet"]);
    setRoleCounts(defaultCounts);
    setAssignments([]);
    setRevealIndex(0);
    setRevealed(false);
    localStorage.removeItem(storageKey);
  }

  if (!hydrated) {
    return <main className="min-h-screen star-field" />;
  }

  return (
    <main className="min-h-screen overflow-hidden star-field px-4 py-4 text-white sm:px-6">
      <div className="mx-auto flex min-h-[calc(100vh-2rem)] w-full max-w-4xl flex-col">
        <Header soundOn={soundOn} setSoundOn={setSoundOn} sound={sound} />

        <section className="flex flex-1 items-center justify-center py-6">
          {screen === "home" && (
            <div className="w-full text-center">
              <div className="mx-auto mb-6 flex h-28 w-28 animate-floaty items-center justify-center rounded-[2rem] bg-gradient-to-br from-yellow-300 via-pink-400 to-cyan-300 p-2 shadow-chunky">
                <div className="grid h-full w-full place-items-center rounded-[1.5rem] bg-slate-950 text-5xl">?</div>
              </div>
              <h1 className="text-balance text-5xl font-black leading-none tracking-normal sm:text-7xl">
                Among Us IRL Role Generator
              </h1>
              <p className="mx-auto mt-5 max-w-2xl text-balance text-xl font-bold text-cyan-100 sm:text-2xl">
                Add your players, pick how many of each role you want, then pass the device so everyone can secretly reveal their mission.
              </p>
              <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:justify-center">
                <GameButton onClick={() => go("players")} tone="primary">
                  Start Setup
                </GameButton>
                {assignments.length > 0 && (
                  <GameButton onClick={() => go("reveal")} tone="secondary">
                    Continue Game
                  </GameButton>
                )}
              </div>
            </div>
          )}

          {screen === "players" && (
            <Panel title="Crew Check-In" kicker={`${totalPlayers} players ready`}>
              <div className="flex gap-2">
                <input
                  value={newPlayer}
                  onChange={(event) => setNewPlayer(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") addPlayer();
                  }}
                  className="min-w-0 flex-1 rounded-2xl border-4 border-cyan-300 bg-slate-950 px-4 py-3 text-lg font-black text-white outline-none placeholder:text-slate-500 focus:border-yellow-300"
                  placeholder="Player name"
                  maxLength={18}
                />
                <button
                  onClick={addPlayer}
                  className="chunky-button rounded-2xl bg-lime-300 px-5 py-3 text-2xl font-black text-slate-950 shadow-chunky"
                  aria-label="Add player"
                >
                  +
                </button>
              </div>

              <div className="mt-5 grid gap-3">
                {players.map((player, index) => (
                  <div
                    key={`${player}-${index}`}
                    className="flex items-center justify-between rounded-2xl border-4 border-white/15 bg-white/10 p-3"
                  >
                    <span className="truncate text-xl font-black">{player || "Mystery Player"}</span>
                    <button
                      onClick={() => removePlayer(index)}
                      className="chunky-button h-11 w-11 rounded-xl bg-rose-400 text-2xl font-black text-white shadow-chunky"
                      aria-label={`Remove ${player}`}
                    >
                      x
                    </button>
                  </div>
                ))}
              </div>

              <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                <GameButton onClick={() => go("home")} tone="quiet">
                  Back
                </GameButton>
                <GameButton onClick={() => go("roles")} tone="primary" disabled={totalPlayers < 2}>
                  Pick Roles
                </GameButton>
              </div>
            </Panel>
          )}

          {screen === "roles" && (
            <Panel title="Role Control Room" kicker={`${totalRoles} roles for ${totalPlayers} players`}>
              <div
                className={`mb-4 rounded-2xl border-4 p-4 text-center text-lg font-black ${
                  difference === 0
                    ? "border-lime-300 bg-lime-300/20 text-lime-100"
                    : "border-yellow-300 bg-yellow-300/20 text-yellow-50"
                }`}
              >
                {difference === 0
                  ? "Perfect count. Launch when ready!"
                  : difference > 0
                    ? `Remove ${difference} role${difference === 1 ? "" : "s"}.`
                    : `Add ${Math.abs(difference)} role${Math.abs(difference) === 1 ? "" : "s"}.`}
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                {roles.map((role) => (
                  <RoleCounter
                    key={role.id}
                    role={role}
                    count={roleCounts[role.id] ?? 0}
                    onChange={(amount) => changeRoleCount(role.id, amount)}
                  />
                ))}
              </div>

              <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                <GameButton onClick={() => go("players")} tone="quiet">
                  Back
                </GameButton>
                <GameButton onClick={startAssignments} tone="primary">
                  Assign Roles
                </GameButton>
              </div>
            </Panel>
          )}

          {screen === "reveal" && currentAssignment && (
            <div className="w-full max-w-xl text-center">
              <div className="mb-5 rounded-3xl border-4 border-yellow-300 bg-slate-950/80 px-4 py-3 shadow-glow">
                <p className="text-sm font-black uppercase text-yellow-200">Secret turn</p>
                <h2 className="truncate text-4xl font-black">{currentAssignment.player}</h2>
                <p className="mt-1 text-cyan-100">
                  Player {revealIndex + 1} of {assignments.length}
                </p>
              </div>

              <div
                ref={roleCardRef}
                className={`min-h-80 rounded-[2rem] border-4 border-white/25 p-6 shadow-chunky ${
                  revealed && currentRole
                    ? `animate-pulseGlow bg-gradient-to-br ${currentRole.color}`
                    : "bg-slate-950/90"
                }`}
              >
                {revealed && currentRole ? (
                  <div className="animate-reveal">
                    <RoleIcon roleId={currentRole.id} large />
                    <h3 className="mt-4 text-5xl font-black text-slate-950">{currentRole.name}</h3>
                    <p className="mt-4 rounded-2xl bg-slate-950/80 p-4 text-xl font-bold text-white">
                      {currentRole.description}
                    </p>
                  </div>
                ) : (
                  <div className="grid min-h-64 place-items-center">
                    <div>
                      <div className="mx-auto grid h-32 w-32 animate-floaty place-items-center rounded-[2rem] bg-gradient-to-br from-cyan-300 to-yellow-300 text-6xl font-black text-slate-950 shadow-chunky">
                        ?
                      </div>
                      <p className="mt-7 text-2xl font-black text-cyan-100">No peeking until it is your turn.</p>
                    </div>
                  </div>
                )}
              </div>

              <div className="mt-7">
                {!revealed ? (
                  <GameButton onClick={revealRole} tone="primary">
                    Tap to reveal your role
                  </GameButton>
                ) : (
                  <GameButton onClick={nextPlayer} tone="secondary">
                    Hide and pass to next player
                  </GameButton>
                )}
              </div>
            </div>
          )}

          {screen === "done" && (
            <div className="w-full max-w-xl text-center">
              <div className="mx-auto mb-6 grid h-32 w-32 animate-floaty place-items-center rounded-[2rem] bg-gradient-to-br from-lime-300 to-cyan-300 text-6xl font-black text-slate-950 shadow-chunky">
                !
              </div>
              <h2 className="text-balance text-5xl font-black leading-none sm:text-6xl">
                All roles assigned. Start the game!
              </h2>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
                <GameButton onClick={() => go("reveal")} tone="quiet">
                  Review Roles
                </GameButton>
                <GameButton onClick={resetGame} tone="primary">
                  New Game
                </GameButton>
              </div>
            </div>
          )}
        </section>

        <footer className="pb-2 text-center text-xs font-bold leading-relaxed text-cyan-100/70 sm:text-sm">
          <p>Among Us IRL is an unofficial fan-made party tool and is not affiliated with Innersloth.</p>
          <details className="mx-auto mt-2 max-w-xl">
            <summary className="cursor-pointer">Privacy</summary>
            <p className="mt-2">
              No account is needed. Player names, role assignments, game progress, and sound preferences stay in this browser so you can resume. The game does not send that information to us, and it does not use advertising or analytics trackers. On a shared device, use nicknames and clear this site’s data in your browser settings when you’re done. Our hosting provider may process basic connection information, such as your IP address, to deliver and secure the site.
            </p>
          </details>
          {screen === "home" && (
            <p className="mt-2">
              For grown-ups: Enjoy the free tools from Bison 46 Labs?{" "}
              <a
                className="underline underline-offset-2 hover:text-white"
                href="https://bison46.com/labs/among-us-irl/#buy-me-a-coffee"
              >
                Buy me a coffee
              </a>
              .
            </p>
          )}
        </footer>
      </div>

      {showEmergency && (
        <EmergencyModal
          totalPlayers={totalPlayers}
          totalRoles={totalRoles}
          onClose={() => {
            setShowEmergency(false);
            sound("button");
          }}
        />
      )}
    </main>
  );
}

function Header({
  soundOn,
  setSoundOn,
  sound,
}: {
  soundOn: boolean;
  setSoundOn: (soundOn: boolean) => void;
  sound: (kind: "button" | "reveal" | "alarm" | "success") => void;
}) {
  return (
    <header className="flex items-center justify-between gap-3">
      <div className="flex items-center gap-2 text-lg font-black">
        <span className="grid h-10 w-10 place-items-center rounded-xl bg-cyan-300 text-slate-950 shadow-chunky">
          IRL
        </span>
        <span className="hidden text-cyan-100 sm:inline">Role Generator</span>
      </div>
      <button
        onClick={() => {
          setSoundOn(!soundOn);
          playTone(!soundOn, "button");
        }}
        className={`chunky-button rounded-2xl border-4 px-4 py-2 font-black shadow-chunky ${
          soundOn
            ? "border-lime-200 bg-lime-300 text-slate-950"
            : "border-slate-500 bg-slate-800 text-slate-200"
        }`}
        aria-label={soundOn ? "Turn sound off" : "Turn sound on"}
      >
        {soundOn ? "Sound On" : "Sound Off"}
      </button>
    </header>
  );
}

function Panel({
  title,
  kicker,
  children,
}: {
  title: string;
  kicker: string;
  children: React.ReactNode;
}) {
  return (
    <div className="w-full rounded-[2rem] border-4 border-white/20 bg-slate-950/75 p-4 shadow-chunky backdrop-blur sm:p-6">
      <p className="text-sm font-black uppercase text-yellow-200">{kicker}</p>
      <h2 className="mb-5 text-4xl font-black leading-none sm:text-5xl">{title}</h2>
      {children}
    </div>
  );
}

function GameButton({
  children,
  onClick,
  tone,
  disabled = false,
}: {
  children: React.ReactNode;
  onClick: () => void;
  tone: "primary" | "secondary" | "quiet";
  disabled?: boolean;
}) {
  const styles = {
    primary: "bg-yellow-300 text-slate-950 border-yellow-100",
    secondary: "bg-cyan-300 text-slate-950 border-cyan-100",
    quiet: "bg-slate-800 text-white border-white/20",
  }[tone];

  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`chunky-button min-h-16 w-full rounded-3xl border-4 px-6 py-4 text-xl font-black shadow-chunky disabled:cursor-not-allowed disabled:opacity-45 sm:w-auto ${styles}`}
    >
      {children}
    </button>
  );
}

function RoleCounter({
  role,
  count,
  onChange,
}: {
  role: Role;
  count: number;
  onChange: (amount: number) => void;
}) {
  return (
    <article className={`min-w-0 rounded-3xl bg-gradient-to-br ${role.color} p-1 shadow-chunky`}>
      <div className="grid min-h-28 grid-cols-[auto,minmax(0,1fr)] items-center gap-3 rounded-[1.25rem] bg-slate-950/84 p-3 sm:flex">
        <RoleIcon roleId={role.id} />
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-xl font-black">{role.name}</h3>
          <p className="line-clamp-2 text-sm font-bold text-slate-200">{role.description}</p>
        </div>
        <div className="col-span-2 flex shrink-0 items-center justify-end gap-2 sm:col-span-1">
          <button
            onClick={() => onChange(-1)}
            className="chunky-button h-10 w-10 rounded-xl bg-white text-2xl font-black text-slate-950 shadow-chunky"
            aria-label={`Remove ${role.name}`}
          >
            -
          </button>
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-slate-900 text-2xl font-black">
            {count}
          </span>
          <button
            onClick={() => onChange(1)}
            className="chunky-button h-10 w-10 rounded-xl bg-white text-2xl font-black text-slate-950 shadow-chunky"
            aria-label={`Add ${role.name}`}
          >
            +
          </button>
        </div>
      </div>
    </article>
  );
}

function RoleIcon({ roleId, large = false }: { roleId: string; large?: boolean }) {
  const size = large ? "h-28 w-28" : "h-16 w-16";
  const common = `${size} shrink-0 rounded-2xl border-4 border-white/30 bg-slate-950/40 p-2`;

  return (
    <svg className={common} viewBox="0 0 64 64" role="img" aria-label={`${roleMap[roleId]?.name ?? "Role"} icon`}>
      <rect x="8" y="10" width="48" height="44" rx="14" fill="rgba(255,255,255,.22)" />
      {roleId === "crewmate" && <path d="M20 36h24v9H20zM18 21h28v12H18z" fill="#67e8f9" />}
      {roleId === "impostor" && <path d="M17 22h30v18H17zM20 43l9-8 9 8 9-8v12H20z" fill="#fb7185" />}
      {roleId === "engineer" && <path d="M18 39l22-22 7 7-22 22h-7zM40 15l8-3 4 4-3 8z" fill="#fbbf24" />}
      {roleId === "scientist" && <path d="M26 14h12v7l10 21a7 7 0 0 1-6 10H22a7 7 0 0 1-6-10l10-21z" fill="#86efac" />}
      {roleId === "tracker" && <path d="M32 12l6 14 14 6-14 6-6 14-6-14-14-6 14-6z" fill="#93c5fd" />}
      {roleId === "guardian" && <path d="M32 12c9 9 17 11 17 11-1 18-17 29-17 29S16 41 15 23c0 0 8-2 17-11z" fill="#fde68a" />}
      {roleId === "noisemaker" && <path d="M16 28h10l15-10v28L26 36H16zM45 24c6 4 6 12 0 16" stroke="#a78bfa" strokeWidth="5" fill="none" strokeLinecap="round" />}
      {roleId === "shapeshifter" && <path d="M21 18h22l7 14-18 20-18-20zM24 28h16M28 38h8" stroke="#f0abfc" strokeWidth="5" fill="none" strokeLinecap="round" />}
      {roleId === "jester" && <path d="M15 25c8-14 17 0 17 0s9-14 17 0v21H15zM20 20l-5-8M44 20l5-8" stroke="#bef264" strokeWidth="5" fill="#bef264" strokeLinecap="round" />}
    </svg>
  );
}

function EmergencyModal({
  totalPlayers,
  totalRoles,
  onClose,
}: {
  totalPlayers: number;
  totalRoles: number;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4">
      <div className="w-full max-w-md animate-siren rounded-[2rem] border-8 border-red-300 bg-red-600 p-5 text-center shadow-chunky">
        <div className="mx-auto mb-4 grid h-20 w-20 place-items-center rounded-2xl bg-yellow-300 text-5xl font-black text-red-700">
          !
        </div>
        <h2 className="text-4xl font-black leading-none">Emergency Meeting</h2>
        <p className="mt-3 text-xl font-black">
          Roles must match players before launch.
        </p>
        <p className="mt-2 rounded-2xl bg-red-950/45 p-3 text-lg font-bold">
          Players: {totalPlayers} | Roles: {totalRoles}
        </p>
        <div className="mt-5">
          <GameButton onClick={onClose} tone="primary">
            Fix Counts
          </GameButton>
        </div>
      </div>
    </div>
  );
}
