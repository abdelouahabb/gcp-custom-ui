/**
 * Pure, deterministic GCP VPC "Why Can't A Reach B?" Firewall & Route Path Evaluator
 * (Zero I/O, 100% unit-testable).
 *
 * Implements Google Cloud VPC firewall evaluation semantics:
 * - Lowest priority integer wins (0..65535)
 * - At identical priority, DENY overrides ALLOW
 * - Implied rules at priority 65535:
 *     - Implied Deny Ingress (0.0.0.0/0)
 *     - Implied Allow Egress (0.0.0.0/0)
 * - Longest-prefix route match across VPC routes
 */

export function ipv4ToInt(ip = '') {
  const parts = String(ip || '').trim().split('.');
  if (parts.length !== 4) return null;
  let val = 0;
  for (const p of parts) {
    if (!/^\d+$/.test(p)) return null;
    const n = Number(p);
    if (n < 0 || n > 255) return null;
    val = (val * 256) + n;
  }
  return val >>> 0;
}

export function parseCidr(cidr = '') {
  const raw = String(cidr || '').trim();
  if (!raw) return null;
  const [ipPart, prefixPart] = raw.split('/');
  const ipInt = ipv4ToInt(ipPart);
  if (ipInt === null) return null;
  const prefix = prefixPart === undefined ? 32 : Number(prefixPart);
  if (!Number.isInteger(prefix) || prefix < 0 || prefix > 32) return null;
  const mask = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
  return {
    cidr: `${ipPart}/${prefix}`,
    network: (ipInt & mask) >>> 0,
    mask,
    prefix,
  };
}

export function ipMatchesCidr(ipOrCidr = '', ruleCidr = '') {
  const target = parseCidr(ipOrCidr);
  const rule = parseCidr(ruleCidr);
  if (!target || !rule) return false;
  if (rule.prefix === 0) return true;
  if (target.prefix < rule.prefix) return false;
  return ((target.network & rule.mask) >>> 0) === rule.network;
}

export function portMatchesSpec(protocol = 'tcp', port = 443, specs = []) {
  const proto = String(protocol || 'tcp').toLowerCase();
  const portNum = Number(port);
  for (const s of Array.isArray(specs) ? specs : []) {
    const ruleProto = String(s?.IPProtocol || s?.protocol || '').toLowerCase();
    if (ruleProto === 'all' || ruleProto === '*') return true;
    if (ruleProto !== proto) continue;
    const ports = Array.isArray(s?.ports) ? s.ports : [];
    if (ports.length === 0) return true; // all ports for this protocol
    if (proto === 'icmp') return true;
    for (const pSpec of ports) {
      const str = String(pSpec || '').trim();
      if (!str) continue;
      if (str.includes('-')) {
        const [lo, hi] = str.split('-').map(Number);
        if (Number.isFinite(lo) && Number.isFinite(hi) && portNum >= lo && portNum <= hi) {
          return true;
        }
      } else if (Number(str) === portNum) {
        return true;
      }
    }
  }
  return false;
}

function normalizeNetworkShort(net = '') {
  const s = String(net || '').trim();
  if (!s) return 'default';
  const parts = s.split('/');
  return parts[parts.length - 1] || 'default';
}

function ruleMatchesEndpoints(rule, direction, { sourceIp, destIp, sourceTags = [], destTags = [], sourceSa = '', destSa = '' }) {
  const dir = String(rule?.direction || 'INGRESS').toUpperCase();
  if (dir !== direction) return { matched: false, reason: 'direction_mismatch' };
  if (rule?.disabled) return { matched: false, reason: 'disabled' };

  if (direction === 'INGRESS') {
    const srcRanges = Array.isArray(rule.sourceRanges) ? rule.sourceRanges : [];
    const srcTags = Array.isArray(rule.sourceTags) ? rule.sourceTags : [];
    const srcSas = Array.isArray(rule.sourceServiceAccounts) ? rule.sourceServiceAccounts : [];

    // Source match: if sourceRanges/sourceTags/sourceServiceAccounts specified, at least one must match
    const hasSrcConstraints = srcRanges.length > 0 || srcTags.length > 0 || srcSas.length > 0;
    let srcMatched = !hasSrcConstraints;
    if (srcRanges.some((r) => ipMatchesCidr(sourceIp, r))) srcMatched = true;
    if (!srcMatched && srcTags.length > 0 && sourceTags.some((t) => srcTags.includes(t))) srcMatched = true;
    if (!srcMatched && srcSas.length > 0 && sourceSa && srcSas.includes(sourceSa)) srcMatched = true;
    if (!srcMatched) return { matched: false, reason: 'source_mismatch' };

    // Target match: empty targetTags & targetServiceAccounts means ALL instances in the VPC
    const tgtTags = Array.isArray(rule.targetTags) ? rule.targetTags : [];
    const tgtSas = Array.isArray(rule.targetServiceAccounts) ? rule.targetServiceAccounts : [];
    if (tgtTags.length > 0 && !destTags.some((t) => tgtTags.includes(t))) {
      return { matched: false, reason: 'target_tag_mismatch' };
    }
    if (tgtSas.length > 0 && (!destSa || !tgtSas.includes(destSa))) {
      return { matched: false, reason: 'target_sa_mismatch' };
    }
    return { matched: true };
  }

  // EGRESS
  const dstRanges = Array.isArray(rule.destinationRanges) ? rule.destinationRanges : [];
  if (dstRanges.length > 0 && !dstRanges.some((r) => ipMatchesCidr(destIp, r))) {
    return { matched: false, reason: 'dest_range_mismatch' };
  }
  const tgtTags = Array.isArray(rule.targetTags) ? rule.targetTags : [];
  const tgtSas = Array.isArray(rule.targetServiceAccounts) ? rule.targetServiceAccounts : [];
  if (tgtTags.length > 0 && !sourceTags.some((t) => tgtTags.includes(t))) {
    return { matched: false, reason: 'egress_source_tag_mismatch' };
  }
  if (tgtSas.length > 0 && (!sourceSa || !tgtSas.includes(sourceSa))) {
    return { matched: false, reason: 'egress_source_sa_mismatch' };
  }
  return { matched: true };
}

export function evaluateVpcDirection({
  firewalls = [],
  network = 'default',
  direction = 'INGRESS',
  sourceIp = '0.0.0.0/0',
  destIp = '10.128.0.2',
  sourceTags = [],
  destTags = [],
  sourceSa = '',
  destSa = '',
  protocol = 'tcp',
  port = 443,
}) {
  const netShort = normalizeNetworkShort(network);
  const candidates = (Array.isArray(firewalls) ? firewalls : [])
    .filter((fw) => normalizeNetworkShort(fw?.network) === netShort)
    .filter((fw) => String(fw?.direction || 'INGRESS').toUpperCase() === direction)
    .map((fw) => {
      const isDeny = Array.isArray(fw.denied) && fw.denied.length > 0;
      const action = isDeny ? 'DENY' : 'ALLOW';
      const specs = isDeny ? fw.denied : fw.allowed || [];
      const priority = Number.isFinite(Number(fw.priority)) ? Number(fw.priority) : 1000;
      const ep = ruleMatchesEndpoints(fw, direction, {
        sourceIp,
        destIp,
        sourceTags,
        destTags,
        sourceSa,
        destSa,
      });
      const protoPortMatched = ep.matched ? portMatchesSpec(protocol, port, specs) : false;
      return {
        name: fw.name || 'unnamed-rule',
        priority,
        action,
        direction,
        disabled: Boolean(fw.disabled),
        matched: ep.matched && protoPortMatched,
        reason: !ep.matched ? ep.reason : protoPortMatched ? 'MATCHED' : 'port_protocol_mismatch',
        sourceRanges: fw.sourceRanges || [],
        destinationRanges: fw.destinationRanges || [],
        targetTags: fw.targetTags || [],
        specs,
      };
    })
    .sort((a, b) => {
      if (a.priority !== b.priority) return a.priority - b.priority;
      // DENY takes precedence over ALLOW at equal priority in GCP
      if (a.action !== b.action) return a.action === 'DENY' ? -1 : 1;
      return a.name.localeCompare(b.name);
    });

  const winner = candidates.find((c) => c.matched) || null;
  if (winner) {
    return {
      verdict: winner.action,
      winningRule: winner,
      implied: false,
      evaluatedCount: candidates.length,
      matchingRules: candidates.filter((c) => c.matched).slice(0, 6),
    };
  }

  const impliedAction = direction === 'INGRESS' ? 'DENY' : 'ALLOW';
  return {
    verdict: impliedAction,
    winningRule: {
      name: direction === 'INGRESS' ? 'implied-deny-ingress' : 'implied-allow-egress',
      priority: 65535,
      action: impliedAction,
      direction,
      implied: true,
      reason: 'IMPLIED_GCP_DEFAULT',
    },
    implied: true,
    evaluatedCount: candidates.length,
    matchingRules: [],
  };
}

export function evaluateVpcRoute({ routes = [], network = 'default', destIp = '10.128.0.2', sourceTags = [] }) {
  const netShort = normalizeNetworkShort(network);
  const matching = (Array.isArray(routes) ? routes : [])
    .filter((r) => normalizeNetworkShort(r?.network) === netShort)
    .filter((r) => {
      const tags = Array.isArray(r.tags) ? r.tags : [];
      if (tags.length > 0 && !sourceTags.some((t) => tags.includes(t))) return false;
      return ipMatchesCidr(destIp, r.destRange || '');
    })
    .map((r) => {
      const parsed = parseCidr(r.destRange || '');
      const nextHop =
        r.nextHopGateway
          ? `Default Internet Gateway (${r.nextHopGateway.split('/').pop()})`
          : r.nextHopPeering
            ? `VPC Peering (${r.nextHopPeering})`
            : r.nextHopIp
              ? `Next-Hop IP (${r.nextHopIp})`
              : r.nextHopInstance
                ? `VM Instance (${r.nextHopInstance.split('/').pop()})`
                : r.nextHopIlb
                  ? `Internal Load Balancer (${r.nextHopIlb.split('/').pop()})`
                  : r.nextHopNetwork
                    ? `Local Subnet Route (${r.nextHopNetwork.split('/').pop()})`
                    : 'VPC Local Route';
      return {
        name: r.name || 'unnamed-route',
        destRange: r.destRange || '',
        prefix: parsed ? parsed.prefix : 0,
        priority: Number.isFinite(Number(r.priority)) ? Number(r.priority) : 1000,
        nextHop,
      };
    })
    .sort((a, b) => {
      if (b.prefix !== a.prefix) return b.prefix - a.prefix; // Longest prefix wins
      return a.priority - b.priority;
    });

  return {
    matched: matching.length > 0,
    winningRoute: matching[0] || null,
    candidateCount: matching.length,
  };
}

export function buildVpcRemediation({
  projectId,
  network = 'default',
  direction = 'INGRESS',
  sourceIp = '10.128.0.0/20',
  destIp = '10.128.0.2',
  destTags = [],
  protocol = 'tcp',
  port = 443,
  winningRule = null,
}) {
  const netShort = normalizeNetworkShort(network);
  const SENSITIVE_PORTS = new Set([22, 3389, 5432, 3306, 6379, 27017, 1433]);
  const rawSrcCidr = String(sourceIp || '').includes('/') ? sourceIp : `${sourceIp}/32`;
  const hardenedFromOpenInternet =
    direction === 'INGRESS' &&
    rawSrcCidr === '0.0.0.0/0' &&
    SENSITIVE_PORTS.has(Number(port));
  // Never emit a 0.0.0.0/0 firewall rule for SSH/RDP/DB ports — harden automatically to IAP 35.235.240.0/20
  const srcCidr = hardenedFromOpenInternet ? '35.235.240.0/20' : rawSrcCidr;
  const dstCidr = String(destIp || '').includes('/') ? destIp : `${destIp}/32`;
  const protoPort = String(protocol).toLowerCase() === 'icmp' ? 'icmp' : `${String(protocol).toLowerCase()}:${port}`;
  const targetPriority =
    winningRule && !winningRule.implied && winningRule.action === 'DENY'
      ? Math.max(100, Number(winningRule.priority || 1000) - 10)
      : 900;
  const ruleName = `allow-${netShort}-${direction.toLowerCase()}-${String(protocol).toLowerCase()}-${port}`
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 56);
  const tfId = `fw_${ruleName}`.replace(/[^a-zA-Z0-9_]/g, '_');

  const tagFlag = destTags.length > 0 ? ` --target-tags="${destTags.join(',')}"` : '';
  const rangeFlag =
    direction === 'INGRESS'
      ? `--source-ranges="${srcCidr}"`
      : `--destination-ranges="${dstCidr}"`;

  const gcloudCli = `gcloud compute firewall-rules create ${ruleName} --project=${projectId} --network=${netShort} --direction=${direction} --action=ALLOW --priority=${targetPriority} --rules=${protoPort} ${rangeFlag}${tagFlag} --description="Surgical least-privilege rule generated by CloudPulse VPC Debugger" --quiet`;

  const connectivityTestCli = `gcloud network-management connectivity-tests create cp-test-${port} --project=${projectId} --source-ip-address=${String(sourceIp).split('/')[0]} --destination-ip-address=${String(destIp).split('/')[0]} --protocol=${String(protocol).toUpperCase()} --destination-port=${port} --quiet`;

  const terraformHcl = [
    `# Surgical Least-Privilege VPC Firewall Rule (Zero 0.0.0.0/0 exposure)`,
    `resource "google_compute_firewall" "${tfId}" {`,
    `  project   = "${projectId}"`,
    `  name      = "${ruleName}"`,
    `  network   = "${netShort}"`,
    `  direction = "${direction}"`,
    `  priority  = ${targetPriority}`,
    direction === 'INGRESS'
      ? `  source_ranges = ["${srcCidr}"]`
      : `  destination_ranges = ["${dstCidr}"]`,
    ...(destTags.length > 0 ? [`  target_tags   = ${JSON.stringify(destTags)}`] : []),
    `  allow {`,
    `    protocol = "${String(protocol).toLowerCase()}"`,
    ...(String(protocol).toLowerCase() !== 'icmp' ? [`    ports    = ["${port}"]`] : []),
    `  }`,
    `}`,
  ].join('\n');

  return {
    ruleName,
    priority: targetPriority,
    hardenedFromOpenInternet,
    effectiveSourceCidr: srcCidr,
    gcloudCli,
    connectivityTestCli,
    terraformHcl,
  };
}

export function evaluateVpcReachability({
  projectId,
  firewalls = [],
  routes = [],
  network = 'default',
  sourceIp = '10.128.0.2',
  destIp = '10.128.0.3',
  sourceTags = [],
  destTags = [],
  sourceSa = '',
  destSa = '',
  protocol = 'tcp',
  port = 443,
  checkEgress = true,
}) {
  const egress = checkEgress
    ? evaluateVpcDirection({
        firewalls,
        network,
        direction: 'EGRESS',
        sourceIp,
        destIp,
        sourceTags,
        destTags,
        sourceSa,
        destSa,
        protocol,
        port,
      })
    : { verdict: 'SKIPPED', winningRule: null, implied: false, evaluatedCount: 0, matchingRules: [] };

  const route = evaluateVpcRoute({ routes, network, destIp, sourceTags });

  const ingress = evaluateVpcDirection({
    firewalls,
    network,
    direction: 'INGRESS',
    sourceIp,
    destIp,
    sourceTags,
    destTags,
    sourceSa,
    destSa,
    protocol,
    port,
  });

  let overallVerdict = 'REACHABLE';
  let blockingStage = null;
  let blockingRule = null;
  let summary = `Packet ${sourceIp} → ${destIp} (${String(protocol).toUpperCase()}:${port}) is ALLOWED by ${ingress.winningRule?.name} (priority ${ingress.winningRule?.priority}).`;

  if (checkEgress && egress.verdict === 'DENY') {
    overallVerdict = 'BLOCKED_EGRESS';
    blockingStage = 'EGRESS_FIREWALL';
    blockingRule = egress.winningRule;
    summary = `Blocked at EGRESS by firewall rule "${egress.winningRule?.name}" (priority ${egress.winningRule?.priority}).`;
  } else if (!route.matched && routes.length > 0) {
    overallVerdict = 'NO_ROUTE';
    blockingStage = 'VPC_ROUTE';
    summary = `No matching VPC route in network "${normalizeNetworkShort(network)}" covers destination ${destIp}. Check VPC Peering, Cloud Router, or custom routes.`;
  } else if (ingress.verdict === 'DENY') {
    overallVerdict = 'BLOCKED_INGRESS';
    blockingStage = 'INGRESS_FIREWALL';
    blockingRule = ingress.winningRule;
    summary = ingress.implied
      ? `Blocked by GCP Implied Deny Ingress (priority 65535) — no ALLOW rule in "${normalizeNetworkShort(network)}" permits ${sourceIp} → ${destIp} on ${String(protocol).toUpperCase()}:${port}.`
      : `Blocked at INGRESS by explicit DENY rule "${ingress.winningRule?.name}" (priority ${ingress.winningRule?.priority}).`;
  }

  const remediation = buildVpcRemediation({
    projectId,
    network,
    direction: overallVerdict === 'BLOCKED_EGRESS' ? 'EGRESS' : 'INGRESS',
    sourceIp,
    destIp,
    destTags,
    protocol,
    port,
    winningRule: blockingRule,
  });

  return {
    overallVerdict,
    blockingStage,
    summary,
    hops: [
      {
        stage: '1. Source Egress Firewall',
        status: !checkEgress ? 'SKIPPED' : egress.verdict,
        rule: egress.winningRule?.name || 'N/A',
        priority: egress.winningRule?.priority ?? null,
        detail: !checkEgress
          ? 'External source — egress evaluated outside GCP VPC'
          : `${egress.verdict} via ${egress.winningRule?.name} (priority ${egress.winningRule?.priority})`,
      },
      {
        stage: '2. VPC Longest-Prefix Route',
        status: route.matched ? 'ROUTED' : routes.length === 0 ? 'UNVERIFIED' : 'BLACKHOLE',
        rule: route.winningRoute?.name || 'No matching route',
        priority: route.winningRoute?.priority ?? null,
        detail: route.winningRoute
          ? `${route.winningRoute.destRange} → ${route.winningRoute.nextHop}`
          : routes.length === 0
            ? 'No routes returned from Compute API'
            : `No route covers ${destIp}`,
      },
      {
        stage: '3. Target Ingress Firewall',
        status: ingress.verdict,
        rule: ingress.winningRule?.name || 'implied-deny-ingress',
        priority: ingress.winningRule?.priority ?? 65535,
        detail: `${ingress.verdict} via ${ingress.winningRule?.name} (priority ${ingress.winningRule?.priority})`,
      },
    ],
    egress,
    route,
    ingress,
    remediation,
  };
}

export const CRITICAL_PORT_PRESETS = [
  { port: 22, protocol: 'tcp', label: 'SSH' },
  { port: 80, protocol: 'tcp', label: 'HTTP' },
  { port: 443, protocol: 'tcp', label: 'HTTPS' },
  { port: 3306, protocol: 'tcp', label: 'MySQL' },
  { port: 5432, protocol: 'tcp', label: 'Postgres/AlloyDB' },
  { port: 8080, protocol: 'tcp', label: 'App API' },
];

export function evaluateMultiPortMatrix({
  projectId,
  firewalls = [],
  routes = [],
  network = 'default',
  sourceIp = '35.235.240.0/20',
  destIp = '10.128.0.2',
  sourceTags = [],
  destTags = [],
  checkEgress = false,
  ports = CRITICAL_PORT_PRESETS,
}) {
  return (Array.isArray(ports) ? ports : CRITICAL_PORT_PRESETS).map((p) => {
    const res = evaluateVpcReachability({
      projectId,
      firewalls,
      routes,
      network,
      sourceIp,
      destIp,
      sourceTags,
      destTags,
      protocol: p.protocol || 'tcp',
      port: Number(p.port),
      checkEgress,
    });
    const winningRule =
      res.overallVerdict === 'BLOCKED_EGRESS'
        ? res.egress.winningRule
        : res.ingress.winningRule;
    return {
      port: Number(p.port),
      protocol: p.protocol || 'tcp',
      label: p.label || `Port ${p.port}`,
      verdict: res.overallVerdict,
      reachable: res.overallVerdict === 'REACHABLE',
      ruleName: winningRule?.name || 'implied-deny-ingress',
      priority: winningRule?.priority ?? 65535,
    };
  });
}

export function evaluateTargetSubnetPga({
  subnets = [],
  network = 'default',
  destIp = '10.128.0.2',
  projectId = '',
}) {
  const netShort = normalizeNetworkShort(network);
  const match = (Array.isArray(subnets) ? subnets : []).find((s) => {
    if (normalizeNetworkShort(s?.network) !== netShort) return false;
    return ipMatchesCidr(destIp, s?.ipCidrRange || '');
  });
  if (!match) {
    return {
      found: false,
      name: null,
      region: null,
      cidr: null,
      privateIpGoogleAccess: null,
      enablePgaCli: null,
    };
  }
  const region = String(match.region || '').split('/').pop() || 'us-central1';
  const pga = Boolean(match.privateIpGoogleAccess);
  return {
    found: true,
    name: match.name,
    region,
    cidr: match.ipCidrRange,
    privateIpGoogleAccess: pga,
    enablePgaCli: !pga
      ? `gcloud compute networks subnets update ${match.name} --project=${projectId} --region=${region} --enable-private-ip-google-access --quiet`
      : null,
  };
}
