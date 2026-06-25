import Link from "next/link";
import styles from "@/styles/dashboard.module.css";

export async function getServerSideProps({ req }) {
  const proto = req.headers["x-forwarded-proto"] || "http";
  const host = req.headers.host;
  const base = `${proto}://${host}`;

  const [data, cowork] = await Promise.all([
    fetch(`${base}/api/dashboard/data`).then((r) => r.ok ? r.json() : null).catch(() => null),
    fetch(`${base}/api/cowork/data`).then((r) => r.ok ? r.json() : null).catch(() => null),
  ]);

  return { props: { data, cowork } };
}

function fmt(iso) {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleString("en-CA", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
  } catch { return iso; }
}

function fmtDur(ms) {
  if (!ms) return null;
  return ms < 60000 ? `${Math.round(ms / 1000)}s` : `${Math.round(ms / 60000)}m`;
}

function statusBadge(task) {
  if (!task.enabled) return <span className={`${styles.badge} ${styles.badgeGray}`}>Disabled</span>;
  if (task.consecutiveErrors > 2) return <span className={`${styles.badge} ${styles.badgeRed}`}>Error ×{task.consecutiveErrors}</span>;
  if (task.lastStatus === "ok") return <span className={`${styles.badge} ${styles.badgeGreen}`}>OK</span>;
  if (task.lastStatus === "error") return <span className={`${styles.badge} ${styles.badgeRed}`}>Error</span>;
  return <span className={`${styles.badge} ${styles.badgeAmber}`}>Pending</span>;
}

function Stat({ label, value }) {
  return (
    <div className={styles.stat}>
      <div className={styles.statValue}>{value ?? "—"}</div>
      <div className={styles.statLabel}>{label}</div>
    </div>
  );
}

function RunDots({ history }) {
  if (!history?.length) return null;
  return (
    <div className={styles.runDots}>
      {history.map((r, i) => (
        <span key={i} className={`${styles.runDot} ${r.status === "ok" ? styles.runDotOk : r.status === "error" ? styles.runDotErr : styles.runDotUnk}`}
          title={`${r.status} — ${fmtDur(r.durationMs) || "?"}`} />
      ))}
    </div>
  );
}

function N8nStatusDot({ active }) {
  return <span className={`${styles.dot} ${active ? styles.dotGreen : styles.dotGray}`} />;
}

export default function Dashboard({ data, cowork }) {
  const drip = data?.drip ?? {};
  const pipeline = data?.pipeline ?? [];
  const workflows = data?.workflows ?? [];
  const executions = data?.executions ?? [];
  const sms = data?.sms ?? {};
  const cronTasks = cowork?.cronTasks ?? [];
  const m4Tasks = cowork?.m4Tasks ?? [];
  const salesAgent = cowork?.salesAgent;
  const claudeCode = cowork?.claudeCode;

  const activeWorkflows = workflows.filter((w) => w.active).length;
  const maxPipeline = pipeline.length ? Math.max(...pipeline.map((p) => p.count)) : 1;

  function lastExec(wfId) {
    const ex = executions.find((e) => e.workflowId === wfId);
    return ex ? fmt(ex.startedAt) : "—";
  }

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div className={styles.logo}>Solar X <span className={styles.logoOps}>Ops</span></div>
        <div className={styles.headerRight}>
          {data?.generatedAt && <span className={styles.updatedAt}>Updated {fmt(data.generatedAt)}</span>}
          <button className={styles.refreshBtn} onClick={() => window.location.reload()}>Refresh</button>
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a href="/api/auth/logout" className={styles.logoutLink}>Logout</a>
        </div>
      </header>

      <main className={styles.content}>

        {/* Drip Pipeline */}
        <section className={styles.section}>
          <div className={styles.sectionHeader}>
            <div className={styles.sectionTitle}>Drip Pipeline</div>
          </div>
          <div className={styles.statRow}>
            <Stat label="Early Drip" value={drip["Early Drip"]} />
            <Stat label="Late Drip" value={drip["Late Drip"]} />
            <Stat label="Re-Engaged RNT" value={drip["Re-Engaged RNT"]} />
            <Stat label="Re-Engaged" value={drip["Re-Engaged"]} />
          </div>
        </section>

        {/* Campaign Health */}
        <section className={styles.section}>
          <div className={styles.sectionHeader}>
            <div className={styles.sectionTitle}>Campaign Health</div>
          </div>
          <div className={styles.statRow}>
            <Stat label="Total Enrolled" value={drip.totalEnrolled} />
            <Stat label="Complete" value={drip["Complete"]} />
            <Stat label="Unsubscribed" value={drip["Unsubscribed"]} />
            <Stat label="Active n8n Workflows" value={activeWorkflows} />
          </div>
        </section>

        {/* SMS */}
        <section className={styles.section}>
          <div className={styles.sectionHeader}>
            <div className={styles.sectionTitle}>SMS</div>
          </div>
          <div className={styles.statRow}>
            <Stat label="Messages Today" value={sms.today} />
            <Stat label="Messages (7 days)" value={sms.sevenDays} />
            <Stat label="Delivery Rate" value={sms.deliveryRate != null ? `${sms.deliveryRate}%` : null} />
            <Stat label="Re-engagements (7d)" value={drip.recentReengagements} />
          </div>
        </section>

        {/* n8n Workflows */}
        {workflows.length > 0 && (
          <section className={styles.section}>
            <div className={styles.sectionHeader}>
              <div className={styles.sectionTitle}>n8n Workflows</div>
            </div>
            <div className={styles.tableWrap}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Workflow</th>
                    <th>Status</th>
                    <th>Last Run</th>
                  </tr>
                </thead>
                <tbody>
                  {workflows.map((w) => (
                    <tr key={w.id}>
                      <td>{w.name}</td>
                      <td><N8nStatusDot active={w.active} />{w.active ? "Active" : "Inactive"}</td>
                      <td>{lastExec(w.id)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* Pipeline Status */}
        {pipeline.length > 0 && (
          <section className={styles.section}>
            <div className={styles.sectionHeader}>
              <div className={styles.sectionTitle}>Pipeline Status</div>
            </div>
            <div className={styles.pipelineList}>
              {pipeline.map((p) => (
                <div key={p.status} className={styles.pipelineRow}>
                  <span className={styles.pipelineName}>{p.status}</span>
                  <div className={styles.pipelineRight}>
                    <span className={styles.pipelineCount}>{p.count}</span>
                    <div className={styles.barContainer}>
                      <div className={styles.barFill} style={{ width: `${Math.round((p.count / maxPipeline) * 100)}%` }} />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* M4 Scheduled Tasks */}
        {m4Tasks.length > 0 && (
          <section className={styles.section}>
            <div className={styles.sectionHeader}>
              <div className={styles.sectionTitle}>Scheduled Tasks — M4</div>
              <div className={styles.sectionHelper}>Click a task to open its live dashboard</div>
            </div>
            <div className={styles.taskList}>
              {m4Tasks.filter((t) => t.enabled).map((task) => {
                const row = (
                  <div className={styles.taskLeft}>
                    <div className={styles.taskName}>{task.name}</div>
                    <div className={styles.taskDesc}>{task.description}</div>
                    <div className={styles.taskMeta}>
                      <span className={styles.taskMetaItem}><strong>Schedule</strong> {task.scheduleHuman}</span>
                      {task.group && <span className={styles.taskMetaItem}><strong>Group</strong> {task.group}</span>}
                      {task.lastRunAt && <span className={styles.taskMetaItem}><strong>Last</strong> {fmt(task.lastRunAt)}</span>}
                      {task.nextRunAt && <span className={styles.taskMetaItem}><strong>Next</strong> {fmt(task.nextRunAt)}</span>}
                    </div>
                  </div>
                );
                const right = (
                  <div className={styles.taskRight}>
                    {task.lastStatus === "ok"
                      ? <span className={`${styles.badge} ${styles.badgeGreen}`}>OK</span>
                      : <span className={`${styles.badge} ${styles.badgeAmber}`}>Pending</span>}
                    {task.dashboardUrl
                      ? <span className={styles.taskArrow}>Open dashboard →</span>
                      : <span className={styles.taskArrow}>No dashboard</span>}
                  </div>
                );
                return task.dashboardUrl
                  ? <a key={task.id} href={task.dashboardUrl} target="_blank" rel="noopener noreferrer" className={styles.taskRow}>{row}{right}</a>
                  : <div key={task.id} className={styles.taskRow}>{row}{right}</div>;
              })}
            </div>
          </section>
        )}

        {/* M1 Scheduled Tasks */}
        {cronTasks.length > 0 && (
          <section className={styles.section}>
            <div className={styles.sectionHeader}>
              <div className={styles.sectionTitle}>Scheduled Tasks — M1</div>
              <div className={styles.sectionHelper}>Click a task to view its full report</div>
            </div>
            <div className={styles.taskList}>
              {cronTasks.map((task) => (
                <Link key={task.id} href={`/tasks/${task.id}`} className={styles.taskRow}>
                  <div className={styles.taskLeft}>
                    <div className={styles.taskName}>{task.name.replace(/-/g, " ")}</div>
                    <div className={styles.taskDesc}>{task.description}</div>
                    <div className={styles.taskMeta}>
                      <span className={styles.taskMetaItem}><strong>Schedule</strong> {task.scheduleHuman}</span>
                      <span className={styles.taskMetaItem}><strong>Agent</strong> {task.agentId}</span>
                      {task.lastRunAt && <span className={styles.taskMetaItem}><strong>Last</strong> {fmt(task.lastRunAt)}</span>}
                      {task.nextRunAt && <span className={styles.taskMetaItem}><strong>Next</strong> {fmt(task.nextRunAt)}</span>}
                      {task.lastDurationMs && <span className={styles.taskMetaItem}>{fmtDur(task.lastDurationMs)}</span>}
                    </div>
                    {task.lastSummary && <div className={styles.taskSummaryPreview}>{task.lastSummary}</div>}
                  </div>
                  <div className={styles.taskRight}>
                    {statusBadge(task)}
                    <RunDots history={task.runHistory} />
                    <span className={styles.taskArrow}>View report →</span>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* AI Cowork */}
        {cowork && (
          <section className={styles.section}>
            <div className={styles.sectionHeader}>
              <div className={styles.sectionTitle}>AI Cowork</div>
              {cowork.updatedAt && <div className={styles.sectionHelper}>Synced {fmt(cowork.updatedAt)}</div>}
            </div>
            <div className={styles.statRow}>
              <Stat label="Lucy — Runs (24h)" value={salesAgent?.subagentRuns24h} />
              <Stat label="Lucy — Sessions Today" value={salesAgent?.sessionsToday} />
              <Stat label="Main Agent — Runs (24h)" value={cowork.mainAgent?.subagentRuns24h} />
              <Stat label="Claude Code — Sessions (24h)" value={claudeCode?.tasks24h} />
            </div>

            {salesAgent?.recentTasks?.length > 0 && (
              <div className={styles.subSection}>
                <div className={styles.subSectionTitle}>Lucy — Recent Tasks</div>
                <table className={styles.table}>
                  <thead><tr><th>Task</th><th>Workspace</th><th>Started</th></tr></thead>
                  <tbody>
                    {salesAgent.recentTasks.slice(0, 6).map((t, i) => (
                      <tr key={i}>
                        <td className={styles.taskCell}>{t.task}</td>
                        <td>{t.workspace || "sales"}</td>
                        <td>{fmt(t.startedAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

      </main>
    </div>
  );
}
