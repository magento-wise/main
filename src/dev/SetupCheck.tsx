import { useEffect, useState } from "react";
import { supabase } from "../lib/auth";

export default function SetupCheck() {
  const [session, setSession] = useState("checking...");
  const url = import.meta.env.VITE_SUPABASE_URL;
  const anon = !!import.meta.env.VITE_SUPABASE_ANON_KEY;
  const api = import.meta.env.VITE_API_URL ?? `${url}/functions/v1`;

  useEffect(() => {
    (async () => {
      const { data, error } = await supabase.auth.getSession();
      setSession(error ? `error: ${error.message}` : data.session ? "present" : "none");
    })();
  }, []);

  return (
    <div style={{ padding: 16, border: "1px solid #ddd", borderRadius: 8, marginBottom: 16 }}>
      <h2>Supabase Setup Checker</h2>
      <div>VITE_SUPABASE_URL: {url}</div>
      <div>Anon key present: {anon ? "yes" : "no"}</div>
      <div>Functions base: {api}</div>
      <div>Auth session: {session}</div>
      <p style={{ marginTop: 8, color: "#666" }}>
        "none" is expected until you implement/login.
      </p>
    </div>
  );
}
