"use client";

import { useEffect, useId, useState, type MouseEvent } from "react";

type Entry = {
  id: string;
  date: string;
  from: string;
  to: string;
  minutes: number;
};

const STORAGE_KEY = "work-time-entries";

function parseTime(value: string) {
  const match = /^(\d{1,2}):(\d{2})$|^(\d{2})(\d{2})$/.exec(value.trim());
  if (!match) return null;

  const hours = match[1] ?? match[3];
  const minutes = match[2] ?? match[4];
  if (Number(hours) > 23 || Number(minutes) > 59) return null;

  return {
    value: `${hours.padStart(2, "0")}:${minutes}`,
    minutes: Number(hours) * 60 + Number(minutes),
  };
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
  "h-13 w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-left text-base font-semibold tabular-nums text-slate-950 outline-none transition focus-within:border-indigo-500 focus-within:ring-3 focus-within:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-50";

const pickerClass =
  "absolute inset-0 h-full w-full min-w-0 cursor-pointer opacity-0 [&::-webkit-calendar-picker-indicator]:absolute [&::-webkit-calendar-picker-indicator]:inset-0 [&::-webkit-calendar-picker-indicator]:h-auto [&::-webkit-calendar-picker-indicator]:w-auto [&::-webkit-calendar-picker-indicator]:m-0 [&::-webkit-calendar-picker-indicator]:p-0 [&::-webkit-calendar-picker-indicator]:cursor-pointer";

function openNativePicker(event: MouseEvent<HTMLInputElement>) {
  try {
    event.currentTarget.showPicker?.();
  } catch {
    // The native input still handles taps when showPicker is unavailable.
  }
}

const labelClass = "text-sm font-semibold text-slate-700 dark:text-slate-300";
const cardClass =
  "rounded-3xl border border-slate-200/90 bg-white p-5 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900";

type TimeFieldProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
};

function TimeField({ label, value, onChange }: TimeFieldProps) {
  const id = useId();
  const time = parseTime(value);
  const invalid = value.trim() !== "" && !time;

  return (
    <div className="group flex min-w-0 flex-col gap-2">
      <label htmlFor={id} className={labelClass}>{label}</label>
      <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_3.25rem] gap-2">
        <input
          id={id}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          placeholder="ЧЧ:ММ"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onBlur={() => {
            if (time) onChange(time.value);
          }}
          aria-invalid={invalid || undefined}
          aria-describedby={invalid ? `${id}-error` : "time-hint"}
          className={`${fieldBase} block appearance-none text-xl placeholder:text-base placeholder:font-normal placeholder:text-slate-500 dark:placeholder:text-slate-400`}
        />
        <div className="relative grid h-13 min-w-0 place-items-center rounded-xl border border-indigo-200 bg-indigo-50 text-indigo-700 transition hover:bg-indigo-100 focus-within:ring-3 focus-within:ring-indigo-500/30 dark:border-indigo-400/25 dark:bg-indigo-400/10 dark:text-indigo-300 dark:hover:bg-indigo-400/20">
          <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="9" />
            <path d="M12 7.5V12l3 2" />
          </svg>
          <input
            type="time"
            aria-label={`Выбрать время — ${label.toLowerCase()}`}
            value={time?.value ?? ""}
            onChange={(e) => onChange(e.target.value)}
            onClick={openNativePicker}
            className={pickerClass}
          />
        </div>
      </div>
      {invalid && (
        <p id={`${id}-error`} className="text-xs text-rose-700 group-focus-within:sr-only dark:text-rose-300">
          Введи время от 00:00 до 23:59
        </p>
      )}
    </div>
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

  const start = parseTime(from);
  const end = parseTime(to);

  let total: number | null = null;
  let overnight = false;

  if (start && end) {
    let diff = end.minutes - start.minutes;
    if (diff < 0) {
      diff += 24 * 60;
      overnight = true;
    }
    total = diff;
  }

  const addEntry = () => {
    if (total === null || !start || !end || !loaded) return;
    const entry: Entry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      date: date || todayString(),
      from: start.value,
      to: end.value,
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
    <div className="flex min-h-dvh justify-center px-4 pb-[max(2rem,env(safe-area-inset-bottom))] pt-[max(1.75rem,env(safe-area-inset-top))] sm:pt-12">
      <main className="w-full min-w-0 max-w-xl">
        <header className="mb-5 sm:mb-7">
          <h1 className="text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl dark:text-white">
            Рабочее время
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Укажи начало и конец смены
          </p>
        </header>
        <section className={cardClass} aria-label="Расчёт рабочего времени">
          <label className="flex min-w-0 flex-col gap-2">
            <span className={labelClass}>Дата</span>
            <span className={`${fieldBase} relative flex items-center justify-between gap-2`}>
              <span aria-hidden="true">{date ? formatDate(date) : "ДД.ММ.ГГГГ"}</span>
              <svg aria-hidden="true" className="shrink-0 text-indigo-700 dark:text-indigo-300" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <rect x="4" y="6" width="16" height="14" rx="2" />
                <path d="M8 4v4m8-4v4M4 10h16" />
              </svg>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                onClick={openNativePicker}
                className={pickerClass}
              />
            </span>
          </label>

          <div className="mt-4 grid grid-cols-1 gap-3 min-[480px]:grid-cols-2 sm:gap-4">
            <TimeField label="Начало" value={from} onChange={setFrom} />
            <TimeField label="Конец" value={to} onChange={setTo} />
          </div>
          <p id="time-hint" className="mt-2.5 text-xs text-slate-600 dark:text-slate-400">
            Введи 09:30 или 0930 либо нажми на часы
          </p>

          <div aria-live="polite" className="mt-5 min-h-27 rounded-2xl bg-linear-to-br from-indigo-700 to-indigo-950 px-4 py-4 text-white sm:px-5">
            <p className="text-sm font-medium text-indigo-100">Отработано</p>
            <p className="mt-1 text-3xl font-bold tracking-tight tabular-nums sm:text-4xl">
              {total === null ? "—" : formatDuration(total)}
            </p>
            {overnight && (
              <p className="mt-1.5 text-xs text-indigo-100">Смена через полночь</p>
            )}
          </div>

          <div className="mt-4 grid grid-cols-3 gap-3">
            <button
              type="button"
              onClick={reset}
              className="h-12 cursor-pointer rounded-xl border border-slate-200 px-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 active:scale-[0.98] dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Сбросить
            </button>
            <button
              type="button"
              onClick={addEntry}
              disabled={total === null || !loaded}
              className="col-span-2 h-12 cursor-pointer rounded-xl bg-indigo-700 text-sm font-semibold text-white transition hover:bg-indigo-800 active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500 dark:disabled:bg-slate-800 dark:disabled:text-slate-400"
            >
              Записать
            </button>
          </div>
        </section>

        <section className={`mt-4 sm:mt-5 ${cardClass}`} aria-labelledby="history-heading">
          <div className="flex items-center justify-between">
            <h2 id="history-heading" className="text-lg font-bold tracking-tight text-slate-950 dark:text-white">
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
            <p className="mt-3 rounded-xl border border-dashed border-slate-200 p-4 text-sm text-slate-600 dark:border-slate-700 dark:text-slate-400">
              Пока ничего не записано
            </p>
          ) : (
            <>
              <ul
                aria-label="История смен"
                tabIndex={sorted.length > 3 ? 0 : undefined}
                className="mt-4 flex max-h-52 flex-col gap-2 overflow-y-auto overscroll-y-contain rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 sm:max-h-70"
              >
                {sorted.map((e) => (
                  <li
                    key={e.id}
                    className="grid min-h-16 shrink-0 grid-cols-[minmax(0,1fr)_auto_2.75rem] items-center gap-2 rounded-xl bg-slate-50 pl-3 pr-1 dark:bg-slate-800"
                  >
                    <div className="min-w-0">
                      <p className="text-xs tabular-nums text-slate-600 dark:text-slate-400">
                        {formatDate(e.date)}
                      </p>
                      <p className="text-sm font-semibold tabular-nums text-slate-950 dark:text-slate-50">
                        {e.from} – {e.to}
                      </p>
                    </div>
                    <p className="whitespace-nowrap text-right text-sm font-bold tabular-nums text-indigo-700 dark:text-indigo-300">
                      {formatDuration(e.minutes)}
                    </p>
                    <button
                      type="button"
                      onClick={() => removeEntry(e.id)}
                      aria-label="Удалить запись"
                      className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl text-xl leading-none text-slate-500 transition hover:bg-rose-50 hover:text-rose-700 dark:text-slate-400 dark:hover:bg-slate-700"
                    >
                      ×
                    </button>
                  </li>
                ))}
              </ul>

              <div className="mt-4 rounded-2xl border border-indigo-200 bg-indigo-50 px-4 py-3.5 text-center dark:border-indigo-400/25 dark:bg-indigo-400/15">
                <p className="text-sm font-medium text-indigo-700 dark:text-indigo-200">Итого</p>
                <p className="mt-0.5 text-2xl font-bold tracking-tight tabular-nums text-indigo-950 dark:text-indigo-50">
                  {formatDuration(sum)}
                </p>
              </div>
            </>
          )}
        </section>
      </main>
    </div>
  );
}
