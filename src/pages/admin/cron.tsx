import { useEffect, useMemo, useState } from "react";
import { getSupabaseClient } from "@/lib/supabaseClient";
import { isOwner } from "@/lib/access";
import { CronService, type CronJob, type CronRun } from "@/services/cron";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";

export default function AdminCronDashboard() {
  const supabase = getSupabaseClient();
  const [authChecked, setAuthChecked] = useState(false);
  const [allowed, setAllowed] = useState(false);
  const { toast } = useToast();

  const [jobs, setJobs] = useState<CronJob[]>([]);
  const [filter, setFilter] = useState("");
  const [selected, setSelected] = useState<CronJob | null>(null);
  const [runs, setRuns] = useState<CronRun[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      setAllowed(isOwner(data.user));
      setAuthChecked(true);
    });
  }, []);

  useEffect(() => {
    if (!allowed) return;
    (async () => {
      setLoading(true);
      try { 
        setJobs(await CronService.listJobs()); 
        toast({
          title: "Success",
          description: "Cron jobs loaded successfully",
        });
      } catch (error) {
        toast({
          title: "Error",
          description: "Failed to load cron jobs",
          variant: "destructive",
        });
      } finally { 
        setLoading(false); 
      }
    })();
  }, [allowed]);

  const filtered = useMemo(() => {
    const q = filter.trim().toLowerCase();
    if (!q) return jobs;
    return jobs.filter(j =>
      String(j.jobid).includes(q) ||
      (j.command ?? "").toLowerCase().includes(q) ||
      (j.schedule ?? "").toLowerCase().includes(q)
    );
  }, [jobs, filter]);

  async function openJob(j: CronJob) {
    setSelected(j);
    try { 
      setRuns(await CronService.lastRuns(j.jobid, 20)); 
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to load job runs",
        variant: "destructive",
      });
    }
  }

  async function saveJob() {
    if (!selected) return;
    setSaving(true);
    try {
      await CronService.updateJob(selected.jobid, selected.schedule, selected.active);
      // refresh in list
      setJobs(prev => prev.map(j => j.jobid === selected.jobid ? { ...selected } as CronJob : j));
      toast({
        title: "Success",
        description: "Job updated successfully",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update job",
        variant: "destructive",
      });
    } finally { 
      setSaving(false); 
    }
  }

  async function runEdgeFunction(name: string) {
    try {
      await CronService.runEdgeFunction(name);
      toast({
        title: "Success",
        description: `Edge function ${name} triggered successfully`,
      });
    } catch (error) {
      toast({
        title: "Error",
        description: `Failed to trigger ${name}`,
        variant: "destructive",
      });
    }
  }

  if (!authChecked) return null;
  if (!allowed) {
    return (
      <div className="mx-auto max-w-xl p-6 text-center">
        <h1 className="text-2xl font-semibold">Not authorized</h1>
        <p className="text-muted-foreground mt-2">This page is only available to the owner.</p>
      </div>
    );
  }

  const total = jobs.length;
  const active = jobs.filter(j => j.active).length;

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Cron Jobs</h1>
        <div className="flex gap-2">
          <Input placeholder="Search jobs…" value={filter} onChange={(e) => setFilter(e.target.value)} className="w-64" />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader>
            <CardTitle>Total Jobs</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl">{total}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Active</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl text-green-600">{active}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Disabled</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl text-gray-500">{total - active}</div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>All Jobs</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          {loading ? (
            <div className="text-center py-8">Loading cron jobs...</div>
          ) : (
            <table className="min-w-full text-sm">
              <thead className="text-left text-muted-foreground">
                <tr>
                  <th className="py-2 pr-4">ID</th>
                  <th className="py-2 pr-4">Command</th>
                  <th className="py-2 pr-4">Schedule</th>
                  <th className="py-2 pr-4">Active</th>
                  <th className="py-2 pr-4">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(j => (
                  <tr key={j.jobid} className="border-t hover:bg-muted/30">
                    <td className="py-2 pr-4 font-mono">{j.jobid}</td>
                    <td className="py-2 pr-4">
                      <div className="max-w-xl truncate">{j.command}</div>
                    </td>
                    <td className="py-2 pr-4 font-mono text-xs">{j.schedule}</td>
                    <td className="py-2 pr-4">
                      {j.active ? <Badge className="bg-green-100 text-green-800">Active</Badge> : <Badge variant="secondary">Paused</Badge>}
                    </td>
                    <td className="py-2 pr-4">
                      <div className="flex gap-2">
                        <Button variant="secondary" size="sm" onClick={() => openJob(j)}>Inspect</Button>
                        {/* Optional shortcut: if command contains an Edge Function name */}
                        {(j.command || "").includes("youtube-monitor") && (
                          <Button size="sm" onClick={() => runEdgeFunction("youtube-monitor")}>Run now</Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <td className="py-6 text-muted-foreground" colSpan={5}>
                      {loading ? "Loading..." : "No jobs found."}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>

      <Dialog open={!!selected} onOpenChange={(v) => !v && setSelected(null)}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>Job #{selected?.jobid}</DialogTitle>
          </DialogHeader>

          {selected && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-3">
                <Label>Command</Label>
                <Textarea value={selected.command ?? ""} readOnly className="h-24" />

                <div className="space-y-2">
                  <Label>Schedule (cron)</Label>
                  <Input
                    value={selected.schedule}
                    onChange={(e) => setSelected({ ...selected, schedule: e.target.value })}
                    className="font-mono"
                  />
                </div>

                <div className="flex items-center gap-2">
                  <Switch
                    checked={selected.active}
                    onCheckedChange={(v) => setSelected({ ...selected, active: v })}
                  />
                  <span>{selected.active ? "Active" : "Paused"}</span>
                </div>

                <div className="flex gap-2">
                  <Button disabled={saving} onClick={saveJob}>
                    {saving ? "Saving..." : "Save"}
                  </Button>
                </div>
              </div>

              <div>
                <div className="text-sm font-medium mb-2">Recent Runs</div>
                <div className="h-64 overflow-auto rounded border">
                  <table className="w-full text-xs">
                    <thead className="text-left text-muted-foreground sticky top-0 bg-background">
                      <tr>
                        <th className="py-1 px-2">Started</th>
                        <th className="py-1 px-2">Finished</th>
                        <th className="py-1 px-2">Status</th>
                        <th className="py-1 px-2">Message</th>
                      </tr>
                    </thead>
                    <tbody>
                      {runs.map(r => (
                        <tr key={r.runid} className="border-t">
                          <td className="py-1 px-2">{r.started_at ? new Date(r.started_at).toLocaleString() : "-"}</td>
                          <td className="py-1 px-2">{r.finished_at ? new Date(r.finished_at).toLocaleString() : "-"}</td>
                          <td className="py-1 px-2">
                            {r.status?.toLowerCase() === "succeeded" ? 
                              <Badge className="bg-green-100 text-green-800">OK</Badge> : 
                              <Badge variant="destructive">{r.status ?? "?"}</Badge>
                            }
                          </td>
                          <td className="py-1 px-2 max-w-[260px] truncate">{r.return_message ?? "-"}</td>
                        </tr>
                      ))}
                      {runs.length === 0 && (
                        <tr>
                          <td className="py-4 px-2 text-muted-foreground" colSpan={4}>No runs</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          <DialogFooter>
            {selected?.command?.includes("cron-youtube-scan") && (
              <Button variant="secondary" onClick={() => runEdgeFunction("cron-youtube-scan")}>
                Run YouTube Scan
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
