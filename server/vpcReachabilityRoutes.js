import {
  evaluateVpcReachability,
  evaluateMultiPortMatrix,
  evaluateTargetSubnetPga,
} from './vpcReachabilityEngine.js';

async function callDualEngineGemini4Vpc({
  projectId,
  token,
  gcpFetch,
  decryptApiKeyFromMemory,
  preferredProvider = 'AUTO',
  selectedModel = 'gemini-4-helium',
  prompt,
}) {
  const models = [
    selectedModel || 'gemini-4-helium',
    'gemini-4-helium',
    'gemini-4-neon',
    'gemini-4-carbon',
  ].filter((v, i, a) => v && a.indexOf(v) === i);

  const apiKey =
    typeof decryptApiKeyFromMemory === 'function' ? decryptApiKeyFromMemory() : '';
  const allowApiKey = preferredProvider === 'AUTO' || preferredProvider === 'API_KEY';
  const allowVertex = preferredProvider === 'AUTO' || preferredProvider === 'VERTEX';

  if (allowApiKey && apiKey) {
    for (const model of models) {
      try {
        const resp = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
            model
          )}:generateContent?key=${encodeURIComponent(apiKey)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ role: 'user', parts: [{ text: prompt }] }],
              generationConfig: {
                temperature: 0.15,
                maxOutputTokens: 1200,
                responseMimeType: 'application/json',
              },
            }),
            signal: AbortSignal.timeout(14000),
          }
        );
        if (!resp.ok) continue;
        const data = await resp.json();
        const text =
          data?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('').trim() || '';
        if (!text) continue;
        const cleaned = text.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
        return { ok: true, modelUsed: `Gemini API Key RAM Vault (${model})`, json: JSON.parse(cleaned) };
      } catch {
        // next model
      }
    }
    if (!allowVertex) {
      return { ok: false, modelUsed: null, json: null, reason: 'Gemini API Key call failed or no key unlocked in RAM Vault.' };
    }
  }

  if (allowVertex && token) {
    const region = 'us-central1';
    for (const model of models) {
      try {
        const url = `https://${region}-aiplatform.googleapis.com/v1/projects/${encodeURIComponent(
          projectId
        )}/locations/${region}/publishers/google/models/${encodeURIComponent(model)}:generateContent`;
        const data = await gcpFetch(url, token, projectId, {
          method: 'POST',
          timeout: 14000,
          body: {
            contents: [{ role: 'user', parts: [{ text: prompt }] }],
            generationConfig: {
              temperature: 0.15,
              maxOutputTokens: 1200,
              responseMimeType: 'application/json',
            },
          },
        });
        const text =
          data?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('').trim() || '';
        if (!text) continue;
        const cleaned = text.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
        return { ok: true, modelUsed: `Vertex AI (${model})`, json: JSON.parse(cleaned) };
      } catch {
        // next model
      }
    }
  }

  return {
    ok: false,
    modelUsed: null,
    json: null,
    reason: 'Vertex AI API not enabled or no Gemini API key unlocked in the RAM Vault bar above.',
  };
}

/**
 * Live VPC "Why Can't A Reach B?" Firewall & Route Path Debugger Routes
 * 100% Live Compute Engine REST APIs (Networks, Firewalls, Routes, Aggregated Instances, Cloud SQL)
 */
export function registerVpcReachabilityRoutes(
  app,
  { resolveRequestAuth, gcpFetch, decryptApiKeyFromMemory }
) {
  // 1. Live Discovery of Project Network Endpoints (VMs, VPCs, Cloud SQL IPs)
  app.get('/api/project/:projectId/vpc-debugger/endpoints', async (req, res) => {
    const { projectId } = req.params;
    const { token } = await resolveRequestAuth(req);
    if (!token) {
      return res.status(401).json({ ok: false, error: 'No active Google Cloud session token found.' });
    }
    const enc = encodeURIComponent(projectId);
    const [netsRes, vmsRes, sqlRes] = await Promise.allSettled([
      gcpFetch(`https://compute.googleapis.com/compute/v1/projects/${enc}/global/networks`, token, projectId, { timeout: 7000 }),
      gcpFetch(`https://compute.googleapis.com/compute/v1/projects/${enc}/aggregated/instances`, token, projectId, { timeout: 7000 }),
      gcpFetch(`https://sqladmin.googleapis.com/v1/projects/${enc}/instances`, token, projectId, { timeout: 6000 }),
    ]);

    const networks =
      netsRes.status === 'fulfilled' && Array.isArray(netsRes.value?.items)
        ? netsRes.value.items.map((n) => ({
            name: n.name,
            routingMode: n.routingConfig?.routingMode || 'REGIONAL',
            autoCreateSubnetworks: Boolean(n.autoCreateSubnetworks),
            peeringCount: Array.isArray(n.peerings) ? n.peerings.length : 0,
          }))
        : [{ name: 'default', routingMode: 'REGIONAL', autoCreateSubnetworks: true, peeringCount: 0 }];

    const endpoints = [];
    if (vmsRes.status === 'fulfilled' && vmsRes.value?.items) {
      for (const [zoneKey, zoneData] of Object.entries(vmsRes.value.items)) {
        const list = Array.isArray(zoneData?.instances) ? zoneData.instances : [];
        for (const vm of list) {
          const nic = Array.isArray(vm.networkInterfaces) ? vm.networkInterfaces[0] : null;
          const internalIp = nic?.networkIP || '';
          const externalIp = nic?.accessConfigs?.[0]?.natIP || '';
          const netName = String(nic?.network || 'default').split('/').pop() || 'default';
          endpoints.push({
            id: `vm:${vm.name}`,
            kind: 'GCE_VM',
            label: `${vm.name} (${internalIp || 'no-ip'})`,
            name: vm.name,
            zone: zoneKey.replace('zones/', ''),
            status: vm.status || 'UNKNOWN',
            network: netName,
            ip: internalIp,
            externalIp,
            tags: Array.isArray(vm.tags?.items) ? vm.tags.items : [],
            serviceAccount: vm.serviceAccounts?.[0]?.email || '',
          });
        }
      }
    }

    if (sqlRes.status === 'fulfilled' && Array.isArray(sqlRes.value?.items)) {
      for (const db of sqlRes.value.items) {
        const priv = (db.ipAddresses || []).find((a) => a.type === 'PRIVATE');
        const pub = (db.ipAddresses || []).find((a) => a.type === 'PRIMARY');
        const ip = priv?.ipAddress || pub?.ipAddress || '';
        if (!ip) continue;
        endpoints.push({
          id: `sql:${db.name}`,
          kind: 'CLOUD_SQL',
          label: `Cloud SQL ${db.name} (${ip})`,
          name: db.name,
          network: String(db.settings?.ipConfiguration?.privateNetwork || 'default').split('/').pop() || 'default',
          ip,
          tags: [],
          serviceAccount: db.serviceAccountEmailAddress || '',
        });
      }
    }

    return res.json({ ok: true, projectId, networks, endpoints });
  });

  // 2. Live Packet Path Trace (Firewalls + Routes + Optional Dual-Engine Gemini 4)
  app.post('/api/project/:projectId/vpc-debugger/trace', async (req, res) => {
    const { projectId } = req.params;
    const { token } = await resolveRequestAuth(req);
    if (!token) {
      return res.status(401).json({ ok: false, error: 'No active Google Cloud session token found.' });
    }

    const enc = encodeURIComponent(projectId);
    const network = String(req.body?.network || 'default').trim();
    const sourceIp = String(req.body?.sourceIp || '35.235.240.0/20').trim();
    const destIp = String(req.body?.destIp || '10.128.0.2').trim();
    const protocol = String(req.body?.protocol || 'tcp').trim().toLowerCase();
    const port = Number(req.body?.port || 443);
    const sourceTags = Array.isArray(req.body?.sourceTags) ? req.body.sourceTags.filter(Boolean) : [];
    const destTags = Array.isArray(req.body?.destTags) ? req.body.destTags.filter(Boolean) : [];
    const sourceSa = String(req.body?.sourceSa || '').trim();
    const destSa = String(req.body?.destSa || '').trim();
    const checkEgress = req.body?.checkEgress !== false;

    const [fwRes, routeRes, subRes] = await Promise.allSettled([
      gcpFetch(`https://compute.googleapis.com/compute/v1/projects/${enc}/global/firewalls`, token, projectId, { timeout: 7000 }),
      gcpFetch(`https://compute.googleapis.com/compute/v1/projects/${enc}/global/routes`, token, projectId, { timeout: 7000 }),
      gcpFetch(`https://compute.googleapis.com/compute/v1/projects/${enc}/aggregated/subnetworks`, token, projectId, { timeout: 7000 }),
    ]);

    const firewalls = fwRes.status === 'fulfilled' && Array.isArray(fwRes.value?.items) ? fwRes.value.items : [];
    const routes = routeRes.status === 'fulfilled' && Array.isArray(routeRes.value?.items) ? routeRes.value.items : [];
    const subnets = [];
    if (subRes.status === 'fulfilled' && subRes.value?.items) {
      for (const regObj of Object.values(subRes.value.items)) {
        if (Array.isArray(regObj?.subnetworks)) {
          for (const s of regObj.subnetworks) subnets.push(s);
        }
      }
    }

    const evaluation = evaluateVpcReachability({
      projectId,
      firewalls,
      routes,
      network,
      sourceIp,
      destIp,
      sourceTags,
      destTags,
      sourceSa,
      destSa,
      protocol,
      port,
      checkEgress,
    });

    const subnetPga = evaluateTargetSubnetPga({
      subnets,
      network,
      destIp,
      projectId,
    });

    const portMatrix = evaluateMultiPortMatrix({
      projectId,
      firewalls,
      routes,
      network,
      sourceIp,
      destIp,
      sourceTags,
      destTags,
      checkEgress,
    });

    let aiAnalysis = null;
    if (req.body?.useAiAnalysis) {
      const prompt = [
        `You are a Principal Google Cloud Networking Architect.`,
        `Analyze this live VPC packet reachability trace and return ONLY valid JSON with keys:`,
        `- diagnosis: 2 concise sentences explaining why the packet succeeded or failed`,
        `- hiddenTrapsToCheck: array of 2-3 concrete GCP network traps to verify (e.g. Cloud NAT, Private Google Access, Shared VPC host firewalls, OS iptables/ufw, PSC)`,
        `- recommendedCli: single exact gcloud command to fix or verify`,
        ``,
        `LIVE TRACE:`,
        `- Project: ${projectId} | VPC: ${network}`,
        `- Flow: ${sourceIp} -> ${destIp} (${protocol.toUpperCase()}:${port})`,
        `- Verdict: ${evaluation.overallVerdict} — ${evaluation.summary}`,
        `- Hops: ${JSON.stringify(evaluation.hops)}`,
        `- Total Live Firewalls Evaluated: ${firewalls.length} | Routes: ${routes.length}`,
      ].join('\n');

      const aiRes = await callDualEngineGemini4Vpc({
        projectId,
        token,
        gcpFetch,
        decryptApiKeyFromMemory,
        preferredProvider: String(req.body?.preferredProvider || 'AUTO'),
        selectedModel: String(req.body?.model || 'gemini-4-helium'),
        prompt,
      });

      aiAnalysis = aiRes.ok && aiRes.json
        ? { ok: true, modelUsed: aiRes.modelUsed, ...aiRes.json }
        : { ok: false, reason: aiRes.reason };
    }

    return res.json({
      ok: true,
      projectId,
      evaluatedAt: new Date().toISOString(),
      input: { network, sourceIp, destIp, protocol, port, sourceTags, destTags, checkEgress },
      liveStats: { totalFirewalls: firewalls.length, totalRoutes: routes.length, totalSubnets: subnets.length },
      ...evaluation,
      subnetPga,
      portMatrix,
      aiAnalysis,
    });
  });

  // 3. Live 7-Day VPC Firewall Denied-Packet Harvester (from Cloud Logging Firewall Logs)
  app.get('/api/project/:projectId/vpc-debugger/recent-denies', async (req, res) => {
    const { projectId } = req.params;
    const { token } = await resolveRequestAuth(req);
    if (!token) {
      return res.status(401).json({ ok: false, error: 'No active Google Cloud session token found.' });
    }
    const start7d = new Date(Date.now() - 7 * 86400 * 1000).toISOString();
    try {
      const data = await gcpFetch(
        'https://logging.googleapis.com/v2/entries:list',
        token,
        projectId,
        {
          method: 'POST',
          timeout: 8000,
          body: {
            resourceNames: [`projects/${projectId}`],
            filter: `logName:"compute.googleapis.com%2Ffirewall" AND jsonPayload.disposition="DENIED" AND timestamp>="${start7d}"`,
            orderBy: 'timestamp desc',
            pageSize: 25,
          },
        }
      );
      const entries = Array.isArray(data?.entries) ? data.entries : [];
      const denies = entries.map((e) => {
        const jp = e.jsonPayload || {};
        const conn = jp.connection || {};
        const protoNum = Number(conn.protocol || 6);
        const protocol = protoNum === 17 ? 'udp' : protoNum === 1 ? 'icmp' : 'tcp';
        return {
          timestamp: e.timestamp || '',
          srcIp: conn.src_ip || '',
          destIp: conn.dest_ip || '',
          destPort: Number(conn.dest_port || 443),
          protocol,
          vpc: jp.vpc?.vpc_name || 'default',
          ruleName: jp.rule_details?.reference || 'implied-deny-ingress',
          direction: jp.rule_details?.direction || 'INGRESS',
        };
      });
      return res.json({ ok: true, projectId, count: denies.length, denies });
    } catch (err) {
      return res.json({
        ok: true,
        projectId,
        count: 0,
        denies: [],
        note: err?.message || 'VPC Firewall Logging may not be enabled on firewall rules.',
      });
    }
  });
}
