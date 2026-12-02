"use client";

import { CuteHeart } from "@/components/Cute";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { BarChart3, BookOpen, FileText, History, Home, ListChecks, LogOut, Menu, Settings as Cog, X } from "lucide-react";
import { firebaseConfigured } from "@/lib/firebase";
import { WELCOME_KEY } from "@/lib/love";
import { useAuth } from "./AuthProvider";
import { DataProvider } from "./DataProvider";
import { MyFace } from "./MyFace";
import { Form, Skeleton, UiProvider } from "./ui";

const NAV = [
  { href: "/", label: "Dashboard", icon: Home },
  { href: "/subjects", label: "My Subjects", icon: BookOpen },
  { href: "/notes", label: "My Notes", icon: FileText },
  { href: "/quizzes", label: "Quizzes & Exams", icon: ListChecks },
  { href: "/history", label: "Review History", icon: History },
  { href: "/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/settings", label: "Settings", icon: Cog },
];

function SignIn() {
  const { signIn } = useAuth();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  return (
    <main className="grid min-h-screen place-items-center p-4">
      <div className="card w-full max-w-sm text-center">
        <div className="flex justify-center"><MyFace winking /></div>
        <h1 className="mb-3 text-deep">Study with Love <CuteHeart /></h1>
        <Form
          submit="Sign in"
          onSave={async () => {
            setError("");
            sessionStorage.setItem(WELCOME_KEY, "1");
            await signIn(username, password).catch((e) =>
              setError(`Sign in failed. Check your username and password. (${e.code ?? e.message})`),
            );
          }}
        >
          <input className="field" aria-label="Username" placeholder="Username" autoComplete="username" required value={username} onChange={(e) => setUsername(e.target.value)} />
          <input className="field" type="password" aria-label="Password" placeholder="Password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        </Form>
        {error && <p className="mt-2 text-sm font-bold text-red-700" role="alert">{error}</p>}
      </div>
    </main>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const { user, loading, logOut } = useAuth();
  const path = usePathname();
  const [open, setOpen] = useState(false);

  if (!firebaseConfigured) {
    return <p className="card m-6">Firebase keys are missing. Fill in <code>.env</code> (see <code>.env.example</code>) and restart the dev server.</p>;
  }
  if (loading) return <div className="p-6"><Skeleton /></div>;
  if (!user) return <SignIn />;

  return (
    <UiProvider>
      <div className="lg:flex">
        <header className="flex items-center justify-between bg-soft/60 px-4 py-3 lg:hidden">
          <Link href="/" className="font-extrabold text-deep">Study with Love <CuteHeart /></Link>
          <button onClick={() => setOpen(!open)} aria-expanded={open} aria-label="Menu">{open ? <X /> : <Menu />}</button>
        </header>
        <aside className={`${open ? "block" : "hidden"} bg-soft/60 p-3 lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-60 lg:shrink-0 lg:flex-col lg:overflow-y-auto`}>
          <Link href="/" className="mb-3 hidden flex-col items-center text-xl font-extrabold text-deep lg:flex">
            <MyFace size={80} winking />
            Study with Love <CuteHeart />
          </Link>
          <nav className="flex flex-col gap-1">
            {NAV.map(({ href, label, icon: Icon }) => {
              const active = href === "/" ? path === "/" : path.startsWith(href);
              return (
                <Link key={href} href={href} onClick={() => setOpen(false)} aria-current={active ? "page" : undefined}
                  className={`flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-bold transition ${active ? "bg-deep text-white" : "hover:bg-white"}`}>
                  <Icon size={18} aria-hidden="true" /> {label}
                </Link>
              );
            })}
            <button onClick={() => logOut()} className="flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-bold hover:bg-white">
              <LogOut size={18} aria-hidden="true" /> Sign out
            </button>
          </nav>
        </aside>
        <main className="mx-auto w-full max-w-6xl min-w-0 p-4 sm:p-6">
          <DataProvider>{children}</DataProvider>
        </main>
      </div>
    </UiProvider>
  );
}
