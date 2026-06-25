import Link from "next/link";
import styles from "@/styles/dashboard.module.css";

export async function getServerSideProps({ req, params }) {
  const proto = req.headers["x-forwarded-proto"] || "http";
  const host = req.headers.host;
  const base = `${proto}://${host}`;

  // Load compact task metadata from Edge Config
  const cowork = await fetch(`${base}/api/cowork/data`)
    .then((r) => r.ok ? r.json() : null).catch(() => null);

  const task = cowork?.cronTasks?.find((t) => t.id === params.id) || null;

  // Load full run reports from static file (pushed by collector)
  let fullReports = null;
  try {
    const r = await fetch(`${base}/reports/${params.id}.json`);
    if (r.ok) fullReports = await r.json();
  } catch { /* no report file yet */ }

  return { props: { task, fullReports, updatedAt: cowork?.updatedAt || null } };
}

function fmt(iso) {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleString("en-CA", {
      year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit",
    });
  } catch { return iso; }
}

function fmtDur(ms) {
  if (!ms) return null;
  if (ms < 60000) return `${Math.round(ms / 1000)}s`;
  return `${Math.round(ms / 60000)}m ${Math.round((ms % 60000) / 1000)}s`;
}

function StatusBadge({ task }) {
  if (!task) return null;
  if (!task.enabled) return <span className={`${styles.badge} ${styles.badgeGray}`}>Disabled</span>;
  if (task.consecutiveErrors > 2) return <span className={`${styles.badge} ${styles.badgeRed}`}>Error ×{task.consecutiveErrors}</span>;
  if (task.lastStatus === "ok") return <span className={`${styles.badge} ${styles.badgeGreen}`}>OK</span>;
  if (task.lastStatus === "error") return <span className={`${styles.badge} ${styles.badgeRed}`}>Error</span>;
  return <span className={`${styles.badge} ${styles.badgeAmber}`}>Pending</span>;
}

function RunDotInline({ status }) {
  const cls = status === "ok" ? styles.dotGreen : status === "error" ? styles.dotRed : styles.dotGray;
  return <span className={`${styles.dot} ${cls}`} />;
}

export default function TaskDetail({ task, fullReports, updatedAt }) {
  // Use full reports if available, fall back to compact data from Edge Config
  const runs = fullReports?.runs || task?.fullRuns || [];

  if (!task) {
    return (
      <div className={styles.page}>
        <main className={styles.content}>
          <Link href="/" className={styles.backLink}>← All Tasks</Link>
          <div className={styles.emptyState}>Task not found. Try refreshing — data may not have synced yet.</div>
        </main>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div className={styles.logo}>Solar X <span className={styles.logoOps}>Ops</span></div>
        <div className={styles.headerRight}>
          {updatedAt && <span className={styles.updatedAt}>Synced {fmt(updatedAt)}</span>}
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a href="/api/auth/logout" className={styles.logoutLink}>Logout</a>
        </div>
      </header>

      <main className={styles.content}>
        <Link href="/" className={styles.backLink}>← All Tasks</Link>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 8 }}>
          <h1 className={styles.detailTitle}>{task.name.replace(/-/g, " ")}</h1>
          <StatusBadge task={task} />
        </div>
        <p className={styles.detailDesc}>{task.description}</p>

        <div className={styles.detailMeta}>
          <div className={styles.detailMetaItem}>
            <div className={styles.detailMetaLabel}>Schedule</div>
            <div className={styles.detailMetaValue}>{task.scheduleHuman}</div>
            <div className={styles.detailMetaSub}>{task.schedule}</div>
          </div>
          <div className={styles.detailMetaItem}>
            <div className={styles.detailMetaLabel}>Agent</div>
            <div className={styles.detailMetaValue}>{task.agentId}</div>
          </div>
          <div className={styles.detailMetaItem}>
            <div className={styles.detailMetaLabel}>Total Runs</div>
            <div className={styles.detailMetaValue}>{task.totalRuns}</div>
          </div>
          <div className={styles.detailMetaItem}>
            <div className={styles.detailMetaLabel}>Last Run</div>
            <div className={styles.detailMetaValue}>{fmt(task.lastRunAt)}</div>
          </div>
          <div className={styles.detailMetaItem}>
            <div className={styles.detailMetaLabel}>Next Run</div>
            <div className={styles.detailMetaValue}>{fmt(task.nextRunAt)}</div>
          </div>
          {task.lastDurationMs && (
            <div className={styles.detailMetaItem}>
              <div className={styles.detailMetaLabel}>Last Duration</div>
              <div className={styles.detailMetaValue}>{fmtDur(task.lastDurationMs)}</div>
            </div>
          )}
          {task.consecutiveErrors > 0 && (
            <div className={styles.detailMetaItem}>
              <div className={styles.detailMetaLabel}>Consecutive Errors</div>
              <div className={styles.detailMetaValue}>{task.consecutiveErrors}</div>
            </div>
          )}
        </div>

        <section>
          <div className={styles.sectionHeader}>
            <div className={styles.sectionTitle}>Run Reports</div>
            {!fullReports && runs.length > 0 && (
              <div className={styles.sectionHelper}>Showing last {runs.length} runs — full history syncs on next collector run</div>
            )}
          </div>

          {runs.length === 0 ? (
            <div className={styles.emptyState}>No run reports yet.</div>
          ) : (
            <div className={styles.runList}>
              {runs.map((run, i) => (
                <div key={i} className={styles.runItem}>
                  <div className={styles.runHeader}>
                    <div className={styles.runHeaderLeft}>
                      <RunDotInline status={run.status} />
                      <span className={styles.runTime}>{fmt(run.ts ? new Date(run.ts).toISOString() : null)}</span>
                      <span className={`${styles.badge} ${run.status === "ok" ? styles.badgeGreen : run.status === "error" ? styles.badgeRed : styles.badgeAmber}`}>
                        {run.status || "unknown"}
                      </span>
                    </div>
                    <div className={styles.runHeaderRight}>
                      {run.durationMs && <span className={styles.runMeta}>{fmtDur(run.durationMs)}</span>}
                      {run.usage && (
                        <span className={styles.runMeta}>
                          {((run.usage.inputTokens || 0) + (run.usage.outputTokens || 0)).toLocaleString()} tokens
                        </span>
                      )}
                      {run.model && <span className={styles.runMeta}>{run.model}</span>}
                    </div>
                  </div>

                  {run.summary && (
                    <div className={styles.runSummary}>
                      <pre className={styles.runSummaryPre}>{run.summary}</pre>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
