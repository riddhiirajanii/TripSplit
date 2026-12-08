"use client";

import { useMemo, useState } from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  CalendarDays,
  Car,
  ChartNoAxesCombined,
  Check,
  ChevronDown,
  Compass,
  Copy,
  MapPin,
  Menu,
  Plus,
  Receipt,
  Route,
  Settings,
  Share2,
  Train,
  Users,
  Wallet,
  Plane,
  Footprints,
  Bike,
  Bus,
  X,
  Sparkles,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { demoTrip } from "@/lib/demo";
import { simplifyDebts, splitAmount } from "@/lib/money";

type Expense = {
  id: string;
  title: string;
  category: string;
  amount: number;
  paidBy: string;
  date: string;
  split: string[];
  fixed: boolean;
};

type Balance = {
  userId: string;
  name: string;
  balance: number;
};

const categories = [
  "Stay",
  "Food",
  "Transport",
  "Activities",
  "Shopping",
  "Other",
];

const colors = [
  "#1d5b48",
  "#79b99a",
  "#f6b95b",
  "#f27e68",
  "#7f91d7",
  "#a6b6ac",
];

const modes = [
  "Car / cab",
  "Bus",
  "Train",
  "Flight",
  "Bike / two-wheeler",
  "Walking",
];

export default function App() {
  const [trip, setTrip] = useState<any>(demoTrip);
  const [tab, setTab] = useState("Overview");
  const [modal, setModal] = useState("");
  const [mobile, setMobile] = useState(false);
  const [toast, setToast] = useState("");

  const [expenses, setExpenses] = useState<Expense[]>(
    demoTrip.expenses as Expense[]
  );

  const [stops, setStops] = useState<any[]>(demoTrip.stops);
  const [legs, setLegs] = useState<string[]>(demoTrip.legs);
  const [query, setQuery] = useState("");

  const [newExpense, setNewExpense] = useState({
    title: "",
    amount: "",
    category: "Food",
    paidBy: "Aman",
    date: "2026-12-16",
    split: ["Aman", "Riya", "Karan", "Neha"],
    fixed: false,
  });

  const [newStop, setNewStop] = useState({
    name: "",
    arrival: "",
    stay: "1 night",
    notes: "",
    mode: "Cab",
  });

  const total = expenses.reduce((s, e) => s + e.amount, 0);

  const names: string[] = trip.members.map((m: any) => m.name);

  const balances = useMemo<Balance[]>(() => {
    const b: Record<string, number> = {};

    names.forEach((n: string) => {
      b[n] = 0;
    });

    expenses.forEach((e: Expense) => {
      const shares = splitAmount(
        e.amount,
        e.split.map((n: string) => ({ id: n }))
      );

      b[e.paidBy] = (b[e.paidBy] || 0) + e.amount;

      shares.forEach((s: { userId: string; amount: number }) => {
        b[s.userId] = (b[s.userId] || 0) - s.amount;
      });
    });

    return names.map((name: string) => ({
      userId: name,
      name,
      balance: b[name] || 0,
    }));
  }, [expenses, trip.members]);

  const settlements = simplifyDebts(
    balances.map((x: Balance) => ({
      ...x,
      userId: x.name,
    }))
  );

  // Corrected Aman fair-share calculation.
  // A missing balance now safely defaults to zero.
  const amanBalance =
    balances.find((x: Balance) => x.name === "Aman")?.balance ?? 0;

  const amanPaid = expenses
    .filter((e: Expense) => e.paidBy === "Aman")
    .reduce((sum: number, e: Expense) => sum + e.amount, 0);

  const amanFairShare = amanPaid - amanBalance;

  const spendByCategory = categories
    .map((c) => ({
      name: c,
      value: expenses
        .filter((e) => e.category === c)
        .reduce((s, e) => s + e.amount, 0),
    }))
    .filter((x) => x.value);

  const spendByDay = Array.from(
    new Set(expenses.map((e) => e.date))
  )
    .sort()
    .map((d) => ({
      day: new Date(d).toLocaleDateString("en", {
        day: "numeric",
        month: "short",
      }),
      amount: expenses
        .filter((e) => e.date === d)
        .reduce((s, e) => s + e.amount, 0),
    }));

  const notify = (s: string) => {
    setToast(s);
    setTimeout(() => setToast(""), 2500);
  };

  const addExpense = () => {
    const amount = Number(newExpense.amount);

    if (
      !newExpense.title.trim() ||
      !amount ||
      amount <= 0 ||
      !newExpense.split.length
    ) {
      notify("Add a title, valid amount and participants.");
      return;
    }

    const e = {
      ...newExpense,
      id: crypto.randomUUID(),
      amount,
    };

    setExpenses((p) => [e, ...p]);
    setModal("");
    setNewExpense({
      ...newExpense,
      title: "",
      amount: "",
    });

    notify("Expense added and balances updated.");
  };

  const addStop = () => {
    if (!newStop.name.trim()) return;

    const index = Math.max(1, stops.length - 1);

    setStops((p) => [
      ...p.slice(0, index),
      { ...newStop, id: crypto.randomUUID() },
      ...p.slice(index),
    ]);

    setLegs((p) => [
      ...p.slice(0, index),
      newStop.mode,
      ...p.slice(index),
    ]);

    setNewStop({
      name: "",
      arrival: "",
      stay: "1 night",
      notes: "",
      mode: "Cab",
    });

    setModal("");
    notify("Stop added to the shared route.");
  };

  const nav = [
    ["Overview", ChartNoAxesCombined],
    ["Route planner", Route],
    ["Expenses", Receipt],
    ["Balances", Wallet],
    ["People", Users],
    ["Insights", Compass],
  ];

  const currency = (n: number) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: trip.currency || "INR",
      maximumFractionDigits: 0,
    }).format(n);

  const share = () => {
    navigator.clipboard?.writeText(
      `${location.origin}/join/${trip.join_code}`
    );
    notify("Invite link copied.");
  };

  return (
    <div className="min-h-screen">
      <header className="h-[72px] bg-white border-b border-[#e8eee8] flex items-center justify-between px-5 md:px-8 sticky top-0 z-30">
        <div className="flex items-center gap-3">
          <button
            className="md:hidden p-2"
            onClick={() => setMobile(!mobile)}
          >
            <Menu />
          </button>

          <div className="w-9 h-9 rounded-xl bg-[#1d5b48] text-white grid place-items-center font-extrabold">
            T
          </div>

          <span className="font-extrabold text-xl tracking-tight">
            trip<span className="text-[#4b9875]">split</span>
          </span>

          <span className="hidden sm:inline text-xs text-[#9aa59d] border-l pl-3 ml-2">
            TRAVEL TOGETHER. SETTLE FAIRLY.
          </span>
        </div>

        <div className="flex items-center gap-3">
          <button
            className="hidden sm:flex btn btn-light text-sm"
            onClick={share}
          >
            <Share2 size={16} /> Invite people
          </button>

          <div className="w-9 h-9 rounded-full bg-[#f5d7bd] grid place-items-center text-sm font-bold text-[#85533b]">
            A
          </div>
        </div>
      </header>

      <div className="max-w-[1440px] mx-auto flex">
        <aside
          className={`${
            mobile
              ? "fixed inset-y-[72px] left-0 z-20 shadow-xl"
              : "hidden"
          } md:block w-[245px] shrink-0 bg-[#fbfcfa] border-r border-[#e8eee8] min-h-[calc(100vh-72px)] p-5`}
        >
          <div className="text-[10px] tracking-[.18em] font-bold text-[#a0aaa3] mb-3 px-3">
            WORKSPACE
          </div>

          <div className="navitem active">
            <Compass size={17} /> My trips
            <span className="ml-auto text-xs">1</span>
          </div>

          <div className="mt-8 text-[10px] tracking-[.18em] font-bold text-[#a0aaa3] mb-3 px-3">
            YOUR TRIP
          </div>

          {nav.map(([label, Icon]) => (
            <button
              key={label as string}
              className={`navitem w-full ${
                tab === label ? "active" : ""
              }`}
              onClick={() => {
                setTab(label as string);
                setMobile(false);
              }}
            >
              <Icon size={17} />
              {label as string}
            </button>
          ))}

          <div className="mt-10 panel p-4 bg-[#f1f7f2] border-0 shadow-none">
            <div className="w-8 h-8 rounded-lg bg-white grid place-items-center text-[#1d5b48] mb-3">
              <Sparkles size={17} />
            </div>

            <b className="text-sm">Travel smarter</b>

            <p className="text-xs text-[#75837a] leading-5 mt-1">
              Keep every plan and payment in one place.
            </p>

            <button
              onClick={() =>
                notify("You're already using the TripSplit demo workspace.")
              }
              className="text-xs text-[#1d5b48] font-bold mt-3"
            >
              Explore features →
            </button>
          </div>

          <div className="absolute bottom-5 text-xs text-[#9aa59d] hidden md:block">
            TripSplit · Demo workspace
          </div>
        </aside>

        <main className="min-w-0 flex-1 p-4 md:p-8 lg:p-10">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-7">
            <div>
              <div className="flex items-center gap-2 text-xs text-[#8c9990] mb-2">
                My trips <span>/</span>
                <span className="text-[#1d5b48] font-bold">
                  Rajasthan escape
                </span>
                <span className="pill">Planning</span>
              </div>

              <h1 className="text-3xl md:text-[38px] font-extrabold">
                {tab === "Overview"
                  ? "Your trip at a glance"
                  : tab}
              </h1>

              <p className="text-sm text-[#849087] mt-1">
                {trip.origin}{" "}
                <span className="text-[#4b9875]">→</span>{" "}
                {trip.destination} · Dec 12–17, 2026
              </p>
            </div>

            <button
              className="btn btn-primary"
              onClick={() => setModal("expense")}
            >
              <Plus size={17} /> Add expense
            </button>
          </div>

          {tab === "Overview" && (
            <>
              <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
                {[
                  ["Total trip spend", currency(total), Receipt, "+ Live total"],
                  ["Your fair share", currency(amanFairShare), Wallet, "Across all expenses"],
                  ["Group members", String(trip.members.length), Users, "1 joined mid-trip"],
                  ["Route stops", String(stops.length), MapPin, "Multi-stop journey"],
                ].map(([label, value, Icon, sub]: any) => (
                  <div className="panel p-5" key={label}>
                    <div className="flex items-center justify-between text-sm text-[#829087]">
                      <span>{label}</span>
                      <Icon size={18} className="text-[#4b9875]" />
                    </div>

                    <div className="text-[26px] font-extrabold mt-3">
                      {value}
                    </div>

                    <div className="text-xs text-[#9aa59d] mt-1">
                      {sub}
                    </div>
                  </div>
                ))}
              </div>

              <div className="grid xl:grid-cols-[1.55fr_1fr] gap-5 mb-5">
                <section className="panel p-5 md:p-6">
                  <div className="flex justify-between items-start">
                    <div>
                      <h2 className="text-lg font-extrabold">
                        Your journey
                      </h2>
                      <p className="text-xs text-[#87938b] mt-1">
                        A route made for the whole crew
                      </p>
                    </div>

                    <button
                      onClick={() => setTab("Route planner")}
                      className="text-sm font-bold text-[#1d5b48]"
                    >
                      Edit route ↗
                    </button>
                  </div>

                  <div className="mt-7 relative">
                    {stops.map((s: any, i: number) => (
                      <div
                        className="flex gap-4 relative pb-6 last:pb-0"
                        key={s.id}
                      >
                        <div className="flex flex-col items-center">
                          <div
                            className={`w-8 h-8 rounded-full grid place-items-center text-xs font-bold ${
                              i === 0 || i === stops.length - 1
                                ? "bg-[#1d5b48] text-white"
                                : "bg-[#e5f3e9] text-[#1d5b48]"
                            }`}
                          >
                            {i === 0
                              ? "A"
                              : i === stops.length - 1
                                ? "B"
                                : i}
                          </div>

                          {i < stops.length - 1 && (
                            <div className="w-px flex-1 bg-[#dbe8dd] absolute top-8 bottom-0 left-4" />
                          )}
                        </div>

                        <div className="flex-1 flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <b className="text-sm">{s.name}</b>
                            <p className="text-xs text-[#87938b] mt-1">
                              {s.notes || s.stay || "Stop on your journey"}
                            </p>
                          </div>

                          <span className="text-xs text-[#9aa59d]">
                            {s.arrival
                              ? new Date(s.arrival).toLocaleDateString(
                                  "en",
                                  { month: "short", day: "numeric" }
                                )
                              : ""}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>

                <section className="panel p-5 md:p-6">
                  <div className="flex justify-between">
                    <div>
                      <h2 className="text-lg font-extrabold">
                        Expense breakdown
                      </h2>
                      <p className="text-xs text-[#87938b] mt-1">
                        Where the group is spending
                      </p>
                    </div>

                    <button
                      onClick={() => setTab("Insights")}
                      className="text-sm font-bold text-[#1d5b48]"
                    >
                      Details ↗
                    </button>
                  </div>

                  {spendByCategory.length ? (
                    <>
                      <div className="h-[190px] mt-2">
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie
                              data={spendByCategory}
                              dataKey="value"
                              nameKey="name"
                              innerRadius={52}
                              outerRadius={78}
                              paddingAngle={3}
                            >
                              {spendByCategory.map((x, i) => (
                                <Cell
                                  key={x.name}
                                  fill={colors[i % colors.length]}
                                />
                              ))}
                            </Pie>
                            <Tooltip
                              formatter={(v: any) => currency(Number(v))}
                            />
                          </PieChart>
                        </ResponsiveContainer>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        {spendByCategory.slice(0, 4).map((x, i) => (
                          <div
                            className="flex items-center gap-2 text-xs"
                            key={x.name}
                          >
                            <span
                              className="w-2 h-2 rounded-full"
                              style={{ background: colors[i] }}
                            />
                            <span className="text-[#7e8a82]">
                              {x.name}
                            </span>
                            <b className="ml-auto">
                              {currency(x.value)}
                            </b>
                          </div>
                        ))}
                      </div>
                    </>
                  ) : (
                    <p className="text-sm muted py-10">
                      Add expenses to see your breakdown.
                    </p>
                  )}
                </section>
              </div>

              <div className="grid xl:grid-cols-[1.35fr_1fr] gap-5">
                <section className="panel p-5">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h2 className="font-extrabold">
                        Recent expenses
                      </h2>
                      <p className="text-xs muted mt-1">
                        Latest group spending
                      </p>
                    </div>

                    <button
                      onClick={() => setTab("Expenses")}
                      className="text-sm font-bold text-[#1d5b48]"
                    >
                      View all ↗
                    </button>
                  </div>

                  <div className="space-y-1">
                    {expenses.slice(0, 4).map((e) => (
                      <div
                        key={e.id}
                        className="flex items-center gap-3 py-3 border-b last:border-0 border-[#f0f3f0]"
                      >
                        <div className="w-10 h-10 rounded-xl bg-[#edf5ef] text-[#39785b] grid place-items-center">
                          <Receipt size={17} />
                        </div>

                        <div className="min-w-0">
                          <b className="text-sm block truncate">
                            {e.title}
                          </b>
                          <span className="text-xs muted">
                            {e.paidBy} paid · {e.category}
                          </span>
                        </div>

                        <b className="ml-auto text-sm">
                          {currency(e.amount)}
                        </b>
                      </div>
                    ))}
                  </div>
                </section>

                <section className="panel p-5">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="font-extrabold">
                        Who owes whom
                      </h2>
                      <p className="text-xs muted mt-1">
                        Simplified settlement preview
                      </p>
                    </div>

                    <button
                      onClick={() => setTab("Balances")}
                      className="text-sm font-bold text-[#1d5b48]"
                    >
                      All balances ↗
                    </button>
                  </div>

                  {settlements.length ? (
                    settlements.slice(0, 3).map((s, i) => (
                      <div
                        key={i}
                        className="flex items-center gap-2 py-4 border-b last:border-0 border-[#f0f3f0] text-sm"
                      >
                        <span className="font-bold">{s.fromName}</span>
                        <ArrowUpRight
                          size={15}
                          className="text-[#9aa59d]"
                        />
                        <span className="font-bold">{s.toName}</span>
                        <b className="ml-auto">{currency(s.amount)}</b>
                      </div>
                    ))
                  ) : (
                    <p className="text-sm muted py-8">
                      Everyone is settled up!
                    </p>
                  )}
                </section>
              </div>
            </>
          )}

          {tab === "Route planner" && (
            <section className="panel p-5 md:p-7">
              <div className="flex flex-wrap justify-between gap-3">
                <div>
                  <h2 className="text-xl font-extrabold">The route</h2>
                  <p className="text-sm muted mt-1">
                    Add stops and choose how you travel between them.
                  </p>
                </div>

                <button
                  className="btn btn-primary"
                  onClick={() => setModal("stop")}
                >
                  <Plus size={16} /> Add stop
                </button>
              </div>

              <div className="mt-8 space-y-3">
                {stops.map((s: any, i: number) => (
                  <div key={s.id}>
                    <div className="flex gap-4 items-center p-4 rounded-2xl bg-[#f8faf7] border border-[#edf1ed]">
                      <div className="w-10 h-10 rounded-xl bg-[#e3f2e8] text-[#1d5b48] grid place-items-center">
                        <MapPin size={18} />
                      </div>

                      <div className="flex-1">
                        <b>{s.name}</b>
                        <p className="text-xs muted mt-1">
                          {s.notes || "No notes added"} ·{" "}
                          {s.stay || "Stay not set"}
                        </p>
                      </div>

                      <span className="text-xs muted">
                        {s.arrival
                          ? new Date(s.arrival).toLocaleDateString()
                          : "Date TBD"}
                      </span>

                      <button
                        onClick={() =>
                          setStops((p) =>
                            p.filter((x: any) => x.id !== s.id)
                          )
                        }
                        className="text-[#a2aaa4] hover:text-red-500"
                      >
                        <X size={16} />
                      </button>
                    </div>

                    {i < stops.length - 1 && (
                      <div className="ml-9 pl-5 py-2 border-l-2 border-dashed border-[#c9ddcf] flex items-center gap-3">
                        <select
                          className="field max-w-[210px] text-xs"
                          value={legs[i] || "Cab"}
                          onChange={(e) =>
                            setLegs((p) =>
                              p.map((x, j) =>
                                j === i ? e.target.value : x
                              )
                            )
                          }
                        >
                          {modes.map((m) => (
                            <option key={m}>{m}</option>
                          ))}
                        </select>

                        <span className="text-xs muted">
                          to {stops[i + 1]?.name}
                        </span>
                      </div>
                    )}
                  </div>
                ))}
              </div>

              <p className="text-xs muted mt-6">
                Route edits are reflected in this demo workspace. Sign in to
                persist and sync trips with MongoDB.
              </p>
            </section>
          )}

          {tab === "Expenses" && (
            <section className="panel p-5 md:p-7">
              <div className="flex justify-between items-center mb-5">
                <div>
                  <h2 className="text-xl font-extrabold">
                    Group expenses
                  </h2>
                  <p className="text-sm muted mt-1">
                    {expenses.length} expenses · {currency(total)} total
                  </p>
                </div>

                <button
                  className="btn btn-primary"
                  onClick={() => setModal("expense")}
                >
                  <Plus size={16} /> Add expense
                </button>
              </div>

              <div className="flex gap-2 mb-4">
                <input
                  className="field max-w-sm"
                  placeholder="Search expenses..."
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-xs text-[#87938b] border-b">
                      <th className="py-3">EXPENSE</th>
                      <th>CATEGORY</th>
                      <th>PAID BY</th>
                      <th>DATE</th>
                      <th className="text-right">AMOUNT</th>
                    </tr>
                  </thead>

                  <tbody>
                    {expenses
                      .filter((e) =>
                        e.title
                          .toLowerCase()
                          .includes(query.toLowerCase())
                      )
                      .map((e) => (
                        <tr
                          key={e.id}
                          className="border-b last:border-0 border-[#f0f3f0]"
                        >
                          <td className="py-4 font-bold">
                            {e.title}
                            {e.fixed && (
                              <span className="pill ml-2">Fixed</span>
                            )}
                            <div className="text-xs muted font-normal mt-1">
                              Split: {e.split.join(", ")}
                            </div>
                          </td>

                          <td>{e.category}</td>
                          <td>{e.paidBy}</td>
                          <td>{e.date}</td>
                          <td className="text-right font-bold">
                            {currency(e.amount)}
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {tab === "Balances" && (
            <section className="grid lg:grid-cols-2 gap-5">
              <div className="panel p-6">
                <h2 className="text-xl font-extrabold">
                  Member balances
                </h2>
                <p className="text-sm muted mt-1">
                  Positive means they are owed. Negative means they owe.
                </p>

                {balances.map((b) => (
                  <div
                    key={b.name}
                    className="flex items-center py-4 border-b last:border-0"
                  >
                    <div className="w-9 h-9 rounded-full bg-[#eaf4ed] text-[#1d5b48] grid place-items-center font-bold">
                      {b.name[0]}
                    </div>

                    <b className="ml-3 text-sm">{b.name}</b>

                    <span
                      className={`ml-auto font-extrabold ${
                        b.balance >= 0
                          ? "text-[#277a56]"
                          : "text-[#d36d58]"
                      }`}
                    >
                      {b.balance >= 0 ? "+" : "−"}
                      {currency(Math.abs(b.balance))}
                    </span>
                  </div>
                ))}
              </div>

              <div className="panel p-6">
                <h2 className="text-xl font-extrabold">
                  Suggested settlements
                </h2>
                <p className="text-sm muted mt-1">
                  Minimum transfers to settle everyone.
                </p>

                {settlements.length ? (
                  settlements.map((s, i) => (
                    <div
                      key={i}
                      className="my-4 p-4 rounded-xl bg-[#f5f8f4] flex items-center gap-3"
                    >
                      <div className="flex-1">
                        <b>{s.fromName}</b>
                        <div className="text-xs muted">
                          pays {s.toName}
                        </div>
                      </div>

                      <b className="text-[#1d5b48]">
                        {currency(s.amount)}
                      </b>
                    </div>
                  ))
                ) : (
                  <p className="muted py-8">
                    No payments needed. Everyone is settled!
                  </p>
                )}

                <p className="text-xs muted mt-5">
                  Settlement calculations use integer cents and
                  deterministic debt simplification.
                </p>
              </div>
            </section>
          )}

          {tab === "People" && (
            <section className="panel p-6">
              <div className="flex justify-between">
                <div>
                  <h2 className="text-xl font-extrabold">
                    Trip members
                  </h2>
                  <p className="text-sm muted mt-1">
                    Manage who is part of this journey.
                  </p>
                </div>

                <button
                  className="btn btn-primary"
                  onClick={share}
                >
                  <Share2 size={16} /> Invite
                </button>
              </div>

              {trip.members.map((m: any) => (
                <div
                  key={m.id}
                  className="flex items-center gap-3 py-4 border-b last:border-0"
                >
                  <div className="w-10 h-10 rounded-full bg-[#eaf4ed] text-[#1d5b48] grid place-items-center font-bold">
                    {m.name[0]}
                  </div>

                  <div>
                    <b className="text-sm">{m.name}</b>
                    <div className="text-xs muted">
                      {m.role} · joined {m.joined_at || "at trip start"}
                    </div>
                  </div>

                  <span className="pill ml-auto">{m.status}</span>
                </div>
              ))}
            </section>
          )}

          {tab === "Insights" && (
            <div className="grid lg:grid-cols-2 gap-5">
              <section className="panel p-6">
                <h2 className="font-extrabold text-lg">
                  Spending by day
                </h2>
                <p className="text-xs muted mt-1">
                  Daily group expense trend
                </p>

                <div className="h-[280px] mt-5">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={spendByDay}>
                      <CartesianGrid
                        strokeDasharray="3 3"
                        vertical={false}
                        stroke="#edf1ed"
                      />
                      <XAxis
                        dataKey="day"
                        tickLine={false}
                        axisLine={false}
                      />
                      <YAxis tickLine={false} axisLine={false} />
                      <Tooltip
                        formatter={(v: any) => currency(Number(v))}
                      />
                      <Bar
                        dataKey="amount"
                        fill="#4b9875"
                        radius={[7, 7, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </section>

              <section className="panel p-6">
                <h2 className="font-extrabold text-lg">
                  Category breakdown
                </h2>
                <p className="text-xs muted mt-1">
                  Where your budget went
                </p>

                <div className="h-[280px] mt-5">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={spendByCategory}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={65}
                        outerRadius={105}
                        paddingAngle={4}
                      >
                        {spendByCategory.map((x, i) => (
                          <Cell
                            key={x.name}
                            fill={colors[i % colors.length]}
                          />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(v: any) => currency(Number(v))}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </section>

              <section className="panel p-6 lg:col-span-2">
                <h2 className="font-extrabold text-lg">
                  Paid vs consumed
                </h2>
                <p className="text-xs muted mt-1">
                  Net balance for every participant
                </p>

                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-5">
                  {balances.map((b) => (
                    <div
                      className="rounded-xl bg-[#f6f8f5] p-4"
                      key={b.name}
                    >
                      <div className="text-xs muted">{b.name}</div>

                      <div
                        className={`text-xl font-extrabold mt-2 ${
                          b.balance >= 0
                            ? "text-[#277a56]"
                            : "text-[#d36d58]"
                        }`}
                      >
                        {b.balance >= 0 ? "+" : "−"}
                        {currency(Math.abs(b.balance))}
                      </div>

                      <div className="text-xs muted mt-1">
                        {b.balance >= 0
                          ? "Net receivable"
                          : "Net payable"}
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}

          <footer className="text-center text-xs text-[#a0aaa3] py-8">
            Made for the moments that matter · TripSplit
          </footer>
        </main>
      </div>

      {modal && (
        <div
          className="fixed inset-0 z-50 bg-[#13231d]/35 backdrop-blur-sm grid place-items-center p-4"
          onClick={() => setModal("")}
        >
          <div
            className="bg-white w-full max-w-lg rounded-3xl p-6 md:p-7 shadow-2xl max-h-[90vh] overflow-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center mb-5">
              <div>
                <h2 className="text-xl font-extrabold">
                  {modal === "expense"
                    ? "Add an expense"
                    : "Add a route stop"}
                </h2>
                <p className="text-xs muted mt-1">
                  {modal === "expense"
                    ? "Keep the group spend up to date."
                    : "Add another destination to your journey."}
                </p>
              </div>

              <button onClick={() => setModal("")}>
                <X />
              </button>
            </div>

            {modal === "expense" ? (
              <div className="space-y-4">
                <label className="block text-sm font-bold">
                  Expense name
                  <input
                    className="field mt-1.5 font-normal"
                    placeholder="e.g. Dinner at rooftop cafe"
                    value={newExpense.title}
                    onChange={(e) =>
                      setNewExpense({
                        ...newExpense,
                        title: e.target.value,
                      })
                    }
                  />
                </label>

                <div className="grid grid-cols-2 gap-3">
                  <label className="text-sm font-bold">
                    Amount
                    <input
                      type="number"
                      min="0"
                      className="field mt-1.5 font-normal"
                      placeholder="0.00"
                      value={newExpense.amount}
                      onChange={(e) =>
                        setNewExpense({
                          ...newExpense,
                          amount: e.target.value,
                        })
                      }
                    />
                  </label>

                  <label className="text-sm font-bold">
                    Category
                    <select
                      className="field mt-1.5 font-normal"
                      value={newExpense.category}
                      onChange={(e) =>
                        setNewExpense({
                          ...newExpense,
                          category: e.target.value,
                        })
                      }
                    >
                      {categories.map((c) => (
                        <option key={c}>{c}</option>
                      ))}
                    </select>
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <label className="text-sm font-bold">
                    Paid by
                    <select
                      className="field mt-1.5 font-normal"
                      value={newExpense.paidBy}
                      onChange={(e) =>
                        setNewExpense({
                          ...newExpense,
                          paidBy: e.target.value,
                        })
                      }
                    >
                      {names.map((n: string) => (
                        <option key={n}>{n}</option>
                      ))}
                    </select>
                  </label>

                  <label className="text-sm font-bold">
                    Date
                    <input
                      type="date"
                      className="field mt-1.5 font-normal"
                      value={newExpense.date}
                      onChange={(e) =>
                        setNewExpense({
                          ...newExpense,
                          date: e.target.value,
                        })
                      }
                    />
                  </label>
                </div>

                <div>
                  <div className="text-sm font-bold mb-2">
                    Split between
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    {names.map((n: string) => (
                      <label
                        key={n}
                        className="flex gap-2 items-center text-sm bg-[#f7f9f6] rounded-xl p-3"
                      >
                        <input
                          type="checkbox"
                          checked={newExpense.split.includes(n)}
                          onChange={(e) =>
                            setNewExpense({
                              ...newExpense,
                              split: e.target.checked
                                ? [...newExpense.split, n]
                                : newExpense.split.filter(
                                    (x) => x !== n
                                  ),
                            })
                          }
                        />
                        {n}
                      </label>
                    ))}
                  </div>
                </div>

                <label className="flex gap-2 items-center text-sm">
                  <input
                    type="checkbox"
                    checked={newExpense.fixed}
                    onChange={(e) =>
                      setNewExpense({
                        ...newExpense,
                        fixed: e.target.checked,
                      })
                    }
                  />
                  Fixed / upfront cost
                </label>

                <button
                  className="btn btn-primary w-full"
                  onClick={addExpense}
                >
                  Save expense <Check size={16} />
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <label className="block text-sm font-bold">
                  Place name
                  <input
                    className="field mt-1.5 font-normal"
                    placeholder="e.g. Jodhpur"
                    value={newStop.name}
                    onChange={(e) =>
                      setNewStop({
                        ...newStop,
                        name: e.target.value,
                      })
                    }
                  />
                </label>

                <div className="grid grid-cols-2 gap-3">
                  <label className="text-sm font-bold">
                    Arrival
                    <input
                      type="datetime-local"
                      className="field mt-1.5 font-normal"
                      value={newStop.arrival}
                      onChange={(e) =>
                        setNewStop({
                          ...newStop,
                          arrival: e.target.value,
                        })
                      }
                    />
                  </label>

                  <label className="text-sm font-bold">
                    Stay duration
                    <input
                      className="field mt-1.5 font-normal"
                      value={newStop.stay}
                      onChange={(e) =>
                        setNewStop({
                          ...newStop,
                          stay: e.target.value,
                        })
                      }
                    />
                  </label>
                </div>

                <label className="block text-sm font-bold">
                  Travel mode to next stop
                  <select
                    className="field mt-1.5 font-normal"
                    value={newStop.mode}
                    onChange={(e) =>
                      setNewStop({
                        ...newStop,
                        mode: e.target.value,
                      })
                    }
                  >
                    {modes.map((m) => (
                      <option key={m}>{m}</option>
                    ))}
                  </select>
                </label>

                <label className="block text-sm font-bold">
                  Notes
                  <textarea
                    className="field mt-1.5 font-normal"
                    rows={3}
                    value={newStop.notes}
                    onChange={(e) =>
                      setNewStop({
                        ...newStop,
                        notes: e.target.value,
                      })
                    }
                  />
                </label>

                <button
                  className="btn btn-primary w-full"
                  onClick={addStop}
                >
                  Add to route <Plus size={16} />
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-5 right-5 z-[60] bg-[#183e30] text-white rounded-xl px-5 py-3 shadow-xl text-sm font-semibold">
          {toast}
        </div>
      )}
    </div>
  );
}