import { getSupabaseClient } from "@/lib/supabaseClient";

export type CronJob = {
  jobid: number; schedule: string; command: string;
  nodename: string | null; nodeport: number | null;
  database: string | null; username: string | null; active: boolean;
};

export type CronRun = {
  runid: number; jobid: number; status: string | null;
  return_message: string | null; started_at: string | null; finished_at: string | null;
};

export const CronService = {
  async listJobs(): Promise<CronJob[]> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase.rpc("cron_list_jobs");
    if (error) throw error;
    return data ?? [];
  },
  async lastRuns(jobid: number, limit = 20): Promise<CronRun[]> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase.rpc("cron_job_last_runs", { p_jobid: jobid, p_limit: limit });
    if (error) throw error;
    return data ?? [];
  },
  async updateJob(jobid: number, schedule: string, active: boolean): Promise<void> {
    const supabase = getSupabaseClient();
    const { error } = await supabase.rpc("cron_update_job", { p_jobid: jobid, p_schedule: schedule, p_active: active });
    if (error) throw error;
  },
  async runEdgeFunction(name: string): Promise<void> {
    const supabase = getSupabaseClient();
    // optional gate via SQL rpc (returns ack), then actually invoke:
    await supabase.rpc("invoke_edge_function_now", { p_function: name });
    const { error } = await supabase.functions.invoke(name, { body: {} });
    if (error) throw error;
  },
};
