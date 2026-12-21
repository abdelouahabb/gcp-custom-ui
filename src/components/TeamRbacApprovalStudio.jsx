import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import axios from 'axios';
import {
  ShieldCheck,
  UserCheck,
  Users,
  Lock,
  CheckCircle2,
  XCircle,
  Clock,
  RefreshCw,
  Copy,
  Check,
  AlertTriangle,
  Plus,
  Terminal,
  KeyRound,
  ShieldAlert,
} from 'lucide-react';
import {
  StudioShell,
  StudioHeader,
  StudioCard,
  SegmentedToggle,
  CollapsibleStrip,
  KpiStrip,
  KpiTile,
  ActionFooter,
  PrimaryButton,
  SecondaryButton,
} from './ui/StudioPrimitives';

const ROLE_STYLES = {
  ADMIN: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
  OPERATOR: 'border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300',
  VIEWER: 'border-zinc-400/40 bg-zinc-500/10 text-zinc-700 dark:text-zinc-300',
};

const BLAST_STYLES = {
  CRITICAL: 'border-red-500/40 bg-red-500/10 text-red-700 dark:text-red-300',
  HIGH: 'border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300',
  MEDIUM: 'border-blue-500/40 bg-blue-500/10 text-blue-700 dark:text-blue-300',
  LOW: 'border-zinc-400/40 bg-zinc-500/10 text-zinc-700 dark:text-zinc-300',
};

const STATUS_STYLES = {
  PENDING: 'border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300',
  APPROVED: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
  REJECTED: 'border-red-500/40 bg-red-500/10 text-red-700 dark:text-red-300',
};

const ACTION_PRESETS = [
  {
    label: 'IAM Role Grant (Prod)',
    actionType: 'IAM_POLICY_BINDING',
    method: 'POST',
    blastRadius: 'CRITICAL',
    resource: 'roles/editor -> serviceAccount:deploy-bot',
    path: '/api/project/active/iam/grant',
    reason: 'Temporary break-glass deployment permission for production hotfix.',
  },
  {
    label: 'Delete GCS Bucket',
    actionType: 'STORAGE_BUCKET_DELETE',
    method: 'DELETE',
    blastRadius: 'CRITICAL',
    resource: 'gs://prod-archive-ledger',
    path: '/api/project/active/storage/buckets/prod-archive-ledger',
    reason: 'Decommissioning legacy archive bucket after verified retention transfer.',
  },
  {
    label: 'VPC Firewall Rule Mutation',
    actionType: 'VPC_FIREWALL_UPDATE',
    method: 'PATCH',
    blastRadius: 'HIGH',
    resource: 'firewall/allow-internal-grpc',
    path: '/api/project/active/vpc/firewalls/allow-internal-grpc',
    reason: 'Opening internal gRPC port between GKE ingress and AlloyDB proxy.',
  },
  {
    label: 'Cloud SQL Failover / Scale',
    actionType: 'CLOUDSQL_INSTANCE_MUTATION',
    method: 'POST',
    blastRadius: 'HIGH',
    resource: 'cloudsql/orders-primary-eu',
    path: '/api/project/active/sql/orders-primary-eu/scale',
    reason: 'Vertical tier upgrade ahead of peak regional traffic window.',
  },
];

function formatTimestamp(iso) {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleString();
  } catch {
    return iso;
  }
}

export default function TeamRbacApprovalStudio({ projectId = '' }) {
  const activeProjectRef = useRef(projectId);
  activeProjectRef.current = projectId;

  const [identityData, setIdentityData] = useState(null);
  const [approvals, setApprovals] = useState([]);
  const [counts, setCounts] = useState({ pending: 0, approved: 0, rejected: 0, total: 0 });
  const [statusFilter, setStatusFilter] = useState('PENDING');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [decidingId, setDecidingId] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [bannerMsg, setBannerMsg] = useState('');

  // Create form state
  const [actionType, setActionType] = useState('IAM_POLICY_BINDING');
  const [resource, setResource] = useState('');
  const [method, setMethod] = useState('POST');
  const [requestPath, setRequestPath] = useState('');
  const [blastRadius, setBlastRadius] = useState('HIGH');
  const [reason, setReason] = useState('');

  // Decision controls
  const [decisionNote, setDecisionNote] = useState('');
  const [localReviewerEmail, setLocalReviewerEmail] = useState('peer-admin@localhost');
  const [copiedKey, setCopiedKey] = useState('');

  // Cloud Run + IAP compiler inputs
  const [deployService, setDeployService] = useState('cloudpulse-control-plane');
  const [deployRegion, setDeployRegion] = useState('europe-west1');
  const [deployAdmins, setDeployAdmins] = useState('platform-admin@example.com');
  const [deployOperators, setDeployOperators] = useState('sre-oncall@example.com');
  const [deployAudience, setDeployAudience] = useState('');

  const fetchGovernanceState = useCallback(async (signal) => {
    const requestedProject = activeProjectRef.current;
    setLoading(true);
    setErrorMsg('');
    try {
      const [idRes, appRes] = await Promise.all([
        axios.get('/api/governance/identity', { signal }),
        axios.get('/api/governance/approvals', {
          params: requestedProject ? { projectId: requestedProject } : {},
          signal,
        }),
      ]);
      if (activeProjectRef.current !== requestedProject) return;
      if (idRes.data?.ok) {
        setIdentityData(idRes.data);
      }
      if (appRes.data?.ok) {
        setApprovals(Array.isArray(appRes.data.approvals) ? appRes.data.approvals : []);
        setCounts(
          appRes.data.counts || { pending: 0, approved: 0, rejected: 0, total: 0 }
        );
      }
    } catch (err) {
      if (axios.isCancel(err) || err?.name === 'CanceledError' || err?.code === 'ERR_CANCELED') {
        return;
      }
      setErrorMsg(
        err?.response?.data?.error || err?.message || 'Failed to load RBAC identity & approval queue.'
      );
    } finally {
      if (activeProjectRef.current === requestedProject) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    fetchGovernanceState(controller.signal);
    return () => controller.abort();
  }, [projectId, fetchGovernanceState]);

  const handleCopy = useCallback(async (key, text) => {
    try {
      await navigator.clipboard.writeText(String(text || ''));
      setCopiedKey(key);
      setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? '' : prev));
      }, 2000);
    } catch {
      // ignore clipboard errors
    }
  }, []);

  const handleCreateApproval = async (e) => {
    e.preventDefault();
    if (!actionType.trim() || !resource.trim()) {
      setErrorMsg('Action type and target resource are required.');
      return;
    }
    setSubmitting(true);
    setErrorMsg('');
    setBannerMsg('');
    try {
      const res = await axios.post('/api/governance/approvals', {
        projectId: activeProjectRef.current || '',
        actionType: actionType.trim(),
        resource: resource.trim(),
        method,
        path: requestPath.trim(),
        blastRadius,
        reason: reason.trim(),
      });
      if (res.data?.ok) {
        setBannerMsg(
          `Created 2-person approval request ${res.data.approval?.id || ''}. A second Admin must approve before execution.`
        );
        setResource('');
        setRequestPath('');
        setReason('');
        setStatusFilter('PENDING');
        await fetchGovernanceState();
      }
    } catch (err) {
      setErrorMsg(
        err?.response?.data?.error || err?.message || 'Failed to submit approval request.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDecide = async (id, decision) => {
    setDecidingId(`${id}:${decision}`);
    setErrorMsg('');
    setBannerMsg('');
    try {
      const isLocalMode = identityData?.identity?.mode === 'LOCAL_SINGLE_OPERATOR';
      const payload = {
        decision,
        note: decisionNote.trim(),
        enforceTwoPerson: true,
        ...(isLocalMode && localReviewerEmail.trim()
          ? { decidedBy: localReviewerEmail.trim() }
          : {}),
      };
      const res = await axios.post(`/api/governance/approvals/${encodeURIComponent(id)}/decide`, payload);
      if (res.data?.ok) {
        const verb = decision === 'APPROVE' ? 'Approved' : 'Rejected';
        const tokenHint =
          decision === 'APPROVE' && res.data.approval?.approvalToken
            ? ' Single-use 15m approval token minted.'
            : '';
        setBannerMsg(`${verb} ${id}.${tokenHint}`);
        setDecisionNote('');
        await fetchGovernanceState();
      }
    } catch (err) {
      setErrorMsg(
        err?.response?.data?.error || err?.message || `Failed to ${decision.toLowerCase()} request.`
      );
    } finally {
      setDecidingId('');
    }
  };

  const identity = identityData?.identity || {
    email: 'local-operator@localhost',
    mode: 'LOCAL_SINGLE_OPERATOR',
    role: 'ADMIN',
    iapVerified: false,
    iapAudienceConfigured: false,
  };
  const capabilities = identityData?.capabilities || {
    canRead: true,
    canMutate: true,
    canApprove: true,
    canAdmin: true,
  };

  const filteredApprovals = useMemo(() => {
    if (statusFilter === 'ALL') return approvals;
    return approvals.filter((item) => item.status === statusFilter);
  }, [approvals, statusFilter]);

  const compiledIapScript = useMemo(() => {
    const svc = deployService.trim() || 'cloudpulse-control-plane';
    const reg = deployRegion.trim() || 'europe-west1';
    const admins = deployAdmins.trim() || 'platform-admin@example.com';
    const operators = deployOperators.trim() || 'sre-oncall@example.com';
    const audPart = deployAudience.trim() ? `,IAP_AUDIENCE=${deployAudience.trim()}` : '';

    return [
      '# 1. Deploy CloudPulse Control Plane on Cloud Run with IAP-only ingress',
      `gcloud run deploy ${svc} \\`,
      '  --source . \\',
      `  --region ${reg} \\`,
      '  --no-allow-unauthenticated \\',
      `  --set-env-vars "RBAC_ADMINS=${admins},RBAC_OPERATORS=${operators},RBAC_DEFAULT_ROLE=VIEWER${audPart}"`,
      '',
      '# 2. Enable Identity-Aware Proxy (IAP) on the HTTPS Load Balancer backend service',
      `gcloud compute backend-services update ${svc}-backend \\`,
      '  --global \\',
      '  --iap=enabled',
      '',
      '# 3. Grant IAP Web App User access to your engineering group',
      'gcloud iap web add-iam-policy-binding \\',
      '  --resource-type=backend-services \\',
      `  --service=${svc}-backend \\`,
      '  --member="group:cloud-platform-team@example.com" \\',
      '  --role="roles/iap.httpsResourceAccessor"',
    ].join('\n');
  }, [deployService, deployRegion, deployAdmins, deployOperators, deployAudience]);

  return (
    <StudioShell>
      <StudioHeader
        icon={ShieldCheck}
        title="Team RBAC & 2-Person Approvals"
        badge={identity.mode === 'CLOUD_RUN_IAP' ? 'Cloud Run IAP' : 'Local Single-Operator'}
        subtitle="Cloud Run Identity-Aware Proxy (IAP) attribution, least-privilege Viewer/Operator/Admin RBAC, and persistent 2-person separation-of-duties approvals for high-blast-radius mutations."
        guideTitle="How L1 Enterprise Identity & 2-Person Gatekeeper Work"
        guide={
          <div className="space-y-1.5">
            <p>
              When running locally on loopback (<span className="font-mono">127.0.0.1</span> /{' '}
              <span className="font-mono">::1</span>) without <span className="font-mono">K_SERVICE</span>, CloudPulse
              resolves to <span className="font-mono">LOCAL_SINGLE_OPERATOR</span> with{' '}
              <span className="font-mono">ADMIN</span> permissions.
            </p>
            <p>
              When deployed on Cloud Run (<span className="font-mono">K_SERVICE</span> set) behind IAP, every request is
              mapped from <span className="font-mono">X-Goog-Authenticated-User-Email</span> against{' '}
              <span className="font-mono">RBAC_ADMINS</span> and <span className="font-mono">RBAC_OPERATORS</span>{' '}
              (defaulting to least-privilege <span className="font-mono">VIEWER</span>). High-blast-radius changes
              require a second Admin to approve, minting a single-use 15-minute approval token.
            </p>
          </div>
        }
        actions={
          <SecondaryButton
            icon={RefreshCw}
            loading={loading}
            onClick={() => fetchGovernanceState()}
          >
            Refresh Queue
          </SecondaryButton>
        }
      />

      {/* Live Operator Identity & RBAC Posture Banner */}
      <StudioCard
        variant="subtle"
        padding="sm"
        icon={UserCheck}
        title="Live Operator Identity & RBAC Posture"
        badge={identity.iapVerified ? 'IAP Verified' : 'Loopback Local'}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 font-mono text-xs text-zinc-800 dark:text-zinc-200">
              <Users className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
              {identity.email}
            </span>
            <span
              className={`inline-flex items-center px-2.5 py-1 rounded border text-[11px] font-bold uppercase tracking-wider ${
                ROLE_STYLES[identity.role] || ROLE_STYLES.VIEWER
              }`}
            >
              {identity.role}
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[11px] font-semibold font-mono text-zinc-600 dark:text-zinc-300">
              <Lock className="w-3 h-3 text-zinc-500" />
              {identity.mode}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { label: 'Read', ok: capabilities.canRead },
              { label: 'Mutate', ok: capabilities.canMutate },
              { label: 'Approve', ok: capabilities.canApprove },
              { label: 'Admin', ok: capabilities.canAdmin },
            ].map((cap) => (
              <span
                key={cap.label}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[11px] font-semibold ${
                  cap.ok
                    ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                    : 'border-zinc-300 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400'
                }`}
              >
                {cap.ok ? (
                  <CheckCircle2 className="w-3 h-3" />
                ) : (
                  <XCircle className="w-3 h-3" />
                )}
                {cap.label}
              </span>
            ))}
          </div>
        </div>
      </StudioCard>

      {/* 4-KPI Strip */}
      <KpiStrip columns={4}>
        <KpiTile
          label="Pending Approvals"
          value={counts.pending}
          sublabel="Awaiting 2nd-person Admin"
          icon={Clock}
          tone={counts.pending > 0 ? 'warning' : 'neutral'}
          active={statusFilter === 'PENDING'}
          onClick={() => setStatusFilter('PENDING')}
        />
        <KpiTile
          label="Approved"
          value={counts.approved}
          sublabel="Single-use 15m token minted"
          icon={CheckCircle2}
          tone="success"
          active={statusFilter === 'APPROVED'}
          onClick={() => setStatusFilter('APPROVED')}
        />
        <KpiTile
          label="Rejected"
          value={counts.rejected}
          sublabel="Blocked before execution"
          icon={XCircle}
          tone={counts.rejected > 0 ? 'danger' : 'neutral'}
          active={statusFilter === 'REJECTED'}
          onClick={() => setStatusFilter('REJECTED')}
        />
        <KpiTile
          label="Active Role"
          value={identity.role}
          sublabel={projectId ? `Project: ${projectId}` : 'All projects'}
          icon={ShieldCheck}
          tone={identity.role === 'ADMIN' ? 'success' : identity.role === 'OPERATOR' ? 'warning' : 'neutral'}
        />
      </KpiStrip>

      {errorMsg && (
        <div className="flex items-start gap-2.5 rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-3 text-xs text-red-700 dark:text-red-300">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      {bannerMsg && (
        <div className="flex items-start gap-2.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-700 dark:text-emerald-300">
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{bannerMsg}</span>
        </div>
      )}

      {/* Create High-Blast-Radius Change Request */}
      <StudioCard
        icon={ShieldAlert}
        title="Submit High-Blast-Radius Change Request"
        subtitle="Queue a destructive or privileged GCP mutation for mandatory 2-person peer approval."
      >
        <CollapsibleStrip
          label="High-Blast-Radius Templates"
          count={ACTION_PRESETS.length}
          summary="Click to prefill common IAM, Storage, VPC, or Cloud SQL change requests"
          defaultOpen={false}
        >
          <div className="flex flex-wrap gap-2">
            {ACTION_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => {
                  setActionType(preset.actionType);
                  setMethod(preset.method);
                  setBlastRadius(preset.blastRadius);
                  setResource(preset.resource);
                  setRequestPath(preset.path);
                  setReason(preset.reason);
                }}
                className="px-2.5 py-1.5 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs font-semibold text-zinc-700 dark:text-zinc-200 hover:border-amber-500/60 cursor-pointer transition-colors"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </CollapsibleStrip>

        <form onSubmit={handleCreateApproval} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <label className="space-y-1.5">
              <span className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                Action Type
              </span>
              <input
                type="text"
                value={actionType}
                onChange={(e) => setActionType(e.target.value)}
                placeholder="IAM_POLICY_BINDING"
                className="w-full px-3 py-1.5 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#07090d] text-xs font-mono text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-amber-500"
              />
            </label>

            <label className="space-y-1.5">
              <span className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                Target Resource
              </span>
              <input
                type="text"
                value={resource}
                onChange={(e) => setResource(e.target.value)}
                placeholder="gs://prod-ledger or roles/editor"
                className="w-full px-3 py-1.5 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#07090d] text-xs font-mono text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-amber-500"
              />
            </label>

            <label className="space-y-1.5">
              <span className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                HTTP Method
              </span>
              <select
                value={method}
                onChange={(e) => setMethod(e.target.value)}
                className="w-full px-3 py-1.5 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#07090d] text-xs font-mono text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-amber-500"
              >
                <option value="POST">POST</option>
                <option value="PATCH">PATCH</option>
                <option value="PUT">PUT</option>
                <option value="DELETE">DELETE</option>
              </select>
            </label>

            <label className="space-y-1.5">
              <span className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                Blast Radius
              </span>
              <select
                value={blastRadius}
                onChange={(e) => setBlastRadius(e.target.value)}
                className="w-full px-3 py-1.5 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#07090d] text-xs font-semibold text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-amber-500"
              >
                <option value="CRITICAL">CRITICAL</option>
                <option value="HIGH">HIGH</option>
                <option value="MEDIUM">MEDIUM</option>
                <option value="LOW">LOW</option>
              </select>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
            <label className="space-y-1.5">
              <span className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                API Endpoint Path (Optional)
              </span>
              <input
                type="text"
                value={requestPath}
                onChange={(e) => setRequestPath(e.target.value)}
                placeholder="/api/project/active/iam/grant"
                className="w-full px-3 py-1.5 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#07090d] text-xs font-mono text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-amber-500"
              />
            </label>

            <label className="space-y-1.5">
              <span className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                Business Justification / Ticket ID
              </span>
              <input
                type="text"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="CHG-2041: Emergency prod remediation approved in war-room"
                className="w-full px-3 py-1.5 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#07090d] text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-amber-500"
              />
            </label>
          </div>

          <ActionFooter
            hint="Stored atomically in .cloudpulse-logs/approval-queue.json with automatic secret redaction."
            primaryAction={
              <PrimaryButton
                type="submit"
                icon={Plus}
                loading={submitting}
                disabled={!actionType.trim() || !resource.trim() || !capabilities.canMutate}
              >
                Submit Approval Request
              </PrimaryButton>
            }
          />
        </form>
      </StudioCard>

      {/* Interactive 2-Person Approval Queue */}
      <StudioCard
        icon={KeyRound}
        title="2-Person Approval Queue"
        badge={`${filteredApprovals.length} shown`}
        subtitle="Self-approval is blocked by separation-of-duties policy. Approving mints a single-use 15m verification token."
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <SegmentedToggle
            ariaLabel="Filter approval queue by status"
            value={statusFilter}
            onChange={setStatusFilter}
            options={[
              { value: 'PENDING', label: 'Pending', badge: counts.pending },
              { value: 'APPROVED', label: 'Approved', badge: counts.approved },
              { value: 'REJECTED', label: 'Rejected', badge: counts.rejected },
              { value: 'ALL', label: 'All', badge: counts.total },
            ]}
          />

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={decisionNote}
              onChange={(e) => setDecisionNote(e.target.value)}
              placeholder="Optional decision note..."
              className="w-48 px-2.5 py-1.5 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#07090d] text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-amber-500"
            />
            {identity.mode === 'LOCAL_SINGLE_OPERATOR' && (
              <input
                type="email"
                value={localReviewerEmail}
                onChange={(e) => setLocalReviewerEmail(e.target.value)}
                title="Peer reviewer identity for local 2-person testing (set to requester email to verify self-approval block)"
                placeholder="peer-admin@localhost"
                className="w-48 px-2.5 py-1.5 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#07090d] text-xs font-mono text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-amber-500"
              />
            )}
          </div>
        </div>

        {filteredApprovals.length === 0 ? (
          <div className="rounded-lg border border-dashed border-zinc-300 dark:border-zinc-700 px-4 py-8 text-center text-xs text-zinc-500 dark:text-zinc-400">
            No approval requests match the <span className="font-semibold">{statusFilter}</span> filter.
          </div>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#141925]">
                  <th className="px-3.5 py-2.5 text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                    Request / Action
                  </th>
                  <th className="px-3.5 py-2.5 text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                    Blast / Status
                  </th>
                  <th className="px-3.5 py-2.5 text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                    Requester &amp; Reviewer
                  </th>
                  <th className="px-3.5 py-2.5 text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 text-right">
                    Decision / Token
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800 text-xs">
                {filteredApprovals.map((item) => {
                  const isApproving = decidingId === `${item.id}:APPROVE`;
                  const isRejecting = decidingId === `${item.id}:REJECT`;
                  const isTokenCopied = copiedKey === `tok:${item.id}`;
                  return (
                    <tr
                      key={item.id}
                      className="bg-white dark:bg-[#10141d] hover:bg-zinc-50/70 dark:hover:bg-[#151a25]/70 transition-colors"
                    >
                      <td className="px-3.5 py-3 align-top space-y-1 max-w-sm">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-mono font-semibold text-zinc-900 dark:text-zinc-100">
                            {item.actionType}
                          </span>
                          <span className="px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 font-mono text-[11px] text-zinc-600 dark:text-zinc-300">
                            {item.method}
                          </span>
                        </div>
                        <div className="font-mono text-xs text-zinc-700 dark:text-zinc-300 break-all">
                          {item.resource}
                        </div>
                        {item.reason && (
                          <div className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
                            {item.reason}
                          </div>
                        )}
                        <div className="font-mono text-[11px] text-zinc-400 dark:text-zinc-500">
                          {item.id} · {formatTimestamp(item.createdAt)}
                        </div>
                      </td>

                      <td className="px-3.5 py-3 align-top space-y-1.5 whitespace-nowrap">
                        <div>
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded border text-[11px] font-semibold ${
                              BLAST_STYLES[item.blastRadius] || BLAST_STYLES.HIGH
                            }`}
                          >
                            {item.blastRadius}
                          </span>
                        </div>
                        <div>
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded border text-[11px] font-semibold ${
                              STATUS_STYLES[item.status] || STATUS_STYLES.PENDING
                            }`}
                          >
                            {item.status}
                          </span>
                        </div>
                      </td>

                      <td className="px-3.5 py-3 align-top space-y-1 text-xs">
                        <div className="text-zinc-700 dark:text-zinc-300">
                          <span className="text-zinc-500 dark:text-zinc-400">By: </span>
                          <span className="font-mono">{item.requestedBy}</span>
                        </div>
                        {item.decidedBy && (
                          <div className="text-zinc-700 dark:text-zinc-300">
                            <span className="text-zinc-500 dark:text-zinc-400">Reviewed: </span>
                            <span className="font-mono">{item.decidedBy}</span>
                          </div>
                        )}
                        {item.decisionNote && (
                          <div className="text-[11px] text-zinc-500 dark:text-zinc-400 italic">
                            &ldquo;{item.decisionNote}&rdquo;
                          </div>
                        )}
                      </td>

                      <td className="px-3.5 py-3 align-top text-right whitespace-nowrap">
                        {item.status === 'PENDING' ? (
                          <div className="inline-flex flex-wrap items-center justify-end gap-2">
                            <SecondaryButton
                              size="sm"
                              icon={CheckCircle2}
                              loading={isApproving}
                              disabled={Boolean(decidingId) || !capabilities.canApprove}
                              onClick={() => handleDecide(item.id, 'APPROVE')}
                            >
                              Approve
                            </SecondaryButton>
                            <button
                              type="button"
                              disabled={Boolean(decidingId) || !capabilities.canApprove}
                              onClick={() => handleDecide(item.id, 'REJECT')}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-red-500/40 bg-red-500/10 hover:bg-red-500/20 text-xs font-semibold text-red-700 dark:text-red-300 cursor-pointer transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                              <span>{isRejecting ? 'Rejecting...' : 'Reject'}</span>
                            </button>
                          </div>
                        ) : item.status === 'APPROVED' && item.approvalToken ? (
                          <div className="inline-flex flex-col items-end gap-1">
                            <SecondaryButton
                              size="sm"
                              icon={isTokenCopied ? Check : Copy}
                              onClick={() => handleCopy(`tok:${item.id}`, item.approvalToken)}
                            >
                              {isTokenCopied ? 'Token Copied' : 'Copy Single-Use Token'}
                            </SecondaryButton>
                            <span className="text-[11px] font-mono text-zinc-500 dark:text-zinc-400">
                              {item.approvalTokenConsumedAt
                                ? 'Consumed'
                                : `Expires ${formatTimestamp(item.approvalTokenExpiresAt)}`}
                            </span>
                          </div>
                        ) : (
                          <span className="text-[11px] font-mono text-zinc-500 dark:text-zinc-400">
                            Closed {formatTimestamp(item.decidedAt)}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </StudioCard>

      {/* Cloud Run + IAP Enterprise Deployment Compiler */}
      <StudioCard
        icon={Terminal}
        title="Cloud Run + IAP Enterprise Deployment Compiler"
        subtitle="Generate copyable gcloud commands to deploy CloudPulse behind Identity-Aware Proxy with least-privilege RBAC environment variables."
        actions={
          <SecondaryButton
            size="sm"
            icon={copiedKey === 'iap-script' ? Check : Copy}
            onClick={() => handleCopy('iap-script', compiledIapScript)}
          >
            {copiedKey === 'iap-script' ? 'Copied CLI' : 'Copy gcloud Script'}
          </SecondaryButton>
        }
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <label className="space-y-1">
            <span className="block text-[11px] font-semibold text-zinc-600 dark:text-zinc-400">
              Cloud Run Service
            </span>
            <input
              type="text"
              value={deployService}
              onChange={(e) => setDeployService(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#07090d] text-xs font-mono text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-amber-500"
            />
          </label>
          <label className="space-y-1">
            <span className="block text-[11px] font-semibold text-zinc-600 dark:text-zinc-400">
              Region
            </span>
            <input
              type="text"
              value={deployRegion}
              onChange={(e) => setDeployRegion(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#07090d] text-xs font-mono text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-amber-500"
            />
          </label>
          <label className="space-y-1">
            <span className="block text-[11px] font-semibold text-zinc-600 dark:text-zinc-400">
              RBAC_ADMINS
            </span>
            <input
              type="text"
              value={deployAdmins}
              onChange={(e) => setDeployAdmins(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#07090d] text-xs font-mono text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-amber-500"
            />
          </label>
          <label className="space-y-1">
            <span className="block text-[11px] font-semibold text-zinc-600 dark:text-zinc-400">
              RBAC_OPERATORS
            </span>
            <input
              type="text"
              value={deployOperators}
              onChange={(e) => setDeployOperators(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#07090d] text-xs font-mono text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-amber-500"
            />
          </label>
          <label className="space-y-1">
            <span className="block text-[11px] font-semibold text-zinc-600 dark:text-zinc-400">
              IAP_AUDIENCE (Optional)
            </span>
            <input
              type="text"
              value={deployAudience}
              onChange={(e) => setDeployAudience(e.target.value)}
              placeholder="/projects/123/global/..."
              className="w-full px-2.5 py-1.5 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#07090d] text-xs font-mono text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-amber-500"
            />
          </label>
        </div>

        <pre className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-950 text-zinc-100 p-3.5 text-xs font-mono overflow-x-auto leading-relaxed">
          {compiledIapScript}
        </pre>
      </StudioCard>
    </StudioShell>
  );
}
