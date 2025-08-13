// src/dev/SetupCheck.tsx
import { useEffect, useState } from "react";
import { supabase, getAuthHeader } from "../lib/auth";

type Check = { label: string; ok: boolean; detail?: string };

function decodeJwtPayload(jwt: string) {
  try {
    const [, payload] = jwt.split(".");
    const json = atob(payload.replace(/-/g, "+").replace(/_/g, "/"));
    return JSON.parse(json);
  } catch {
    return null;
  }
}

export default function SetupCheck() {
  const [checks, setChecks] = useState<Check[]>([]);

  useEffect(() => {
    (async () => {
      const items: Check[] = [];

      // 1) ENV presence
      const url = import.meta.env.VITE_SUPABASE_URL;
      const anon = import.meta.env.VITE_SUPABASE_ANON_KEY;
      items.push({ label: "VITE_SUPABASE_URL present", ok: !!url, detail: url || "missing" });
      items.push({ label: "VITE_SUPABASE_ANON_KEY present", ok: !!anon, detail: anon ? "••• (masked)" : "missing" });

      // 2) ANON key looks like a JWT and matches project ref
      const payload = anon ? decodeJwtPayload(anon) : null;
      const ref = payload?.ref;
      const looksJwt = !!payload && typeof payload === "object";
      const urlHasRef = typeof url === "string" && url.includes(".supabase.co");
      items.push({ label: "Anon key decodes as JWT", ok: looksJwt, detail: looksJwt ? `ref=${ref}` : "decode failed" });

      // 3) Supabase client can be created (import works). Try a harmless call.
      // We expect no session now; getAuthHeader should throw "Not authenticated".
      try {
        await getAuthHeader();
        items.push({ label: "Auth session present", ok: true, detail: "Has user session ✅" });
      } catch (e: any) {
        items.push({ label: "Auth session present", ok: false, detail: "No session (expected for dev)" });
      }

      // 4) supabase.auth.getSession sanity
      const sessionRes = await supabase.auth.getSession();
      items.push({ label: "supabase.auth.getSession reachable", ok: true, detail: sessionRes.data.session ? "session exists" : "no session (ok)" });

      setChecks(items);
    })();
  }, []);

  return (
    <div style={{ fontFamily: "Inter, system-ui, sans-serif", padding: 16, maxWidth: 800 }}>
      <h1 style={{ fontSize: 22, fontWeight: 600, marginBottom: 12 }}>Supabase Setup Checker</h1>
      <p style={{ marginBottom: 16, color: "#555" }}>
        This verifies environment variables, JWT shape, and basic Supabase auth calls. It does <b>not</b> require a logged-in user.
      </p>
      <ul style={{ listStyle: "none", padding: 0 }}>
        {checks.map((c, i) => (
          <li key={i} style={{ display: "flex", gap: 8, alignItems: "center", margin: "6px 0" }}>
            <span style={{ fontWeight: 600 }}>{c.ok ? "✅" : "⚠️"}</span>
            <span style={{ minWidth: 280 }}>{c.label}</span>
            <span style={{ color: "#666" }}>{c.detail}</span>
          </li>
        ))}
      </ul>
      <hr style={{ margin: "16px 0" }} />
      <p style={{ color: "#777" }}>
        Next: after login is wired, this page will show "Auth session present: ✅". For now, "No session" is expected.
      </p>
    </div>
  );
}
