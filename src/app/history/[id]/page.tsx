"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { useData } from "@/components/DataProvider";
import { useDelete } from "@/components/forms";
import { Results } from "@/components/Results";
import { Empty, Header } from "@/components/ui";
import { day } from "@/lib/stats";
import { MODES } from "@/lib/types";

export default function SessionPage() {
  const { id } = useParams<{ id: string }>();
  const { sessions } = useData();
  const router = useRouter();
  const destroy = useDelete();
  const session = sessions.find((s) => s.id === id);
  if (!session) return <Empty title="That result could not be found"><Link className="btn" href="/history">Back to history</Link></Empty>;

  // Same title and subject counts as another attempt at the same review.
  const attempts = sessions.filter((s) => s.title === session.title && s.subjectId === session.subjectId);

  return (
    <div className="stack">
      <Header title={`${MODES[session.mode]} · ${day(session.createdAt)}`}>
        <Link className="btn-soft" href="/history">Back</Link>
        <button className="btn-danger" onClick={async () => { if (await destroy("sessions", session.id, session.title)) router.replace("/history"); }}><Trash2 size={16} /> Delete</button>
      </Header>
      <Results key={session.id} session={session} savedId={session.id} />
      {attempts.length > 1 && (
        <section className="card">
          <h2 className="mb-2">Compare attempts</h2>
          <table className="w-full text-left text-sm">
            <thead><tr><th scope="col">Date</th><th scope="col">Score</th><th scope="col">Correct</th><th scope="col">Change</th></tr></thead>
            <tbody>
              {attempts.map((a, i) => {
                const previous = attempts[i + 1];
                const change = previous ? a.score - previous.score : null;
                return (
                  <tr key={a.id} className={a.id === session.id ? "font-bold text-deep" : ""}>
                    <td><Link href={`/history/${a.id}`}>{new Date(a.createdAt).toLocaleString()}</Link></td>
                    <td>{a.score}%</td>
                    <td>{a.correct}/{a.total}</td>
                    <td>{change === null ? "–" : `${change > 0 ? "+" : ""}${change}%`}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>
      )}
    </div>
  );
}
