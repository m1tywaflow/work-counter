"use client";

import { useEffect, useState } from "react";

type Entry = {
  id: string;
  date: string;
  from: string;
  to: string;
  minutes: number;
};

const STORAGE_KEY = "work-time-entries";

function toMinutes(value: string): number | null {
  if (!value) return null;
  const [h, m] = value.split(":").map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return null;
  return h * 60 + m;
}

function formatDuration(total: number): string {
  const h = Math.floor(total / 60);
  const m = total % 60;
  return `${h} ч ${m} мин`;
}

function formatDate(value: string): string {
  const [y, m, d] = value.split("-");
  if (!y || !m || !d) return value;
  return `${d}.${m}.${y}`;
}

function todayString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

const fieldBase =
  "block h-14 w-full min-w-0 max-w-full appearance-none rounded-2xl border border-zinc-300 bg-zinc-50 px-3 text-center text-lg font-semibold tabular-nums text-zinc-900 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-500/20 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-50 [&::-webkit-date-and-time-value]:m-0 [&::-webkit-date-and-time-value]:min-h-[1.5em] [&::-webkit-date-and-time-value]:text-center [&::-webkit-datetime-edit]:p-0";

type TimeFieldProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
};

function TimeField({ label, value, onChange }: TimeFieldProps) {
  return (
    <label className="flex min-w-0 flex-col gap-2">
      <span className="text-sm font-medium text-zinc-600 dark:text-zinc-300">
        {label}
      </span>
      <div className="relative min-w-0">
        <input
          type="time"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={`${fieldBase} text-xl ${value ? "" : "text-transparent"}`}
        />
        {!value && (
          <span className="pointer-events-none absolute inset-0 flex items-center justify-center text-xl font-semibold text-zinc-400 dark:text-zinc-500">
            --:--
          </span>
        )}
      </div>
    </label>
  );
}

export default function Home() {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [date, setDate] = useState("");
  const [entries, setEntries] = useState<Entry[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setDate(todayString());
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setEntries(parsed);
      }
    } catch {
      setEntries([]);
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
    } catch {}
  }, [entries, loaded]);

  const start = toMinutes(from);
  const end = toMinutes(to);

  let total: number | null = null;
  let overnight = false;

  if (start !== null && end !== null) {
    let diff = end - start;
    if (diff < 0) {
      diff += 24 * 60;
      overnight = true;
    }
    total = diff;
  }

  const addEntry = () => {
    if (total === null) return;
    const entry: Entry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      date: date || todayString(),
      from,
      to,
      minutes: total,
    };
    setEntries((prev) => [...prev, entry]);
    setFrom("");
    setTo("");
  };

  const removeEntry = (id: string) => {
    setEntries((prev) => prev.filter((e) => e.id !== id));
  };

  const clearAll = () => {
    if (window.confirm("Удалить все записи?")) setEntries([]);
  };

  const reset = () => {
    setFrom("");
    setTo("");
  };

  const sorted = [...entries].sort(
    (a, b) => a.date.localeCompare(b.date) || a.from.localeCompare(b.from)
  );

  const sum = entries.reduce((acc, e) => acc + e.minutes, 0);

  return (
    <div className="flex min-h-screen justify-center overflow-x-hidden bg-zinc-100 px-4 pb-[max(7rem,env(safe-area-inset-bottom))] pt-[max(2rem,env(safe-area-inset-top))] dark:bg-zinc-950">
      <main className="w-full min-w-0 max-w-md">
        <div className="overflow-hidden rounded-3xl bg-white p-5 shadow-xl sm:p-8 dark:bg-zinc-900">
          <h1 className="text-center text-2xl font-bold text-zinc-900 dark:text-zinc-50">
            Рабочее время
          </h1>
          <p className="mt-1 text-center text-sm text-zinc-500 dark:text-zinc-400">
            Укажи, когда начал и закончил
          </p>

          <label className="mt-6 flex min-w-0 flex-col gap-2">
            <span className="text-sm font-medium text-zinc-600 dark:text-zinc-300">
              Дата
            </span>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className={fieldBase}
            />
          </label>

          <div className="mt-4 grid grid-cols-2 gap-3">
            <TimeField label="From" value={from} onChange={setFrom} />
            <TimeField label="To" value={to} onChange={setTo} />
          </div>

          <div className="mt-6 flex min-h-[7.5rem] flex-col items-center justify-center rounded-2xl bg-blue-600 p-5 text-center text-white">
            {total === null ? (
              <p className="text-base opacity-90">Заполни оба поля времени</p>
            ) : (
              <>
                <p className="text-sm opacity-80">Отработано</p>
                <p className="mt-1 text-4xl font-bold tabular-nums">
                  {formatDuration(total)}
                </p>
                {overnight && (
                  <p className="mt-2 text-xs opacity-80">
                    Смена через полночь, учтено автоматически
                  </p>
                )}
              </>
            )}
          </div>

          <div className="mt-4 grid grid-cols-3 gap-3">
            <button
              type="button"
              onClick={reset}
              className="h-14 rounded-2xl border border-zinc-300 text-base font-medium text-zinc-700 transition hover:bg-zinc-100 active:scale-[0.98] dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
            >
              Сбросить
            </button>
            <button
              type="button"
              onClick={addEntry}
              disabled={total === null}
              className="col-span-2 h-14 rounded-2xl bg-emerald-600 text-base font-semibold text-white transition hover:bg-emerald-700 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40"
            >
              Записать
            </button>
          </div>
        </div>

        <div className="mt-6 overflow-hidden rounded-3xl bg-white p-5 shadow-xl sm:p-8 dark:bg-zinc-900">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-50">
              Записано
            </h2>
            {entries.length > 0 && (
              <button
                type="button"
                onClick={clearAll}
                className="text-sm font-medium text-red-600 transition hover:text-red-700 dark:text-red-400"
              >
                Очистить всё
              </button>
            )}
          </div>

          {sorted.length === 0 ? (
            <p className="mt-4 text-center text-sm text-zinc-500 dark:text-zinc-400">
              Пока ничего не записано
            </p>
          ) : (
            <>
              <ul className="mt-4 flex max-h-[17.5rem] flex-col gap-2 overflow-y-auto overscroll-contain">
                {sorted.map((e) => (
                  <li
                    key={e.id}
                    className="grid h-[4.25rem] shrink-0 grid-cols-[1fr_auto_2.25rem] items-center gap-3 rounded-2xl bg-zinc-50 pl-4 pr-2 dark:bg-zinc-800"
                  >
                    <div className="min-w-0">
                      <p className="text-sm tabular-nums text-zinc-500 dark:text-zinc-400">
                        {formatDate(e.date)}
                      </p>
                      <p className="text-base font-semibold tabular-nums text-zinc-900 dark:text-zinc-50">
                        {e.from} – {e.to}
                      </p>
                    </div>
                    <p className="whitespace-nowrap text-right text-base font-bold tabular-nums text-blue-600 dark:text-blue-400">
                      {formatDuration(e.minutes)}
                    </p>
                    <button
                      type="button"
                      onClick={() => removeEntry(e.id)}
                      aria-label="Удалить запись"
                      className="flex h-9 w-9 items-center justify-center rounded-full text-xl leading-none text-zinc-400 transition hover:bg-zinc-200 hover:text-red-600 dark:hover:bg-zinc-700"
                    >
                      ×
                    </button>
                  </li>
                ))}
              </ul>

              <div className="mt-4 rounded-2xl bg-zinc-900 p-4 text-center text-white dark:bg-zinc-100 dark:text-zinc-900">
                <p className="text-sm opacity-70">
                  Итого за {entries.length}{" "}
                  {entries.length === 1 ? "запись" : "записей"}
                </p>
                <p className="mt-1 text-2xl font-bold tabular-nums">
                  {formatDuration(sum)}
                </p>
              </div>
            </>
          )}
        </div>
      </main>
    </div>
  );
}