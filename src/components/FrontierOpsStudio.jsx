import React, { useState, useEffect, useCallback, useMemo } from 'react';
import axios from 'axios';
import ReactECharts from 'echarts-for-react';
import {
  Activity,
  Camera,
  CheckCircle2,
  ChevronRight,
  Copy,
  Download,
  Eye,
  FileJson,
  FileText,
  GitCompare,
  HelpCircle,
  History,
  Network,
  Pause,
  Play,
  RefreshCw,
  Search,
  ShieldAlert,
  Snowflake,
  Swords,
  Terminal,
  Trash2,
  UserCheck,
} from 'lucide-react';
import MermaidArchitectureDiagram from './MermaidArchitectureDiagram';
import ZeroSniffingWebCryptoEnclaveBar from './ZeroSniffingWebCryptoEnclaveBar';

const PILLARS = [
  {
    id: 'TIME_MACHINE',
    label: 'Cloud Time-Machine & git blame',
    subtitle: 'Snapshots → Diff → Audit Blame → Rewind',
    icon: History,
    featureId: 'FOPS_TAB_TIME_MACHINE',
  },
  {
    id: 'PURPLE_ARENA',
    label: 'Red vs. Blue Purple-Team Arena',
    subtitle: 'Live Posture Duel → Fixes → .md Dossier',
    icon: Swords,
    featureId: 'FOPS_TAB_PURPLE_ARENA',
  },
  {
    id: 'BLAST_RADIUS',
    label: 'What-If Blast-Radius Simulator',
    subtitle: 'Cross-Service Ripple Graph & DR Runbook',
    icon: Network,
    featureId: 'FOPS_TAB_BLAST_RADIUS',
  },
  {
    id: 'FLIGHT_RECORDER',
    label: 'Live Flight Recorder HUD',
    subtitle: 'Real-Time Oscilloscope & Spend Freeze',
    icon: Activity,
    featureId: 'FOPS_TAB_FLIGHT_RECORDER',
  },
];

const FLIGHT_RECORDER_METRICS = [
  {
    type: 'serviceruntime.googleapis.com/api/request_count',
    label: 'GCP Enabled API Requests (Service Runtime)',
    desc: 'Total live API calls across all enabled GCP services',
  },
  {
    type: 'logging.googleapis.com/billing/bytes_ingested',
    label: 'Cloud Logging Ingest Bytes',
    desc: 'Billable log volume written to Cloud Logging',
  },
  {
    type: 'logging.googleapis.com/log_entry_count',
    label: 'Cloud Logging Entry Count',
    desc: 'Total log entries ingested across all sinks',
  },
  {
    type: 'run.googleapis.com/request_count',
    label: 'Cloud Run Request Count',
    desc: 'HTTP/gRPC requests served by Cloud Run revisions',
  },
  {
    type: 'storage.googleapis.com/api/request_count',
    label: 'Cloud Storage API Requests',
    desc: 'Object & bucket read/write API calls',
  },
  {
    type: 'bigquery.googleapis.com/query/scanned_bytes_billed',
    label: 'BigQuery Scanned Bytes Billed',
    desc: 'Billable analytical bytes scanned by BigQuery',
  },
  {
    type: 'compute.googleapis.com/instance/cpu/utilization',
    label: 'Compute Engine CPU Utilization',
    desc: 'Fractional CPU load across running GCE VMs',
  },
];

const TIME_MACHINE_DOMAIN_LABELS = {
  iamBindings: 'IAM Bindings',
  firewalls: 'VPC Firewalls',
  vms: 'Compute VMs',
  cloudRunServices: 'Cloud Run',
  buckets: 'GCS Buckets',
  sqlInstances: 'Cloud SQL',
  enabledApis: 'Enabled APIs',
  bigqueryDatasets: 'BQ Datasets',
  serviceAccounts: 'Service Accounts',
};

function formatDiffRecord(domain, item) {
  if (!item) return '';
  switch (domain) {
    case 'iamBindings':
      return `${item.member} → ${item.role}`;
    case 'firewalls':
      return `${item.name} (${item.direction}, ${(item.sourceRanges || []).join(', ') || 'any'})`;
    case 'vms':
      return `${item.zone}/${item.name} [${item.status || 'UNKNOWN'}]`;
    case 'cloudRunServices':
      return `${item.region}/${item.name} (rev: ${item.latestRevision || 'n/a'}, ingress: ${item.ingress || 'all'})`;
    case 'buckets':
      return `gs://${item.name} (${item.location}, UBLA=${item.ubla ? 'ON' : 'OFF'})`;
    case 'sqlInstances':
      return `${item.name} (${item.databaseVersion || 'SQL'}, ${item.state || 'UNKNOWN'})`;
    case 'enabledApis':
      return item.api || String(item);
    case 'bigqueryDatasets':
      return `${item.id} (${item.location || 'US'})`;
    case 'serviceAccounts':
      return `${item.email}${item.disabled ? ' [DISABLED]' : ''}`;
    default:
      return JSON.stringify(item);
  }
}

function downloadTextFile(filename, content, mime = 'text/plain') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export default function FrontierOpsStudio({
  projectId,
  initialSubTab = 'TIME_MACHINE',
  singlePillar = null,
  onSubTabChange,
  onRunInShell,
  onOpenTimeMachine,
  onToast,
}) {
  const [activeTab, setActiveTab] = useState(
    singlePillar && PILLARS.some((p) => p.id === singlePillar)
      ? singlePillar
      : PILLARS.some((p) => p.id === initialSubTab)
        ? initialSubTab
        : 'TIME_MACHINE'
  );

  useEffect(() => {
    if (singlePillar && PILLARS.some((p) => p.id === singlePillar)) {
      if (singlePillar !== activeTab) setActiveTab(singlePillar);
      return;
    }
    if (initialSubTab && PILLARS.some((p) => p.id === initialSubTab) && initialSubTab !== activeTab) {
      setActiveTab(initialSubTab);
    }
  }, [initialSubTab, singlePillar]);

  const switchTab = (id) => {
    setActiveTab(id);
    if (typeof onSubTabChange === 'function') onSubTabChange(id);
  };

  const notify = (msg) => {
    if (typeof onToast === 'function') onToast(msg, 'success');
  };
  const fail = (err, fallback) => {
    const msg = err?.response?.data?.error || err?.message || fallback;
    if (typeof onToast === 'function') onToast(msg, 'error');
  };
  const copyText = (text, label) => {
    if (!text) return;
    navigator.clipboard?.writeText(text).catch(() => {});
    notify(`Copied ${label || 'command'} to clipboard`);
  };

  // =========================================================================
  // PILLAR 1: CLOUD TIME-MACHINE STATE
  // =========================================================================
  const [snapshots, setSnapshots] = useState([]);
  const [snapLabel, setSnapLabel] = useState('');
  const [snapBusy, setSnapBusy] = useState(false);
  const [lastSealedBaseline, setLastSealedBaseline] = useState(null);
  const [diffBaseId, setDiffBaseId] = useState('');
  const [diffTargetId, setDiffTargetId] = useState('LIVE');
  const [diffBusy, setDiffBusy] = useState(false);
  const [diffData, setDiffData] = useState(null);
  const [selectedDiffDomain, setSelectedDiffDomain] = useState('');
  const [blameSearch, setBlameSearch] = useState('');
  const [blamePrincipalFilter, setBlamePrincipalFilter] = useState('ALL');
  const [showTmExplainer, setShowTmExplainer] = useState(false);
  const [tmMode, setTmMode] = useState('SNAPSHOTS'); // 'SNAPSHOTS' | 'AUDIT_BLAME'
  const [inspectedSnap, setInspectedSnap] = useState(null);
  const [inspectBusyId, setInspectBusyId] = useState('');
  const [inspectDomain, setInspectDomain] = useState('iamBindings');
  const [liveBlameData, setLiveBlameData] = useState(null);
  const [liveBlameBusy, setLiveBlameBusy] = useState(false);
  const [liveBlameHours, setLiveBlameHours] = useState(24);

  const loadSnapshots = useCallback(async () => {
    if (!projectId) return;
    try {
      const { data } = await axios.get(
        `/api/project/${encodeURIComponent(projectId)}/frontier-ops/time-machine/snapshots`
      );
      const list = Array.isArray(data?.snapshots) ? data.snapshots : [];
      setSnapshots(list);
      if (list.length > 0 && !diffBaseId) {
        setDiffBaseId(list[0].id);
      }
    } catch {
      // ignore
    }
  }, [projectId, diffBaseId]);

  // Reset all project-scoped state cleanly when switching GCP projects
  useEffect(() => {
    setSnapshots([]);
    setLastSealedBaseline(null);
    setDiffBaseId('');
    setDiffTargetId('LIVE');
    setDiffData(null);
    setSelectedDiffDomain('');
    setInspectedSnap(null);
    setLiveBlameData(null);
    setBlameSearch('');
    setBlamePrincipalFilter('ALL');
    setArenaData(null);
    setArenaSeverityFilter('ALL');
    setBrResources([]);
    setBrTopSpofs([]);
    setBrSearch('');
    setBrSelectedKey('');
    setBrData(null);
    setBrHistory([]);
    setFrSamples([]);
    setFrLatest(null);
    setFreezePlan(null);
    setMxData(null);
  }, [projectId]);

  useEffect(() => {
    if (activeTab === 'TIME_MACHINE') loadSnapshots();
  }, [activeTab, loadSnapshots]);

  const captureSnapshot = async (presetLabel) => {
    if (!projectId) return;
    setSnapBusy(true);
    try {
      const resolvedLabel =
        (typeof presetLabel === 'string' && presetLabel.trim()) || snapLabel.trim() || undefined;
      const { data } = await axios.post(
        `/api/project/${encodeURIComponent(projectId)}/frontier-ops/time-machine/snapshot`,
        { label: resolvedLabel }
      );
      if (!presetLabel) setSnapLabel('');
      notify(`Captured live snapshot ${data?.snapshot?.fingerprint}`);
      if (data?.snapshot) {
        setLastSealedBaseline(data.snapshot);
        setDiffBaseId(data.snapshot.id);
      }
      await loadSnapshots();
    } catch (err) {
      fail(err, 'Failed to capture live Time-Machine snapshot.');
    } finally {
      setSnapBusy(false);
    }
  };

  const inspectSnapshot = async (snapshotId) => {
    if (!projectId || !snapshotId) return;
    setInspectBusyId(snapshotId);
    try {
      const { data } = await axios.get(
        `/api/project/${encodeURIComponent(projectId)}/frontier-ops/time-machine/snapshots/${encodeURIComponent(
          snapshotId
        )}`
      );
      if (data?.snapshot) {
        setInspectedSnap(data.snapshot);
        const firstNonEmpty = Object.keys(TIME_MACHINE_DOMAIN_LABELS).find(
          (k) => Array.isArray(data.snapshot.state?.[k]) && data.snapshot.state[k].length > 0
        );
        setInspectDomain(firstNonEmpty || 'iamBindings');
        notify(`Loaded 9-domain X-Ray for ${data.snapshot.label}`);
      }
    } catch (err) {
      fail(err, 'Failed to load snapshot details.');
    } finally {
      setInspectBusyId('');
    }
  };

  const exportSnapshotJson = (snap) => {
    if (!snap) return;
    downloadTextFile(
      `${projectId}-snapshot-${snap.fingerprint?.slice(0, 8) || 'baseline'}.json`,
      JSON.stringify(snap, null, 2),
      'application/json'
    );
    notify(`Exported full 9-domain snapshot JSON (${snap.fingerprint?.slice(0, 8)})`);
  };

  const fetchLiveAuditBlame = async (hours = 24) => {
    if (!projectId) return;
    setLiveBlameHours(hours);
    setLiveBlameBusy(true);
    try {
      const { data } = await axios.get(
        `/api/project/${encodeURIComponent(projectId)}/frontier-ops/time-machine/audit-blame?hours=${hours}`
      );
      setLiveBlameData(data);
      setBlamePrincipalFilter('ALL');
      setBlameSearch('');
      notify(
        `Loaded ${data?.auditBlame?.length || 0} live Cloud Audit Log admin mutations (last ${hours}h)`
      );
    } catch (err) {
      fail(err, 'Failed to query live Cloud Audit Logs.');
    } finally {
      setLiveBlameBusy(false);
    }
  };

  const deleteSnapshot = async (snapshotId) => {
    if (!projectId || !snapshotId) return;
    try {
      await axios.delete(
        `/api/project/${encodeURIComponent(projectId)}/frontier-ops/time-machine/snapshots/${encodeURIComponent(
          snapshotId
        )}`
      );
      notify('Deleted snapshot from local Time-Machine ledger');
      await loadSnapshots();
    } catch (err) {
      fail(err, 'Failed to delete snapshot.');
    }
  };

  const runTimeMachineDiff = async (overrideBaseId, overrideTargetId) => {
    if (!projectId) return;
    const baseIdToUse = overrideBaseId || diffBaseId || snapshots[0]?.id;
    const targetIdToUse = overrideTargetId || diffTargetId || 'LIVE';
    if (overrideBaseId) setDiffBaseId(overrideBaseId);
    if (overrideTargetId) setDiffTargetId(overrideTargetId);
    setDiffBusy(true);
    try {
      const { data } = await axios.post(
        `/api/project/${encodeURIComponent(projectId)}/frontier-ops/time-machine/diff`,
        { baseId: baseIdToUse, targetId: targetIdToUse }
      );
      setDiffData(data);
      setBlamePrincipalFilter('ALL');
      setBlameSearch('');
      const firstDrifted = Object.entries(data?.diffs || {}).find(
        ([, d]) => (d?.added?.length || 0) + (d?.removed?.length || 0) + (d?.modified?.length || 0) > 0
      );
      setSelectedDiffDomain(firstDrifted ? firstDrifted[0] : '');
      notify(
        data?.identical
          ? 'Zero infrastructure drift detected between selected states.'
          : `Detected ${data?.totalChanges || 0} infrastructure changes + ${data?.auditBlame?.length || 0} audit log entries.`
      );
    } catch (err) {
      fail(err, 'Failed to compute Time-Machine diff.');
    } finally {
      setDiffBusy(false);
    }
  };

  const exportDriftMarkdown = () => {
    if (!diffData) return;
    const lines = [
      `# CloudPulse Time-Machine Drift & Audit Blame Report — \`${projectId}\``,
      '',
      `- **Base**: ${diffData.base?.label} (\`${diffData.base?.fingerprint}\` @ ${diffData.base?.capturedAt})`,
      `- **Target**: ${diffData.target?.label} (\`${diffData.target?.fingerprint}\` @ ${diffData.target?.capturedAt})`,
      `- **Status**: ${diffData.identical ? 'IDENTICAL (0 Drift)' : `DRIFT DETECTED (${diffData.totalChanges} changes)`}`,
      '',
      '## Domain Drift Breakdown',
      ...Object.entries(diffData.diffs || {}).flatMap(([domain, d]) => {
        const cnt = (d.added?.length || 0) + (d.removed?.length || 0) + (d.modified?.length || 0);
        if (cnt === 0) return [];
        return [
          `### ${TIME_MACHINE_DOMAIN_LABELS[domain] || domain} (+${d.added?.length || 0} / -${d.removed?.length || 0} / ~${d.modified?.length || 0})`,
          ...(d.added || []).map((x) => `- **ADDED**: \`${formatDiffRecord(domain, x)}\``),
          ...(d.removed || []).map((x) => `- **REMOVED**: \`${formatDiffRecord(domain, x)}\``),
          ...(d.modified || []).map(
            (x) =>
              `- **MODIFIED**: \`${formatDiffRecord(domain, x.before)}\` → \`${formatDiffRecord(domain, x.after)}\``
          ),
          '',
        ];
      }),
      '## Rollback Commands',
      ...(diffData.rollbackCommands?.length
        ? diffData.rollbackCommands.map((rb) => `- **[${rb.domain}]** ${rb.reason}\n  \`\`\`bash\n  ${rb.command}\n  \`\`\``)
        : ['- No automated rollback commands required.']),
      '',
      '## Cloud Audit Log Attribution (git blame)',
      ...(diffData.auditBlame?.length
        ? diffData.auditBlame.slice(0, 20).map(
            (e) => `- \`${e.timestamp}\` | **${e.principalEmail}** | \`${e.methodName}\` | \`${e.resourceName}\``
          )
        : ['- No Admin Activity audit log mutations recorded in this window.']),
    ];
    downloadTextFile(`${projectId}-time-machine-drift.md`, lines.join('\n'), 'text/markdown');
    notify(`Exported ${projectId}-time-machine-drift.md`);
  };

  const exportRollbackScript = () => {
    if (!diffData?.rollbackCommands?.length) return;
    const script = [
      '#!/usr/bin/env bash',
      'set -euo pipefail',
      `# CloudPulse Time-Machine Rewind Script for project: ${projectId}`,
      `# Base: ${diffData.base?.label} (${diffData.base?.fingerprint})`,
      `# Target: ${diffData.target?.label} (${diffData.target?.fingerprint})`,
      '# Review every command carefully before executing against production.',
      '',
      ...diffData.rollbackCommands.flatMap((rb, idx) => [
        `# [${idx + 1}] [${rb.domain}] ${rb.reason}`,
        rb.command,
        '',
      ]),
    ].join('\n');
    downloadTextFile(`${projectId}-time-machine-rollback.sh`, script, 'text/x-shellscript');
    notify(`Downloaded ${projectId}-time-machine-rollback.sh`);
  };

  const activeBlameEntries = useMemo(() => {
    if (liveBlameData?.auditBlame) return liveBlameData.auditBlame;
    if (diffData?.auditBlame) return diffData.auditBlame;
    return [];
  }, [liveBlameData, diffData]);

  const activeTopPrincipals = useMemo(() => {
    if (liveBlameData?.topPrincipals) return liveBlameData.topPrincipals;
    if (diffData?.topPrincipals) return diffData.topPrincipals;
    return [];
  }, [liveBlameData, diffData]);

  const filteredAuditBlame = useMemo(() => {
    const q = blameSearch.trim().toLowerCase();
    return activeBlameEntries.filter((e) => {
      if (blamePrincipalFilter !== 'ALL' && e.principalEmail !== blamePrincipalFilter) return false;
      if (!q) return true;
      return (
        String(e.principalEmail || '').toLowerCase().includes(q) ||
        String(e.methodName || '').toLowerCase().includes(q) ||
        String(e.resourceName || '').toLowerCase().includes(q)
      );
    });
  }, [activeBlameEntries, blameSearch, blamePrincipalFilter]);

  // =========================================================================
  // PILLAR 2: AUTONOMOUS RED-TEAM VS. BLUE-TEAM ARENA STATE
  // =========================================================================
  const [arenaBusy, setArenaBusy] = useState(false);
  const [arenaData, setArenaData] = useState(null);
  const [arenaPreferredProvider, setArenaPreferredProvider] = useState('AUTO'); // AUTO | VERTEX_AI_OAUTH | AI_STUDIO_KEY
  const [arenaModel, setArenaModel] = useState('gemini-4-helium');
  const [showArenaExplainer, setShowArenaExplainer] = useState(false);
  const [arenaSeverityFilter, setArenaSeverityFilter] = useState('ALL');

  const runPurpleArena = async () => {
    if (!projectId) return;
    setArenaBusy(true);
    try {
      const { data } = await axios.post(
        `/api/project/${encodeURIComponent(projectId)}/frontier-ops/purple-arena`,
        {
          preferredProvider: arenaPreferredProvider,
          model: arenaModel,
        }
      );
      setArenaData(data);
      notify(
        `Purple-Team Duel complete: ${data?.rounds?.length || 0} attack chains analyzed (${data?.beforeScore} -> ${data?.afterScore}/100)`
      );
    } catch (err) {
      fail(err, 'Purple-Team Arena execution failed.');
    } finally {
      setArenaBusy(false);
    }
  };

  const exportPurpleDossier = () => {
    if (!arenaData) return;
    const md = [
      `# CloudPulse Purple-Team Penetration & Remediation Dossier — \`${projectId}\``,
      '',
      `- **Timestamp**: ${arenaData.duelAt}`,
      `- **Engine**: \`${arenaData.aiModel}\``,
      `- **Posture Score Delta**: **${arenaData.beforeScore}/100 → ${arenaData.afterScore}/100 (+${arenaData.scoreDelta} pts)**`,
      '',
      `## Executive Verdict`,
      arenaData.executiveVerdict,
      '',
      `## Red-Team Assessment`,
      arenaData.redTeamBrief,
      '',
      `## Blue-Team Defense Strategy`,
      arenaData.blueTeamBrief,
      '',
      `## Round-by-Round Live Attack Chains & Countermeasures`,
      ...(arenaData.rounds || []).flatMap((r, i) => [
        `### Round ${i + 1}: ${r.id} (${r.severity}, +${r.riskReduction} pts)`,
        `- **Attack Chain**: ${r.attackChain}`,
        `- **Red Verification Probe**: \`${r.redProbeCli}\``,
        `- **Blue Countermeasure**: ${r.blueFixSummary}`,
        `- **Blue Remediation CLI**: \`${r.blueFixCli}\``,
        '',
      ]),
    ].join('\n');
    downloadTextFile(`${projectId}-purple-team-dossier.md`, md, 'text/markdown');
    notify(`Exported ${projectId}-purple-team-dossier.md`);
  };

  const exportBlueHardeningScript = () => {
    if (!arenaData?.rounds?.length) return;
    const script = [
      '#!/usr/bin/env bash',
      'set -euo pipefail',
      `# CloudPulse Blue-Team Hardening Script for project: ${projectId}`,
      `# Generated: ${arenaData.duelAt} | Projected Score: ${arenaData.beforeScore} -> ${arenaData.afterScore}/100 (+${arenaData.scoreDelta} pts)`,
      '# Review every command carefully before running against production.',
      '',
      ...arenaData.rounds.flatMap((r, i) => [
        `# [Round ${i + 1}] ${r.id} (${r.severity}, +${r.riskReduction} pts)`,
        `# Countermeasure: ${r.blueFixSummary}`,
        r.blueFixCli,
        '',
      ]),
    ].join('\n');
    downloadTextFile(`${projectId}-blue-team-hardening.sh`, script, 'text/x-shellscript');
    notify(`Downloaded ${projectId}-blue-team-hardening.sh`);
  };

  const filteredArenaRounds = useMemo(() => {
    const list = Array.isArray(arenaData?.rounds) ? arenaData.rounds : [];
    if (arenaSeverityFilter === 'ALL') return list;
    return list.filter((r) => String(r.severity || '').toUpperCase() === arenaSeverityFilter);
  }, [arenaData, arenaSeverityFilter]);

  // =========================================================================
  // PILLAR 3: INTERACTIVE "WHAT-IF" BLAST-RADIUS SIMULATOR STATE
  // =========================================================================
  const [brResources, setBrResources] = useState([]);
  const [brTopSpofs, setBrTopSpofs] = useState([]);
  const [brSearch, setBrSearch] = useState('');
  const [brSelectedKey, setBrSelectedKey] = useState('');
  const [brFailureMode, setBrFailureMode] = useState('DELETE');
  const [brBusy, setBrBusy] = useState(false);
  const [brLoadingRes, setBrLoadingRes] = useState(false);
  const [brData, setBrData] = useState(null);
  const [brHistory, setBrHistory] = useState([]);
  const [showBrExplainer, setShowBrExplainer] = useState(false);

  const loadBlastResources = useCallback(async () => {
    if (!projectId) return;
    setBrLoadingRes(true);
    try {
      const { data } = await axios.get(
        `/api/project/${encodeURIComponent(projectId)}/frontier-ops/blast-radius/resources`
      );
      const list = Array.isArray(data?.resources) ? data.resources : [];
      const spofs = Array.isArray(data?.topSpofs) ? data.topSpofs : list.slice(0, 5);
      setBrResources(list);
      setBrTopSpofs(spofs);
      let matchedHandoff = null;
      try {
        const raw = sessionStorage.getItem('cloudpulse_blast_handoff_target');
        if (raw) {
          sessionStorage.removeItem('cloudpulse_blast_handoff_target');
          const needle = raw.trim().toLowerCase();
          matchedHandoff = list.find(
            (r) =>
              String(r.id || '').toLowerCase() === needle ||
              String(r.name || '').toLowerCase() === needle ||
              String(r.id || '').toLowerCase().includes(needle) ||
              needle.includes(String(r.id || '').toLowerCase())
          );
        }
      } catch {
        // ignore storage errors
      }
      if (matchedHandoff) {
        setBrSelectedKey(`${matchedHandoff.type}::${matchedHandoff.id}`);
        setBrSearch(matchedHandoff.name || matchedHandoff.id);
      } else if (list.length > 0 && !brSelectedKey) {
        const firstPick = spofs[0] || list[0];
        setBrSelectedKey(`${firstPick.type}::${firstPick.id}`);
      }
    } catch {
      // ignore
    } finally {
      setBrLoadingRes(false);
    }
  }, [projectId, brSelectedKey]);

  useEffect(() => {
    if (activeTab === 'BLAST_RADIUS') loadBlastResources();
  }, [activeTab, loadBlastResources]);

  const runBlastSimulation = async (overrideKey, overrideMode) => {
    const keyToUse = typeof overrideKey === 'string' && overrideKey ? overrideKey : brSelectedKey;
    const modeToUse = typeof overrideMode === 'string' && overrideMode ? overrideMode : brFailureMode;
    if (!projectId || !keyToUse) return;
    if (overrideKey) setBrSelectedKey(overrideKey);
    if (overrideMode) setBrFailureMode(overrideMode);
    const [resourceType, ...rest] = keyToUse.split('::');
    const resourceId = rest.join('::');
    setBrBusy(true);
    try {
      const { data } = await axios.post(
        `/api/project/${encodeURIComponent(projectId)}/frontier-ops/blast-radius/simulate`,
        { resourceType, resourceId, failureMode: modeToUse }
      );
      setBrData(data);
      setBrHistory((prev) => {
        const key = `${data.resourceType}::${data.resourceId}::${data.failureMode}`;
        const next = [{ ...data, simulatedAt: new Date().toISOString(), _key: key }, ...prev.filter((x) => x._key !== key)];
        return next.slice(0, 6);
      });
      notify(
        `Blast-radius simulated (${data?.severity}): ${data?.tier1Count || 0} Tier-1 + ${data?.tier2Count || 0} Tier-2 impacts`
      );
    } catch (err) {
      fail(err, 'Blast-radius simulation failed.');
    } finally {
      setBrBusy(false);
    }
  };

  const exportBlastRunbookMarkdown = () => {
    if (!brData) return;
    const md = [
      `# CloudPulse What-If Blast-Radius & DR Runbook — \`${projectId}\``,
      '',
      `- **Target Resource**: \`${brData.resourceType}: ${brData.resourceId}\``,
      `- **Simulated Event**: \`${brData.failureMode}\``,
      `- **Blast Severity**: **${brData.severity}** (${brData.tier1Count} Tier-1 Direct / ${brData.tier2Count} Tier-2 Cascading)`,
      `- **Reversibility**: ${brData.reversibility || 'Verify backup/IaC before change'}`,
      '',
      '## Pre-Change Read-Only Verification CLI',
      '```bash',
      brData.preChangeVerifyCli || `gcloud projects describe ${projectId} --quiet`,
      '```',
      '',
      '## Recovery / Undo CLI',
      '```bash',
      brData.recoveryCli || `# Restore ${brData.resourceId} via Time-Machine baseline or Terraform`,
      '```',
      '',
      '## Tier-1 Direct Impacts',
      ...(brData.tier1?.length
        ? brData.tier1.map((t) => `- **${t.name}** (${t.kind}): ${t.detail}`)
        : ['- No direct Tier-1 dependencies detected.']),
      '',
      '## Tier-2 Cascading Impacts',
      ...(brData.tier2?.length
        ? brData.tier2.map((t) => `- **${t.name}** (${t.kind}): ${t.detail}`)
        : ['- No cascading Tier-2 dependencies detected.']),
      '',
      '## Safe-Decommission & DR Runbook',
      ...(brData.safeRunbook || []).map((s) => `- ${s}`),
    ].join('\n');
    downloadTextFile(
      `${projectId}-blast-radius-${String(brData.resourceType || 'target').toLowerCase()}.md`,
      md,
      'text/markdown'
    );
    notify(`Exported ${projectId} Blast-Radius DR Runbook (.md)`);
  };

  const blastGraphOption = useMemo(() => {
    if (!brData?.graph?.nodes?.length) return null;
    return {
      backgroundColor: 'transparent',
      tooltip: { trigger: 'item' },
      legend: {
        data: ['Target Resource', 'Tier-1 Direct Impact', 'Tier-2 Cascading Impact'],
        textStyle: { color: '#94a3b8', fontSize: 10 },
        top: 0,
      },
      series: [
        {
          type: 'graph',
          layout: 'force',
          roam: true,
          draggable: true,
          label: { show: true, position: 'bottom', color: '#cbd5e1', fontSize: 10 },
          force: { repulsion: 260, edgeLength: 105 },
          categories: [
            { name: 'Target Resource', itemStyle: { color: '#ef4444' } },
            { name: 'Tier-1 Direct Impact', itemStyle: { color: '#f59e0b' } },
            { name: 'Tier-2 Cascading Impact', itemStyle: { color: '#3b82f6' } },
          ],
          data: brData.graph.nodes,
          links: brData.graph.links,
          lineStyle: { color: 'source', curveness: 0.18, width: 2 },
        },
      ],
    };
  }, [brData]);

  // =========================================================================
  // PILLAR 4: LIVE CLOUD FLIGHT RECORDER HUD STATE
  // =========================================================================
  const [frStreaming, setFrStreaming] = useState(true);
  const [frIntervalSec, setFrIntervalSec] = useState(5);
  const [frBusy, setFrBusy] = useState(false);
  const [frSamples, setFrSamples] = useState([]);
  const [frLatest, setFrLatest] = useState(null);
  const [freezeBusy, setFreezeBusy] = useState(false);
  const [freezePlan, setFreezePlan] = useState(null);
  const [showFrExplainer, setShowFrExplainer] = useState(false);
  const [frMode, setFrMode] = useState('TELEMETRY'); // 'TELEMETRY' | 'METRIC_EXPLORER'
  const [mxMetricType, setMxMetricType] = useState('serviceruntime.googleapis.com/api/request_count');
  const [mxHours, setMxHours] = useState(6);
  const [mxBusy, setMxBusy] = useState(false);
  const [mxData, setMxData] = useState(null);
  const [frThresholds, setFrThresholds] = useState({
    logKb: 10240, // 10 MB/hr
    bqMb: 1024, // 1 GB recent scan
    rssMb: 512, // 512 MB local RSS
  });

  const exportTelemetryCsv = () => {
    if (frSamples.length === 0) return;
    const header = 'timestamp,logging_kb_1h,cloud_run_reqs_1h,bq_mb_recent,backend_rss_mb';
    const rows = frSamples.map((s) => `${s.t},${s.logKb},${s.runReqs},${s.bqMb},${s.rssMb}`);
    downloadTextFile(`${projectId}-flight-recorder-telemetry.csv`, [header, ...rows].join('\n'), 'text/csv');
    notify(`Exported ${frSamples.length} telemetry samples to CSV`);
  };

  const activeBreaches = useMemo(() => {
    if (!frLatest?.metrics) return [];
    const m = frLatest.metrics;
    const list = [];
    if ((m.loggingKbLastHour || 0) > frThresholds.logKb) {
      list.push({
        id: 'LOG_SPIKE',
        label: `Logging Ingest (${m.loggingKbLastHour} KB/h) exceeded ${frThresholds.logKb} KB/h guardrail`,
        actionLabel: 'Inspect Noisy Logs in Shell',
        cli: `gcloud logging read 'severity>=INFO' --project=${projectId} --limit=20 --format="table(timestamp,severity,logName)" --quiet`,
      });
    }
    if ((m.bqMbProcessedRecent || 0) > frThresholds.bqMb) {
      list.push({
        id: 'BQ_SCAN_SPIKE',
        label: `BigQuery Recent Scan (${m.bqMbProcessedRecent} MB) exceeded ${frThresholds.bqMb} MB guardrail`,
        actionLabel: 'List Recent BQ Jobs in Shell',
        cli: `bq ls -j -n 15 --project_id=${projectId}`,
      });
    }
    if ((m.backendRssMb || 0) > frThresholds.rssMb) {
      list.push({
        id: 'RSS_HIGH',
        label: `Backend RSS (${m.backendRssMb} MB) exceeded ${frThresholds.rssMb} MB guardrail`,
        actionLabel: 'Check Local Node Process',
        cli: `ps -o pid,rss,vsz,cmd -p $$`,
      });
    }
    return list;
  }, [frLatest, frThresholds, projectId]);

  const exportBlackBoxDossier = () => {
    if (!frLatest) return;
    const m = frLatest.metrics || {};
    const md = [
      `# CloudPulse Flight Recorder Black-Box Incident Snapshot — \`${projectId}\``,
      '',
      `- **Captured At**: ${frLatest.timestamp}`,
      `- **Sampling Cadence**: ${frIntervalSec}s (${frSamples.length} ring-buffer samples)`,
      '',
      '## Live Telemetry KPIs',
      `- **Logging Ingest (1h)**: ${m.loggingKbLastHour ?? 0} KB (Guardrail: ${frThresholds.logKb} KB)`,
      `- **Cloud Run Requests (1h)**: ${m.cloudRunRequestsLastHour ?? 0}`,
      `- **BigQuery Scanned (Recent ${m.bqRecentJobs ?? 0} jobs)**: ${m.bqMbProcessedRecent ?? 0} MB (Guardrail: ${frThresholds.bqMb} MB)`,
      `- **Local Backend RSS**: ${m.backendRssMb ?? 0} MB (Uptime: ${m.backendUptimeSec ?? 0}s, Guardrail: ${frThresholds.rssMb} MB)`,
      '',
      '## Active Threshold Breaches',
      ...(activeBreaches.length > 0
        ? activeBreaches.map((b) => `- **${b.id}**: ${b.label}`)
        : ['- None — all live telemetry metrics are within configured guardrails.']),
      '',
      '## Local Emulator TCP Health',
      ...(frLatest.emulators || []).map(
        (e) => `- **${e.name}** (\`:${e.port}\`): ${e.up ? `UP (${e.latencyMs}ms)` : 'OFF'}`
      ),
      '',
      '## Recent BigQuery Jobs',
      ...(frLatest.recentBqJobs?.length
        ? frLatest.recentBqJobs.map(
            (j) => `- \`${j.jobId}\` (${j.location}) | **${j.state}** | ${j.mbProcessed} MB${j.errorReason ? ` | Error: ${j.errorReason}` : ''}`
          )
        : ['- No recent BigQuery jobs recorded.']),
    ].join('\n');
    downloadTextFile(`${projectId}-flight-recorder-blackbox.md`, md, 'text/markdown');
    notify(`Exported ${projectId}-flight-recorder-blackbox.md`);
  };

  const pollFlightRecorder = useCallback(async () => {
    if (!projectId) return;
    setFrBusy(true);
    try {
      const { data } = await axios.get(
        `/api/project/${encodeURIComponent(projectId)}/frontier-ops/flight-recorder`
      );
      if (data?.ok) {
        setFrLatest(data);
        const label = new Date(data.timestamp).toTimeString().slice(0, 8);
        setFrSamples((prev) =>
          [
            ...prev,
            {
              t: label,
              logKb: data.metrics?.loggingKbLastHour || 0,
              runReqs: data.metrics?.cloudRunRequestsLastHour || 0,
              bqMb: data.metrics?.bqMbProcessedRecent || 0,
              rssMb: data.metrics?.backendRssMb || 0,
            },
          ].slice(-20)
        );
      }
    } catch {
      // ignore transient poll error
    } finally {
      setFrBusy(false);
    }
  }, [projectId]);

  useEffect(() => {
    if (activeTab !== 'FLIGHT_RECORDER') return;
    pollFlightRecorder();
    if (!frStreaming) return;
    const id = setInterval(pollFlightRecorder, frIntervalSec * 1000);
    return () => clearInterval(id);
  }, [activeTab, frStreaming, frIntervalSec, pollFlightRecorder]);

  const runMetricExplorer = async (overrideMetric, overrideHours) => {
    if (!projectId) return;
    const metricToUse = (typeof overrideMetric === 'string' && overrideMetric.trim()) || mxMetricType;
    const hoursToUse = typeof overrideHours === 'number' ? overrideHours : mxHours;
    if (overrideMetric) setMxMetricType(metricToUse);
    if (typeof overrideHours === 'number') setMxHours(hoursToUse);
    setMxBusy(true);
    try {
      const { data } = await axios.post(
        `/api/project/${encodeURIComponent(projectId)}/frontier-ops/flight-recorder/metric-query`,
        { metricType: metricToUse, hours: hoursToUse }
      );
      setMxData(data);
      notify(
        `Queried ${metricToUse.split('/').slice(-2).join('/')}: ${data?.pointCount || 0} live points (${data?.seriesCount || 0} series)`
      );
    } catch (err) {
      fail(err, 'Cloud Monitoring metric query failed.');
    } finally {
      setMxBusy(false);
    }
  };

  const metricExplorerChartOption = useMemo(() => {
    if (!mxData?.points?.length) return null;
    return {
      backgroundColor: 'transparent',
      tooltip: { trigger: 'axis' },
      grid: { left: 54, right: 20, top: 24, bottom: 28 },
      xAxis: {
        type: 'category',
        data: mxData.points.map((p) => p.label),
        axisLabel: { color: '#94a3b8', fontSize: 10 },
      },
      yAxis: {
        type: 'value',
        axisLabel: { color: '#94a3b8', fontSize: 10 },
        splitLine: { lineStyle: { color: 'rgba(148,163,184,0.12)' } },
      },
      series: [
        {
          name: mxData.metricType,
          type: 'line',
          smooth: true,
          areaStyle: { color: 'rgba(245, 158, 11, 0.14)' },
          lineStyle: { color: '#f59e0b', width: 2 },
          itemStyle: { color: '#f59e0b' },
          data: mxData.points.map((p) => p.value),
        },
      ],
    };
  }, [mxData]);

  const generateFreezePlan = async () => {
    if (!projectId) return;
    setFreezeBusy(true);
    try {
      const { data } = await axios.post(
        `/api/project/${encodeURIComponent(projectId)}/frontier-ops/flight-recorder/freeze-plan`,
        {}
      );
      setFreezePlan(data);
      notify(
        `Spend Freeze Plan ready: ${data?.actionCount || 0} actions (~$${data?.totalMonthlySavingsUsd || 0}/mo)`
      );
    } catch (err) {
      fail(err, 'Failed to build Spend Freeze Plan.');
    } finally {
      setFreezeBusy(false);
    }
  };

  const oscilloscopeOption = useMemo(() => {
    if (frSamples.length === 0) return null;
    return {
      backgroundColor: 'transparent',
      tooltip: { trigger: 'axis' },
      legend: {
        textStyle: { color: '#94a3b8', fontSize: 10 },
        top: 0,
      },
      grid: { left: 48, right: 20, top: 32, bottom: 26 },
      xAxis: {
        type: 'category',
        data: frSamples.map((s) => s.t),
        axisLabel: { color: '#94a3b8', fontSize: 10 },
      },
      yAxis: {
        type: 'value',
        axisLabel: { color: '#94a3b8', fontSize: 10 },
        splitLine: { lineStyle: { color: 'rgba(148,163,184,0.12)' } },
      },
      series: [
        {
          name: 'Logging KB (1h)',
          type: 'line',
          smooth: true,
          data: frSamples.map((s) => s.logKb),
          itemStyle: { color: '#f59e0b' },
        },
        {
          name: 'Cloud Run Reqs (1h)',
          type: 'line',
          smooth: true,
          data: frSamples.map((s) => s.runReqs),
          itemStyle: { color: '#3b82f6' },
        },
        {
          name: 'BigQuery MB (recent)',
          type: 'line',
          smooth: true,
          data: frSamples.map((s) => s.bqMb),
          itemStyle: { color: '#10b981' },
        },
        {
          name: 'Backend RSS MB',
          type: 'line',
          smooth: true,
          data: frSamples.map((s) => s.rssMb),
          itemStyle: { color: '#a855f7' },
        },
      ],
    };
  }, [frSamples]);

  const groupedBrResources = useMemo(() => {
    const q = brSearch.trim().toLowerCase();
    const map = new Map();
    for (const r of brResources) {
      if (
        q &&
        !String(r.label || '').toLowerCase().includes(q) &&
        !String(r.type || '').toLowerCase().includes(q) &&
        !String(r.riskTag || '').toLowerCase().includes(q)
      ) {
        continue;
      }
      if (!map.has(r.type)) map.set(r.type, []);
      map.get(r.type).push(r);
    }
    return [...map.entries()];
  }, [brResources, brSearch]);

  const dynamicTopSpofs = useMemo(() => {
    const q = brSearch.trim().toLowerCase();
    const modeBoost = (r) => {
      const base = Number(r.spofScore || 0);
      if (brFailureMode === 'REVOKE_IAM') {
        if (r.type === 'IAM_PRINCIPAL') return base + 35;
        if (r.type === 'SERVICE_ACCOUNT') return base + 30;
        if (r.type === 'GCP_API' && /iam|cloudresourcemanager/.test(r.id)) return base + 20;
        return Math.max(5, base - 10);
      }
      if (brFailureMode === 'OUTAGE') {
        if (r.type === 'CLOUD_RUN' || r.type === 'CLOUD_SQL' || r.type === 'GCE_VM') return base + 30;
        if (r.type === 'GCP_API' && /run|compute|storage|bigquery|logging|monitoring/.test(r.id)) return base + 22;
        if (r.type === 'IAM_PRINCIPAL') return Math.max(5, base - 25);
        return base;
      }
      // DELETE mode: prioritize stateful & destructive targets
      if (r.type === 'CLOUD_SQL' || r.type === 'GCS_BUCKET' || r.type === 'BQ_DATASET') return base + 25;
      if (r.type === 'VPC_FIREWALL') return base + 15;
      return base;
    };

    const pool = (brResources.length > 0 ? brResources : brTopSpofs).filter((r) => {
      if (!q) return true;
      return (
        String(r.label || '').toLowerCase().includes(q) ||
        String(r.type || '').toLowerCase().includes(q) ||
        String(r.riskTag || '').toLowerCase().includes(q)
      );
    });

    return [...pool]
      .map((r) => ({ ...r, effectiveRiskScore: modeBoost(r) }))
      .sort((a, b) => b.effectiveRiskScore - a.effectiveRiskScore)
      .slice(0, 5);
  }, [brResources, brTopSpofs, brFailureMode, brSearch]);
  // Keep selected target synced when search filter hides the previous selection
  useEffect(() => {
    if (!brSearch.trim() || groupedBrResources.length === 0) return;
    const flatKeys = groupedBrResources.flatMap(([, items]) => items.map((r) => `${r.type}::${r.id}`));
    if (flatKeys.length > 0 && !flatKeys.includes(brSelectedKey)) {
      setBrSelectedKey(flatKeys[0]);
    }
  }, [brSearch, groupedBrResources, brSelectedKey]);

  return (
    <div className="space-y-4">
      {/* Studio Hero Header (omitted when embedded natively inside a sister studio via singlePillar) */}
      {!singlePillar && (
      <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181b] p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/35 text-amber-700 dark:text-amber-300 text-[10px] font-extrabold tracking-wider uppercase">
              <Swords className="w-3 h-3" />
              <span>FRONTIER OPS COMMAND SUITE</span>
            </div>
            <h2 className="text-lg sm:text-xl font-extrabold text-zinc-900 dark:text-zinc-100 tracking-tight">
              Time-Machine, Red/Blue Arena, Blast-Radius &amp; Live Flight Recorder
            </h2>
            <p className="text-xs text-zinc-600 dark:text-zinc-400">
              100% live GCP state snapshots, Audit-Log git blame, autonomous Gemini 4 Purple-Team duels,
              cross-service outage simulation, and real-time telemetry oscilloscope for{' '}
              <span className="font-bold text-amber-600 dark:text-amber-400">
                {projectId || 'active project'}
              </span>
              .
            </p>
          </div>
        </div>

        {/* 4 Pillar Selector Tabs (Warm-Amber Active Discipline) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 mt-4">
          {PILLARS.map((p) => {
            const Icon = p.icon;
            const isActive = activeTab === p.id;
            return (
              <button
                key={p.id}
                type="button"
                data-feature-id={p.featureId}
                onClick={() => switchTab(p.id)}
                className={`text-left rounded-xl border p-3 transition-all cursor-pointer ${
                  isActive
                    ? 'border-amber-500 bg-amber-500/10 shadow-sm shadow-amber-500/10'
                    : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/50 hover:border-amber-500/40'
                }`}
              >
                <div className="flex items-center gap-2">
                  <Icon
                    className={`w-4 h-4 ${
                      isActive ? 'text-amber-600 dark:text-amber-400' : 'text-zinc-500'
                    }`}
                  />
                  <span
                    className={`text-xs font-extrabold ${
                      isActive
                        ? 'text-amber-800 dark:text-amber-200'
                        : 'text-zinc-800 dark:text-zinc-200'
                    }`}
                  >
                    {p.label}
                  </span>
                </div>
                <p className="text-[10.5px] text-zinc-500 dark:text-zinc-400 mt-1">{p.subtitle}</p>
              </button>
            );
          })}
        </div>
      </div>
      )}

      {/* Cross-Pillar Handoff Banner: jumps straight to Time-Machine after sealing a baseline from Pillars 2/3/4 */}
      {lastSealedBaseline && activeTab !== 'TIME_MACHINE' && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
            <span className="font-bold text-zinc-900 dark:text-zinc-100 truncate">
              Baseline Sealed: &quot;{lastSealedBaseline.label}&quot;
            </span>
            <code className="font-mono text-[10.5px] px-1.5 py-0.5 rounded bg-white/80 dark:bg-zinc-950/70 text-emerald-700 dark:text-emerald-300 shrink-0">
              {String(lastSealedBaseline.fingerprint || '').slice(0, 8)}
            </code>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              data-feature-id="FOPS_BTN_OPEN_TIME_MACHINE"
              onClick={() => {
                if (singlePillar && typeof onOpenTimeMachine === 'function') {
                  onOpenTimeMachine();
                  return;
                }
                setTmMode('SNAPSHOTS');
                setDiffBaseId(lastSealedBaseline.id);
                switchTab('TIME_MACHINE');
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold cursor-pointer"
            >
              <History className="w-3.5 h-3.5" />
              <span>Open in Time-Machine →</span>
            </button>
            {!singlePillar && (
            <button
              type="button"
              data-feature-id="FOPS_BTN_INSPECT_SNAPSHOT"
              onClick={() => {
                setTmMode('SNAPSHOTS');
                setDiffBaseId(lastSealedBaseline.id);
                switchTab('TIME_MACHINE');
                inspectSnapshot(lastSealedBaseline.id);
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-emerald-500/40 bg-white/80 dark:bg-zinc-950/70 hover:bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 text-[11px] font-bold cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Inspect X-Ray</span>
            </button>
            )}
            <button
              type="button"
              onClick={() => setLastSealedBaseline(null)}
              className="px-1.5 py-1 text-[11px] text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200 cursor-pointer"
              aria-label="Dismiss sealed baseline notice"
            >
              ×
            </button>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* PILLAR 1: CLOUD TIME-MACHINE & LIVE GIT BLAME FOR GCP                */}
      {/* ==================================================================== */}
      {activeTab === 'TIME_MACHINE' && (
        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181b] p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <History className="w-4 h-4 text-amber-500" />
              <h3 className="text-sm font-extrabold text-zinc-900 dark:text-zinc-100">
                Cloud Time-Machine &amp; Live Audit-Log git blame
              </h3>
              <button
                type="button"
                data-feature-id="FOPS_TM_TOGGLE_GUIDE"
                onClick={() => setShowTmExplainer((v) => !v)}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-zinc-300 dark:border-zinc-700 text-[10px] font-bold text-zinc-600 dark:text-zinc-300 hover:border-amber-500/50 cursor-pointer"
              >
                <HelpCircle className="w-3 h-3 text-amber-500" />
                <span>{showTmExplainer ? 'Hide Guide' : 'What is this?'}</span>
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input
                value={snapLabel}
                onChange={(e) => setSnapLabel(e.target.value)}
                placeholder="Optional label (e.g. Pre-Deploy Baseline)"
                className="rounded-md border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-2.5 py-1.5 text-xs w-56"
              />
              <button
                type="button"
                disabled={snapBusy}
                onClick={() => captureSnapshot()}
                data-testid="fops-capture-snapshot-btn"
                data-feature-id="FOPS_BTN_CAPTURE_SNAPSHOT"
                className="inline-flex items-center gap-1.5 rounded-md bg-blue-600 hover:bg-blue-500 text-white px-3.5 py-1.5 text-xs font-extrabold cursor-pointer disabled:opacity-50"
              >
                <Camera className="w-3.5 h-3.5" />
                <span>{snapBusy ? 'Capturing Live State...' : 'Capture Live Snapshot'}</span>
              </button>
            </div>
          </div>

          {/* Plain-English "What is this?" Explainer */}
          {showTmExplainer && (
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-3.5 space-y-2.5">
              <div className="text-xs font-extrabold text-zinc-900 dark:text-zinc-100">
                What is Cloud Time-Machine? Think of it as <code className="font-mono text-amber-700 dark:text-amber-300">git commit</code> + <code className="font-mono text-amber-700 dark:text-amber-300">git diff</code> + <code className="font-mono text-amber-700 dark:text-amber-300">git blame</code> for your live GCP project.
              </div>
              <p className="text-[11.5px] text-zinc-600 dark:text-zinc-400 leading-relaxed">
                Whenever someone edits IAM roles, opens a firewall port, enables an API, or modifies a Cloud Run service or bucket outside Terraform, Cloud Time-Machine catches the exact drift, shows <strong>who made the change</strong> in Cloud Audit Logs, and generates the exact <code className="font-mono">gcloud</code> rollback command to undo it.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px]">
                <div className="p-2.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white/80 dark:bg-zinc-950/60">
                  <div className="font-extrabold text-zinc-900 dark:text-zinc-100">1. Seal 9-Domain Baseline</div>
                  <p className="text-zinc-500 dark:text-zinc-400 mt-0.5">
                    Saves a SHA-256 cryptographic snapshot of IAM, Firewalls, VMs, Cloud Run, GCS, Cloud SQL, APIs, BigQuery &amp; Service Accounts.
                  </p>
                </div>
                <div className="p-2.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white/80 dark:bg-zinc-950/60">
                  <div className="font-extrabold text-zinc-900 dark:text-zinc-100">2. Diff vs Live &amp; Inspect X-Ray</div>
                  <p className="text-zinc-500 dark:text-zinc-400 mt-0.5">
                    Compare any baseline against live GCP to spot exact added/removed/modified resources, or inspect &amp; export full snapshot JSON.
                  </p>
                </div>
                <div className="p-2.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white/80 dark:bg-zinc-950/60">
                  <div className="font-extrabold text-zinc-900 dark:text-zinc-100">3. Live git blame &amp; 1-Click Rewind</div>
                  <p className="text-zinc-500 dark:text-zinc-400 mt-0.5">
                    See which IAM principal mutated your project in the last 24h/7d, inspect their permissions, or run rollback CLIs in Shell.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* 4 Actionable KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            <div
              data-feature-id="FOPS_TM_KPI_BASELINES"
              className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/50 p-3 flex flex-col justify-between gap-2"
            >
              <div>
                <div className="text-[10.5px] font-bold text-zinc-500">Saved Baselines</div>
                <div className="text-lg font-extrabold text-zinc-900 dark:text-zinc-100 mt-0.5">
                  {snapshots.length} {snapshots.length === 1 ? 'Snapshot' : 'Snapshots'}
                </div>
                <div className="text-[10.5px] text-zinc-500">
                  {snapshots[0]
                    ? `Latest: ${snapshots[0].label}`
                    : 'No baseline captured yet'}
                </div>
              </div>
              <button
                type="button"
                disabled={snapBusy}
                onClick={() => captureSnapshot('Pre-Deploy Baseline')}
                className="w-full inline-flex items-center justify-center gap-1 rounded-md border border-amber-500/40 bg-amber-500/10 hover:bg-amber-500/20 text-amber-800 dark:text-amber-300 px-2.5 py-1 text-[11px] font-bold cursor-pointer disabled:opacity-50"
              >
                <Camera className="w-3 h-3" />
                <span>Seal Pre-Deploy Baseline</span>
              </button>
            </div>

            <div
              data-feature-id="FOPS_TM_KPI_DRIFT"
              className={`rounded-xl border p-3 flex flex-col justify-between gap-2 ${
                diffData
                  ? diffData.identical
                    ? 'border-emerald-500/35 bg-emerald-500/5'
                    : 'border-amber-500/45 bg-amber-500/10'
                  : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/50'
              }`}
            >
              <div>
                <div className="text-[10.5px] font-bold text-zinc-500">Live Drift Posture</div>
                <div className="text-lg font-extrabold text-zinc-900 dark:text-zinc-100 mt-0.5">
                  {diffData
                    ? diffData.identical
                      ? '0 Drift (Clean)'
                      : `${diffData.totalChanges} Changes`
                    : 'Not Checked Yet'}
                </div>
                <div className="text-[10.5px] text-zinc-500">
                  {diffData
                    ? `${diffData.rollbackCommands?.length || 0} rollback CLIs synthesized`
                    : 'Compare latest baseline vs live GCP'}
                </div>
              </div>
              <button
                type="button"
                disabled={diffBusy || snapshots.length === 0}
                onClick={() => {
                  setTmMode('SNAPSHOTS');
                  runTimeMachineDiff(snapshots[0]?.id, 'LIVE');
                }}
                className="w-full inline-flex items-center justify-center gap-1 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:border-amber-500/50 text-zinc-800 dark:text-zinc-200 px-2.5 py-1 text-[11px] font-bold cursor-pointer disabled:opacity-50"
              >
                <GitCompare className="w-3 h-3 text-amber-500" />
                <span>{diffBusy ? 'Comparing...' : 'Check Drift vs Live Now'}</span>
              </button>
            </div>

            <div
              data-feature-id="FOPS_TM_KPI_BLAME"
              className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/50 p-3 flex flex-col justify-between gap-2"
            >
              <div>
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[10.5px] font-bold text-zinc-500">Live Audit git blame</span>
                  <span className="text-[9px] font-extrabold px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                    NO SNAPSHOT NEEDED
                  </span>
                </div>
                <div className="text-lg font-extrabold text-zinc-900 dark:text-zinc-100 mt-0.5">
                  {liveBlameData || diffData
                    ? `${activeBlameEntries.length} Admin Mutations`
                    : 'Always Live'}
                </div>
                <div className="text-[10.5px] text-zinc-500">
                  {activeTopPrincipals.length > 0
                    ? `Top: ${activeTopPrincipals[0].email.split('@')[0]}`
                    : 'Reads GCP Admin Activity Logs directly'}
                </div>
              </div>
              <button
                type="button"
                disabled={liveBlameBusy}
                onClick={() => {
                  setTmMode('AUDIT_BLAME');
                  fetchLiveAuditBlame(24);
                }}
                data-feature-id="FOPS_BTN_LOAD_BLAME"
                className="w-full inline-flex items-center justify-center gap-1 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:border-amber-500/50 text-zinc-800 dark:text-zinc-200 px-2.5 py-1 text-[11px] font-bold cursor-pointer disabled:opacity-50"
              >
                <UserCheck className="w-3 h-3 text-amber-500" />
                <span>{liveBlameBusy ? 'Querying Logs...' : 'Open Live Audit Blame (24h)'}</span>
              </button>
            </div>

            <div
              data-feature-id="FOPS_TM_KPI_XRAY"
              className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/50 p-3 flex flex-col justify-between gap-2"
            >
              <div>
                <div className="text-[10.5px] font-bold text-zinc-500">9-Domain Estate X-Ray</div>
                <div className="text-lg font-extrabold text-zinc-900 dark:text-zinc-100 mt-0.5">
                  {snapshots[0]
                    ? `${
                        (snapshots[0].summary?.iamBindings || 0) +
                        (snapshots[0].summary?.firewalls || 0) +
                        (snapshots[0].summary?.vms || 0) +
                        (snapshots[0].summary?.cloudRunServices || 0) +
                        (snapshots[0].summary?.buckets || 0) +
                        (snapshots[0].summary?.sqlInstances || 0) +
                        (snapshots[0].summary?.enabledApis || 0) +
                        (snapshots[0].summary?.bigqueryDatasets || 0) +
                        (snapshots[0].summary?.serviceAccounts || 0)
                      } Tracked Items`
                    : '9 GCP Domains'}
                </div>
                <div className="text-[10.5px] text-zinc-500">
                  Browse every captured resource &amp; export JSON
                </div>
              </div>
              <button
                type="button"
                disabled={snapshots.length === 0 || Boolean(inspectBusyId)}
                onClick={() => {
                  setTmMode('SNAPSHOTS');
                  if (snapshots[0]) inspectSnapshot(snapshots[0].id);
                }}
                data-feature-id="FOPS_BTN_INSPECT_SNAPSHOT"
                className="w-full inline-flex items-center justify-center gap-1 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:border-amber-500/50 text-zinc-800 dark:text-zinc-200 px-2.5 py-1 text-[11px] font-bold cursor-pointer disabled:opacity-50"
              >
                <Eye className="w-3 h-3 text-amber-500" />
                <span>{inspectBusyId ? 'Loading X-Ray...' : 'Inspect Latest Snapshot'}</span>
              </button>
            </div>
          </div>

          {/* Clear 2-Mode Switcher separating Snapshot-Based Drift vs Always-Live Audit Blame */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <button
              type="button"
              data-feature-id="FOPS_TM_MODE_SNAPSHOTS"
              onClick={() => setTmMode('SNAPSHOTS')}
              className={`flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                tmMode === 'SNAPSHOTS'
                  ? 'border-amber-500 bg-amber-500/10'
                  : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/40 hover:border-amber-500/40'
              }`}
            >
              <div>
                <div
                  className={`text-xs font-extrabold flex items-center gap-1.5 ${
                    tmMode === 'SNAPSHOTS'
                      ? 'text-amber-800 dark:text-amber-300'
                      : 'text-zinc-800 dark:text-zinc-200'
                  }`}
                >
                  <GitCompare className="w-3.5 h-3.5" />
                  <span>1. State Snapshots, Drift Diff &amp; Rewind</span>
                </div>
                <div className="text-[10.5px] text-zinc-500 mt-0.5">
                  Requires a saved baseline · Compares before vs. after across 9 GCP domains
                </div>
              </div>
              <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-zinc-200/80 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 shrink-0">
                {snapshots.length} saved
              </span>
            </button>

            <button
              type="button"
              data-feature-id="FOPS_TM_MODE_BLAME"
              onClick={() => setTmMode('AUDIT_BLAME')}
              className={`flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                tmMode === 'AUDIT_BLAME'
                  ? 'border-amber-500 bg-amber-500/10'
                  : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/40 hover:border-amber-500/40'
              }`}
            >
              <div>
                <div
                  className={`text-xs font-extrabold flex items-center gap-1.5 ${
                    tmMode === 'AUDIT_BLAME'
                      ? 'text-amber-800 dark:text-amber-300'
                      : 'text-zinc-800 dark:text-zinc-200'
                  }`}
                >
                  <UserCheck className="w-3.5 h-3.5" />
                  <span>2. Live Cloud Audit Log git blame</span>
                </div>
                <div className="text-[10.5px] text-zinc-500 mt-0.5">
                  Always live (no snapshot needed) · Reads Google Cloud Admin Activity Logs directly
                </div>
              </div>
              <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 shrink-0">
                Always Live
              </span>
            </button>
          </div>

          {tmMode === 'SNAPSHOTS' && (
            <div className="space-y-4">
          {/* Diff Controls */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-end text-xs p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/40">
            <div className="md:col-span-5">
              <label className="block text-[10px] text-zinc-500 font-bold mb-1">
                Base Snapshot (From)
              </label>
              <select
                value={diffBaseId}
                onChange={(e) => setDiffBaseId(e.target.value)}
                className="w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-2.5 py-1.5 text-xs"
              >
                {snapshots.length === 0 && <option value="">Capture a snapshot first...</option>}
                {snapshots.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label} [{s.fingerprint.slice(0, 8)}]
                  </option>
                ))}
              </select>
            </div>
            <div className="md:col-span-5">
              <label className="block text-[10px] text-zinc-500 font-bold mb-1">
                Target State (To)
              </label>
              <select
                value={diffTargetId}
                onChange={(e) => setDiffTargetId(e.target.value)}
                className="w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-2.5 py-1.5 text-xs"
              >
                <option value="LIVE">Live GCP Estate (Now)</option>
                {snapshots.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label} [{s.fingerprint.slice(0, 8)}]
                  </option>
                ))}
              </select>
            </div>
            <div className="md:col-span-2">
              <button
                type="button"
                disabled={diffBusy || snapshots.length === 0}
                onClick={() => runTimeMachineDiff()}
                data-feature-id="FOPS_BTN_RUN_DIFF"
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-md bg-blue-600 hover:bg-blue-500 text-white px-3 py-1.5 text-xs font-extrabold cursor-pointer disabled:opacity-50"
              >
                <GitCompare className="w-3.5 h-3.5" />
                <span>{diffBusy ? 'Diffing...' : 'Diff + Blame'}</span>
              </button>
            </div>
          </div>

          {/* Persisted Snapshots Ledger */}
          {snapshots.length > 0 && (
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] font-bold text-zinc-500">
                <span>Local Time-Machine Ledger ({snapshots.length} snapshots saved)</span>
                <span className="text-[10px] font-normal">
                  Use &quot;Diff vs Live&quot; to check drift or &quot;Inspect&quot; to browse all 9 domains &amp; export JSON
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {snapshots.slice(0, 6).map((s) => {
                  const isSelectedBase = diffBaseId === s.id;
                  return (
                    <div
                      key={s.id}
                      className={`flex items-center justify-between gap-2 p-2.5 rounded-lg border text-[11px] transition-colors ${
                        isSelectedBase
                          ? 'border-amber-500/50 bg-amber-500/5'
                          : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/60'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-zinc-900 dark:text-zinc-100 truncate">
                            {s.label}
                          </span>
                          <code className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-zinc-200/70 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 shrink-0">
                            {s.fingerprint.slice(0, 8)}
                          </code>
                        </div>
                        <div className="text-[10px] text-zinc-500 mt-0.5">
                          {String(s.capturedAt || '').slice(0, 19).replace('T', ' ')} UTC · IAM:{s.summary?.iamBindings || 0} · FW:
                          {s.summary?.firewalls || 0} · APIs:{s.summary?.enabledApis || 0} · GCS:
                          {s.summary?.buckets || 0} · SAs:{s.summary?.serviceAccounts || 0}
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          disabled={diffBusy}
                          data-feature-id="FOPS_BTN_QUICK_DIFF"
                          onClick={() => runTimeMachineDiff(s.id, 'LIVE')}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/35 text-amber-800 dark:text-amber-300 text-[10px] font-bold cursor-pointer disabled:opacity-50"
                        >
                          <GitCompare className="w-3 h-3" />
                          <span>Diff vs Live</span>
                        </button>
                        <button
                          type="button"
                          disabled={inspectBusyId === s.id}
                          data-feature-id="FOPS_BTN_INSPECT_SNAPSHOT"
                          onClick={() => inspectSnapshot(s.id)}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:border-amber-500/40 text-zinc-700 dark:text-zinc-200 text-[10px] font-bold cursor-pointer disabled:opacity-50"
                        >
                          <Eye className="w-3 h-3" />
                          <span>Inspect</span>
                        </button>
                        <button
                          type="button"
                          data-feature-id="FOPS_BTN_DELETE_SNAPSHOT"
                          onClick={() => deleteSnapshot(s.id)}
                          className="p-1.5 rounded hover:bg-red-500/15 text-zinc-500 hover:text-red-500 cursor-pointer"
                          title="Delete snapshot"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 9-Domain Snapshot X-Ray Browser (Actionable even with 0 drift) */}
          {inspectedSnap && (
            <div className="rounded-xl border border-amber-500/35 bg-zinc-50/70 dark:bg-zinc-900/50 p-3.5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-extrabold text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
                    <Eye className="w-3.5 h-3.5 text-amber-500" />
                    <span>Snapshot X-Ray: {inspectedSnap.label}</span>
                    <code className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-zinc-200 dark:bg-zinc-800">
                      {inspectedSnap.fingerprint}
                    </code>
                  </div>
                  <div className="text-[10.5px] text-zinc-500">
                    Captured {String(inspectedSnap.capturedAt || '').slice(0, 19).replace('T', ' ')} UTC — Full 9-domain cryptographic state archive
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    data-feature-id="FOPS_BTN_EXPORT_SNAPSHOT_JSON"
                    onClick={() => exportSnapshotJson(inspectedSnap)}
                    className="inline-flex items-center gap-1 rounded-md border border-amber-500/40 bg-amber-500/15 hover:bg-amber-500/25 px-2.5 py-1 text-[11px] font-bold text-amber-800 dark:text-amber-300 cursor-pointer"
                  >
                    <FileJson className="w-3.5 h-3.5" />
                    <span>Export Snapshot JSON</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setInspectedSnap(null)}
                    className="px-2 py-1 text-[11px] text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200 cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {Object.entries(TIME_MACHINE_DOMAIN_LABELS).map(([k, label]) => {
                  const arr = Array.isArray(inspectedSnap.state?.[k]) ? inspectedSnap.state[k] : [];
                  const active = inspectDomain === k;
                  return (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setInspectDomain(k)}
                      className={`px-2.5 py-1 rounded-md border text-[11px] font-bold cursor-pointer ${
                        active
                          ? 'border-amber-500 bg-amber-500/15 text-amber-800 dark:text-amber-300'
                          : 'border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-zinc-600 dark:text-zinc-400 hover:border-amber-500/40'
                      }`}
                    >
                      {label} ({arr.length})
                    </button>
                  );
                })}
              </div>
              <div className="max-h-52 overflow-y-auto rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 divide-y divide-zinc-200 dark:divide-zinc-800 text-[11px]">
                {(Array.isArray(inspectedSnap.state?.[inspectDomain])
                  ? inspectedSnap.state[inspectDomain]
                  : []
                ).length === 0 ? (
                  <div className="p-3 text-zinc-500">
                    No resources captured in {TIME_MACHINE_DOMAIN_LABELS[inspectDomain] || inspectDomain}.
                  </div>
                ) : (
                  inspectedSnap.state[inspectDomain].slice(0, 50).map((item, idx) => (
                    <div key={idx} className="px-3 py-1.5 flex items-center justify-between gap-2">
                      <code className="font-mono text-zinc-800 dark:text-zinc-200 break-all">
                        {formatDiffRecord(
                          inspectDomain,
                          inspectDomain === 'enabledApis' && typeof item === 'string'
                            ? { api: item }
                            : item
                        )}
                      </code>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* Semantic Diff Results */}
          {diffData && (
            <div className="space-y-4 pt-3 border-t border-zinc-200 dark:border-zinc-800">
              <div
                className={`flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl border text-xs ${
                  diffData.identical
                    ? 'border-emerald-500/35 bg-emerald-500/10'
                    : 'border-amber-500/35 bg-amber-500/10'
                }`}
              >
                <div className="flex items-center gap-2">
                  {diffData.identical ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                  ) : (
                    <ShieldAlert className="w-4 h-4 text-amber-500 shrink-0" />
                  )}
                  <div>
                    <div className="font-extrabold text-zinc-900 dark:text-zinc-100">
                      {diffData.identical
                        ? 'IDENTICAL STATE — Zero Infrastructure Drift Detected'
                        : `DRIFT DETECTED — ${diffData.totalChanges} Semantic Changes Across 9 Domains`}
                    </div>
                    <div className="text-[10.5px] text-zinc-600 dark:text-zinc-400">
                      {diffData.base?.label} (<code className="font-mono">{diffData.base?.fingerprint?.slice(0, 8)}</code>) →{' '}
                      {diffData.target?.label} (<code className="font-mono">{diffData.target?.fingerprint?.slice(0, 8)}</code>)
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    data-feature-id="FOPS_BTN_EXPORT_DIFF_MD"
                    onClick={exportDriftMarkdown}
                    className="inline-flex items-center gap-1 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:border-amber-500/50 px-2.5 py-1 text-[11px] font-bold text-zinc-800 dark:text-zinc-200 cursor-pointer"
                  >
                    <FileText className="w-3.5 h-3.5 text-amber-500" />
                    <span>Export Drift (.md)</span>
                  </button>
                  {diffData.rollbackCommands?.length > 0 && (
                    <button
                      type="button"
                      data-feature-id="FOPS_BTN_EXPORT_ROLLBACK_SH"
                      onClick={exportRollbackScript}
                      className="inline-flex items-center gap-1 rounded-md border border-amber-500/40 bg-amber-500/15 hover:bg-amber-500/25 px-2.5 py-1 text-[11px] font-bold text-amber-800 dark:text-amber-300 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Rollback Script (.sh)</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Interactive 9-Domain Diff Grid */}
              <div className="space-y-2">
                <div className="text-[11px] font-bold text-zinc-500">
                  9-Domain Semantic Drift Matrix (Click any card to inspect exact resource deltas)
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-9 gap-2 text-center text-[11px]">
                  {Object.entries(diffData.diffs || {}).map(([domain, d]) => {
                    const cnt = (d.added?.length || 0) + (d.removed?.length || 0) + (d.modified?.length || 0);
                    const isSelected = selectedDiffDomain === domain;
                    return (
                      <button
                        key={domain}
                        type="button"
                        data-feature-id="FOPS_TIME_MACHINE_DOMAIN_CARD"
                        onClick={() => setSelectedDiffDomain(isSelected ? '' : domain)}
                        className={`p-2 rounded-lg border text-center transition-all cursor-pointer ${
                          isSelected
                            ? 'border-amber-500 bg-amber-500/15 ring-1 ring-amber-500/40'
                            : cnt > 0
                              ? 'border-amber-500/40 bg-amber-500/10 hover:border-amber-500'
                              : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50 hover:border-zinc-400 dark:hover:border-zinc-700'
                        }`}
                      >
                        <div className="font-extrabold text-zinc-900 dark:text-zinc-100">
                          +{d.added?.length || 0} / -{d.removed?.length || 0} / ~{d.modified?.length || 0}
                        </div>
                        <div className="text-[9.5px] text-zinc-500 truncate mt-0.5">
                          {TIME_MACHINE_DOMAIN_LABELS[domain] || domain}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Expandable Exact Semantic Drift Inspector */}
                {selectedDiffDomain && diffData.diffs?.[selectedDiffDomain] && (
                  <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/50 p-3 space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-extrabold text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
                        <ChevronRight className="w-3.5 h-3.5 text-amber-500" />
                        <span>
                          Exact Drift Inspector — {TIME_MACHINE_DOMAIN_LABELS[selectedDiffDomain] || selectedDiffDomain}
                        </span>
                      </span>
                      <button
                        type="button"
                        onClick={() => setSelectedDiffDomain('')}
                        className="text-[10.5px] text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200 cursor-pointer"
                      >
                        Close
                      </button>
                    </div>
                    {(diffData.diffs[selectedDiffDomain].added?.length || 0) +
                      (diffData.diffs[selectedDiffDomain].removed?.length || 0) +
                      (diffData.diffs[selectedDiffDomain].modified?.length || 0) ===
                    0 ? (
                      <p className="text-[11px] text-emerald-600 dark:text-emerald-400">
                        Zero changes in {TIME_MACHINE_DOMAIN_LABELS[selectedDiffDomain] || selectedDiffDomain} between the selected states.
                      </p>
                    ) : (
                      <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                        {(diffData.diffs[selectedDiffDomain].added || []).map((item, i) => (
                          <div
                            key={`add-${i}`}
                            className="flex items-start gap-2 p-2 rounded-md border border-emerald-500/30 bg-emerald-500/10 text-[11px]"
                          >
                            <span className="px-1.5 py-0.5 rounded bg-emerald-600 text-white text-[9px] font-extrabold shrink-0">
                              ADDED
                            </span>
                            <code className="font-mono text-zinc-900 dark:text-zinc-100 break-all">
                              {formatDiffRecord(selectedDiffDomain, item)}
                            </code>
                          </div>
                        ))}
                        {(diffData.diffs[selectedDiffDomain].removed || []).map((item, i) => (
                          <div
                            key={`rem-${i}`}
                            className="flex items-start gap-2 p-2 rounded-md border border-red-500/30 bg-red-500/10 text-[11px]"
                          >
                            <span className="px-1.5 py-0.5 rounded bg-red-600 text-white text-[9px] font-extrabold shrink-0">
                              REMOVED
                            </span>
                            <code className="font-mono text-zinc-900 dark:text-zinc-100 break-all">
                              {formatDiffRecord(selectedDiffDomain, item)}
                            </code>
                          </div>
                        ))}
                        {(diffData.diffs[selectedDiffDomain].modified || []).map((item, i) => (
                          <div
                            key={`mod-${i}`}
                            className="flex items-start gap-2 p-2 rounded-md border border-amber-500/30 bg-amber-500/10 text-[11px]"
                          >
                            <span className="px-1.5 py-0.5 rounded bg-amber-500 text-zinc-950 text-[9px] font-extrabold shrink-0">
                              MODIFIED
                            </span>
                            <div className="space-y-0.5 min-w-0">
                              <div className="text-zinc-500 line-through break-all">
                                <code className="font-mono">{formatDiffRecord(selectedDiffDomain, item.before)}</code>
                              </div>
                              <div className="text-zinc-900 dark:text-zinc-100 font-semibold break-all">
                                <code className="font-mono">{formatDiffRecord(selectedDiffDomain, item.after)}</code>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Rollback Commands */}
              {diffData.rollbackCommands?.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-xs font-bold text-amber-700 dark:text-amber-300">
                    1-Click Rewind / Rollback Commands ({diffData.rollbackCommands.length})
                  </div>
                  {diffData.rollbackCommands.map((rb, idx) => (
                    <div
                      key={idx}
                      className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/60 text-[11px]"
                    >
                      <div className="min-w-0">
                        <div className="text-zinc-500 text-[10px]">
                          [{rb.domain}] {rb.reason}
                        </div>
                        <code className="font-mono text-zinc-900 dark:text-zinc-100 break-all">{rb.command}</code>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {typeof onRunInShell === 'function' && (
                          <button
                            type="button"
                            data-feature-id="FOPS_BTN_RUN_SHELL"
                            onClick={() => onRunInShell(rb.command)}
                            className="px-2 py-0.5 rounded bg-amber-500 text-zinc-950 text-[10px] font-bold cursor-pointer"
                          >
                            $ Shell
                          </button>
                        )}
                        <button
                          type="button"
                          data-feature-id="FOPS_BTN_COPY_CLI"
                          onClick={() => copyText(rb.command, 'rollback CLI')}
                          className="px-2 py-0.5 rounded bg-zinc-200 dark:bg-zinc-800 text-[10px] font-bold cursor-pointer"
                        >
                          Copy
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
            </div>
          )}

          {/* Mode 2: Always-Live Cloud Audit Log git blame (No Snapshot Required) */}
          {tmMode === 'AUDIT_BLAME' && (
          <div className="space-y-2.5 pt-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-xs font-extrabold text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
                  <UserCheck className="w-3.5 h-3.5 text-amber-500" />
                  <span>
                    Live Cloud Audit Log Attribution (git blame — {filteredAuditBlame.length} of{' '}
                    {activeBlameEntries.length} admin mutations)
                  </span>
                </div>
                <p className="text-[10.5px] text-zinc-500">
                  Query Google Cloud Admin Activity logs directly anytime — no diff required — to see who modified IAM, Compute, Run, or Storage.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  disabled={liveBlameBusy}
                  data-feature-id="FOPS_BTN_LOAD_BLAME"
                  onClick={() => fetchLiveAuditBlame(24)}
                  className={`px-2.5 py-1 rounded-md border text-[11px] font-bold cursor-pointer disabled:opacity-50 ${
                    liveBlameData && liveBlameHours === 24
                      ? 'border-amber-500 bg-amber-500/15 text-amber-800 dark:text-amber-300'
                      : 'border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-200 hover:border-amber-500/50'
                  }`}
                >
                  {liveBlameBusy && liveBlameHours === 24 ? 'Loading...' : 'Load Last 24h'}
                </button>
                <button
                  type="button"
                  disabled={liveBlameBusy}
                  data-feature-id="FOPS_BTN_LOAD_BLAME"
                  onClick={() => fetchLiveAuditBlame(168)}
                  className={`px-2.5 py-1 rounded-md border text-[11px] font-bold cursor-pointer disabled:opacity-50 ${
                    liveBlameData && liveBlameHours === 168
                      ? 'border-amber-500 bg-amber-500/15 text-amber-800 dark:text-amber-300'
                      : 'border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-200 hover:border-amber-500/50'
                  }`}
                >
                  {liveBlameBusy && liveBlameHours === 168 ? 'Loading...' : 'Load Last 7d'}
                </button>
                <button
                  type="button"
                  disabled={liveBlameBusy}
                  data-feature-id="FOPS_BTN_LOAD_BLAME"
                  onClick={() => fetchLiveAuditBlame(720)}
                  className={`px-2.5 py-1 rounded-md border text-[11px] font-bold cursor-pointer disabled:opacity-50 ${
                    liveBlameData && liveBlameHours === 720
                      ? 'border-amber-500 bg-amber-500/15 text-amber-800 dark:text-amber-300'
                      : 'border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-200 hover:border-amber-500/50'
                  }`}
                >
                  {liveBlameBusy && liveBlameHours === 720 ? 'Loading...' : 'Load Last 30d'}
                </button>
                <button
                  type="button"
                  disabled={snapBusy}
                  onClick={() => {
                    setTmMode('SNAPSHOTS');
                    captureSnapshot('Post-Audit Baseline');
                  }}
                  className="px-2.5 py-1 rounded-md border border-amber-500/40 bg-amber-500/15 hover:bg-amber-500/25 text-amber-800 dark:text-amber-300 text-[11px] font-bold cursor-pointer disabled:opacity-50"
                >
                  Seal Post-Audit Baseline
                </button>
                {activeBlameEntries.length > 0 && (
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      value={blameSearch}
                      onChange={(e) => setBlameSearch(e.target.value)}
                      placeholder="Filter principal, method..."
                      className="pl-8 pr-2.5 py-1 rounded-md border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-[11px] w-48"
                    />
                  </div>
                )}
              </div>
            </div>

            {/* Top Mutators Quick-Filter Chips */}
            {activeTopPrincipals.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 text-[10.5px]">
                <span className="text-zinc-500 font-bold">Top Mutators:</span>
                <button
                  type="button"
                  onClick={() => setBlamePrincipalFilter('ALL')}
                  className={`px-2 py-0.5 rounded-full border cursor-pointer font-bold ${
                    blamePrincipalFilter === 'ALL'
                      ? 'border-amber-500 bg-amber-500/15 text-amber-800 dark:text-amber-300'
                      : 'border-zinc-300 dark:border-zinc-700 text-zinc-600 dark:text-zinc-400'
                  }`}
                >
                  All ({activeBlameEntries.length})
                </button>
                {activeTopPrincipals.map((p) => (
                  <button
                    key={p.email}
                    type="button"
                    onClick={() =>
                      setBlamePrincipalFilter(blamePrincipalFilter === p.email ? 'ALL' : p.email)
                    }
                    className={`px-2 py-0.5 rounded-full border cursor-pointer font-semibold ${
                      blamePrincipalFilter === p.email
                        ? 'border-amber-500 bg-amber-500/15 text-amber-800 dark:text-amber-300'
                        : 'border-zinc-300 dark:border-zinc-700 text-zinc-600 dark:text-zinc-400 hover:border-amber-500/40'
                    }`}
                  >
                    {p.email} ({p.count})
                  </button>
                ))}
              </div>
            )}

            {filteredAuditBlame.length > 0 ? (
              <div className="overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800">
                <table className="w-full text-left text-[11px]">
                  <thead className="bg-zinc-100 dark:bg-zinc-900 text-zinc-500 text-[10px]">
                    <tr>
                      <th className="px-2.5 py-1.5">Timestamp (UTC)</th>
                      <th className="px-2.5 py-1.5">Principal (Who)</th>
                      <th className="px-2.5 py-1.5">Method</th>
                      <th className="px-2.5 py-1.5">Resource</th>
                      <th className="px-2.5 py-1.5">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                    {filteredAuditBlame.slice(0, 15).map((e, i) => {
                      const inspectIamCli = `gcloud projects get-iam-policy ${projectId} --flatten="bindings[].members" --filter="bindings.members:${e.principalEmail}" --format="table(bindings.role,bindings.members)" --quiet`;
                      return (
                        <tr key={i} className="hover:bg-zinc-50 dark:hover:bg-zinc-900/40">
                          <td className="px-2.5 py-1.5 text-zinc-500 whitespace-nowrap">
                            {String(e.timestamp).slice(0, 19).replace('T', ' ')}
                          </td>
                          <td className="px-2.5 py-1.5 text-amber-700 dark:text-amber-300 font-bold">
                            {e.principalEmail}
                          </td>
                          <td className="px-2.5 py-1.5 text-zinc-900 dark:text-zinc-100">
                            <code className="font-mono text-[10.5px]">{e.methodName}</code>
                          </td>
                          <td className="px-2.5 py-1.5 text-zinc-500">{e.resourceName}</td>
                          <td className="px-2.5 py-1.5 whitespace-nowrap">
                            {typeof onRunInShell === 'function' ? (
                              <button
                                type="button"
                                data-feature-id="FOPS_BTN_RUN_SHELL"
                                onClick={() => onRunInShell(inspectIamCli)}
                                className="px-2 py-0.5 rounded bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/35 text-amber-800 dark:text-amber-300 text-[10px] font-bold cursor-pointer"
                              >
                                Inspect IAM in Shell
                              </button>
                            ) : (
                              <button
                                type="button"
                                data-feature-id="FOPS_BTN_COPY_CLI"
                                onClick={() => copyText(inspectIamCli, 'IAM inspection CLI')}
                                className="px-2 py-0.5 rounded bg-zinc-200 dark:bg-zinc-800 text-[10px] font-bold cursor-pointer"
                              >
                                Copy IAM CLI
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-xs text-zinc-500">
                {activeBlameEntries.length > 0
                  ? 'No audit log entries match your current filter.'
                  : liveBlameData || diffData
                    ? 'No Admin Activity audit log mutations recorded in this time window.'
                    : 'Click "Load Last 24h" or "Load Last 7d" above to pull live GCP Admin Activity audit logs.'}
              </p>
            )}
          </div>
          )}
        </div>
      )}

      {/* ==================================================================== */}
      {/* PILLAR 2: AUTONOMOUS RED-TEAM VS. BLUE-TEAM ARENA                    */}
      {/* ==================================================================== */}
      {activeTab === 'PURPLE_ARENA' && (
        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181b] p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Swords className="w-4 h-4 text-amber-500" />
              <h3 className="text-sm font-extrabold text-zinc-900 dark:text-zinc-100">
                Autonomous Red-Team vs. Blue-Team Purple Arena
              </h3>
              <button
                type="button"
                data-feature-id="FOPS_ARENA_TOGGLE_GUIDE"
                onClick={() => setShowArenaExplainer((v) => !v)}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-zinc-300 dark:border-zinc-700 text-[10px] font-bold text-zinc-600 dark:text-zinc-300 hover:border-amber-500/50 cursor-pointer"
              >
                <HelpCircle className="w-3 h-3 text-amber-500" />
                <span>{showArenaExplainer ? 'Hide Guide' : 'What is this?'}</span>
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={arenaBusy}
                onClick={runPurpleArena}
                data-testid="fops-run-arena-btn"
                data-feature-id="FOPS_BTN_RUN_ARENA"
                className="inline-flex items-center gap-1.5 rounded-md bg-blue-600 hover:bg-blue-500 text-white px-3.5 py-1.5 text-xs font-extrabold cursor-pointer disabled:opacity-50"
              >
                <Play className="w-3.5 h-3.5" />
                <span>
                  {arenaBusy
                    ? 'Running Live Duel...'
                    : arenaData
                      ? 'Re-Run Red vs. Blue Duel'
                      : 'Launch Red vs. Blue Duel'}
                </span>
              </button>
            </div>
          </div>

          {/* Collapsed-by-default Plain-English "What is this?" Guide */}
          {showArenaExplainer && (
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-3.5 space-y-2.5">
              <div className="text-xs font-extrabold text-zinc-900 dark:text-zinc-100">
                What is the Purple-Team Arena? An automated, zero-mutation security duel against your live GCP posture.
              </div>
              <p className="text-[11.5px] text-zinc-600 dark:text-zinc-400 leading-relaxed">
                Instead of static checklists, the Arena inspects your live VPC Firewalls, Standing IAM Owner/Editor bindings, GCS legacy ACLs, public Cloud Run services, and Model Armor APIs — then pairs a <strong>Red Team</strong> (real attack chains + read-only verification probes) against a <strong>Blue Team</strong> (exact least-privilege <code className="font-mono">gcloud</code> countermeasures) powered by Gemini 4.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px]">
                <div className="p-2.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white/80 dark:bg-zinc-950/60">
                  <div className="font-extrabold text-zinc-900 dark:text-zinc-100">1. Verify Exposure Safely</div>
                  <p className="text-zinc-500 dark:text-zinc-400 mt-0.5">
                    Every round includes a read-only Red Probe CLI so you can verify the exact risk before touching anything.
                  </p>
                </div>
                <div className="p-2.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white/80 dark:bg-zinc-950/60">
                  <div className="font-extrabold text-zinc-900 dark:text-zinc-100">2. Seal Baseline &amp; Apply Fix</div>
                  <p className="text-zinc-500 dark:text-zinc-400 mt-0.5">
                    Seal a Time-Machine checkpoint in 1 click, then dispatch Blue-Team countermeasures into Shell or export a `.sh` script.
                  </p>
                </div>
                <div className="p-2.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white/80 dark:bg-zinc-950/60">
                  <div className="font-extrabold text-zinc-900 dark:text-zinc-100">3. Measure Posture Lift</div>
                  <p className="text-zinc-500 dark:text-zinc-400 mt-0.5">
                    See projected score improvement (`Before → After /100`) and export an executive Markdown dossier for SOC reviews.
                  </p>
                </div>
              </div>
            </div>
          )}

          <ZeroSniffingWebCryptoEnclaveBar
            projectId={projectId}
            compact
            selectedModel={arenaModel}
            onChangeModel={setArenaModel}
            preferredProvider={arenaPreferredProvider}
            onChangePreferredProvider={setArenaPreferredProvider}
            onShowToast={notify}
          />

          {/* Pre-Duel Actionable Readiness State */}
          {!arenaData && (
            <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/40 p-4 space-y-3">
              <div>
                <div className="text-xs font-extrabold text-zinc-900 dark:text-zinc-100">
                  5 Live GCP Attack Surfaces Audited (100% Read-Only Reconnaissance)
                </div>
                <p className="text-[11px] text-zinc-500 mt-0.5">
                  Use &quot;Launch Red vs. Blue Duel&quot; above to inspect your real project posture, rank exploit chains, and generate ready-to-run Blue-Team fixes.
                </p>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-[11px]">
                {[
                  { title: 'VPC Firewalls', desc: '0.0.0.0/0 open ingress rules' },
                  { title: 'Standing IAM', desc: 'Owner / Editor privilege paths' },
                  { title: 'GCS Buckets', desc: 'Legacy ACL & UBLA posture' },
                  { title: 'Cloud Run', desc: 'Public ingress & attached SAs' },
                  { title: 'AI Guardrails', desc: 'Model Armor prompt shield' },
                ].map((surface) => (
                  <div
                    key={surface.title}
                    className="p-2.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950"
                  >
                    <div className="font-extrabold text-zinc-900 dark:text-zinc-100">{surface.title}</div>
                    <div className="text-[10px] text-zinc-500 mt-0.5">{surface.desc}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {arenaData && (
            <div className="space-y-4">
              {/* Actionable 4-Card Scoreboard */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                <div
                  data-feature-id="FOPS_ARENA_KPI_BEFORE"
                  className="p-3 rounded-xl border border-red-500/35 bg-red-500/10 flex flex-col justify-between gap-2"
                >
                  <div>
                    <div className="text-[10.5px] font-bold text-zinc-600 dark:text-zinc-400">
                      Current Live Posture
                    </div>
                    <div className="text-xl font-extrabold text-red-600 dark:text-red-400 mt-0.5">
                      {arenaData.beforeScore}/100
                    </div>
                    <div className="text-[10px] text-zinc-500">
                      {(arenaData.rounds || []).length} live exposure{(arenaData.rounds || []).length === 1 ? '' : 's'} detected
                    </div>
                  </div>
                  {arenaData.rounds?.[0] && typeof onRunInShell === 'function' && (
                    <button
                      type="button"
                      data-feature-id="FOPS_BTN_RED_PROBE"
                      onClick={() => onRunInShell(arenaData.rounds[0].redProbeCli)}
                      className="w-full px-2 py-1 rounded-md border border-red-500/35 bg-white/80 dark:bg-zinc-950/70 hover:bg-red-500/15 text-red-700 dark:text-red-300 text-[10.5px] font-bold cursor-pointer"
                    >
                      Verify Top Risk in Shell →
                    </button>
                  )}
                </div>

                <div
                  data-feature-id="FOPS_ARENA_KPI_AFTER"
                  className="p-3 rounded-xl border border-emerald-500/35 bg-emerald-500/10 flex flex-col justify-between gap-2"
                >
                  <div>
                    <div className="text-[10.5px] font-bold text-zinc-600 dark:text-zinc-400">
                      After Blue-Team Fixes
                    </div>
                    <div className="text-xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-0.5">
                      {arenaData.afterScore}/100
                    </div>
                    <div className="text-[10px] text-zinc-500">
                      Projected hardened security score
                    </div>
                  </div>
                  {arenaData.rounds?.length > 0 && (
                    <button
                      type="button"
                      data-feature-id="FOPS_BTN_EXPORT_HARDENING_SH"
                      onClick={exportBlueHardeningScript}
                      className="w-full px-2 py-1 rounded-md border border-emerald-500/35 bg-white/80 dark:bg-zinc-950/70 hover:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[10.5px] font-bold cursor-pointer"
                    >
                      Download All Fixes (.sh) →
                    </button>
                  )}
                </div>

                <div
                  data-feature-id="FOPS_ARENA_KPI_LIFT"
                  className="p-3 rounded-xl border border-amber-500/35 bg-amber-500/10 flex flex-col justify-between gap-2"
                >
                  <div>
                    <div className="text-[10.5px] font-bold text-zinc-600 dark:text-zinc-400">
                      Projected Risk Reduction
                    </div>
                    <div className="text-xl font-extrabold text-amber-700 dark:text-amber-300 mt-0.5">
                      +{arenaData.scoreDelta} pts
                    </div>
                    <div className="text-[10px] text-zinc-500">
                      Seal baseline before applying fixes
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={snapBusy}
                    onClick={() => captureSnapshot('Pre-Purple-Fix Baseline')}
                    className="w-full px-2 py-1 rounded-md border border-amber-500/40 bg-white/80 dark:bg-zinc-950/70 hover:bg-amber-500/20 text-amber-800 dark:text-amber-300 text-[10.5px] font-bold cursor-pointer disabled:opacity-50"
                  >
                    Seal Time-Machine Baseline →
                  </button>
                </div>

                <div
                  data-feature-id="FOPS_ARENA_KPI_ENGINE"
                  className="p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 flex flex-col justify-between gap-2"
                >
                  <div>
                    <div className="text-[10.5px] font-bold text-zinc-500">Tactical Reasoning Engine</div>
                    <div className="text-xs font-extrabold text-zinc-900 dark:text-zinc-100 mt-1 truncate">
                      {arenaData.aiModel}
                    </div>
                    <div className="text-[10px] text-zinc-500 mt-0.5">
                      Audited {String(arenaData.duelAt || '').slice(11, 19)} UTC
                    </div>
                  </div>
                  <button
                    type="button"
                    data-feature-id="FOPS_BTN_EXPORT_DOSSIER"
                    onClick={exportPurpleDossier}
                    className="w-full px-2 py-1 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 hover:border-amber-500/50 text-zinc-800 dark:text-zinc-200 text-[10.5px] font-bold cursor-pointer"
                  >
                    Export Executive Dossier (.md) →
                  </button>
                </div>
              </div>

              {/* Red vs Blue Briefs */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="p-3.5 rounded-xl border border-red-500/35 bg-red-500/[0.04] space-y-1">
                  <div className="text-xs font-extrabold text-red-600 dark:text-red-400">
                    RED-TEAM ATTACK ASSESSMENT
                  </div>
                  <p className="text-xs text-zinc-700 dark:text-zinc-300">{arenaData.redTeamBrief}</p>
                </div>
                <div className="p-3.5 rounded-xl border border-emerald-500/35 bg-emerald-500/[0.04] space-y-1">
                  <div className="text-xs font-extrabold text-emerald-600 dark:text-emerald-400">
                    BLUE-TEAM DEFENSE STRATEGY
                  </div>
                  <p className="text-xs text-zinc-700 dark:text-zinc-300">{arenaData.blueTeamBrief}</p>
                </div>
              </div>

              {/* Severity Filter Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-extrabold text-zinc-900 dark:text-zinc-100">
                  Actionable Attack Chains &amp; Blue-Team Countermeasures ({filteredArenaRounds.length} of{' '}
                  {(arenaData.rounds || []).length})
                </div>
                <div className="flex items-center gap-1 text-[10.5px]">
                  {['ALL', 'HIGH', 'MEDIUM', 'LOW'].map((sev) => (
                    <button
                      key={sev}
                      type="button"
                      onClick={() => setArenaSeverityFilter(sev)}
                      className={`px-2 py-0.5 rounded-full border font-bold cursor-pointer ${
                        arenaSeverityFilter === sev
                          ? 'border-amber-500 bg-amber-500/15 text-amber-800 dark:text-amber-300'
                          : 'border-zinc-300 dark:border-zinc-700 text-zinc-600 dark:text-zinc-400 hover:border-amber-500/40'
                      }`}
                    >
                      {sev}
                    </button>
                  ))}
                </div>
              </div>

              {/* Round-by-Round Actionable Cards (with Red Verification Probe + Blue Fix) */}
              <div className="space-y-2.5">
                {filteredArenaRounds.length === 0 ? (
                  <div className="p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/40 text-xs text-zinc-500 flex items-center justify-between gap-2">
                    <span>
                      No attack chains match severity <strong>{arenaSeverityFilter}</strong>.
                    </span>
                    <button
                      type="button"
                      onClick={() => setArenaSeverityFilter('ALL')}
                      className="px-2.5 py-1 rounded-md border border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300 text-[11px] font-bold cursor-pointer"
                    >
                      Show All ({(arenaData.rounds || []).length})
                    </button>
                  </div>
                ) : (
                filteredArenaRounds.map((r, i) => (
                  <div
                    key={r.id || i}
                    className="p-3.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/50 space-y-2.5 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-extrabold text-zinc-900 dark:text-zinc-100">
                        Round {i + 1}: {r.id}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          r.severity === 'HIGH'
                            ? 'bg-red-500/15 text-red-700 dark:text-red-300'
                            : r.severity === 'MEDIUM'
                              ? 'bg-amber-500/20 text-amber-700 dark:text-amber-300'
                              : 'bg-zinc-200 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300'
                        }`}
                      >
                        {r.severity} · +{r.riskReduction} pts
                      </span>
                    </div>
                    <div className="text-[11.5px] text-red-600 dark:text-red-400">
                      <span className="font-bold">Red Attack Chain:</span> {r.attackChain}
                    </div>
                    <div className="text-[11.5px] text-emerald-700 dark:text-emerald-300">
                      <span className="font-bold">Blue Countermeasure:</span> {r.blueFixSummary}
                    </div>

                    {/* Step 1: Read-Only Red Verification Probe */}
                    {r.redProbeCli && (
                      <div className="flex flex-wrap items-center justify-between gap-2 p-2 rounded-lg border border-red-500/20 bg-red-500/[0.03]">
                        <div className="min-w-0">
                          <div className="text-[10px] font-bold text-red-600 dark:text-red-400">
                            Step 1 · Verify Exposure (Read-Only Probe)
                          </div>
                          <code className="font-mono text-[10.5px] text-zinc-700 dark:text-zinc-300 break-all">
                            {r.redProbeCli}
                          </code>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {typeof onRunInShell === 'function' && (
                            <button
                              type="button"
                              data-feature-id="FOPS_BTN_RED_PROBE"
                              onClick={() => onRunInShell(r.redProbeCli)}
                              className="px-2 py-0.5 rounded border border-red-500/40 bg-red-500/10 hover:bg-red-500/20 text-red-700 dark:text-red-300 text-[10px] font-bold cursor-pointer"
                            >
                              Verify in Shell
                            </button>
                          )}
                          <button
                            type="button"
                            data-feature-id="FOPS_BTN_COPY_CLI"
                            onClick={() => copyText(r.redProbeCli, `${r.id} probe`)}
                            className="px-2 py-0.5 rounded bg-zinc-200 dark:bg-zinc-800 text-[10px] font-bold cursor-pointer"
                          >
                            Copy
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Step 2: Blue-Team Countermeasure CLI */}
                    <div className="flex flex-wrap items-center justify-between gap-2 p-2 rounded-lg border border-emerald-500/25 bg-emerald-500/[0.04]">
                      <div className="min-w-0">
                        <div className="text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                          Step 2 · Apply Blue-Team Remediation
                        </div>
                        <code className="font-mono text-[10.5px] text-zinc-800 dark:text-zinc-200 break-all">
                          {r.blueFixCli}
                        </code>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {typeof onRunInShell === 'function' && (
                          <button
                            type="button"
                            data-feature-id="FOPS_BTN_RUN_SHELL"
                            onClick={() => onRunInShell(r.blueFixCli)}
                            className="px-2 py-0.5 rounded bg-amber-500 text-zinc-950 text-[10px] font-bold cursor-pointer"
                          >
                            $ Shell Fix
                          </button>
                        )}
                        <button
                          type="button"
                          data-feature-id="FOPS_BTN_COPY_CLI"
                          onClick={() => copyText(r.blueFixCli, r.id)}
                          className="px-2 py-0.5 rounded bg-zinc-200 dark:bg-zinc-800 text-[10px] font-bold cursor-pointer"
                        >
                          Copy
                        </button>
                      </div>
                    </div>
                  </div>
                ))
                )}
              </div>

              {arenaData.mermaidGraph && (
                <MermaidArchitectureDiagram
                  title="Red-Team Attack Paths vs. Blue-Team Countermeasures"
                  chart={arenaData.mermaidGraph}
                  defaultExpanded={false}
                />
              )}
            </div>
          )}
        </div>
      )}

      {/* ==================================================================== */}
      {/* PILLAR 3: INTERACTIVE "WHAT-IF" BLAST-RADIUS SIMULATOR               */}
      {/* ==================================================================== */}
      {activeTab === 'BLAST_RADIUS' && (
        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181b] p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Network className="w-4 h-4 text-amber-500" />
              <h3 className="text-sm font-extrabold text-zinc-900 dark:text-zinc-100">
                Interactive &quot;What-If&quot; Blast-Radius Simulator
              </h3>
              <button
                type="button"
                data-feature-id="FOPS_BR_TOGGLE_GUIDE"
                onClick={() => setShowBrExplainer((v) => !v)}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-zinc-300 dark:border-zinc-700 text-[10px] font-bold text-zinc-600 dark:text-zinc-300 hover:border-amber-500/50 cursor-pointer"
              >
                <HelpCircle className="w-3 h-3 text-amber-500" />
                <span>{showBrExplainer ? 'Hide Guide' : 'What is this?'}</span>
              </button>
            </div>
            <button
              type="button"
              disabled={brLoadingRes}
              onClick={loadBlastResources}
              data-feature-id="FOPS_BTN_REFRESH_RESOURCES"
              className="inline-flex items-center gap-1.5 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2.5 py-1.5 text-xs font-bold cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${brLoadingRes ? 'animate-spin' : ''}`} />
              <span>Refresh Resources ({brResources.length})</span>
            </button>
          </div>

          {/* Collapsed-by-default Plain-English "What is this?" Guide */}
          {showBrExplainer && (
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-3.5 space-y-2 text-[11.5px] text-zinc-600 dark:text-zinc-400">
              <div className="text-xs font-extrabold text-zinc-900 dark:text-zinc-100">
                What is the Blast-Radius Simulator? A 100% read-only &quot;what breaks if I delete or revoke this?&quot; safety check.
              </div>
              <p className="leading-relaxed">
                Before deleting a Service Account, VPC Firewall, Cloud Run service, VM, GCS Bucket, BigQuery Dataset, Cloud SQL instance, IAM Principal, or Enabled API, run a dry-run simulation here. CloudPulse correlates live GCP dependencies to show <strong>Tier-1 direct failures</strong>, <strong>Tier-2 cascading ripples</strong>, a force-directed dependency graph, and a safe DR runbook — without mutating a single resource.
              </p>
            </div>
          )}

          {/* Step 1: Simulated Event Mode Segmented Bar (immediately updates Top-5 SPOFs + active simulation) */}
          <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/40">
            <span className="text-[11px] font-extrabold text-zinc-700 dark:text-zinc-300">
              Failure Scenario:
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { id: 'DELETE', label: 'Accidental Deletion' },
                { id: 'OUTAGE', label: 'Regional / Service Outage' },
                { id: 'REVOKE_IAM', label: 'IAM Permission Revocation' },
              ].map((m) => {
                const active = brFailureMode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      setBrFailureMode(m.id);
                      if (brData && brSelectedKey) runBlastSimulation(brSelectedKey, m.id);
                    }}
                    className={`px-3 py-1 rounded-lg border text-[11px] font-bold transition-all cursor-pointer ${
                      active
                        ? 'border-amber-500 bg-amber-500/15 text-amber-800 dark:text-amber-300'
                        : 'border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-zinc-600 dark:text-zinc-400 hover:border-amber-500/40'
                    }`}
                  >
                    {m.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Primary Fast Path (ON TOP): Mode-Aware Top-5 Live Single Points of Failure (SPOFs) */}
          {dynamicTopSpofs.length > 0 && (
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-1 text-[11px]">
                <span className="font-extrabold text-zinc-900 dark:text-zinc-100">
                  {brSearch.trim()
                    ? `Top Matching Targets for "${brSearch.trim()}"`
                    : `Recommended: Top 5 Live Single Points of Failure (${
                        brFailureMode === 'REVOKE_IAM'
                          ? 'IAM Revocation'
                          : brFailureMode === 'OUTAGE'
                            ? 'Service Outage'
                            : 'Accidental Deletion'
                      })`}
                </span>
                <span className="text-[10.5px] text-zinc-500">
                  Click any card to simulate immediately — or pick another resource below
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
                {dynamicTopSpofs.map((r) => {
                  const k = `${r.type}::${r.id}`;
                  const active = brSelectedKey === k;
                  return (
                    <button
                      key={k}
                      type="button"
                      disabled={brBusy}
                      data-feature-id="FOPS_BR_SPOF_CARD"
                      onClick={() => runBlastSimulation(k, brFailureMode)}
                      className={`text-left p-2.5 rounded-xl border transition-all cursor-pointer disabled:opacity-50 ${
                        active
                          ? 'border-amber-500 bg-amber-500/10'
                          : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/50 hover:border-amber-500/50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1 text-[10px]">
                        <span className="font-extrabold text-amber-700 dark:text-amber-300 truncate">
                          {r.type}
                        </span>
                        <span className="px-1.5 py-0.5 rounded bg-red-500/15 text-red-700 dark:text-red-300 font-bold shrink-0">
                          Risk {r.effectiveRiskScore || r.spofScore || 0}
                        </span>
                      </div>
                      <div className="text-[11px] font-bold text-zinc-900 dark:text-zinc-100 truncate mt-1">
                        {r.id}
                      </div>
                      <div className="text-[10px] text-zinc-500 truncate mt-0.5">
                        {r.riskTag || 'Live dependency target'}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Secondary Custom Choice Bar: Clearly invites user to pick any other live resource */}
          <div className="p-3 rounded-xl border border-dashed border-zinc-300 dark:border-zinc-700 bg-zinc-50/50 dark:bg-zinc-900/30 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-1 text-[11px]">
              <span className="font-bold text-zinc-700 dark:text-zinc-300">
                Or choose any other live GCP resource manually ({brResources.length} discovered)
              </span>
              <span className="text-[10px] text-zinc-500">
                Filter by name/type or pick from all 9 domains
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-end text-xs">
              <div className="md:col-span-4">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    value={brSearch}
                    onChange={(e) => setBrSearch(e.target.value)}
                    placeholder="Filter by API, IAM, VM, bucket, dataset..."
                    className="w-full pl-8 pr-2.5 py-1.5 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs"
                  />
                </div>
              </div>
              <div className="md:col-span-5">
                <select
                  aria-label="Select Blast-Radius Target"
                  value={brSelectedKey}
                  onChange={(e) => {
                    const nextKey = e.target.value;
                    setBrSelectedKey(nextKey);
                    if (brData && nextKey) runBlastSimulation(nextKey, brFailureMode);
                  }}
                  className="w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-2.5 py-1.5 text-xs"
                >
                  {groupedBrResources.length === 0 && (
                    <option value="">
                      {brResources.length > 0
                        ? 'No resources match your filter...'
                        : 'Discovering live project resources...'}
                    </option>
                  )}
                  {groupedBrResources.map(([type, items]) => (
                    <optgroup key={type} label={`${type} (${items.length})`}>
                      {items.map((r) => (
                        <option key={`${r.type}::${r.id}`} value={`${r.type}::${r.id}`}>
                          {r.label}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </div>
              <div className="md:col-span-3">
                <button
                  type="button"
                  disabled={brBusy || !brSelectedKey}
                  onClick={() => runBlastSimulation()}
                  data-testid="fops-simulate-blast-btn"
                  data-feature-id="FOPS_BTN_SIMULATE_BLAST"
                  className="w-full inline-flex items-center justify-center gap-1.5 rounded-md bg-blue-600 hover:bg-blue-500 text-white px-3 py-1.5 text-xs font-extrabold cursor-pointer disabled:opacity-50"
                >
                  <ShieldAlert className="w-3.5 h-3.5" />
                  <span>{brBusy ? 'Simulating...' : 'Simulate Selected Target'}</span>
                </button>
              </div>
            </div>
          </div>

          {brData && (
            <div className="space-y-4">
              {/* 3 Actionable Blast-Radius KPI Cards (Zero Duplicate Buttons) */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                <div
                  data-feature-id="FOPS_BR_KPI_SEVERITY"
                  className="p-3 rounded-xl border border-red-500/35 bg-red-500/10 flex flex-col justify-between gap-2"
                >
                  <div>
                    <div className="text-[10.5px] font-bold text-zinc-600 dark:text-zinc-400">
                      Blast Severity ({brData.failureMode})
                    </div>
                    <div className="text-lg font-extrabold text-red-600 dark:text-red-400 mt-0.5">
                      {brData.severity}
                    </div>
                    <div className="text-[10px] text-zinc-500 truncate">
                      {brData.resourceType}: {brData.resourceId}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={snapBusy}
                    onClick={() => captureSnapshot(`Pre-Change: ${brData.resourceId}`)}
                    className="w-full px-2 py-1 rounded-md border border-red-500/35 bg-white/80 dark:bg-zinc-950/70 hover:bg-red-500/15 text-red-700 dark:text-red-300 text-[10.5px] font-bold cursor-pointer disabled:opacity-50"
                  >
                    Seal Pre-Change Baseline →
                  </button>
                </div>

                <div
                  data-feature-id="FOPS_BR_KPI_TIER1"
                  className="p-3 rounded-xl border border-amber-500/35 bg-amber-500/10 flex flex-col justify-between gap-2"
                >
                  <div>
                    <div className="text-[10.5px] font-bold text-zinc-600 dark:text-zinc-400">
                      Tier-1 Direct Impacts
                    </div>
                    <div className="text-lg font-extrabold text-amber-700 dark:text-amber-300 mt-0.5">
                      {brData.tier1Count} Immediate Failure{brData.tier1Count === 1 ? '' : 's'}
                    </div>
                    <div className="text-[10px] text-zinc-500">
                      Inspect live target before any change
                    </div>
                  </div>
                  {brData.preChangeVerifyCli && typeof onRunInShell === 'function' && (
                    <button
                      type="button"
                      data-feature-id="FOPS_BTN_BR_VERIFY_SHELL"
                      onClick={() => onRunInShell(brData.preChangeVerifyCli)}
                      className="w-full px-2 py-1 rounded-md border border-amber-500/40 bg-white/80 dark:bg-zinc-950/70 hover:bg-amber-500/20 text-amber-800 dark:text-amber-300 text-[10.5px] font-bold cursor-pointer"
                    >
                      Verify Target Live in Shell →
                    </button>
                  )}
                </div>

                <div
                  data-feature-id="FOPS_BR_KPI_TIER2"
                  className="p-3 rounded-xl border border-blue-500/35 bg-blue-500/10 flex flex-col justify-between gap-2"
                >
                  <div>
                    <div className="text-[10.5px] font-bold text-zinc-600 dark:text-zinc-400">
                      Tier-2 Cascading Impacts
                    </div>
                    <div className="text-lg font-extrabold text-blue-700 dark:text-blue-300 mt-0.5">
                      {brData.tier2Count} Downstream Ripple{brData.tier2Count === 1 ? '' : 's'}
                    </div>
                    <div className="text-[10px] text-zinc-500">
                      Export change-review DR runbook
                    </div>
                  </div>
                  <button
                    type="button"
                    data-feature-id="FOPS_BTN_EXPORT_BR_MD"
                    onClick={exportBlastRunbookMarkdown}
                    className="w-full px-2 py-1 rounded-md border border-blue-500/35 bg-white/80 dark:bg-zinc-950/70 hover:bg-blue-500/15 text-blue-700 dark:text-blue-300 text-[10.5px] font-bold cursor-pointer"
                  >
                    Export DR Runbook (.md) →
                  </button>
                </div>
              </div>

              {blastGraphOption && (
                <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 p-3 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[10.5px]">
                    <span className="font-bold text-zinc-700 dark:text-zinc-300">
                      Live Cross-Service Dependency Force Graph
                    </span>
                    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full border border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 font-bold">
                      Source: 9 Live GCP Control-Plane APIs · Deterministic Correlation · $0.00 Read-Only
                    </span>
                  </div>
                  <ReactECharts option={blastGraphOption} style={{ height: 320 }} />
                </div>
              )}

              {/* 3-Column Tier-1, Tier-2 & Safe DR Runbook */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 text-xs">
                <div className="p-3 rounded-xl border border-amber-500/30 bg-amber-500/[0.04] space-y-1.5">
                  <div className="font-extrabold text-amber-700 dark:text-amber-300">
                    Tier-1 Direct Impacts ({brData.tier1?.length || 0})
                  </div>
                  {(brData.tier1 || []).length === 0 ? (
                    <p className="text-[11px] text-zinc-500">No direct Tier-1 dependencies detected.</p>
                  ) : (
                    brData.tier1.map((item) => (
                      <div key={item.id} className="text-[11px]">
                        <span className="font-bold text-zinc-900 dark:text-zinc-100">{item.name}:</span>{' '}
                        <span className="text-zinc-600 dark:text-zinc-400">{item.detail}</span>
                      </div>
                    ))
                  )}
                </div>

                <div className="p-3 rounded-xl border border-blue-500/30 bg-blue-500/[0.04] space-y-1.5">
                  <div className="font-extrabold text-blue-700 dark:text-blue-300">
                    Tier-2 Cascading Ripples ({brData.tier2?.length || 0})
                  </div>
                  {(brData.tier2 || []).length === 0 ? (
                    <p className="text-[11px] text-zinc-500">No cascading Tier-2 ripples detected.</p>
                  ) : (
                    brData.tier2.map((item) => (
                      <div key={item.id} className="text-[11px]">
                        <span className="font-bold text-zinc-900 dark:text-zinc-100">{item.name}:</span>{' '}
                        <span className="text-zinc-600 dark:text-zinc-400">{item.detail}</span>
                      </div>
                    ))
                  )}
                </div>

                <div className="p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/50 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-1">
                    <span className="font-extrabold text-zinc-900 dark:text-zinc-100">
                      Safe-Decommission &amp; DR Runbook
                    </span>
                    {brData.reversibility && (
                      <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-800 dark:text-amber-300 text-[9.5px] font-bold">
                        {brData.reversibility.split('(')[0].trim()}
                      </span>
                    )}
                  </div>
                  {(brData.safeRunbook || []).map((step, i) => (
                    <div key={i} className="text-[11px] text-zinc-700 dark:text-zinc-300">
                      {step}
                    </div>
                  ))}
                  {brData.recoveryCli && (
                    <div className="pt-1.5 border-t border-zinc-200 dark:border-zinc-800 space-y-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                          Emergency Recovery / Undo CLI:
                        </span>
                        <div className="flex items-center gap-1">
                          {typeof onRunInShell === 'function' && !brData.recoveryCli.startsWith('#') && (
                            <button
                              type="button"
                              data-feature-id="FOPS_BTN_RUN_SHELL"
                              onClick={() => onRunInShell(brData.recoveryCli)}
                              className="px-1.5 py-0.5 rounded bg-amber-500 text-zinc-950 text-[9.5px] font-bold cursor-pointer"
                            >
                              $ Shell
                            </button>
                          )}
                          <button
                            type="button"
                            data-feature-id="FOPS_BTN_COPY_CLI"
                            onClick={() => copyText(brData.recoveryCli, 'recovery CLI')}
                            className="px-1.5 py-0.5 rounded bg-zinc-200 dark:bg-zinc-800 text-[9.5px] font-bold cursor-pointer"
                          >
                            Copy
                          </button>
                        </div>
                      </div>
                      <code className="font-mono text-[10px] text-zinc-800 dark:text-zinc-200 break-all block">
                        {brData.recoveryCli}
                      </code>
                    </div>
                  )}
                </div>
              </div>

              {brData.mermaidGraph && (
                <MermaidArchitectureDiagram
                  title="Blast-Radius Ripple Summary"
                  chart={brData.mermaidGraph}
                  defaultExpanded={false}
                />
              )}
            </div>
          )}

          {/* Recent What-If Simulations Comparison Ledger */}
          {brHistory.length > 1 && (
            <div className="space-y-1.5 pt-3 border-t border-zinc-200 dark:border-zinc-800">
              <div className="text-[11px] font-bold text-zinc-500">
                Session What-If Comparison Ledger ({brHistory.length} scenarios — click any row to compare)
              </div>
              <div className="overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800">
                <table className="w-full text-left text-[11px]">
                  <thead className="bg-zinc-100 dark:bg-zinc-900 text-zinc-500 text-[10px]">
                    <tr>
                      <th className="px-2.5 py-1.5">Target Resource</th>
                      <th className="px-2.5 py-1.5">Event</th>
                      <th className="px-2.5 py-1.5">Severity</th>
                      <th className="px-2.5 py-1.5">Tier-1 / Tier-2</th>
                      <th className="px-2.5 py-1.5">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                    {brHistory.map((h) => {
                      const isCurrent =
                        brData &&
                        brData.resourceId === h.resourceId &&
                        brData.failureMode === h.failureMode;
                      return (
                        <tr
                          key={h._key}
                          className={
                            isCurrent
                              ? 'bg-amber-500/10'
                              : 'hover:bg-zinc-50 dark:hover:bg-zinc-900/40'
                          }
                        >
                          <td className="px-2.5 py-1.5 font-bold text-zinc-900 dark:text-zinc-100">
                            {h.resourceType}: {h.resourceId}
                          </td>
                          <td className="px-2.5 py-1.5 text-zinc-600 dark:text-zinc-400">
                            {h.failureMode}
                          </td>
                          <td className="px-2.5 py-1.5 font-extrabold text-amber-700 dark:text-amber-300">
                            {h.severity}
                          </td>
                          <td className="px-2.5 py-1.5 text-zinc-600 dark:text-zinc-400">
                            {h.tier1Count} direct / {h.tier2Count} cascading
                          </td>
                          <td className="px-2.5 py-1.5">
                            <button
                              type="button"
                              data-feature-id="FOPS_BR_HISTORY_REOPEN"
                              onClick={() => {
                                setBrSelectedKey(`${h.resourceType}::${h.resourceId}`);
                                setBrFailureMode(h.failureMode);
                                setBrData(h);
                              }}
                              className="px-2 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:border-amber-500/50 text-[10px] font-bold cursor-pointer"
                            >
                              {isCurrent ? 'Viewing' : 'Open Graph'}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ==================================================================== */}
      {/* PILLAR 4: LIVE CLOUD FLIGHT RECORDER TELEMETRY HUD                   */}
      {/* ==================================================================== */}
      {activeTab === 'FLIGHT_RECORDER' && (
        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181b] p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-amber-500" />
              <h3 className="text-sm font-extrabold text-zinc-900 dark:text-zinc-100">
                Live Cloud Flight Recorder HUD &amp; Reversible Spend Freeze
              </h3>
              <button
                type="button"
                data-feature-id="FOPS_FR_TOGGLE_GUIDE"
                onClick={() => setShowFrExplainer((v) => !v)}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-zinc-300 dark:border-zinc-700 text-[10px] font-bold text-zinc-600 dark:text-zinc-300 hover:border-amber-500/50 cursor-pointer"
              >
                <HelpCircle className="w-3 h-3 text-amber-500" />
                <span>{showFrExplainer ? 'Hide Guide' : 'What is this?'}</span>
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div
                data-feature-id="FOPS_FR_CADENCE_SELECT"
                className="inline-flex items-center rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 overflow-hidden text-[11px] font-bold"
              >
                {[5, 15, 30].map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => setFrIntervalSec(sec)}
                    className={`px-2 py-1.5 cursor-pointer ${
                      frIntervalSec === sec
                        ? 'bg-amber-500/20 text-amber-800 dark:text-amber-300'
                        : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                    }`}
                  >
                    {sec}s
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setFrStreaming((s) => !s)}
                data-feature-id="FOPS_BTN_TOGGLE_STREAM"
                className="inline-flex items-center gap-1.5 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-1.5 text-xs font-bold cursor-pointer"
              >
                {frStreaming ? <Pause className="w-3.5 h-3.5 text-amber-500" /> : <Play className="w-3.5 h-3.5" />}
                <span>{frStreaming ? `Live ${frIntervalSec}s: ON` : 'Stream Paused'}</span>
              </button>
              <button
                type="button"
                disabled={frBusy}
                onClick={pollFlightRecorder}
                data-feature-id="FOPS_BTN_POLL_HUD"
                className="inline-flex items-center gap-1.5 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-1.5 text-xs font-bold cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${frBusy ? 'animate-spin' : ''}`} />
                <span>Sample Now</span>
              </button>
            </div>
          </div>

          {/* Collapsed-by-default Plain-English "What is this?" Guide */}
          {showFrExplainer && (
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-3.5 space-y-2 text-[11.5px] text-zinc-600 dark:text-zinc-400">
              <div className="text-xs font-extrabold text-zinc-900 dark:text-zinc-100">
                What is the Flight Recorder HUD? A live 5-second GCP telemetry oscilloscope paired with a reversible Non-Prod Spend Freeze planner.
              </div>
              <p className="leading-relaxed">
                It streams live Cloud Monitoring metrics (Logging ingest &amp; Cloud Run requests), BigQuery scanned MB, local backend RSS, and local Emulator TCP health every 5 seconds. When you need to cut overnight or weekend non-prod costs, click <strong>Build Spend Freeze Plan</strong> to generate both a reviewable <strong>Freeze (.sh)</strong> script AND a matching <strong>Wake-Up / Thaw (.sh)</strong> script — zero resources are modified until you run them.
              </p>
            </div>
          )}

          {/* Actionable 5-Card Live Telemetry KPIs */}
          {frLatest && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
              <div
                data-feature-id="FOPS_FR_KPI_LOGGING"
                className="p-3 rounded-xl border border-amber-500/35 bg-amber-500/10 flex flex-col justify-between gap-2"
              >
                <div>
                  <div className="text-[10.5px] font-bold text-zinc-600 dark:text-zinc-400">
                    Logging Ingest (1h)
                  </div>
                  <div className="text-lg font-extrabold text-amber-700 dark:text-amber-300 mt-0.5">
                    {frLatest.metrics?.loggingKbLastHour ?? 0} KB
                  </div>
                </div>
                {typeof onRunInShell === 'function' && (
                  <button
                    type="button"
                    onClick={() =>
                      onRunInShell(
                        `gcloud logging read 'severity>=WARNING' --project=${projectId} --limit=10 --format="table(timestamp,severity,logName,textPayload)" --quiet`
                      )
                    }
                    className="w-full px-2 py-1 rounded-md border border-amber-500/40 bg-white/80 dark:bg-zinc-950/70 hover:bg-amber-500/20 text-amber-800 dark:text-amber-300 text-[10px] font-bold cursor-pointer"
                  >
                    Tail Warnings in Shell →
                  </button>
                )}
              </div>

              <div
                data-feature-id="FOPS_FR_KPI_RUN"
                className="p-3 rounded-xl border border-blue-500/35 bg-blue-500/10 flex flex-col justify-between gap-2"
              >
                <div>
                  <div className="text-[10.5px] font-bold text-zinc-600 dark:text-zinc-400">
                    Cloud Run Reqs (1h)
                  </div>
                  <div className="text-lg font-extrabold text-blue-700 dark:text-blue-300 mt-0.5">
                    {frLatest.metrics?.cloudRunRequestsLastHour ?? 0}
                  </div>
                </div>
                {typeof onRunInShell === 'function' && (
                  <button
                    type="button"
                    onClick={() =>
                      onRunInShell(`gcloud run services list --project=${projectId} --quiet`)
                    }
                    className="w-full px-2 py-1 rounded-md border border-blue-500/35 bg-white/80 dark:bg-zinc-950/70 hover:bg-blue-500/15 text-blue-700 dark:text-blue-300 text-[10px] font-bold cursor-pointer"
                  >
                    List Run Fleet in Shell →
                  </button>
                )}
              </div>

              <div
                data-feature-id="FOPS_FR_KPI_BQ"
                className="p-3 rounded-xl border border-emerald-500/35 bg-emerald-500/10 flex flex-col justify-between gap-2"
              >
                <div>
                  <div className="text-[10.5px] font-bold text-zinc-600 dark:text-zinc-400">
                    BQ Scanned ({frLatest.metrics?.bqRecentJobs ?? 0} jobs)
                  </div>
                  <div className="text-lg font-extrabold text-emerald-700 dark:text-emerald-300 mt-0.5">
                    {frLatest.metrics?.bqMbProcessedRecent ?? 0} MB
                  </div>
                </div>
                {typeof onRunInShell === 'function' && (
                  <button
                    type="button"
                    onClick={() => onRunInShell(`bq ls -j -n 10 --project_id=${projectId}`)}
                    className="w-full px-2 py-1 rounded-md border border-emerald-500/35 bg-white/80 dark:bg-zinc-950/70 hover:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold cursor-pointer"
                  >
                    Inspect BQ Jobs in Shell →
                  </button>
                )}
              </div>

              <div
                data-feature-id="FOPS_FR_KPI_RSS"
                className="p-3 rounded-xl border border-purple-500/35 bg-purple-500/10 flex flex-col justify-between gap-2"
              >
                <div>
                  <div className="text-[10.5px] font-bold text-zinc-600 dark:text-zinc-400">
                    Backend RSS ({frLatest.metrics?.backendUptimeSec ?? 0}s)
                  </div>
                  <div className="text-lg font-extrabold text-purple-700 dark:text-purple-300 mt-0.5">
                    {frLatest.metrics?.backendRssMb ?? 0} MB
                  </div>
                </div>
                <button
                  type="button"
                  disabled={frSamples.length === 0}
                  data-feature-id="FOPS_BTN_EXPORT_TELEMETRY_CSV"
                  onClick={exportTelemetryCsv}
                  className="w-full px-2 py-1 rounded-md border border-purple-500/35 bg-white/80 dark:bg-zinc-950/70 hover:bg-purple-500/15 text-purple-700 dark:text-purple-300 text-[10px] font-bold cursor-pointer disabled:opacity-50"
                >
                  Export Trace CSV ({frSamples.length}) →
                </button>
              </div>

              <div
                data-feature-id="FOPS_FR_KPI_EMULATORS"
                className="p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 flex flex-col justify-between gap-2"
              >
                <div>
                  <div className="text-[10.5px] font-bold text-zinc-500">Local Emulators UP</div>
                  <div className="text-lg font-extrabold text-zinc-900 dark:text-zinc-100 mt-0.5">
                    {(frLatest.emulators || []).filter((e) => e.up).length}/
                    {(frLatest.emulators || []).length}
                  </div>
                </div>
                <div className="text-[10px] text-zinc-500">
                  Live TCP probes (:8085 :8080 :9010 :5432)
                </div>
              </div>
            </div>
          )}

          {/* Local Emulator Live TCP Health Pills */}
          {frLatest?.emulators?.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 text-[11px]">
              <span className="text-zinc-500 font-bold">Local Emulators:</span>
              {frLatest.emulators.map((e) => (
                <span
                  key={e.port}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border ${
                    e.up
                      ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                      : 'border-zinc-300 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-900 text-zinc-500'
                  }`}
                >
                  <span className={`w-1.5 h-1.5 rounded-full ${e.up ? 'bg-emerald-500' : 'bg-zinc-400'}`} />
                  {e.name} (:{e.port}) {e.up ? `${e.latencyMs}ms` : 'OFF'}
                </span>
              ))}
            </div>
          )}

          {/* Clear 2-Mode Switcher separating Live Telemetry HUD vs Reversible Non-Prod Spend Freeze */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <button
              type="button"
              data-feature-id="FOPS_FR_MODE_TELEMETRY"
              onClick={() => setFrMode('TELEMETRY')}
              className={`flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                frMode === 'TELEMETRY'
                  ? 'border-amber-500 bg-amber-500/10'
                  : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/40 hover:border-amber-500/40'
              }`}
            >
              <div>
                <div
                  className={`text-xs font-extrabold flex items-center gap-1.5 ${
                    frMode === 'TELEMETRY'
                      ? 'text-amber-800 dark:text-amber-300'
                      : 'text-zinc-800 dark:text-zinc-200'
                  }`}
                >
                  <Activity className="w-3.5 h-3.5" />
                  <span>1. Live Telemetry Oscilloscope &amp; SLO Guardrails</span>
                </div>
                <div className="text-[10.5px] text-zinc-500 mt-0.5">
                  Real-time Cloud Monitoring, alert thresholds, Black-Box .md &amp; BQ jobs
                </div>
              </div>
              <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 shrink-0">
                {frStreaming ? `${frIntervalSec}s Live` : 'Paused'}
              </span>
            </button>

            <button
              type="button"
              data-feature-id="FOPS_FR_MODE_METRIC_EXPLORER"
              onClick={() => setFrMode('METRIC_EXPLORER')}
              className={`flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                frMode === 'METRIC_EXPLORER'
                  ? 'border-amber-500 bg-amber-500/10'
                  : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/40 hover:border-amber-500/40'
              }`}
            >
              <div>
                <div
                  className={`text-xs font-extrabold flex items-center gap-1.5 ${
                    frMode === 'METRIC_EXPLORER'
                      ? 'text-amber-800 dark:text-amber-300'
                      : 'text-zinc-800 dark:text-zinc-200'
                  }`}
                >
                  <Search className="w-3.5 h-3.5" />
                  <span>2. Live Cloud Monitoring Metric Explorer &amp; Alert Compiler</span>
                </div>
                <div className="text-[10.5px] text-zinc-500 mt-0.5">
                  Chart any GCP metric (1h–7d) live &amp; compile Cloud Monitoring Alert Policy JSON/CLI
                </div>
              </div>
              <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-800 dark:text-amber-300 shrink-0">
                {mxData ? `${mxData.pointCount} pts` : '7 Metrics + Custom'}
              </span>
            </button>
          </div>

          {frMode === 'TELEMETRY' && (
          <div className="space-y-4">
          {/* Live Alert Guardrails Bar + Active Breach Banner */}
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/40 p-3 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <span className="font-extrabold text-zinc-800 dark:text-zinc-200 flex items-center gap-1.5">
                <ShieldAlert className="w-3.5 h-3.5 text-amber-500" />
                <span>Live Anomaly Alert Guardrails</span>
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[9.5px] font-bold ${
                    activeBreaches.length > 0
                      ? 'bg-red-500/15 text-red-700 dark:text-red-300'
                      : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                  }`}
                >
                  {activeBreaches.length > 0
                    ? `${activeBreaches.length} Active Breach${activeBreaches.length === 1 ? '' : 'es'}`
                    : 'All Within Guardrails'}
                </span>
              </span>
              <div
                data-feature-id="FOPS_FR_ALERT_THRESHOLDS"
                className="flex flex-wrap items-center gap-3 text-[10.5px]"
              >
                <label className="inline-flex items-center gap-1 text-zinc-600 dark:text-zinc-400">
                  <span>Log &gt;</span>
                  <input
                    type="number"
                    min={10}
                    value={frThresholds.logKb}
                    onChange={(e) =>
                      setFrThresholds((t) => ({ ...t, logKb: Math.max(10, Number(e.target.value) || 0) }))
                    }
                    className="w-16 px-1.5 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 text-[10.5px]"
                  />
                  <span>KB/h</span>
                </label>
                <label className="inline-flex items-center gap-1 text-zinc-600 dark:text-zinc-400">
                  <span>BQ &gt;</span>
                  <input
                    type="number"
                    min={1}
                    value={frThresholds.bqMb}
                    onChange={(e) =>
                      setFrThresholds((t) => ({ ...t, bqMb: Math.max(1, Number(e.target.value) || 0) }))
                    }
                    className="w-16 px-1.5 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 text-[10.5px]"
                  />
                  <span>MB</span>
                </label>
                <label className="inline-flex items-center gap-1 text-zinc-600 dark:text-zinc-400">
                  <span>RSS &gt;</span>
                  <input
                    type="number"
                    min={64}
                    value={frThresholds.rssMb}
                    onChange={(e) =>
                      setFrThresholds((t) => ({ ...t, rssMb: Math.max(64, Number(e.target.value) || 0) }))
                    }
                    className="w-16 px-1.5 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 text-[10.5px]"
                  />
                  <span>MB</span>
                </label>
              </div>
            </div>

            {activeBreaches.length > 0 && (
              <div className="space-y-1.5">
                {activeBreaches.map((b) => (
                  <div
                    key={b.id}
                    className="flex flex-wrap items-center justify-between gap-2 p-2 rounded-lg border border-red-500/40 bg-red-500/10 text-[11px]"
                  >
                    <span className="font-bold text-red-700 dark:text-red-300">{b.label}</span>
                    {typeof onRunInShell === 'function' && (
                      <button
                        type="button"
                        data-feature-id="FOPS_BTN_RUN_SHELL"
                        onClick={() => onRunInShell(b.cli)}
                        className="px-2 py-0.5 rounded bg-red-600 hover:bg-red-500 text-white text-[10px] font-bold cursor-pointer"
                      >
                        {b.actionLabel} →
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Live Telemetry Oscilloscope with Provenance Badge */}
          {oscilloscopeOption && (
            <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 p-3 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[10.5px]">
                <span className="font-bold text-zinc-700 dark:text-zinc-300">
                  Live {frIntervalSec}-Second Telemetry Oscilloscope ({frSamples.length}/20 ring buffer)
                </span>
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 font-bold">
                    Source: Cloud Monitoring v3 + BigQuery Jobs API + Local TCP Probes
                  </span>
                  {frSamples.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setFrSamples((prev) => prev.slice(-1))}
                      className="text-[10px] text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200 cursor-pointer"
                    >
                      Clear Trace
                    </button>
                  )}
                </div>
              </div>
              <ReactECharts option={oscilloscopeOption} style={{ height: 260 }} />
            </div>
          )}

          {/* 1-Click Incident Black-Box & SRE Quick-Actions Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-[11px]">
            <button
              type="button"
              disabled={snapBusy}
              onClick={() => captureSnapshot('Flight-Recorder Incident Checkpoint')}
              data-feature-id="FOPS_BTN_CAPTURE_SNAPSHOT"
              className="flex items-center justify-between gap-2 p-2.5 rounded-xl border border-amber-500/35 bg-amber-500/10 hover:bg-amber-500/20 text-amber-800 dark:text-amber-300 font-bold cursor-pointer disabled:opacity-50"
            >
              <span className="inline-flex items-center gap-1.5">
                <Camera className="w-3.5 h-3.5" />
                <span>Seal Incident Baseline</span>
              </span>
              <span>→</span>
            </button>

            <button
              type="button"
              disabled={!frLatest}
              onClick={exportBlackBoxDossier}
              data-feature-id="FOPS_BTN_EXPORT_BLACKBOX_MD"
              className="flex items-center justify-between gap-2 p-2.5 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:border-amber-500/50 text-zinc-800 dark:text-zinc-200 font-bold cursor-pointer disabled:opacity-50"
            >
              <span className="inline-flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-amber-500" />
                <span>Export Black-Box (.md)</span>
              </span>
              <span>→</span>
            </button>

            {typeof onRunInShell === 'function' && (
              <button
                type="button"
                data-feature-id="FOPS_BTN_RUN_SHELL"
                onClick={() =>
                  onRunInShell(
                    `gcloud logging read 'severity>=ERROR' --project=${projectId} --limit=20 --format="table(timestamp,severity,resource.type,textPayload)" --quiet`
                  )
                }
                className="flex items-center justify-between gap-2 p-2.5 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:border-amber-500/50 text-zinc-800 dark:text-zinc-200 font-bold cursor-pointer"
              >
                <span className="inline-flex items-center gap-1.5">
                  <Terminal className="w-3.5 h-3.5 text-red-500" />
                  <span>Tail Live Errors ($ Shell)</span>
                </span>
                <span>→</span>
              </button>
            )}

            {typeof onRunInShell === 'function' && (
              <button
                type="button"
                data-feature-id="FOPS_BTN_RUN_SHELL"
                onClick={() =>
                  onRunInShell(
                    `gcloud compute project-info describe --project=${projectId} --format="table(quotas.metric,quotas.usage,quotas.limit)" --quiet`
                  )
                }
                className="flex items-center justify-between gap-2 p-2.5 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:border-amber-500/50 text-zinc-800 dark:text-zinc-200 font-bold cursor-pointer"
              >
                <span className="inline-flex items-center gap-1.5">
                  <Activity className="w-3.5 h-3.5 text-blue-500" />
                  <span>Check Project Quotas</span>
                </span>
                <span>→</span>
              </button>
            )}
          </div>

          {/* Live Recent BigQuery Jobs Drill-Down (when jobs exist) */}
          {(frLatest?.recentBqJobs?.length || 0) > 0 && (
            <div className="space-y-1.5 pt-2 border-t border-zinc-200 dark:border-zinc-800">
              <div className="text-[11px] font-bold text-zinc-500">
                Live Recent BigQuery Jobs ({frLatest.recentBqJobs.length}) — Inspect or Cancel in 1 Click
              </div>
              <div className="overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800">
                <table className="w-full text-left text-[11px]">
                  <thead className="bg-zinc-100 dark:bg-zinc-900 text-zinc-500 text-[10px]">
                    <tr>
                      <th className="px-2.5 py-1.5">Job ID</th>
                      <th className="px-2.5 py-1.5">Location</th>
                      <th className="px-2.5 py-1.5">State</th>
                      <th className="px-2.5 py-1.5">Scanned</th>
                      <th className="px-2.5 py-1.5">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                    {frLatest.recentBqJobs.map((j) => (
                      <tr key={j.jobId} className="hover:bg-zinc-50 dark:hover:bg-zinc-900/40">
                        <td className="px-2.5 py-1.5">
                          <code className="font-mono text-[10.5px] text-zinc-900 dark:text-zinc-100">
                            {j.jobId}
                          </code>
                        </td>
                        <td className="px-2.5 py-1.5 text-zinc-500">{j.location}</td>
                        <td className="px-2.5 py-1.5 font-bold">
                          <span
                            className={
                              j.errorReason
                                ? 'text-red-600 dark:text-red-400'
                                : j.state === 'RUNNING'
                                  ? 'text-amber-600 dark:text-amber-400'
                                  : 'text-emerald-600 dark:text-emerald-400'
                            }
                          >
                            {j.errorReason ? `ERR: ${j.errorReason}` : j.state}
                          </span>
                        </td>
                        <td className="px-2.5 py-1.5 text-zinc-700 dark:text-zinc-300">
                          {j.mbProcessed} MB
                        </td>
                        <td className="px-2.5 py-1.5 flex items-center gap-1.5">
                          {typeof onRunInShell === 'function' && (
                            <button
                              type="button"
                              data-feature-id="FOPS_BTN_RUN_SHELL"
                              onClick={() => onRunInShell(j.inspectCli)}
                              className="px-2 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[10px] font-bold cursor-pointer"
                            >
                              Inspect
                            </button>
                          )}
                          {j.cancelCli && typeof onRunInShell === 'function' && (
                            <button
                              type="button"
                              data-feature-id="FOPS_BTN_RUN_SHELL"
                              onClick={() => onRunInShell(j.cancelCli)}
                              className="px-2 py-0.5 rounded bg-red-600 text-white text-[10px] font-bold cursor-pointer"
                            >
                              Cancel Job
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Mode 2: Live Cloud Monitoring Metric Explorer & Alert Policy Compiler */}
          </div>
          )}

          {frMode === 'METRIC_EXPLORER' && (
            <div className="space-y-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-900/40 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-extrabold text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
                    <Activity className="w-4 h-4 text-amber-500" />
                    <span>Live Cloud Monitoring Metric Explorer &amp; Alert Policy Compiler</span>
                  </div>
                  <p className="text-[11px] text-zinc-500 mt-0.5">
                    Query any live Google Cloud Monitoring v3 time series over 1h–7d and automatically compile a ready-to-deploy Alert Policy JSON + gcloud CLI.
                  </p>
                </div>
                <div
                  data-feature-id="FOPS_MX_WINDOW_SELECT"
                  className="inline-flex items-center rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 overflow-hidden text-[11px] font-bold"
                >
                  {[
                    { h: 1, label: '1h' },
                    { h: 6, label: '6h' },
                    { h: 24, label: '24h' },
                    { h: 168, label: '7d' },
                  ].map((w) => (
                    <button
                      key={w.h}
                      type="button"
                      onClick={() => {
                        setMxHours(w.h);
                        if (mxData) runMetricExplorer(mxMetricType, w.h);
                      }}
                      className={`px-2.5 py-1 cursor-pointer ${
                        mxHours === w.h
                          ? 'bg-amber-500/20 text-amber-800 dark:text-amber-300'
                          : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                      }`}
                    >
                      {w.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Metric Selector + Custom Metric Input */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-end text-xs">
                <div className="md:col-span-5">
                  <label className="block text-[10px] text-zinc-500 font-bold mb-1">
                    Curated GCP Metric
                  </label>
                  <select
                    value={
                      FLIGHT_RECORDER_METRICS.some((m) => m.type === mxMetricType)
                        ? mxMetricType
                        : '__CUSTOM__'
                    }
                    onChange={(e) => {
                      if (e.target.value !== '__CUSTOM__') {
                        setMxMetricType(e.target.value);
                        if (mxData) runMetricExplorer(e.target.value, mxHours);
                      }
                    }}
                    className="w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-2.5 py-1.5 text-xs"
                  >
                    {FLIGHT_RECORDER_METRICS.map((m) => (
                      <option key={m.type} value={m.type}>
                        {m.label}
                      </option>
                    ))}
                    <option value="__CUSTOM__">Custom metric.type...</option>
                  </select>
                </div>
                <div className="md:col-span-4">
                  <label className="block text-[10px] text-zinc-500 font-bold mb-1">
                    Metric Type (Editable)
                  </label>
                  <input
                    value={mxMetricType}
                    onChange={(e) => setMxMetricType(e.target.value)}
                    placeholder="e.g. serviceruntime.googleapis.com/api/request_count"
                    className="w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-2.5 py-1.5 text-xs"
                  />
                </div>
                <div className="md:col-span-3">
                  <button
                    type="button"
                    disabled={mxBusy || !mxMetricType.trim()}
                    onClick={() => runMetricExplorer()}
                    data-testid="fops-metric-query-btn"
                    data-feature-id="FOPS_BTN_RUN_METRIC_QUERY"
                    className="w-full inline-flex items-center justify-center gap-1.5 rounded-md bg-blue-600 hover:bg-blue-500 text-white px-3 py-1.5 text-xs font-extrabold cursor-pointer disabled:opacity-50"
                  >
                    <Activity className="w-3.5 h-3.5" />
                    <span>{mxBusy ? 'Querying Monitoring...' : 'Query Live Metric'}</span>
                  </button>
                </div>
              </div>

              {/* Live Metric Results */}
              {mxData && (
                <div className="space-y-3 pt-2 border-t border-zinc-200 dark:border-zinc-800">
                  {mxData.queryError && (
                    <div className="p-2.5 rounded-lg border border-red-500/35 bg-red-500/10 text-xs text-red-700 dark:text-red-300">
                      {mxData.queryError}
                    </div>
                  )}

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                    <div
                      data-feature-id="FOPS_MX_KPI_MAX"
                      className="p-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950"
                    >
                      <div className="text-base font-extrabold text-amber-700 dark:text-amber-300">
                        {mxData.stats?.max ?? 0}
                      </div>
                      <div className="text-[10px] text-zinc-500">Peak (Max)</div>
                    </div>
                    <div
                      data-feature-id="FOPS_MX_KPI_AVG"
                      className="p-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950"
                    >
                      <div className="text-base font-extrabold text-zinc-900 dark:text-zinc-100">
                        {mxData.stats?.avg ?? 0}
                      </div>
                      <div className="text-[10px] text-zinc-500">Average ({mxData.aligner})</div>
                    </div>
                    <div
                      data-feature-id="FOPS_MX_KPI_LATEST"
                      className="p-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950"
                    >
                      <div className="text-base font-extrabold text-emerald-700 dark:text-emerald-300">
                        {mxData.stats?.latest ?? 0}
                      </div>
                      <div className="text-[10px] text-zinc-500">Latest Bucket</div>
                    </div>
                    <div
                      data-feature-id="FOPS_MX_KPI_COVERAGE"
                      className="p-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950"
                    >
                      <div className="text-base font-extrabold text-blue-700 dark:text-blue-300">
                        {mxData.pointCount} pts / {mxData.seriesCount} series
                      </div>
                      <div className="text-[10px] text-zinc-500">Last {mxData.hours}h ({mxData.alignSec}s step)</div>
                    </div>
                  </div>

                  {metricExplorerChartOption ? (
                    <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-3">
                      <ReactECharts option={metricExplorerChartOption} style={{ height: 240 }} />
                    </div>
                  ) : (
                    <div className="p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-xs text-zinc-500">
                      No data points returned for <code className="font-mono">{mxData.metricType}</code> in the last {mxData.hours}h. Try switching to <strong>GCP Enabled API Requests</strong> or expanding to <strong>24h / 7d</strong>.
                    </div>
                  )}

                  {/* Compiled Cloud Monitoring Alert Policy JSON + CLI */}
                  <div className="p-3 rounded-xl border border-amber-500/30 bg-amber-500/5 space-y-2 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="font-extrabold text-zinc-900 dark:text-zinc-100">
                          Compiled Cloud Monitoring Alert Policy (Threshold &gt; {mxData.suggestedThreshold})
                        </div>
                        <div className="text-[10.5px] text-zinc-500">
                          Auto-calibrated at 1.25× observed peak — download JSON or deploy via gcloud.
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          data-feature-id="FOPS_BTN_EXPORT_ALERT_JSON"
                          onClick={() => {
                            downloadTextFile(
                              `${projectId}-alert-policy.json`,
                              JSON.stringify(mxData.alertPolicyJson, null, 2),
                              'application/json'
                            );
                            notify('Downloaded Cloud Monitoring alert-policy.json');
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-amber-500/40 bg-white dark:bg-zinc-950 hover:bg-amber-500/15 text-amber-800 dark:text-amber-300 text-[11px] font-bold cursor-pointer"
                        >
                          <FileJson className="w-3.5 h-3.5" />
                          <span>Download alert-policy.json</span>
                        </button>
                        <button
                          type="button"
                          data-feature-id="FOPS_BTN_COPY_CLI"
                          onClick={() => copyText(mxData.alertPolicyCli, 'alert policy CLI')}
                          className="px-2.5 py-1 rounded-md bg-zinc-200 dark:bg-zinc-800 text-[11px] font-bold cursor-pointer"
                        >
                          Copy gcloud CLI
                        </button>
                      </div>
                    </div>
                    <code className="font-mono text-[10.5px] text-zinc-800 dark:text-zinc-200 break-all block">
                      {mxData.alertPolicyCli}
                    </code>
                  </div>
                </div>
              )}

              {/* Compact On-Demand Off-Hours Spend Freeze Drawer */}
              <div className="pt-3 border-t border-zinc-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-zinc-500">
                  Need overnight non-prod VM / Cloud SQL / Cloud Run pause &amp; wake-up scripts?
                </span>
                <button
                  type="button"
                  disabled={freezeBusy}
                  onClick={generateFreezePlan}
                  data-testid="fops-freeze-plan-btn"
                  data-feature-id="FOPS_BTN_FREEZE_PLAN"
                  className="inline-flex items-center gap-1.5 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 hover:border-amber-500/50 px-2.5 py-1 text-[11px] font-bold cursor-pointer disabled:opacity-50"
                >
                  <Snowflake className="w-3.5 h-3.5 text-blue-500" />
                  <span>{freezeBusy ? 'Scanning...' : 'Scan Non-Prod Spend Freeze'}</span>
                </button>
              </div>

          {freezePlan && (
            <div className="space-y-3 pt-2 border-t border-zinc-200 dark:border-zinc-800">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-extrabold text-zinc-900 dark:text-zinc-100">
                    Reversible Non-Prod Spend Freeze Plan: {freezePlan.actionCount} Actions (~$
                    {freezePlan.totalMonthlySavingsUsd}/mo est. savings)
                  </div>
                  <div className="text-[10.5px] text-zinc-500">
                    Includes matching Wake-Up / Thaw script so you can safely pause overnight and restore in the morning.
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    data-feature-id="FOPS_BTN_DOWNLOAD_FREEZE_SH"
                    onClick={() =>
                      downloadTextFile(
                        `${projectId}-spend-freeze.sh`,
                        freezePlan.shellScript || '',
                        'text/x-shellscript'
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-md border border-amber-500/40 bg-amber-500/15 hover:bg-amber-500/25 text-amber-800 dark:text-amber-300 px-2.5 py-1 text-[11px] font-bold cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Freeze Script (.sh)</span>
                  </button>
                  <button
                    type="button"
                    data-feature-id="FOPS_BTN_DOWNLOAD_THAW_SH"
                    onClick={() =>
                      downloadTextFile(
                        `${projectId}-spend-thaw.sh`,
                        freezePlan.thawScript || '',
                        'text/x-shellscript'
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-md border border-emerald-500/40 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 px-2.5 py-1 text-[11px] font-bold cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Wake-Up / Thaw (.sh)</span>
                  </button>
                </div>
              </div>
              {freezePlan.actions?.length === 0 ? (
                <div className="p-3 rounded-xl border border-emerald-500/35 bg-emerald-500/10 text-xs text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>
                    Zero idle non-prod spend detected — all GCE VMs, Cloud SQL instances, and Cloud Run services are already stopped or scaled to zero!
                  </span>
                </div>
              ) : (
                <div className="space-y-2">
                  {freezePlan.actions.map((a, i) => (
                    <div
                      key={i}
                      className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/60 text-[11px]"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="font-bold text-amber-700 dark:text-amber-300">
                          {a.type} · {a.resource} (~${a.estMonthlySavingsUsd}/mo)
                        </div>
                        <code className="font-mono text-zinc-700 dark:text-zinc-300 break-all block">{a.command}</code>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {typeof onRunInShell === 'function' && (
                          <button
                            type="button"
                            data-feature-id="FOPS_BTN_RUN_SHELL"
                            onClick={() => onRunInShell(a.command)}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-500 text-zinc-950 text-[10px] font-bold cursor-pointer"
                          >
                            <Terminal className="w-3 h-3" />
                            <span>$ Freeze</span>
                          </button>
                        )}
                        {a.thawCommand && typeof onRunInShell === 'function' && (
                          <button
                            type="button"
                            data-feature-id="FOPS_BTN_RUN_SHELL"
                            onClick={() => onRunInShell(a.thawCommand)}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold cursor-pointer"
                          >
                            <span>$ Thaw</span>
                          </button>
                        )}
                        <button
                          type="button"
                          data-feature-id="FOPS_BTN_COPY_CLI"
                          onClick={() => copyText(a.command, a.resource)}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-zinc-200 dark:bg-zinc-800 text-[10px] font-bold cursor-pointer"
                        >
                          <Copy className="w-3 h-3" />
                          <span>Copy</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
