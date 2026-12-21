import React, { useState, useEffect, useRef } from 'react';
import { Info, ShieldCheck, Terminal, Sparkles, CheckCircle2 } from 'lucide-react';

/**
 * Structured Enterprise Knowledge Base for CloudPulse 2026 Innovations, Studios, Sub-Tabs & Action Buttons.
 * Every entry provides a 4-point breakdown on hover:
 *   1. title: Full un-truncated name
 *   2. whatItDoes: Plain-English explanation of what happens when clicked
 *   3. enterpriseValue: Why enterprise teams use this capability (business / operational outcome)
 *   4. gcpApis: Exact Google Cloud APIs, MCP servers, or CLI primitives used under the hood
 *   5. safetyMode: 'READ_ONLY' | 'LIVE_MUTATION' | 'SIMULATION'
 */
import {
  INNOVATION_FEATURE_GUIDE,
  getCachedHoverExplainer,
  loadHoverExplainer,
} from "../data/hoverExplainers/index.js";
export { INNOVATION_FEATURE_GUIDE, loadHoverExplainer };

function lookupGuideEntry(featureId) {
  return getCachedHoverExplainer(featureId) || { __deferredFeatureId: featureId };
}

/**
 * Extracts contextual domain clues (nearest section/card heading and nearby CLI/API code snippet)
 * from the DOM hierarchy around `buttonEl` so even compact buttons ("Run Live Probe", "Execute",
 * preset chips, sub-tabs, filter pills) explain their exact real-world Google Cloud use case.
 */
function extractButtonDomContext(buttonEl) {
  let headingText = '';
  let codeSnippet = '';
  let buttonPrimaryTitle = '';
  let buttonInnerDescription = '';
  let cardDescription = '';
  let rowSubject = '';
  let iconHint = '';

  try {
    // 1. Inspect child elements inside the button itself (for multi-line card buttons & icon-only buttons)
    const innerParagraph = buttonEl.querySelector('p, [data-desc]');
    if (innerParagraph && innerParagraph.textContent) {
      const descCandidate = innerParagraph.textContent.replace(/\s+/g, ' ').trim();
      if (descCandidate.length >= 12) {
        buttonInnerDescription = descCandidate.slice(0, 220);
      }
    }

    const innerHeading = buttonEl.querySelector('h3, h4, h5, strong, b, .font-bold, .font-extrabold, .font-semibold');
    if (innerHeading && innerHeading.textContent) {
      const titleCandidate = innerHeading.textContent.replace(/\s+/g, ' ').trim();
      if (titleCandidate.length >= 2 && titleCandidate.length <= 90) {
        buttonPrimaryTitle = titleCandidate;
      }
    }

    // Detect Lucide SVG icon class on icon-only or compact buttons
    const svgEl = buttonEl.querySelector('svg');
    if (svgEl) {
      const svgClass = (svgEl.getAttribute('class') || '').toLowerCase();
      const lucideMatch = svgClass.match(/lucide-([a-z0-9-]+)/);
      if (lucideMatch && lucideMatch[1]) {
        iconHint = lucideMatch[1];
      }
    }

    // 2. Walk up ancestors to gather section heading, nearby code snippet, row subject, and card description
    let curr = buttonEl.parentElement;
    let depth = 0;
    while (curr && depth < 7 && curr !== document.body) {
      if (!rowSubject && (curr.tagName === 'TR' || curr.getAttribute('role') === 'row')) {
        const firstCell = curr.querySelector('td, th');
        if (firstCell && firstCell.textContent) {
          const cellText = firstCell.textContent.replace(/\s+/g, ' ').trim();
          if (cellText.length >= 2 && cellText.length <= 75) {
            rowSubject = cellText;
          }
        }
      }

      if (!headingText) {
        const headingEl = curr.querySelector('h1, h2, h3, h4, [data-section-title]');
        if (headingEl && headingEl.textContent && !buttonEl.contains(headingEl)) {
          const candidate = headingEl.textContent.replace(/\s+/g, ' ').trim();
          if (candidate.length >= 4 && candidate.length <= 140) {
            headingText = candidate;
          }
        }
      }

      if (!cardDescription && depth <= 3) {
        const pEls = curr.querySelectorAll('p');
        for (let i = 0; i < pEls.length; i += 1) {
          const pEl = pEls[i];
          if (!buttonEl.contains(pEl) && pEl.textContent) {
            const pText = pEl.textContent.replace(/\s+/g, ' ').trim();
            if (pText.length >= 20 && pText.length <= 220) {
              cardDescription = pText;
              break;
            }
          }
        }
      }

      if (!codeSnippet) {
        const codeEl = curr.querySelector('code, pre');
        if (codeEl && codeEl.textContent) {
          const candidate = codeEl.textContent.replace(/\s+/g, ' ').trim();
          if (
            candidate.includes('gcloud ') ||
            candidate.includes('googleapis.com') ||
            candidate.includes('CREATE ') ||
            candidate.includes('ALTER ') ||
            candidate.includes('SELECT ') ||
            candidate.includes('kubectl ') ||
            candidate.includes('terraform ') ||
            candidate.includes('spark.') ||
            candidate.includes('gs://') ||
            candidate.includes('/api/project/')
          ) {
            codeSnippet = candidate.slice(0, 120);
          }
        }
      }

      curr = curr.parentElement;
      depth += 1;
    }
  } catch (_err) {
    // Ignore DOM traversal errors in detached nodes
  }
  return {
    headingText,
    codeSnippet,
    buttonPrimaryTitle,
    buttonInnerDescription,
    cardDescription,
    rowSubject,
    iconHint,
  };
}

/**
 * Resolves a human-readable label and action intent for icon-only or 1-character buttons
 * (such as `<X />`, `<Trash2 />`, `<Copy />`, `<RefreshCw />`, `✕`, `+`, `−`) so that
 * `resolveFeatureExplanation` NEVER returns `null` on any `<button>`.
 */
function inferIconOrSingleCharButtonLabel(rawText, rawTitle, domCtx) {
  const trimmed = (rawText || '').trim();
  const titleTrimmed = (rawTitle || '').trim();
  if (trimmed.length >= 2) return trimmed;
  if (titleTrimmed.length >= 2) return titleTrimmed;

  const { headingText, rowSubject, iconHint } = domCtx || {};
  const targetContext = rowSubject || headingText || 'Current Panel';

  // 1-character glyph buttons
  if (trimmed === '✕' || trimmed === '×' || trimmed === '✖' || trimmed.toLowerCase() === 'x') {
    return `Close or Dismiss (${targetContext.slice(0, 48)})`;
  }
  if (trimmed === '+' || trimmed === '＋') {
    return headingText.toLowerCase().includes('map') || headingText.toLowerCase().includes('topology')
      ? `Zoom In (+1 Step) — ${targetContext.slice(0, 45)}`
      : `Add or Expand Item — ${targetContext.slice(0, 45)}`;
  }
  if (trimmed === '−' || trimmed === '-' || trimmed === '–') {
    return headingText.toLowerCase().includes('map') || headingText.toLowerCase().includes('topology')
      ? `Zoom Out (-1 Step) — ${targetContext.slice(0, 45)}`
      : `Collapse or Decrease — ${targetContext.slice(0, 45)}`;
  }
  if (trimmed === '?' || trimmed === 'i') {
    return `View Architecture & Feature Details — ${targetContext.slice(0, 45)}`;
  }

  // Lucide SVG icon class inference
  const icon = (iconHint || '').toLowerCase();
  if (icon === 'x' || icon === 'x-circle') {
    return `Close Panel or Clear Selection — ${targetContext.slice(0, 45)}`;
  }
  if (icon.includes('trash')) {
    return `Delete ${rowSubject ? `"${rowSubject.slice(0, 40)}"` : `Selected Resource in ${targetContext.slice(0, 38)}`}`;
  }
  if (icon.includes('copy') || icon.includes('clipboard') || icon === 'check') {
    return `Copy Snippet or Identifier to Clipboard — ${targetContext.slice(0, 42)}`;
  }
  if (icon.includes('refresh') || icon.includes('rotate')) {
    return `Refresh Live GCP Telemetry — ${targetContext.slice(0, 45)}`;
  }
  if (icon.includes('download')) {
    return `Download Artifact or Report — ${targetContext.slice(0, 45)}`;
  }
  if (icon.includes('upload')) {
    return `Upload File or Payload — ${targetContext.slice(0, 45)}`;
  }
  if (icon.includes('terminal') || icon.includes('square-terminal')) {
    return `Stage Command in Interactive Cloud Shell — ${targetContext.slice(0, 42)}`;
  }
  if (icon.includes('play')) {
    return `Execute Action Live — ${targetContext.slice(0, 45)}`;
  }
  if (icon.includes('eye-off')) {
    return `Mask Sensitive Value — ${targetContext.slice(0, 45)}`;
  }
  if (icon.includes('eye')) {
    return `Inspect Resource Details — ${targetContext.slice(0, 45)}`;
  }
  if (icon.includes('search')) {
    return `Run Live Search Query — ${targetContext.slice(0, 45)}`;
  }
  if (icon.includes('external-link') || icon.includes('arrow-up-right')) {
    return `Open Connected Studio View — ${targetContext.slice(0, 45)}`;
  }
  if (icon.includes('chevron') || icon.includes('panel')) {
    return `Toggle Section View — ${targetContext.slice(0, 45)}`;
  }
  if (icon.includes('plus')) {
    return `Add New Entry — ${targetContext.slice(0, 45)}`;
  }
  if (icon.includes('minus')) {
    return `Remove or Zoom Out — ${targetContext.slice(0, 45)}`;
  }
  if (icon.includes('settings') || icon.includes('sliders') || icon.includes('wrench')) {
    return `Configure Studio Parameters — ${targetContext.slice(0, 45)}`;
  }
  if (icon.includes('folder')) {
    return `Browse Folder Contents — ${targetContext.slice(0, 45)}`;
  }

  return `Interactive Action Control — ${targetContext.slice(0, 50)}`;
}

/**
 * Translates dense cloud/SRE jargon into warm, conversational Layman English
 * so every hover card is immediately understandable by anyone—from a first-time
 * startup founder to a principal cloud architect.
 */
function humanizeHoverExplanation(info) {
  if (!info) return null;

  const simplifyText = (text) => {
    if (!text) return '';
    return text
      .replace(/^Introspects\b/i, 'Looks inside')
      .replace(/^Synthesizes\b/i, 'Builds')
      .replace(/^Orchestrates\b/i, 'Coordinates')
      .replace(/^Evaluates\b/i, 'Checks')
      .replace(/^Inspects\b/i, 'Checks')
      .replace(/^Audits\b/i, 'Scans and checks')
      .replace(/^Executes a non-destructive live read-only probe against\b/i, 'Safely checks')
      .replace(/^Executes a live\b/i, 'Runs a live')
      .replace(/^Executes\b/i, 'Runs')
      .replace(/^Provisions\b/i, 'Sets up')
      .replace(/^Queries\b/i, 'Checks')
      .replace(/^Correlates\b/i, 'Connects the dots between')
      .replace(/^Enumerates\b/i, 'Lists all')
      .replace(/^Aggregates\b/i, 'Brings together')
      .replace(/^Decommissions\b/i, 'Safely removes')
      .replace(/\bcontrol-plane mutations\b/gi, 'changes to your cloud setup')
      .replace(/\bcontrol-plane\b/gi, 'Google Cloud account')
      .replace(/\bmutating verbs\b/gi, 'change-making commands')
      .replace(/\bzero risk of unintended production mutations\b/gi, 'zero risk of changing or breaking anything in your live apps')
      .replace(/\bephemeral\b/gi, 'temporary')
      .replace(/\btelemetry\b/gi, 'live health & usage stats')
      .replace(/\bblast-radius\b/gi, 'impact on other connected services')
      .replace(/\bidempotent\b/gi, 'safe-to-repeat')
      .replace(/\bmean-time-to-contain \(MTTC\)/gi, 'time needed to stop an attack')
      .replace(/\bMean Time to Detect \(MTTD\)/gi, 'time to spot a problem')
      .replace(/\bMean Time to Recover \(MTTR\)/gi, 'time to fix an outage')
      .replace(/\binvoice shock\b/gi, 'surprise monthly cloud bills')
      .replace(/\bdata exfiltration\b/gi, 'data theft');
  };

  return {
    ...info,
    whatItDoes: simplifyText(info.whatItDoes),
    enterpriseValue: simplifyText(info.enterpriseValue),
  };
}

/**
 * Matches concrete button actions FIRST (before any broad studio fallback) and returns
 * a specific, human, Layman-English explanation tailored to that exact button.
 * This guarantees that 10 different buttons inside the same card never show the same generic text.
 */
function matchSpecificButtonInLaymanTerms(
  buttonEl,
  cleanLabel,
  rawText,
  rawTitle,
  combined,
  headingText,
  codeSnippet,
  isMutating
) {
  const labelLower = cleanLabel.toLowerCase().trim();
  const titleLower = (rawTitle || '').toLowerCase().trim();
  const wherePhrase = headingText ? ` in ${headingText}` : '';
  const meaningfulTitle =
    rawTitle && rawTitle.length >= 15 && rawTitle.toLowerCase() !== labelLower ? rawTitle : '';

  // ============================================================================
  // A. 1-TIME GCE GUEST AGENT & UNLOCKED ZERO-SSH COCKPIT BUTTONS
  // ============================================================================
  if (
    labelLower.includes('1-time install gce agent') ||
    labelLower.includes('install gce agent') ||
    titleLower.includes('1-time gce guest agent')
  ) {
    return {
      badge: '1-TIME VM AGENT INSTALLER',
      title: '1-Time Install GCE Guest Agent (Unlocks Zero-SSH Cockpit)',
      whatItDoes:
        'Installs Google’s official helper agents (Ops Agent + OS Config) inside your Linux VM in one click—using background metadata injection PLUS live Web-SSH streaming so it works out-of-the-box.',
      enterpriseValue:
        'Without this agent, Google Cloud is 100% blind to what happens inside your VM (RAM usage, disk fullness, running processes, and crash logs). Installing it once permanently unlocks live RAM/Disk gauges and 1-click maintenance without needing to SSH in every time!',
      gcpApis: 'compute.instances.setMetadata (enable-guest-attributes) + Google Cloud Ops Agent',
      safetyMode: 'LIVE_MUTATION',
    };
  }

  if (labelLower.includes('gce agent installed') || labelLower.includes('1-time done')) {
    return {
      badge: 'AGENT ACTIVE · ZERO-SSH UNLOCKED',
      title: '✓ GCE Guest Agent Already Installed (1-Time Setup Complete)',
      whatItDoes:
        'Shows that Google’s Guest Agent is already installed and running inside this virtual machine. This button is automatically disabled so you never accidentally run the installer twice.',
      enterpriseValue:
        'All 4 Zero-SSH Cockpit superpowers (Live RAM & Disk % gauges, Top Processes & Open Ports, Live Syslog Crash Reader, and 1-Click Disk Cleanup) are now permanently unlocked below.',
      gcpApis: 'google-cloud-ops-agent · google-osconfig-agent (Active)',
      safetyMode: 'READ_ONLY',
    };
  }

  if (labelLower.startsWith('bundle (') || titleLower.includes('configure which gce guest agents')) {
    return {
      badge: 'AGENT BUNDLE CHECKLIST',
      title: `${cleanLabel} — Choose Which Helper Agents to Install`,
      whatItDoes:
        'Opens a simple checklist where you can pick which Google helper agents to include during your 1-time install (Ops Agent for RAM/Disk/Logs, OS Config for patching, GPU Monitor, or SAP Agent).',
      enterpriseValue:
        'The recommended 2-agent bundle (Ops Agent + OS Config) is pre-selected by default, and you can toggle optional extras on or off before clicking Install.',
      gcpApis: 'Google Cloud Ops Agent · OS Config VM Manager · NVIDIA DCGM · SAP Agent',
      safetyMode: 'READ_ONLY',
    };
  }

  if (labelLower.includes('sync live agent') || labelLower.includes('refresh telemetry')) {
    return {
      badge: 'LIVE INSIDE-VM HEALTH CHECK',
      title: 'Sync Live Inside-VM Memory, Disk & Process Stats',
      whatItDoes:
        'Fetches a fresh, up-to-the-second reading from the agent inside your server—updating real Linux RAM %, disk space used, top running programs, and system logs right now.',
      enterpriseValue:
        'Lets you verify whether your server is running out of memory or disk space in 1 second without opening an SSH terminal.',
      gcpApis: 'POST /api/project/{project}/vms/{vm}/agent-cockpit (monitoring.timeSeries.list)',
      safetyMode: 'READ_ONLY',
    };
  }

  if (labelLower.includes('true-ram dollar miner') || labelLower.includes('$/pid')) {
    return {
      badge: 'AGENT GOLDMINE · PILLAR 1',
      title: 'True-RAM Dollar Miner & Per-Process ($/PID) Cost Ledger',
      whatItDoes:
        'Uses your installed Guest Agent to measure how much memory (RAM) your VM actually uses inside Linux, calculates how many dollars of empty RAM are sitting wasted every month, and shows the exact monthly dollar cost of every running Linux process (`$/PID`).',
      enterpriseValue:
        'Standard Google Cloud only sees outside CPU %, so teams overpay 2x–4x for empty memory. This mines pure monthly savings that are 100% invisible without the Guest Agent!',
      gcpApis: 'Ops Agent Memory Working-Set (`free -m` / `ps %mem`) + GCP SKU Rightsizer',
      safetyMode: 'READ_ONLY',
    };
  }

  if (labelLower.includes('1-click downsize to')) {
    return {
      badge: 'POCKET MINED RAM SAVINGS',
      title: cleanLabel,
      whatItDoes:
        'Resizes this virtual machine down to the exact machine size that comfortably fits your real inside-Linux memory usage (plus a 45% safety cushion).',
      enterpriseValue:
        'Turns wasted, empty RAM into immediate monthly dollar savings on your Google Cloud bill in one click.',
      gcpApis: 'POST compute.instances.setMachineType (True-RAM Rightsizer)',
      safetyMode: 'LIVE_MUTATION',
    };
  }

  if (labelLower.includes('port-vs-firewall') || labelLower.includes('ghost x-ray')) {
    return {
      badge: 'AGENT GOLDMINE · PILLAR 2',
      title: 'Inside-VM Listening Sockets (`ss -tulpn`) vs. VPC Firewall Ghost X-Ray',
      whatItDoes:
        'Cross-checks which network ports are actually open inside your Linux server against your outer Google Cloud VPC Firewall rules and Public IP address.',
      enterpriseValue:
        'Instantly spots dangerous ports exposed to the public internet AND "Ghost Firewall Rules" (where a firewall port is left open to the world even though no app inside the VM is listening on it!).',
      gcpApis: 'Guest Agent `ss -tulpn` + `compute.firewalls.list` Cross-Correlator',
      safetyMode: 'READ_ONLY',
    };
  }

  if (labelLower.includes('shield app ports on 127.0.0.1')) {
    return {
      badge: 'ZERO-SSH LOOPBACK SHIELD',
      title: 'Shield Application Ports on 127.0.0.1 Loopback (Zero-SSH)',
      whatItDoes:
        'Locks non-SSH application ports inside your VM to `127.0.0.1` (localhost) so outside scanners on the internet can never reach them directly.',
      enterpriseValue:
        'You can still connect to your app or database anytime using our encrypted `127.0.0.1 IAP Port-Forward` button—with zero public firewall exposure.',
      gcpApis: 'Guest Agent Socket Loopback Guard (`LOCK_SOCKET_TO_LOOPBACK`)',
      safetyMode: 'LIVE_MUTATION',
    };
  }

  if (labelLower.includes('live process → dockerfile') || labelLower.includes('process -> dockerfile')) {
    return {
      badge: 'AGENT GOLDMINE · PILLAR 3',
      title: 'Live Inside-VM Process → Auto-Generated Dockerfile & Cloud Run Extractor',
      whatItDoes:
        'Reads the live programs and ports running inside your VM and automatically writes a ready-to-use `Dockerfile` and `compose.yaml` for you.',
      enterpriseValue:
        'Lets you convert an expensive 24/7 virtual machine into an auto-scaling Cloud Run container that costs $0.00 when idle—even if nobody remembers how the VM was originally set up!',
      gcpApis: 'Guest Agent Process & Port Inspector → Cloud Run v2 Blueprint Synthesizer',
      safetyMode: 'READ_ONLY',
    };
  }

  if (labelLower.includes('arm 2 gb emergency oom swap') || labelLower.includes('oom swap shield')) {
    return {
      badge: 'AGENT GOLDMINE · PILLAR 4',
      title: 'Arm 2 GB Emergency OOM Swap & 85% Disk Auto-Vacuum Shield',
      whatItDoes:
        'Creates a 2 GB emergency memory safety cushion (`/swapfile` with `swappiness=10`) inside your Linux VM and sets up automatic log cleanup before your disk can hit 100%.',
      enterpriseValue:
        'By default, Google Cloud Linux VMs ship with 0 MB of swap—so a single traffic spike causes the Linux OOM-Killer to crash your database or app at 3 AM. This shield prevents those crashes in 1 click!',
      gcpApis: 'Guest Agent `fallocate -l 2G /swapfile` + `mkswap` + `swapon` (`ARM_OOM_SWAP_AND_AUTOHEAL`)',
      safetyMode: 'LIVE_MUTATION',
    };
  }

  if (labelLower.includes('top processes & open ports')) {
    return {
      badge: 'ZERO-SSH TASK MANAGER',
      title: 'Top Processes & Open Ports (Inside-VM Task Manager)',
      whatItDoes:
        'Shows a live table of which programs inside your server are using the most CPU and memory right now, plus which network ports (like 22, 80, 443, 5432) are open and listening.',
      enterpriseValue:
        'Works just like opening "Task Manager" or "Activity Monitor" on your cloud server—spot a stuck or memory-hungry program immediately without typing Linux commands.',
      gcpApis: 'Ops Agent Process Metrics (agent.googleapis.com/processes) & Socket Listener Table',
      safetyMode: 'READ_ONLY',
    };
  }

  if (labelLower.includes('live guest syslog') || labelLower.includes('syslog & journal')) {
    return {
      badge: 'ZERO-SSH CRASH LOG READER',
      title: 'Live Guest Syslog & Systemd Journal (No SSH Needed)',
      whatItDoes:
        'Displays the latest system messages, warnings, and crash logs from inside your Linux server (`/var/log/syslog` and `journalctl`) directly in this card.',
      enterpriseValue:
        'When an app or database inside your VM misbehaves, you can read the exact error message in plain view instead of SSHing in and hunting through log files.',
      gcpApis: 'Cloud Logging Ops Agent Stream (logs/syslog · systemd-journald)',
      safetyMode: 'READ_ONLY',
    };
  }

  if (labelLower.includes('1-click disk clean & cve') || labelLower.includes('disk clean & cve patching')) {
    return {
      badge: 'ZERO-SSH SERVER MAINTENANCE',
      title: '1-Click Disk Cleanup, Security Patching & Agent Restart',
      whatItDoes:
        'Opens three 1-click maintenance actions that clean up junk files when your disk gets full, install Linux security updates, or restart stuck monitoring helpers.',
      enterpriseValue:
        'Saves you from having to look up complex Linux cleanup or patching commands when your server disk is filling up or needs security updates.',
      gcpApis: 'OS Config Patch Jobs & Guest Maintenance Runbooks',
      safetyMode: 'READ_ONLY',
    };
  }

  if (labelLower.includes('reclaim disk space')) {
    return {
      badge: '1-CLICK DISK SPACE CLEANER',
      title: 'Reclaim Disk Space (Clear Old Logs, Apt Cache & Temp Files)',
      whatItDoes:
        'Safely clears out old rotated system logs (`journalctl --vacuum-size=100M`), leftover package installer files (`apt-get clean`), and unused Docker cache inside your VM.',
      enterpriseValue:
        'Frees up gigabytes of wasted disk space in seconds so your server never crashes with a "No space left on device" error—without touching any of your app data.',
      gcpApis: 'Guest Agent Maintenance Action: reclaim-disk',
      safetyMode: 'LIVE_MUTATION',
    };
  }

  if (labelLower.includes('apply os security patches')) {
    return {
      badge: '1-CLICK LINUX SECURITY UPDATE',
      title: 'Apply OS Security Patches (Unattended CVE Updates)',
      whatItDoes:
        'Triggers a safe Linux security update (`unattended-upgrade` / `osconfig patch-jobs`) inside your VM to patch known operating-system vulnerabilities.',
      enterpriseValue:
        'Keeps your server protected against newly discovered security holes without requiring you to log in and run manual package updates.',
      gcpApis: 'osconfig.googleapis.com/v1 (patchJobs.execute) · unattended-upgrade',
      safetyMode: 'LIVE_MUTATION',
    };
  }

  if (labelLower.includes('restart guest agents')) {
    return {
      badge: 'RESTART MONITORING HELPERS',
      title: 'Restart Guest Agents (Refresh Ops Agent & OS Config)',
      whatItDoes:
        'Restarts the background Google Cloud Ops Agent and OS Config helper services inside your VM without rebooting the server itself.',
      enterpriseValue:
        'If your RAM or Disk gauges ever stop updating after a config change, this refreshes the helper service in 2 seconds with zero downtime for your apps.',
      gcpApis: 'systemctl restart google-cloud-ops-agent google-osconfig-agent',
      safetyMode: 'LIVE_MUTATION',
    };
  }

  if (labelLower.includes('stream live in web ssh')) {
    return {
      badge: 'WATCH LIVE IN TERMINAL',
      title: 'Stream Command Live in the Interactive Web-SSH Terminal',
      whatItDoes:
        'Opens the built-in Web-SSH terminal on the right and types the exact installation or maintenance command for you so you can watch every line of progress live.',
      enterpriseValue:
        'Gives you complete transparency when you want to watch packages download and install step-by-step inside your server.',
      gcpApis: 'CloudPulse WebSocket SSH Terminal + IAP Tunnel',
      safetyMode: 'LIVE_MUTATION',
    };
  }

  // ============================================================================
  // B. VM POWER, LIFECYCLE, NETWORK IP & SSH SPLIT CONTROLS
  // ============================================================================
  if (labelLower === 'start vm' || labelLower === 'start' || titleLower.includes('start virtual machine')) {
    return {
      badge: 'POWER ON SERVER',
      title: 'Start Virtual Machine (Power On)',
      whatItDoes:
        'Turns on this stopped virtual machine so your websites, databases, or background apps on it start running again.',
      enterpriseValue:
        'Boots your server in ~20 seconds. Note: hourly charges for CPU and RAM start again as soon as the VM is powered on.',
      gcpApis: 'POST compute.googleapis.com/compute/v1/.../instances/{vm}/start',
      safetyMode: 'LIVE_MUTATION',
    };
  }

  if (labelLower === 'stop' || labelLower === 'stop vm' || titleLower.includes('gracefully stop vm')) {
    return {
      badge: 'SHUT DOWN & SAVE MONEY',
      title: 'Stop Virtual Machine (Pause Hourly CPU & RAM Billing)',
      whatItDoes:
        'Cleanly shuts down this virtual machine—just like turning off a computer—while keeping your hard drive and files safely saved.',
      enterpriseValue:
        'Immediately drops your hourly vCPU and RAM charges to $0.00/hr while you aren’t using the server (you only pay pennies for the saved boot disk).',
      gcpApis: 'POST compute.googleapis.com/compute/v1/.../instances/{vm}/stop',
      safetyMode: 'LIVE_MUTATION',
    };
  }

  if (labelLower === 'reboot' || labelLower === 'reset' || titleLower.includes('hard reset / reboot')) {
    return {
      badge: 'RESTART SERVER',
      title: 'Reboot Virtual Machine (Keep IP & Disk Intact)',
      whatItDoes:
        'Restarts this virtual machine right in place—keeping its IP address, attached disks, and configuration untouched.',
      enterpriseValue:
        'Quickly recovers a frozen server or finishes applying Linux kernel updates in under 30 seconds.',
      gcpApis: 'POST compute.googleapis.com/compute/v1/.../instances/{vm}/reset',
      safetyMode: 'LIVE_MUTATION',
    };
  }

  if (labelLower === 'suspend' || titleLower.includes('suspend vm')) {
    return {
      badge: 'SLEEP MODE (SAVE RAM TO DISK)',
      title: 'Suspend Virtual Machine (Like Closing Your Laptop Lid)',
      whatItDoes:
        'Pauses your server and saves all currently open memory (RAM) to disk so you can wake it up later in the exact middle of what it was doing.',
      enterpriseValue:
        'Stops hourly CPU billing while preserving your open programs and in-memory state so you don’t have to reload everything next morning.',
      gcpApis: 'POST compute.googleapis.com/compute/v1/.../instances/{vm}/suspend',
      safetyMode: 'LIVE_MUTATION',
    };
  }

  if (labelLower === 'resume' || labelLower === 'resume vm') {
    return {
      badge: 'WAKE FROM SLEEP',
      title: 'Resume Suspended Virtual Machine',
      whatItDoes:
        'Wakes up your paused (suspended) server and restores its saved memory so all running programs pick up right where they left off.',
      enterpriseValue:
        'Much faster than a full reboot because your applications and caches are already loaded in memory.',
      gcpApis: 'POST compute.googleapis.com/compute/v1/.../instances/{vm}/resume',
      safetyMode: 'LIVE_MUTATION',
    };
  }

  if (labelLower === 'delete vm' || titleLower.includes('permanently delete vm')) {
    return {
      badge: 'PERMANENTLY REMOVE SERVER',
      title: 'Delete Virtual Machine (Stop All Compute & Disk Billing)',
      whatItDoes:
        'Permanently deletes this virtual machine and its boot disk after asking for your confirmation (blocked automatically if Deletion Protection is turned ON).',
      enterpriseValue:
        'Completely stops both hourly compute charges and monthly disk storage fees for old test servers you no longer need.',
      gcpApis: 'DELETE compute.googleapis.com/compute/v1/.../instances/{vm}',
      safetyMode: 'LIVE_MUTATION',
    };
  }

  if (
    labelLower === 'protected' ||
    labelLower === 'unprotected' ||
    titleLower.includes('deletion protection')
  ) {
    const isProtectedNow = labelLower === 'protected';
    return {
      badge: 'ACCIDENTAL DELETE SAFETY LOCK',
      title: isProtectedNow
        ? 'Deletion Protection is ON (Click to Unlock)'
        : 'Deletion Protection is OFF (Click to Lock & Protect VM)',
      whatItDoes: isProtectedNow
        ? 'This server currently has its safety lock turned ON—Google Cloud will block anyone from deleting it until you click here to unlock it.'
        : 'Turns ON Google Cloud’s Deletion Protection lock on this VM so nobody can accidentally delete it from the console, CLI, or Terraform.',
      enterpriseValue:
        'Prevents catastrophic "wrong server deleted" accidents on important databases and production machines.',
      gcpApis: 'POST compute.instances.setDeletionProtection',
      safetyMode: 'LIVE_MUTATION',
    };
  }

  if (labelLower.includes('resize machine') || labelLower.includes('apply resize')) {
    return {
      badge: 'CHANGE CPU & RAM SIZE',
      title: 'Resize Machine Type (Upgrade or Downsize CPU & Memory)',
      whatItDoes:
        'Lets you pick a smaller, cheaper machine size (like `e2-micro` or `e2-medium`) or a bigger powerhouse size for this VM.',
      enterpriseValue:
        'Cuts your monthly bill in half when a server is oversized, or fixes slow performance when an app needs more RAM.',
      gcpApis: 'POST compute.instances.setMachineType',
      safetyMode: 'LIVE_MUTATION',
    };
  }

  if (labelLower.includes('detach ip') || labelLower.includes('attach public ip') || titleLower.includes('accessconfig')) {
    const isDetaching = labelLower.includes('detach');
    return {
      badge: isDetaching ? 'HIDE FROM PUBLIC INTERNET + SAVE $3.65/MO' : 'ASSIGN PUBLIC INTERNET IP',
      title: isDetaching
        ? 'Detach Public IPv4 Address (Zero-Trust Private Mode)'
        : '+ Attach Public IPv4 Address to VM',
      whatItDoes: isDetaching
        ? 'Removes the public internet IPv4 address from this VM so bots and hackers on the internet cannot scan or attack it directly.'
        : 'Assigns a public internet IPv4 address (`external-nat`) to this VM so outside users can connect to it directly.',
      enterpriseValue: isDetaching
        ? 'Saves $3.65/month per VM on public IPv4 fees while keeping your server 100% accessible to you via Google’s encrypted IAP SSH tunnel!'
        : 'Useful when your VM directly serves public web traffic without a Load Balancer in front of it.',
      gcpApis: isDetaching
        ? 'POST compute.instances.deleteAccessConfig (nic0)'
        : 'POST compute.instances.addAccessConfig (nic0)',
      safetyMode: 'LIVE_MUTATION',
    };
  }

  if (labelLower.includes('serial port 1') || labelLower.includes('hide serial logs')) {
    return {
      badge: 'BOOT & KERNEL RESCUE LOGS',
      title: 'Read Serial Port 1 Console Logs (Works Even When SSH Is Down)',
      whatItDoes:
        'Fetches the raw startup and Linux kernel messages printed to your server’s virtual screen (`ttyS0`) during boot.',
      enterpriseValue:
        'Your #1 rescue tool when a VM fails to boot, fills up its disk 100%, or has a broken firewall/SSH config that locks you out.',
      gcpApis: 'GET compute.instances.getSerialPortOutput (port=1)',
      safetyMode: 'READ_ONLY',
    };
  }

  if (labelLower === 'ssh / console' || labelLower === 'web ssh' || titleLower.includes('open interactive web ssh')) {
    return {
      badge: 'BROWSER LINUX TERMINAL',
      title: 'Open Interactive Web-SSH Terminal in Browser',
      whatItDoes:
        'Opens a live command-line terminal connected to this Linux server right inside your browser—no terminal app or SSH key setup required on your laptop.',
      enterpriseValue:
        'Tunnels safely through Google’s Identity-Aware Proxy (IAP) so you can log in even when your VM has no public IP address.',
      gcpApis: 'WebSocket SSH PTY · IAP TCP Forwarding (Port 22)',
      safetyMode: 'READ_ONLY',
    };
  }

  if (labelLower.includes('scp / sftp') || labelLower.includes('sftp files')) {
    return {
      badge: 'DRAG-AND-DROP FILE TRANSFER',
      title: 'Open Visual SCP / SFTP File Manager for This VM',
      whatItDoes:
        'Opens a visual folder browser for your server so you can upload files from your computer or download logs and backups with a single click.',
      enterpriseValue:
        'Eliminates the headache of typing long `gcloud compute scp` commands just to grab a file or upload a script.',
      gcpApis: 'SSH SFTP Subsystem over IAP Tunnel',
      safetyMode: 'READ_ONLY',
    };
  }

  if (labelLower.includes('127.0.0.1 iap tunnel') || labelLower.includes('iap tunnel')) {
    return {
      badge: 'PRIVATE PORT FORWARDING',
      title: 'Open Private IAP Port-Forwarding Tunnel (Zero Public Firewall Ports)',
      whatItDoes:
        'Creates an encrypted bridge to an internal port on your VM (like Postgres `5432`, MySQL `3306`, Redis `6379`, or a private web dashboard on `8080`).',
      enterpriseValue:
        'Lets you connect to private databases and internal admin tools running on your VM without ever exposing those ports to the public internet.',
      gcpApis: 'gcloud compute start-iap-tunnel · IAP TCP Relay',
      safetyMode: 'READ_ONLY',
    };
  }

  if (labelLower.includes('migrate → cloud run') || labelLower.includes('migrate to cloud run')) {
    return {
      badge: 'VM-TO-SERVERLESS CONVERTER',
      title: 'Convert This VM into an Auto-Scaling Cloud Run Container',
      whatItDoes:
        'Inspects your virtual machine, generates a ready-to-use `Dockerfile`, and prepares a 1-click deployment to Google Cloud Run.',
      enterpriseValue:
        'Turns an always-on server that bills you 24/7 into a modern serverless app that manages its own HTTPS and costs $0.00 when nobody is using it.',
      gcpApis: 'Migrate to Containers (m2c) · Cloud Build · Cloud Run v2',
      safetyMode: 'READ_ONLY',
    };
  }

  if (
    labelLower.includes('33% vm') ||
    labelLower.includes('42% / 58%') ||
    labelLower.includes('50% / 50%') ||
    labelLower.includes('100% full ssh')
  ) {
    return {
      badge: 'WORKSPACE SPLIT LAYOUT',
      title: `Switch Screen Split Ratio to ${cleanLabel}`,
      whatItDoes:
        `Resizes the left VM fleet list and the right Web-SSH terminal panel to the "${cleanLabel}" layout.`,
      enterpriseValue:
        'Lets you give your terminal the full width of your screen when reading wide logs, or keep both panels side-by-side while managing multiple servers.',
      gcpApis: 'CloudPulse Responsive Split-Pane Layout Engine',
      safetyMode: 'READ_ONLY',
    };
  }

  // ============================================================================
  // C. TOUCH-OPTIMIZED MOBILE CLOUD SHELL & FLOATING DRAWER CONTROLS
  // ============================================================================
  if (labelLower.includes('top dock') || titleLower.includes('dock at the top')) {
    return {
      badge: 'STEADY TOP TERMINAL DOCK',
      title: 'Pin Cloud Shell at the Top of the Workspace',
      whatItDoes:
        'Places the Cloud Shell terminal at the very top of the Logs & Shell page—above all live log streams.',
      enterpriseValue:
        'Guarantees the terminal never jumps or gets pushed down the page when live logs refresh underneath.',
      gcpApis: 'CloudPulse Docked Terminal Layout',
      safetyMode: 'READ_ONLY',
    };
  }

  if (labelLower.includes('floating drawer') || titleLower.includes('draggable floating window')) {
    return {
      badge: 'DRAGGABLE FLOATING TERMINAL',
      title: 'Pop Out Cloud Shell into a Freely Movable Floating Window',
      whatItDoes:
        'Detaches the Cloud Shell into a floating window that you can drag by its top bar to any spot on your screen.',
      enterpriseValue:
        'Stays visible even as you scroll or switch to other studios, so you can inspect resources and run commands side-by-side.',
      gcpApis: 'CloudPulse Pointer-Captured Floating Window Manager',
      safetyMode: 'READ_ONLY',
    };
  }

  if (labelLower.includes('reset pos') || titleLower.includes('reset floating drawer position')) {
    return {
      badge: 'RE-CENTER FLOATING WINDOW',
      title: 'Snap Floating Cloud Shell Back to Default Corner',
      whatItDoes:
        'Moves the floating Cloud Shell window back to its neat default position in the bottom-right corner of your screen.',
      enterpriseValue:
        'One-click recovery if you dragged the floating terminal off to the side of your monitor.',
      gcpApis: 'CloudPulse Floating Window Position Reset',
      safetyMode: 'READ_ONLY',
    };
  }

  if (
    labelLower === 'minimize' ||
    labelLower === 'expand' ||
    titleLower.includes('collapse terminal') ||
    titleLower.includes('expand terminal')
  ) {
    const isMinimizing = labelLower === 'minimize';
    return {
      badge: isMinimizing ? 'TUCK TERMINAL AWAY' : 'RESTORE TERMINAL VIEW',
      title: isMinimizing
        ? 'Minimize Terminal to a Slim Bar (Keep Session Alive)'
        : 'Expand Terminal Window Back to Full View',
      whatItDoes: isMinimizing
        ? 'Folds the terminal down into a compact single-line header bar while keeping your command history and output running in the background.'
        : 'Opens the minimized terminal back up so you can see your command output and type new commands.',
      enterpriseValue:
        'Gives you back your full screen space in one click without losing your active terminal session.',
      gcpApis: 'CloudPulse Terminal Viewport State',
      safetyMode: 'READ_ONLY',
    };
  }

  // ============================================================================
  // D. SECRET MANAGER, CLOUD RUN, FINOPS & SECURITY SPECIFIC CONTROLS
  // ============================================================================
  if (
    labelLower === 'reveal' ||
    labelLower === 'hide value' ||
    labelLower === 'peek value' ||
    labelLower === 'hide' ||
    labelLower === 'unmask' ||
    labelLower === 'mask' ||
    labelLower.startsWith('peek v') ||
    titleLower.includes('decrypt and inspect') ||
    titleLower.includes('reveal')
  ) {
    return {
      badge: 'EPHEMERAL IN-MEMORY SECRET PEEK',
      title: `${cleanLabel}${wherePhrase}`,
      whatItDoes:
        meaningfulTitle ||
        'Fetches and decrypts the secret payload on demand (`versions/latest:access`) into browser memory for temporary inspection, or masks it back to `••••••••` immediately.',
      enterpriseValue:
        'Never caches plaintext secrets in localStorage or disk—gives engineers safe, audited verification of live Secret Manager payloads (10,000 free access ops/month).',
      gcpApis: 'GET https://secretmanager.googleapis.com/v1/projects/{project}/secrets/{secret}/versions/{v}:access',
      safetyMode: 'READ_ONLY',
    };
  }

  if (
    labelLower === 'sm://' ||
    labelLower.includes('sm:// uri') ||
    titleLower.includes('sm://')
  ) {
    return {
      badge: 'COPY CANONICAL SM:// POINTER URI',
      title: `Copy Canonical Secret Manager Pointer (${cleanLabel})`,
      whatItDoes:
        meaningfulTitle ||
        'Copies the `sm://projects/<project>/secrets/<id>/versions/latest` pointer URI to your clipboard for use in Cloud Run `--set-secrets`, DLP vaulting, or config files.',
      enterpriseValue:
        'Replaces hardcoded `.env` credentials with zero-trust Secret Manager references that resolve dynamically at runtime.',
      gcpApis: 'sm://projects/{project}/secrets/{secret}/versions/latest',
      safetyMode: 'READ_ONLY',
    };
  }

  if (
    labelLower.includes('rotate / versions') ||
    labelLower.includes('close drawer') ||
    labelLower === '+ rotate' ||
    labelLower.includes('rotate & mint new version')
  ) {
    const isExecuteRotate = labelLower.includes('rotate & mint');
    return {
      badge: isExecuteRotate ? 'ZERO-DOWNTIME KEY ROTATION' : 'SECRET VERSION & ROTATION DRAWER',
      title: `${cleanLabel}${wherePhrase}`,
      whatItDoes:
        meaningfulTitle ||
        (isExecuteRotate
          ? 'Uploads a new AES-256 encrypted version payload to Secret Manager (`:addVersion`), promotes `versions/latest`, and optionally disables older versions (`$0.00/mo`).'
          : 'Opens or closes the per-secret Version History & Zero-Downtime Rotation drawer to mint new versions, inspect v1..vN states, or disable/destroy old versions.'),
      enterpriseValue:
        'Lets you rotate compromised or expiring API keys in seconds while keeping active version counts inside Google Cloud’s 6-version Always-Free Tier.',
      gcpApis: 'POST https://secretmanager.googleapis.com/v1/projects/{project}/secrets/{secret}:addVersion',
      safetyMode: isExecuteRotate ? 'LIVE_MUTATION' : 'READ_ONLY',
    };
  }

  if (labelLower.includes('generate 256-bit') || labelLower.includes('crypto key')) {
    return {
      badge: 'CSPRNG 256-BIT KEY SYNTHESIZER',
      title: `${cleanLabel}${wherePhrase}`,
      whatItDoes:
        meaningfulTitle ||
        'Generates a high-entropy 256-bit cryptographically secure random key (`crypto.getRandomValues`) directly in browser RAM ready to mint or rotate into Secret Manager.',
      enterpriseValue:
        'Eliminates weak human-typed passwords and achieves >4.5 bits/char Shannon entropy for JWT signing keys, webhook secrets, and database passwords.',
      gcpApis: 'Web Crypto API CSPRNG (crypto.getRandomValues) → Secret Manager :addVersion',
      safetyMode: 'READ_ONLY',
    };
  }

  if (
    labelLower.includes('disable ($0/mo)') ||
    ((labelLower === 'disable' || labelLower === 'enable' || labelLower.includes('disable version')) &&
      (headingText.toLowerCase().includes('secret') || titleLower.includes('secret') || titleLower.includes('version')))
  ) {
    const isEnable = labelLower === 'enable';
    return {
      badge: isEnable ? 'RE-ENABLE SECRET VERSION' : 'REVERSIBLE $0.00 SECRET PAUSE',
      title: isEnable
        ? 'Re-Enable Secret Version for Live Decryption'
        : 'Disable Secret Version (Pause $0.06/mo Charge Safely)',
      whatItDoes: isEnable
        ? 'Unpauses this disabled secret version in Google Cloud Secret Manager so applications and Cloud Run services can read and decrypt it again immediately.'
        : 'Temporarily turns off this secret version so apps cannot fetch it and Google stops billing the $0.06/month active version fee—without erasing it.',
      enterpriseValue:
        'Unlike "Destroy" (which erases the secret forever), "Disable" is 100% reversible: if you discover an older app still needed this key, you can re-enable it in 1 click!',
      gcpApis: `POST secretmanager.googleapis.com/v1/.../versions/{v}:${isEnable ? 'enable' : 'disable'}`,
      safetyMode: 'LIVE_MUTATION',
    };
  }

  if (
    labelLower.startsWith('destroy v') ||
    ((labelLower === 'destroy' || labelLower.includes('destroy version')) &&
      (headingText.toLowerCase().includes('secret') || titleLower.includes('secret') || titleLower.includes('version')))
  ) {
    return {
      badge: 'PERMANENT CRYPTOGRAPHIC ERASE',
      title: `Permanently Destroy Secret Version (${cleanLabel})`,
      whatItDoes:
        meaningfulTitle ||
        'Irreversibly erases the encrypted password or API key inside this specific secret version from Google’s servers forever.',
      enterpriseValue:
        'Use this when a credential has been leaked or compromised and you want a cryptographic guarantee that nobody can ever read that version again ($0.00/mo after destruction).',
      gcpApis: 'POST secretmanager.googleapis.com/v1/.../versions/{v}:destroy',
      safetyMode: 'LIVE_MUTATION',
    };
  }

  if (
    labelLower.includes('grant secretaccessor') ||
    labelLower.includes('secretaccessor') ||
    titleLower.includes('secretaccessor')
  ) {
    return {
      badge: 'PER-SECRET LEAST-PRIVILEGE IAM ($0.00)',
      title: `${cleanLabel}${wherePhrase}`,
      whatItDoes:
        meaningfulTitle ||
        'Binds `roles/secretmanager.secretAccessor` on this single secret only (rather than project-wide) so the target Service Account can decrypt only this key.',
      enterpriseValue:
        'Prevents lateral movement: if one microservice is compromised, it cannot read database or Stripe keys belonging to other services ($0.00 IAM cost).',
      gcpApis: 'POST https://secretmanager.googleapis.com/v1/projects/{project}/secrets/{secret}:setIamPolicy',
      safetyMode: 'LIVE_MUTATION',
    };
  }

  if (labelLower.includes('auto-rotation') || labelLower.includes('30-day auto-rotation')) {
    return {
      badge: 'AUTOMATED 30-DAY ROTATION POLICY ($0.00)',
      title: `${cleanLabel}${wherePhrase}`,
      whatItDoes:
        meaningfulTitle ||
        'Configures a 30-day `rotationPeriod` and `nextRotationTime` schedule plus compliance tracking labels on this secret in Google Cloud Secret Manager.',
      enterpriseValue:
        'Automates SOC2 / ISO27001 credential rotation tracking at $0.00/mo without requiring paid external secret rotation appliances.',
      gcpApis: 'PATCH https://secretmanager.googleapis.com/v1/projects/{project}/secrets/{secret}',
      safetyMode: 'LIVE_MUTATION',
    };
  }

  if (labelLower.includes('hot-reload') && (labelLower.includes('cloud run') || labelLower.includes('mounted'))) {
    return {
      badge: 'ZERO-DOWNTIME CLOUD RUN SECRET RELOAD',
      title: `${cleanLabel}${wherePhrase}`,
      whatItDoes:
        meaningfulTitle ||
        'Finds every Cloud Run v2 service mounting this secret and rolls a fresh revision annotation so running containers immediately pick up the newly rotated version.',
      enterpriseValue:
        'Eliminates stale cached environment variables after a secret rotation with zero downtime and $0.00 control-plane cost.',
      gcpApis: 'PATCH https://run.googleapis.com/v2/projects/{project}/locations/{region}/services/{service}',
      safetyMode: 'LIVE_MUTATION',
    };
  }

  if (labelLower.includes('heal: point to latest') || labelLower.includes('unbind dead secretkeyref')) {
    const isUnbind = labelLower.includes('unbind');
    return {
      badge: 'CLOUD RUN BROKEN SECRET-REF SURGEON',
      title: `${cleanLabel}${wherePhrase}`,
      whatItDoes:
        meaningfulTitle ||
        (isUnbind
          ? 'Removes a broken `secretKeyRef` pointing to a deleted secret from the Cloud Run service spec and rolls a clean revision so the service can boot.'
          : 'Repoints a Cloud Run service pinned to a destroyed/disabled secret version back to `versions/latest` and rolls a healthy revision.'),
      enterpriseValue:
        'Fixes startup crash loops caused by deleted or destroyed Secret Manager versions in 1 click.',
      gcpApis: 'PATCH https://run.googleapis.com/v2/projects/{project}/locations/{region}/services/{service}',
      safetyMode: 'LIVE_MUTATION',
    };
  }

  if (labelLower.includes('safety guide') || labelLower.includes('hide guide')) {
    return {
      badge: 'SECRET LIFECYCLE SAFETY ARCHITECTURE',
      title: `${cleanLabel}${wherePhrase}`,
      whatItDoes:
        meaningfulTitle ||
        'Toggles the interactive comparison guide explaining Disable ($0.00/mo, 1-click reversible) vs Destroy Version ($0.00/mo, irreversible) vs Delete Entire Secret.',
      enterpriseValue:
        'Helps engineers choose the safest, lowest-cost lifecycle state before executing permanent cryptographic destruction.',
      gcpApis: 'Secret Manager Lifecycle & FinOps Architecture Reference',
      safetyMode: 'READ_ONLY',
    };
  }

  if (
    labelLower.startsWith('all secrets (') ||
    labelLower.startsWith('dlp-vaulted keys (') ||
    labelLower.startsWith('app & cloud run (')
  ) {
    return {
      badge: 'SECRET VAULT INVENTORY FILTER',
      title: `${cleanLabel} — Secret Manager Filter`,
      whatItDoes:
        meaningfulTitle ||
        `Filters the live Secret Manager table to show "${cleanLabel}"—separating DLP-vaulted Cloud Storage credentials (\`cloudpulse-dlp-*\`) from application and Cloud Run secrets.`,
      enterpriseValue:
        'Lets you audit DLP-rehydrated storage keys alongside production microservice secrets in one unified table.',
      gcpApis: 'GET https://secretmanager.googleapis.com/v1/projects/{project}/secrets',
      safetyMode: 'READ_ONLY',
    };
  }

  if (
    labelLower.includes('scale to $0') ||
    labelLower.includes('mininstances=0') ||
    labelLower.includes('scale-to-zero') ||
    labelLower.includes('cpuidle')
  ) {
    return {
      badge: 'ZERO-IDLE-COST SERVERLESS MODE',
      title: 'Enable Scale-to-$0 Sleep Mode When Idle (`minInstances=0`)',
      whatItDoes:
        'Configures this service to automatically go to sleep when nobody is visiting your app and wake up in milliseconds as soon as a request arrives.',
      enterpriseValue:
        'Drops your bill to $0.00/hour overnight, on weekends, and between user visits instead of paying 24/7 for idle servers.',
      gcpApis: 'PATCH run.googleapis.com/v2/.../services (scaling.minInstanceCount = 0)',
      safetyMode: 'LIVE_MUTATION',
    };
  }

  // ============================================================================
  // E. UNIVERSAL ACTION BUTTONS (REFRESH, COPY, DOWNLOAD, CLEAR, FILTER, ETC.)
  //    Ensures common utility buttons explain their exact action in simple terms!
  // ============================================================================
  if (
    labelLower === 'refresh' ||
    labelLower === 'reload' ||
    labelLower === 'sync' ||
    labelLower.startsWith('refresh ') ||
    labelLower.startsWith('reload ') ||
    titleLower.startsWith('refresh ')
  ) {
    return {
      badge: 'FETCH LATEST LIVE DATA',
      title: `${cleanLabel}${wherePhrase}`,
      whatItDoes:
        meaningfulTitle ||
        `Checks your Google Cloud project right now and reloads the newest live status, metrics, and resources${wherePhrase}.`,
      enterpriseValue:
        'Completely safe and free to click anytime—it only reads the latest state from Google Cloud without changing anything.',
      gcpApis: codeSnippet || `Live Read-Only Sync${wherePhrase}`,
      safetyMode: 'READ_ONLY',
    };
  }

  if (
    labelLower === 'clear' ||
    labelLower === 'clear logs' ||
    labelLower === 'clear output' ||
    labelLower === 'clear console' ||
    labelLower === 'reset filters'
  ) {
    return {
      badge: 'CLEAN UP SCREEN VIEW',
      title: `${cleanLabel}${wherePhrase}`,
      whatItDoes:
        meaningfulTitle ||
        `Wipes the old messages or filters currently shown on your screen${wherePhrase} so you can start with a clean view.`,
      enterpriseValue:
        'Only clears what is displayed in your browser—it never deletes any real logs or resources inside your Google Cloud account.',
      gcpApis: 'Browser UI State Reset (Zero Cloud Impact)',
      safetyMode: 'READ_ONLY',
    };
  }

  if (
    labelLower === 'copy' ||
    labelLower === 'copied' ||
    labelLower === 'copied!' ||
    labelLower.startsWith('copy ') ||
    titleLower.startsWith('copy ')
  ) {
    return {
      badge: 'COPY TO CLIPBOARD',
      title: `${cleanLabel}${wherePhrase}`,
      whatItDoes:
        meaningfulTitle ||
        `Copies ${codeSnippet ? `the command \`${codeSnippet.slice(0, 65)}\`` : `this ${cleanLabel.replace(/^copy\s*/i, '') || 'command or snippet'}`} straight to your clipboard with one click.`,
      enterpriseValue:
        'Ready to paste directly into your terminal, pull request, or team chat with zero typing mistakes.',
      gcpApis: codeSnippet || 'One-Click Clipboard Copy',
      safetyMode: 'READ_ONLY',
    };
  }

  if (
    labelLower.startsWith('download') ||
    labelLower.startsWith('export') ||
    titleLower.startsWith('download ') ||
    titleLower.startsWith('export ')
  ) {
    return {
      badge: 'SAVE FILE TO YOUR COMPUTER',
      title: `${cleanLabel}${wherePhrase}`,
      whatItDoes:
        meaningfulTitle ||
        `Saves a copy of this ${cleanLabel.replace(/^(download|export)\s*/i, '') || 'file, script, or report'}${wherePhrase} directly to your computer.`,
      enterpriseValue:
        'Lets you keep an offline backup, share a compliance report with your team, or commit generated code into Git.',
      gcpApis: codeSnippet || 'Local File Export & Download',
      safetyMode: 'READ_ONLY',
    };
  }

  if (
    labelLower === 'cancel' ||
    labelLower === 'close' ||
    labelLower === 'dismiss' ||
    labelLower === 'back' ||
    labelLower === 'collapse'
  ) {
    return {
      badge: 'CLOSE WITHOUT CHANGES',
      title: `${cleanLabel}${wherePhrase}`,
      whatItDoes:
        meaningfulTitle ||
        `Closes this dialog or panel${wherePhrase} without making any changes to your Google Cloud account.`,
      enterpriseValue:
        'Safe exit button whenever you just wanted to preview a setting or changed your mind.',
      gcpApis: 'UI Navigation Only (No Cloud Changes)',
      safetyMode: 'READ_ONLY',
    };
  }

  if (
    labelLower.startsWith('dry-run') ||
    labelLower.startsWith('dry run') ||
    labelLower.startsWith('simulate') ||
    labelLower.startsWith('preview') ||
    labelLower.startsWith('estimate')
  ) {
    return {
      badge: 'SAFE WHAT-IF PREVIEW',
      title: `${cleanLabel}${wherePhrase}`,
      whatItDoes:
        meaningfulTitle ||
        `Runs a safe "what-if" test of "${cleanLabel}"${wherePhrase} to show you what would happen (and how much it would cost or save) before anything is changed for real.`,
      enterpriseValue:
        'Lets you catch mistakes, permission errors, or surprise costs upfront with zero risk to your live apps.',
      gcpApis: codeSnippet || 'Google Cloud Dry-Run & Cost Simulation Engine',
      safetyMode: 'SIMULATION',
    };
  }

  if (
    labelLower.startsWith('create ') ||
    labelLower.startsWith('+ create') ||
    labelLower.startsWith('+ new') ||
    labelLower.startsWith('provision ') ||
    labelLower.startsWith('deploy ')
  ) {
    return {
      badge: 'CREATE NEW CLOUD RESOURCE',
      title: `${cleanLabel}${wherePhrase}`,
      whatItDoes:
        meaningfulTitle ||
        `Sets up and launches "${cleanLabel.replace(/^(\+\s*)?(create|new|provision|deploy)\s*/i, '') || cleanLabel}"${wherePhrase} in your active Google Cloud project with best-practice security and cost defaults.`,
      enterpriseValue:
        'Saves you from filling out 10 pages of complex cloud console forms by applying sensible, production-ready defaults in one step.',
      gcpApis: codeSnippet || `Google Cloud Provisioning API${wherePhrase}`,
      safetyMode: 'LIVE_MUTATION',
    };
  }

  if (
    labelLower === 'delete' ||
    labelLower === 'destroy' ||
    labelLower === 'remove' ||
    labelLower === 'shred' ||
    labelLower.startsWith('delete ') ||
    labelLower.startsWith('destroy ') ||
    labelLower.startsWith('remove ') ||
    labelLower.startsWith('decommission') ||
    labelLower.startsWith('prune ')
  ) {
    const isSecretCtx =
      headingText.toLowerCase().includes('secret') ||
      titleLower.includes('secret') ||
      codeSnippet.toLowerCase().includes('secret');
    return {
      badge: isSecretCtx
        ? 'SHRED SECRET & STOP VERSION BILLING'
        : 'REMOVE RESOURCE & STOP BILLING',
      title: `${cleanLabel}${wherePhrase}`,
      whatItDoes:
        meaningfulTitle ||
        (isSecretCtx
          ? `Permanently deletes this secret and all of its encrypted versions from Google Cloud Secret Manager after passing the Destructive Action Gatekeeper, showing live DELETING → SHREDDED row status.`
          : `Removes "${cleanLabel.replace(/^(delete|destroy|remove|prune)\s*/i, '') || headingText || cleanLabel}"${wherePhrase} from your Google Cloud project after confirmation so you stop paying for it.`),
      enterpriseValue: isSecretCtx
        ? 'Cryptographically shreds unused or compromised credentials and immediately stops $0.06/version-month Secret Manager storage charges.'
        : 'Cleans up unused or orphaned cloud resources that would otherwise silently add to your monthly bill, gated by a mandatory confirmation modal.',
      gcpApis:
        codeSnippet ||
        (isSecretCtx
          ? 'DELETE https://secretmanager.googleapis.com/v1/projects/{project}/secrets/{secret}'
          : `Google Cloud Resource Teardown${wherePhrase}`),
      safetyMode: 'LIVE_MUTATION',
    };
  }

  if (
    labelLower.startsWith('fix ') ||
    labelLower.startsWith('auto-fix') ||
    labelLower.startsWith('remediate') ||
    labelLower.startsWith('repair ') ||
    labelLower.startsWith('harden ') ||
    labelLower.startsWith('enforce ')
  ) {
    return {
      badge: '1-CLICK FIX & PROTECTION',
      title: `${cleanLabel}${wherePhrase}`,
      whatItDoes:
        meaningfulTitle ||
        `Automatically fixes this security, reliability, or cost issue ("${cleanLabel}")${wherePhrase} using Google Cloud’s recommended best-practice setting.`,
      enterpriseValue:
        'Turns a warning on your dashboard into a solved problem in one click—without writing manual scripts.',
      gcpApis: codeSnippet || `Automated GCP Remediation${wherePhrase}`,
      safetyMode: 'LIVE_MUTATION',
    };
  }

  // ============================================================================
  // F. CLOUD STORAGE SWEEP (KEEP BUCKET), BATCH DELETE, GCSFUSE & SFTP-TO-GCS
  // ============================================================================
  if (labelLower.includes('sweep selected buckets') || labelLower.includes('sweep bucket') || labelLower.includes('sweep folder')) {
    return {
      badge: 'SWEEP OBJECTS · KEEP BUCKET INTACT',
      title: `${cleanLabel}${wherePhrase}`,
      whatItDoes:
        meaningfulTitle ||
        `Purges all objects and noncurrent object generations inside ${labelLower.includes('folder') ? 'this folder prefix' : 'the target Cloud Storage bucket(s)'} while keeping the bucket itself, its IAM bindings, CORS rules, Lifecycle policies, and Cloud Run Gen2 FUSE mounts 100% intact.`,
      enterpriseValue:
        'Eliminates the risk of someone grabbing your globally unique bucket name or breaking Terraform/IAM bindings when you simply want to empty a staging or cache bucket.',
      gcpApis: 'POST /api/project/{project}/storage/buckets/{bucket}/sweep (storage.objects.list + delete all generations)',
      safetyMode: 'LIVE_MUTATION',
    };
  }

  if (labelLower.includes('empty & delete') || labelLower.includes('empty and delete')) {
    return {
      badge: 'FULL BUCKET PURGE & TEARDOWN',
      title: `${cleanLabel}${wherePhrase}`,
      whatItDoes:
        meaningfulTitle ||
        'Deletes all live and archived object generations inside the selected bucket(s) and then permanently deletes the empty Cloud Storage bucket container itself.',
      enterpriseValue:
        'Solves Google Cloud’s "409 Bucket Not Empty" error in a single gated workflow when decommissioning unused buckets.',
      gcpApis: 'POST /api/project/{project}/storage/buckets/batch-action (objects.delete + buckets.delete)',
      safetyMode: 'LIVE_MUTATION',
    };
  }

  if (labelLower.includes('delete selected') || labelLower.includes('delete folder')) {
    return {
      badge: 'SELECTIVE OBJECT & PREFIX PURGE',
      title: `${cleanLabel}${wherePhrase}`,
      whatItDoes:
        meaningfulTitle ||
        `Permanently deletes the checked Cloud Storage objects or virtual folder prefix (${cleanLabel}) across live and versioned generations after passing the Destructive Action Gatekeeper.`,
      enterpriseValue:
        'Lets you clean up specific build artifacts, logs, or test folders in bulk without touching sibling files in the same bucket.',
      gcpApis: 'POST /api/project/{project}/storage/buckets/{bucket}/objects/batch-delete',
      safetyMode: 'LIVE_MUTATION',
    };
  }

  if (labelLower.includes('bundle .tar') || labelLower.includes('tar bundle')) {
    return {
      badge: 'STREAMING MULTI-OBJECT TAR ARCHIVE',
      title: `${cleanLabel}${wherePhrase}`,
      whatItDoes:
        meaningfulTitle ||
        'Streams all checked Cloud Storage objects and folders into a single consolidated `.tar` archive downloaded directly to your workstation.',
      enterpriseValue:
        'Eliminates clicking download 50 separate times when pulling a directory of logs, parquet shards, or model weights from GCS.',
      gcpApis: 'POST /api/project/{project}/storage/buckets/{bucket}/objects/bundle-tar',
      safetyMode: 'READ_ONLY',
    };
  }

  if (labelLower.includes('gcsfuse') || labelLower.includes('checkpointing architect') || labelLower.includes('mount profile')) {
    return {
      badge: 'CLOUD STORAGE FUSE V2 ARCHITECT',
      title: `${cleanLabel}${wherePhrase}`,
      whatItDoes:
        meaningfulTitle ||
        'Audits bucket Hierarchical Namespace (HNS), uniform access, and region locality to synthesize tuned `gcsfuse` v2 CLI mounts, GKE CSI `StorageClass` YAML (`implicit-dirs`, metadata/file cache), and atomic PyTorch/JAX ML checkpointing configs.',
      enterpriseValue:
        'Prevents slow GPU training bottlenecks and non-atomic rename corruption when mounting Cloud Storage buckets as POSIX filesystems.',
      gcpApis: 'POST /api/project/{project}/storage/buckets/{bucket}/gcsfuse-architect · GKE gcsfuse CSI Driver',
      safetyMode: 'READ_ONLY',
    };
  }

  if (labelLower.includes('backup to gcs') || labelLower.includes('same-region gcs') || labelLower.includes('sftp/backup-to-gcs')) {
    return {
      badge: '$0.00/GB SAME-REGION SFTP-TO-GCS BACKUP',
      title: `${cleanLabel}${wherePhrase}`,
      whatItDoes:
        meaningfulTitle ||
        'Streams the selected Linux VM file or directory over SFTP directly into a same-region Cloud Storage bucket (`$0.00/GB` intra-region transfer) after running a 2-step `gs://` object collision pre-flight check.',
      enterpriseValue:
        'Backs up live VM configs, databases, or directories straight to durable object storage without paying cross-region network egress fees.',
      gcpApis: 'POST /api/project/{project}/vms/{vm}/sftp/backup-to-gcs/preflight & /backup-to-gcs',
      safetyMode: isMutating ? 'LIVE_MUTATION' : 'READ_ONLY',
    };
  }

  if (labelLower.includes('browse in gcs') || labelLower.includes('open in gcs workbench')) {
    return {
      badge: 'DEEP-LINK TO GCS OBJECT WORKBENCH',
      title: `${cleanLabel}${wherePhrase}`,
      whatItDoes:
        meaningfulTitle ||
        'Jumps directly into the Cloud Storage Object Workbench pre-focused on this exact bucket and object prefix so you can inspect, download, or verify the file.',
      enterpriseValue:
        'Zero manual bucket searching—takes you straight from a VM backup, log archive, or Spark job to the live `gs://` object.',
      gcpApis: 'storage.googleapis.com/storage/v1/b/{bucket}/o',
      safetyMode: 'READ_ONLY',
    };
  }

  // ============================================================================
  // G. 5-PILLAR CHRONO-LOG TIME-MACHINE, LIVE VM JOURNAL & LOGGING FINOPS
  // ============================================================================
  if (labelLower.includes('error radar') || labelLower.includes('scan all projects') || labelLower.includes('multi-project radar')) {
    return {
      badge: 'PILLAR 1 · MULTI-PROJECT ERROR RADAR',
      title: `${cleanLabel}${wherePhrase}`,
      whatItDoes:
        meaningfulTitle ||
        'Scans `ERROR`, `CRITICAL`, `ALERT`, and `EMERGENCY` log entries across all discovered Google Cloud projects in parallel to pinpoint active incidents.',
      enterpriseValue:
        'Surfaces cross-project production failures in one unified radar instead of switching projects one by one.',
      gcpApis: 'POST https://logging.googleapis.com/v2/entries:list (Multi-Project Parallel Scan)',
      safetyMode: 'READ_ONLY',
    };
  }

  if (
    labelLower.includes('journalctl') ||
    labelLower.includes('dmesg') ||
    labelLower.includes('live vm os') ||
    labelLower.includes('systemd') ||
    labelLower.includes('sshd')
  ) {
    return {
      badge: 'PILLAR 2 · LIVE VM OS JOURNAL STREAMER',
      title: `${cleanLabel}${wherePhrase}`,
      whatItDoes:
        meaningfulTitle ||
        `Connects to your running GCE VM over SSH to stream live inside-OS diagnostics (${cleanLabel})—including systemd journals, kernel \`dmesg -T\` OOM events, \`/var/log/syslog\`, \`sshd\` auth events, or container runtime logs.`,
      enterpriseValue:
        'Reads real-time Linux kernel and daemon logs even before or without Cloud Logging agent ingestion.',
      gcpApis: 'POST /api/project/{project}/chrono-logs/vm-live-journal (SSH Exec Bridge)',
      safetyMode: 'READ_ONLY',
    };
  }

  if (labelLower.includes('archive to gcs') || labelLower.includes('export-to-gcs') || labelLower.includes('jsonl archive')) {
    return {
      badge: 'PILLAR 3 · $0.00/GB LOG-TO-GCS JSONL ARCHIVER',
      title: `${cleanLabel}${wherePhrase}`,
      whatItDoes:
        meaningfulTitle ||
        'Runs a 2-step collision pre-flight check and archives the currently filtered Cloud Logging entries into a same-region Cloud Storage `.jsonl` object (`gs://<bucket>/logs-archive/...`).',
      enterpriseValue:
        'Preserves forensic incident logs in low-cost Cloud Storage for years while keeping your Cloud Logging bucket inside the free 50 GiB tier.',
      gcpApis: 'POST /api/project/{project}/chrono-logs/export-to-gcs/preflight & /export-to-gcs',
      safetyMode: isMutating ? 'LIVE_MUTATION' : 'READ_ONLY',
    };
  }

  if (labelLower.includes('log-to-metric') || labelLower.includes('alert policy') || labelLower.includes('create alert')) {
    return {
      badge: 'PILLAR 4 · LOG-TO-METRIC & ALERT SYNTHESIZER',
      title: `${cleanLabel}${wherePhrase}`,
      whatItDoes:
        meaningfulTitle ||
        'Converts your active Cloud Logging query into a server-side Cloud Logging metric (`logging.projects.metrics`) and a live Cloud Monitoring Alert Policy (`monitoring.projects.alertPolicies`).',
      enterpriseValue:
        'Turns a one-time debugging search into an automated 24/7 early-warning alarm so you never get blindsided by the same error twice.',
      gcpApis: 'POST /api/project/{project}/chrono-logs/alert-policies/action',
      safetyMode: isMutating ? 'LIVE_MUTATION' : 'READ_ONLY',
    };
  }

  if (labelLower.includes('finops audit') || labelLower.includes('exclusion filter') || labelLower.includes('_default sink')) {
    return {
      badge: 'PILLAR 5 · CLOUD LOGGING FINOPS & EXCLUSIONS',
      title: `${cleanLabel}${wherePhrase}`,
      whatItDoes:
        meaningfulTitle ||
        'Audits Cloud Logging bucket retention, `_Default` sink exclusion rules, and noisy health-check streams, or applies a 1-click `_Default` sink exclusion filter to drop high-volume noise before ingestion billing.',
      enterpriseValue:
        'Saves $0.50/GiB on noisy load-balancer health checks and verbose debug logs before they ever get written to `_Default`.',
      gcpApis: 'POST /api/project/{project}/chrono-logs/finops-audit & /finops-exclusion',
      safetyMode: isMutating ? 'LIVE_MUTATION' : 'READ_ONLY',
    };
  }

  // ============================================================================
  // H. GLOBAL NETWORK WORLD MAP SCENARIOS, LENSES, LAYERS & LIVE SSH GEO-TELEMETRY
  // ============================================================================
  if (
    labelLower.includes('live_mix') ||
    labelLower.includes('live mix') ||
    labelLower.includes('ssh_bruteforce') ||
    labelLower.includes('ssh bruteforce') ||
    labelLower.includes('iap_zero_trust') ||
    labelLower.includes('iap zero trust') ||
    labelLower.includes('global_load_test') ||
    labelLower.includes('global load test')
  ) {
    return {
      badge: 'GLOBAL TOPOLOGY SCENARIO OVERLAY',
      title: `${cleanLabel} — Global Network Map Scenario`,
      whatItDoes:
        meaningfulTitle ||
        `Switches the Global Network World Map to the "${cleanLabel}" telemetry overlay—rendering live GCE SSH tunnels, \`/var/log/auth.log\` brute-force origin vectors, 2-hop IAP Edge (\`35.235.240.0/20\`) zero-trust paths, or 10-region GFE Anycast \`:443\` RTT constellations.`,
      enterpriseValue:
        'Visualizes live global traffic, subsea fiber packet hops, and perimeter SSH attack vectors across all active GCP regions in real time.',
      gcpApis: 'GET /api/project/{project}/network-map/live-telemetry · SSH /var/log/auth.log & ss -tnH',
      safetyMode: 'READ_ONLY',
    };
  }

  if (
    (headingText.toLowerCase().includes('map') || headingText.toLowerCase().includes('global') || headingText.toLowerCase().includes('topology')) &&
    (labelLower.includes('traffic') ||
      labelLower.includes('cfe') ||
      labelLower.includes('spot') ||
      labelLower.includes('fiber') ||
      labelLower.includes('zones') ||
      labelLower.includes('rtt laser'))
  ) {
    return {
      badge: 'MAP LENS & TELEMETRY LAYER',
      title: `${cleanLabel} — Live World Map Layer Control`,
      whatItDoes:
        meaningfulTitle ||
        `Updates all 40 GCP region pills and SVG map arcs to highlight "${cleanLabel}" (live packet throughput, Carbon-Free Energy CFE %, Spot VM discount rates, subsea fiber cables, multi-zone rings, or RTT latency lasers).`,
      enterpriseValue:
        'Lets you compare network latency, green energy scores, and Spot compute pricing visually across continents at 1.0x–4.0x zoom.',
      gcpApis: 'Global 40-Region Telemetry, Subsea Fiber & CFE Matrix',
      safetyMode: 'READ_ONLY',
    };
  }

  // ============================================================================
  // I. GOOGLE CLOUD SDK 592.0.0 WAVE 5 & MANAGED SPARK DYNAMIC CONTROLS
  // ============================================================================
  if (
    labelLower.includes('592.0.0') ||
    labelLower.includes('wave 5') ||
    labelLower.includes('reconcile-networking') ||
    labelLower.includes('ambient-networking') ||
    labelLower.includes('dataplane-v2') ||
    labelLower.includes('auto-protection') ||
    labelLower.includes('scanning-policy') ||
    labelLower.includes('kem-ecdh')
  ) {
    return {
      badge: 'GOOGLE CLOUD SDK 592.0.0 · WAVE 5 GA',
      title: `${cleanLabel}${wherePhrase}`,
      whatItDoes:
        meaningfulTitle ||
        `Probes or synthesizes Google Cloud SDK 592.0.0 Wave 5 GA capabilities (${cleanLabel})—spanning AlloyDB Autoscaler, Cloud SQL PSC DNS reconciliation, GKE Ambient Mesh & Dataplane V2, Backup & DR Auto-Protection, Dataproc DWS Scheduled Clusters, Agent Registry \`--scanning-policy\`, and KMS ECDH KEM.`,
      enterpriseValue:
        'Gives your engineering team day-zero access to the newest GA flags in Google Cloud CLI 592.0.0 with verified syntax and live REST probes.',
      gcpApis: codeSnippet || 'POST /api/project/{project}/gcloud-591/action (SCAN_WAVE5_GCLOUD_592_UPGRADES)',
      safetyMode: isMutating ? 'LIVE_MUTATION' : 'READ_ONLY',
    };
  }

  // ============================================================================
  // J. GOOGLE CLOUD LOCAL EMULATORS STUDIO (127.0.0.1 FLEET, REST WORKBENCH & TWIN SYNC)
  // ============================================================================
  const isEmulatorContext =
    headingText.toLowerCase().includes('emulator') ||
    combined.includes('emulator') ||
    combined.includes('127.0.0.1') ||
    codeSnippet.includes('_EMULATOR_HOST');

  if (labelLower === 'start emulator' || labelLower === 'start selected emulator') {
    return lookupGuideEntry('LOCAL_EMULATORS_START');
  }
  if (labelLower === 'stop emulator') {
    return lookupGuideEntry('LOCAL_EMULATORS_STOP');
  }
  if (labelLower === 'stop all running' || labelLower.startsWith('stop all running')) {
    return lookupGuideEntry('LOCAL_EMULATORS_STOP_ALL');
  }
  if (labelLower === 'reset emulator state' || labelLower === 'reset state') {
    return lookupGuideEntry('LOCAL_EMULATORS_RESET_STATE');
  }
  if (labelLower === 'install sdk component' || labelLower.startsWith('install sdk component')) {
    return lookupGuideEntry('LOCAL_EMULATORS_INSTALL_COMPONENT');
  }
  if (labelLower === 'probe tcp port' || labelLower.startsWith('probe tcp port')) {
    return lookupGuideEntry('LOCAL_EMULATORS_PROBE_PORT');
  }
  if (isEmulatorContext && (labelLower === 'open workbench' || labelLower.startsWith('open workbench'))) {
    return lookupGuideEntry('LOCAL_EMULATORS_OPEN_WORKBENCH');
  }
  if (isEmulatorContext && (labelLower === 'refresh fleet' || labelLower.startsWith('refresh fleet'))) {
    return lookupGuideEntry('LOCAL_EMULATORS_REFRESH_FLEET');
  }
  if (isEmulatorContext && (labelLower === 'create topic' || labelLower.startsWith('create topic'))) {
    return lookupGuideEntry('LOCAL_EMULATORS_CREATE_TOPIC');
  }
  if (labelLower === 'list topics & subscriptions' || labelLower.startsWith('list topics')) {
    return lookupGuideEntry('EMU_BTN_LIST_TOPICS');
  }
  if (labelLower === 'list local instances' || labelLower.startsWith('list local instances')) {
    return lookupGuideEntry('EMU_BTN_LIST_SPANNER_INSTANCES');
  }
  if (labelLower === 'copy cbt command' || labelLower.startsWith('copy cbt command')) {
    return lookupGuideEntry('EMU_BTN_COPY_CBT_COMMAND');
  }
  if (isEmulatorContext && (labelLower === 'publish message' || labelLower.startsWith('publish message'))) {
    return lookupGuideEntry('LOCAL_EMULATORS_PUBLISH_MESSAGE');
  }
  if (
    isEmulatorContext &&
    (labelLower === 'pull messages' ||
      labelLower.startsWith('pull messages') ||
      labelLower.includes('pull & inspect'))
  ) {
    return lookupGuideEntry('LOCAL_EMULATORS_PULL_MESSAGES');
  }
  if (isEmulatorContext && (labelLower === 'delete topic' || labelLower.startsWith('delete topic'))) {
    return lookupGuideEntry('LOCAL_EMULATORS_DELETE_TOPIC');
  }
  if (
    isEmulatorContext &&
    (labelLower === 'list entities' ||
      labelLower === 'query entities' ||
      labelLower.startsWith('query entities'))
  ) {
    return lookupGuideEntry('LOCAL_EMULATORS_LIST_ENTITIES');
  }
  if (labelLower === 'put entity' || labelLower.startsWith('put entity')) {
    return lookupGuideEntry('LOCAL_EMULATORS_PUT_ENTITY');
  }
  if (labelLower === 'delete entity' || labelLower.startsWith('delete entity')) {
    return lookupGuideEntry('LOCAL_EMULATORS_DELETE_ENTITY');
  }
  if (isEmulatorContext && (labelLower === 'list documents' || labelLower.startsWith('list documents'))) {
    return lookupGuideEntry('LOCAL_EMULATORS_LIST_DOCUMENTS');
  }
  if (labelLower === 'upsert document' || labelLower.startsWith('upsert document')) {
    return lookupGuideEntry('LOCAL_EMULATORS_UPSERT_DOCUMENT');
  }
  if (isEmulatorContext && (labelLower === 'delete document' || labelLower.startsWith('delete document'))) {
    return lookupGuideEntry('LOCAL_EMULATORS_DELETE_DOCUMENT');
  }
  if (
    labelLower === 'bootstrap local instance' ||
    labelLower.startsWith('bootstrap local instance')
  ) {
    return lookupGuideEntry('LOCAL_EMULATORS_BOOTSTRAP_INSTANCE');
  }
  if (
    labelLower === 'execute local sql' ||
    (isEmulatorContext && labelLower === 'execute sql')
  ) {
    return lookupGuideEntry('LOCAL_EMULATORS_EXECUTE_SQL');
  }
  if (
    labelLower.includes('clone cloud schema to local emulator') ||
    (isEmulatorContext && labelLower.includes('clone cloud schema'))
  ) {
    return lookupGuideEntry('LOCAL_EMULATORS_CLONE_CLOUD_SCHEMA');
  }
  if (labelLower.includes('copy environment bundle')) {
    return lookupGuideEntry('LOCAL_EMULATORS_COPY_ENV_BUNDLE');
  }
  if (labelLower.includes('copy remediation command')) {
    return lookupGuideEntry('LOCAL_EMULATORS_COPY_REMEDIATION');
  }
  if (isEmulatorContext && (labelLower === 'refresh logs' || labelLower.startsWith('refresh logs'))) {
    return lookupGuideEntry('LOCAL_EMULATORS_REFRESH_LOGS');
  }
  if (labelLower.includes('emulator fleet & host readiness')) {
    return lookupGuideEntry('LOCAL_EMULATORS_TAB_FLEET_CONTROL');
  }
  if (labelLower.includes('interactive local rest')) {
    return lookupGuideEntry('LOCAL_EMULATORS_TAB_LIVE_WORKBENCH');
  }
  if (labelLower.includes('6-engine pipeline')) {
    return lookupGuideEntry('LOCAL_EMULATORS_TAB_PIPELINE_AND_CHAOS');
  }
  if (labelLower.includes('cloud-to-local') && labelLower.includes('twin sync')) {
    return lookupGuideEntry('LOCAL_EMULATORS_TAB_CLOUD_SCHEMA_SYNC');
  }
  if (labelLower.includes('_emulator_host exporter') || labelLower.includes('live process logs')) {
    return lookupGuideEntry('LOCAL_EMULATORS_TAB_ENV_AND_LOGS');
  }

  return null;
}

/**
 * Button-First Semantic Action & Context Composer.
 * Guarantees that EVERY button without an explicit `data-feature-id` receives a unique,
 * specific explanation derived from its own label, inner card description, row subject,
 * nearby CLI/API snippet, and action verb—NEVER a generic studio-wide boilerplate paragraph.
 */
function synthesizeRealUseCaseExplanation(buttonEl, cleanLabel, rawText, rawTitle, combined, isMutating, preExtractedCtx) {
  const domCtx = preExtractedCtx || extractButtonDomContext(buttonEl);
  const {
    headingText,
    codeSnippet,
    buttonPrimaryTitle,
    buttonInnerDescription,
    cardDescription,
    rowSubject,
  } = domCtx;

  const displayLabel =
    buttonPrimaryTitle && buttonPrimaryTitle.length >= 3 && buttonPrimaryTitle.length < cleanLabel.length
      ? buttonPrimaryTitle
      : cleanLabel;

  const fullContext = `${combined} ${headingText} ${codeSnippet} ${rowSubject}`.toLowerCase();
  const subjectSuffix = rowSubject && !displayLabel.toLowerCase().includes(rowSubject.toLowerCase().slice(0, 14))
    ? ` (${rowSubject.slice(0, 42)})`
    : '';
  const contextSubject =
    headingText && !displayLabel.toLowerCase().includes(headingText.toLowerCase().slice(0, 18))
      ? `${displayLabel}${subjectSuffix} — ${headingText}`
      : `${displayLabel}${subjectSuffix}`;
  const meaningfulTitle =
    rawTitle && rawTitle.length >= 12 && rawTitle.toLowerCase() !== displayLabel.toLowerCase()
      ? rawTitle
      : '';

  // 0. Check Specific Button Action First (Guarantees Concrete Action Buttons Have Tailored Docs!)
  const specificLaymanMatch = matchSpecificButtonInLaymanTerms(
    buttonEl,
    displayLabel,
    rawText,
    rawTitle,
    combined,
    headingText,
    codeSnippet,
    isMutating
  );
  if (specificLaymanMatch) {
    return specificLaymanMatch;
  }

  // 1. Live Probe / CLI Execution / Workbench Handoff Controls
  if (
    combined.includes('run live probe') ||
    combined.startsWith('probe:') ||
    combined.includes('probe live') ||
    combined.includes('execute live') ||
    combined.includes('run read-only probe')
  ) {
    const usesGcloud =
      fullContext.includes('gcloud') ||
      Boolean(codeSnippet && codeSnippet.startsWith('gcloud'));
    const targetCmd = codeSnippet || (meaningfulTitle.includes('gcloud') ? meaningfulTitle : displayLabel);
    return {
      badge: usesGcloud ? 'SAFE LIVE CHECK (GCLOUD)' : 'SAFE LIVE CHECK (DIRECT API)',
      title: contextSubject,
      whatItDoes:
        meaningfulTitle ||
        buttonInnerDescription ||
        `Runs a 100% safe, read-only check against your Google Cloud project for "${targetCmd}". Even if the command normally makes changes, this probe only checks syntax and lists your existing resources—it will never modify or break anything.`,
      enterpriseValue:
        cardDescription ||
        `Lets you verify what is currently running for "${displayLabel}" in your account and whether the command works before you ever use it in production.`,
      gcpApis: codeSnippet
        ? `${codeSnippet.slice(0, 95)} · Online Session OAuth Bridge`
        : usesGcloud
        ? 'Google Cloud SDK 592.0.0 (gcloud) · Safe Read-Only Mode'
        : 'Authenticated Google Cloud REST API (/api/project/{project}/gcloud-591/probe)',
      safetyMode: 'READ_ONLY',
    };
  }

  if (combined.includes('load in workbench') || combined.includes('stage in workbench')) {
    return {
      badge: 'OPEN IN COMMAND TESTER',
      title: contextSubject,
      whatItDoes:
        meaningfulTitle ||
        `Sends "${codeSnippet || displayLabel}" up into the interactive Command Workbench at the top of the page so you can tweak its options and test it safely.`,
      enterpriseValue:
        'Great when you want to customize a command, inspect its help manual, or see a clean table of results before running it for real.',
      gcpApis: codeSnippet || 'SDK 592.0.0 Interactive Probe & Dry-Run Workbench',
      safetyMode: 'READ_ONLY',
    };
  }

  if (combined.includes('validate syntax') || combined.includes('--help manpage') || combined.includes('--help')) {
    return {
      badge: 'OFFICIAL COMMAND MANUAL',
      title: contextSubject,
      whatItDoes:
        meaningfulTitle ||
        `Opens the official Google Cloud \`--help\` manual for "${codeSnippet || displayLabel}" so you can see every valid flag, option, and example.`,
      enterpriseValue:
        'Saves you from searching documentation websites or guessing whether a flag name is spelled right.',
      gcpApis: codeSnippet ? `${codeSnippet.slice(0, 85)} --help` : 'gcloud 592.0.0 Built-In Help Manual',
      safetyMode: 'READ_ONLY',
    };
  }

  if (combined.includes('live probe & anatomy')) {
    return {
      badge: 'EASY TABLE & COMMAND BREAKDOWN',
      title: 'View Results as an Easy Table + Step-by-Step Command Breakdown',
      whatItDoes:
        'Shows your live Google Cloud results in a clean, readable table and breaks the command down word-by-word so you can see what each flag does.',
      enterpriseValue:
        'Turns complicated terminal output into an easy-to-read visual summary.',
      gcpApis: 'CloudPulse Visual Command Explainer & Table View',
      safetyMode: 'READ_ONLY',
    };
  }

  if (combined.includes('raw json payload')) {
    return {
      badge: 'RAW TECHNICAL DATA (JSON)',
      title: 'View Raw JSON Data Returned by Google Cloud',
      whatItDoes:
        'Shows the exact, unedited JSON data that Google Cloud sent back—including response speed and status codes.',
      enterpriseValue:
        'Helpful when you are writing a script or automation and need to copy the exact field names returned by Google’s API.',
      gcpApis: 'gcloud --format=json · Google Cloud REST JSON Response',
      safetyMode: 'READ_ONLY',
    };
  }

  // 2. Studio GCP Advantage Bar Specific Interactive Controls
  if (combined.includes('prove path') || combined.includes('connectivity test')) {
    return {
      badge: 'INSTANT NETWORK PATH TESTER ($0.00)',
      title: contextSubject,
      whatItDoes:
        'Tests whether network traffic can successfully travel from Point A to Point B across your VPC networks, subnets, and firewall rules.',
      enterpriseValue:
        'Tells you in seconds which exact firewall rule or route is blocking a connection—and it is 100% free on Google Cloud (AWS charges $0.10 per test!).',
      gcpApis: 'POST https://networkmanagement.googleapis.com/v1/projects/{project}/locations/global/connectivityTests',
      safetyMode: 'READ_ONLY',
    };
  }

  if (combined.includes('add global subnet') || combined.includes('$0 peering')) {
    return {
      badge: 'ADD REGION TO GLOBAL NETWORK ($0 PEERING)',
      title: contextSubject,
      whatItDoes:
        'Adds a new regional slice (subnet)—like Europe or Asia—directly inside your existing Google Cloud network in one click.',
      enterpriseValue:
        'On Google Cloud, one VPC network spans the whole planet—so servers in different countries can talk privately without paying extra VPC peering fees.',
      gcpApis: 'POST https://compute.googleapis.com/compute/v1/projects/{project}/regions/{region}/subnetworks',
      safetyMode: 'LIVE_MUTATION',
    };
  }

  if (combined.includes('anycast ipv4') || combined.includes('global anycast')) {
    return {
      badge: 'ONE WORLDWIDE IP ADDRESS',
      title: contextSubject,
      whatItDoes:
        'Reserves a single global IP address that works across 180+ Google locations worldwide at the same time.',
      enterpriseValue:
        'Every visitor in the world is automatically routed to the closest Google entry point—making your website faster without complicated DNS setups.',
      gcpApis: 'POST https://compute.googleapis.com/compute/v1/projects/{project}/global/addresses',
      safetyMode: 'LIVE_MUTATION',
    };
  }

  // 3. Determine Specific GCP API & Domain Badge from Context (While Keeping Explanation 100% Button-Specific!)
  let domainBadge = isMutating ? 'LIVE GCP ACTION' : 'STUDIO CONTROL';
  let inferredApi = codeSnippet || (headingText ? `Google Cloud API · ${headingText.slice(0, 58)}` : 'Authenticated Google Cloud REST API');

  if (fullContext.includes('dataproc') || fullContext.includes('spark') || fullContext.includes('bigframes') || fullContext.includes('iceberg') || fullContext.includes('biglake')) {
    domainBadge = isMutating ? 'MANAGED SPARK & LAKEHOUSE ACTION' : 'SPARK & LAKEHOUSE WORKBENCH';
    inferredApi = codeSnippet || 'dataproc.googleapis.com/v1 · biglake.googleapis.com/v1 · bigquery.googleapis.com/v2';
  } else if (fullContext.includes('bigquery') || fullContext.includes('dataset') || fullContext.includes('slot') || fullContext.includes('partition')) {
    domainBadge = isMutating ? 'BIGQUERY SQL & STORAGE ACTION' : 'BIGQUERY ANALYTICS CONTROL';
    inferredApi = codeSnippet || 'bigquery.googleapis.com/bigquery/v2/projects/{project}/jobs & datasets';
  } else if (fullContext.includes('spanner') || fullContext.includes('truetime') || fullContext.includes('processing unit')) {
    domainBadge = isMutating ? 'CLOUD SPANNER MUTATION' : 'CLOUD SPANNER INSPECTOR';
    inferredApi = codeSnippet || 'spanner.googleapis.com/v1/projects/{project}/instances & databases';
  } else if (fullContext.includes('cloud sql') || fullContext.includes('alloydb') || fullContext.includes('pgvector') || fullContext.includes('postgres')) {
    domainBadge = isMutating ? 'ALLOYDB & CLOUD SQL ACTION' : 'RELATIONAL & VECTOR DB CONTROL';
    inferredApi = codeSnippet || 'sqladmin.googleapis.com/v1 · alloydb.googleapis.com/v1';
  } else if (fullContext.includes('gke') || fullContext.includes('kubernetes') || fullContext.includes('kubectl') || fullContext.includes('autopilot')) {
    domainBadge = isMutating ? 'GKE CLUSTER OPERATION' : 'KUBERNETES FLEET CONTROL';
    inferredApi = codeSnippet || 'container.googleapis.com/v1/projects/{project}/locations/{loc}/clusters';
  } else if (fullContext.includes('cloud run') || fullContext.includes('revision') || fullContext.includes('worker-pool') || fullContext.includes('mininstances')) {
    domainBadge = isMutating ? 'CLOUD RUN REVISION ACTION' : 'CLOUD RUN SERVERLESS CONTROL';
    inferredApi = codeSnippet || 'run.googleapis.com/v2/projects/{project}/locations/{region}/services';
  } else if (fullContext.includes('bucket') || fullContext.includes('cloud storage') || fullContext.includes('gs://') || fullContext.includes('object')) {
    domainBadge = isMutating ? 'CLOUD STORAGE BUCKET ACTION' : 'CLOUD STORAGE OBJECT CONTROL';
    inferredApi = codeSnippet || 'storage.googleapis.com/storage/v1/b/{bucket}/o';
  } else if (fullContext.includes('vpc') || fullContext.includes('subnet') || fullContext.includes('firewall') || fullContext.includes('load balanc')) {
    domainBadge = isMutating ? 'VPC & FIREWALL OPERATION' : 'NETWORK TOPOLOGY CONTROL';
    inferredApi = codeSnippet || 'compute.googleapis.com/compute/v1/projects/{project}/global/networks & firewalls';
  } else if (fullContext.includes('vm ') || fullContext.includes('compute engine') || fullContext.includes('ssh') || fullContext.includes('sftp')) {
    domainBadge = isMutating ? 'COMPUTE ENGINE VM ACTION' : 'VM FLEET & SSH CONTROL';
    inferredApi = codeSnippet || 'compute.googleapis.com/compute/v1/projects/{project}/zones/{zone}/instances';
  } else if (fullContext.includes('iam') || fullContext.includes('service account') || fullContext.includes('secret') || fullContext.includes('kms') || fullContext.includes('pam')) {
    domainBadge = isMutating ? 'IAM & SECRET SECURITY ACTION' : 'ZERO-TRUST ACCESS CONTROL';
    inferredApi = codeSnippet || 'iam.googleapis.com/v1 · secretmanager.googleapis.com/v1 · cloudkms.googleapis.com/v1';
  } else if (fullContext.includes('log') || fullContext.includes('lql') || fullContext.includes('trace') || fullContext.includes('journalctl')) {
    domainBadge = isMutating ? 'CLOUD LOGGING & SINK ACTION' : 'CHRONO-LOG TRIAGE CONTROL';
    inferredApi = codeSnippet || 'logging.googleapis.com/v2/entries:list · monitoring.googleapis.com/v3';
  } else if (fullContext.includes('budget') || fullContext.includes('finops') || fullContext.includes('billing') || fullContext.includes('cud') || fullContext.includes('spend')) {
    domainBadge = isMutating ? 'FINOPS & BUDGET ENFORCEMENT' : 'CLOUD BILLING & FINOPS CONTROL';
    inferredApi = codeSnippet || 'billingbudgets.googleapis.com/v1 · cloudbilling.googleapis.com/v1';
  } else if (fullContext.includes('mcp') || fullContext.includes('json-rpc') || fullContext.includes('agent-registry') || fullContext.includes('tools/call') || fullContext.includes('tools/list')) {
    domainBadge = isMutating ? 'REMOTE MCP GOVERNANCE ACTION' : 'OFFICIAL GOOGLE CLOUD REMOTE MCP';
    inferredApi = codeSnippet || 'https://*.googleapis.com/mcp (JSON-RPC 2.0) · agentregistry.googleapis.com/v1';
  } else if (fullContext.includes('terraform') || fullContext.includes('blast radius') || fullContext.includes('flight recorder') || fullContext.includes('vertex arena')) {
    domainBadge = isMutating ? 'CLOUD FLIGHT-DECK ACTION' : 'CLOUD FLIGHT-DECK NEXUS';
    inferredApi = codeSnippet || 'compute.googleapis.com · run.googleapis.com · aiplatform.googleapis.com · logging.googleapis.com';
  } else if (fullContext.includes('emulator') || fullContext.includes('127.0.0.1') || fullContext.includes('_emulator_host')) {
    domainBadge = isMutating ? 'LOCAL 127.0.0.1 EMULATOR ACTION' : 'LOCAL CLOUD EMULATOR ($0.00/HR)';
    inferredApi = codeSnippet || 'gcloud beta emulators · http://127.0.0.1:<port>/v1/...';
  }

  // 4. Compose a Domain- & Action-Specific `whatItDoes` and `enterpriseValue` Using the Button's Own Content & Domain
  let domainWhatItDoes = '';
  let domainEnterpriseValue = '';
  const targetPhrase = rowSubject ? ` for "${rowSubject.slice(0, 48)}"` : '';
  const studioPhrase = headingText ? ` in ${headingText}` : '';

  if (fullContext.includes('dataproc') || fullContext.includes('spark') || fullContext.includes('bigframes') || fullContext.includes('iceberg') || fullContext.includes('biglake')) {
    domainWhatItDoes = isMutating
      ? `Configures or submits Serverless Spark 3.5 / BigLake Iceberg operation "${displayLabel}"${targetPhrase} via Dataproc Serverless Runtime 2.2 with Adaptive Query Execution.`
      : `Switches or inspects "${displayLabel}"${targetPhrase} inside the Managed Spark 3.5 & BigLake Lakehouse workbench.`;
    domainEnterpriseValue =
      'Eliminates 24/7 idle Hadoop/Spark cluster burn ($0.00/hr when idle) and keeps Parquet/Iceberg scans in the same region ($0.00/GB transfer).';
  } else if (fullContext.includes('bigquery') || fullContext.includes('dataset') || fullContext.includes('slot') || fullContext.includes('partition')) {
    domainWhatItDoes = isMutating
      ? `Applies BigQuery warehouse operation "${displayLabel}"${targetPhrase}${studioPhrase} via bigquery.googleapis.com/bigquery/v2.`
      : `Focuses the BigQuery SQL & Storage inspector on "${displayLabel}"${targetPhrase} to analyze slot utilization, partition pruning, or table schemas.`;
    domainEnterpriseValue =
      'Protects your 1 TiB/month free query allowance and 10 GiB/month free storage tier while preventing unpartitioned full-table scans.';
  } else if (fullContext.includes('spanner') || fullContext.includes('truetime') || fullContext.includes('processing unit')) {
    domainWhatItDoes = isMutating
      ? `Applies Cloud Spanner configuration or DDL/GQL operation "${displayLabel}"${targetPhrase} across TrueTime-synchronized nodes.`
      : `Inspects Cloud Spanner instance topology, GQL property graphs, or Processing Unit sizing for "${displayLabel}"${targetPhrase}.`;
    domainEnterpriseValue =
      'Delivers 99.999% external-consistency relational + graph semantics with granular 100-PU FinOps right-sizing.';
  } else if (fullContext.includes('cloud sql') || fullContext.includes('alloydb') || fullContext.includes('pgvector') || fullContext.includes('postgres')) {
    domainWhatItDoes = isMutating
      ? `Applies relational database operation "${displayLabel}"${targetPhrase} on Cloud SQL / AlloyDB via sqladmin.googleapis.com.`
      : `Loads "${displayLabel}"${targetPhrase} in the Cloud SQL & AlloyDB studio to inspect connection pools, pgvector indexes, or HA standby health.`;
    domainEnterpriseValue =
      'Prevents connection exhaustion, optimizes pgvector HNSW recall, and guards against unutilized 24/7 database instance spend.';
  } else if (fullContext.includes('gke') || fullContext.includes('kubernetes') || fullContext.includes('kubectl') || fullContext.includes('autopilot')) {
    domainWhatItDoes = isMutating
      ? `Reconciles Kubernetes cluster or workload spec "${displayLabel}"${targetPhrase} via container.googleapis.com/v1.`
      : `Inspects GKE Autopilot/Standard node pools, ComputeClasses, or pod health for "${displayLabel}"${targetPhrase}.`;
    domainEnterpriseValue =
      'Right-sizes Pod CPU/Memory requests and Spot VM fallback classes so you never overpay for unallocated Kubernetes node capacity.';
  } else if (fullContext.includes('cloud run') || fullContext.includes('revision') || fullContext.includes('worker-pool') || fullContext.includes('mininstances')) {
    domainWhatItDoes = isMutating
      ? `Updates serverless Cloud Run v2 service or revision traffic for "${displayLabel}"${targetPhrase} with zero-downtime HTTPS rollout.`
      : `Focuses the Cloud Run v2 studio on "${displayLabel}"${targetPhrase} to inspect revision traffic splits, cold-start latency, or secret mounts.`;
    domainEnterpriseValue =
      'Preserves scale-to-zero (`minInstanceCount=0`, `$0.00/hr` idle) and 2M free monthly invocations while keeping rollbacks 1 click away.';
  } else if (fullContext.includes('bucket') || fullContext.includes('cloud storage') || fullContext.includes('gs://') || fullContext.includes('object')) {
    domainWhatItDoes = isMutating
      ? `Applies Cloud Storage bucket or object operation "${displayLabel}"${targetPhrase} via storage.googleapis.com/storage/v1.`
      : `Opens or filters Cloud Storage bucket/object telemetry for "${displayLabel}"${targetPhrase} (storage class, Public Access Prevention, or object prefix).`;
    domainEnterpriseValue =
      'Keeps transfers inside the same region ($0.00/GB egress) and enforces Uniform Bucket-Level Access and Autoclass lifecycle savings.';
  } else if (fullContext.includes('vpc') || fullContext.includes('subnet') || fullContext.includes('firewall') || fullContext.includes('load balanc')) {
    domainWhatItDoes = isMutating
      ? `Updates global VPC network routing, firewall rules, or Cloud Armor perimeter policy for "${displayLabel}"${targetPhrase}.`
      : `Switches the VPC Network & Firewall topology view to "${displayLabel}"${targetPhrase} to audit ingress ports, IAP tunnels, or packet paths.`;
    domainEnterpriseValue =
      'Leverages Google Cloud’s single global VPC ($0.00 cross-region VPC peering) while locking down open 0.0.0.0/0 ports.';
  } else if (fullContext.includes('vm ') || fullContext.includes('compute engine') || fullContext.includes('ssh') || fullContext.includes('sftp')) {
    domainWhatItDoes = isMutating
      ? `Runs Compute Engine VM lifecycle or SSH/SFTP operation "${displayLabel}"${targetPhrase} via compute.googleapis.com/v1.`
      : `Selects or inspects VM fleet, Web-SSH terminal, or SFTP file browser view for "${displayLabel}"${targetPhrase}.`;
    domainEnterpriseValue =
      'Provides direct browser-to-VM SSH/SFTP and real-time CPU/RAM/disk diagnostics while protecting `e2-micro` Always-Free eligibility.';
  } else if (fullContext.includes('iam') || fullContext.includes('service account') || fullContext.includes('secret') || fullContext.includes('kms') || fullContext.includes('pam')) {
    domainWhatItDoes = isMutating
      ? `Applies zero-trust IAM, Secret Manager, or Cloud KMS security control "${displayLabel}"${targetPhrase} in your active project.`
      : `Focuses the Sovereign IAM, Secret Manager & KMS workbench on "${displayLabel}"${targetPhrase} to audit principals, key versions, or blast radius.`;
    domainEnterpriseValue =
      'Enforces least-privilege access ($0.00 IAM policy bindings) and hardware-encrypted AES-256 secret hygiene (6 free versions/month).';
  } else if (fullContext.includes('log') || fullContext.includes('lql') || fullContext.includes('trace') || fullContext.includes('journalctl')) {
    domainWhatItDoes = isMutating
      ? `Applies Cloud Logging sink, retention, or log-based alert rule "${displayLabel}"${targetPhrase} via logging.googleapis.com/v2.`
      : `Loads Cloud Logging LQL filter or SRE triage view "${displayLabel}"${targetPhrase} to pinpoint errors, latency spikes, or noisy log streams.`;
    domainEnterpriseValue =
      'Accelerates incident root-cause triage while keeping log ingestion inside the 50 GiB/month Always-Free Cloud Logging tier.';
  } else if (fullContext.includes('budget') || fullContext.includes('finops') || fullContext.includes('billing') || fullContext.includes('cud') || fullContext.includes('spend')) {
    domainWhatItDoes = isMutating
      ? `Applies FinOps cost guardrail or waste-reduction action "${displayLabel}"${targetPhrase} across your project.`
      : `Switches the FinOps & Billing telemetry view to "${displayLabel}"${targetPhrase} to inspect hourly burn, promotional credits, or idle resources.`;
    domainEnterpriseValue =
      'Prevents surprise billing spikes by surfacing unattached static IPs ($7.30/mo), warm idle containers, and Always-Free tier limits.';
  } else if (fullContext.includes('mcp') || fullContext.includes('json-rpc') || fullContext.includes('agent-registry') || fullContext.includes('tools/call') || fullContext.includes('tools/list')) {
    domainWhatItDoes = isMutating
      ? `Executes Remote MCP governance or Agent Registry action "${displayLabel}"${targetPhrase} against official https://*.googleapis.com/mcp and Service Usage / IAM APIs.`
      : `Inspects or configures Remote MCP JSON-RPC 2.0 control "${displayLabel}"${targetPhrase} inside the Google-Managed Remote MCP Hub.`;
    domainEnterpriseValue =
      'Enforces readOnlyHint=true zero-mutation guardrails, least-privilege mcp-agent-readonly Service Account isolation, and direct HTTPS JSON-RPC 2.0 connectivity.';
  } else if (fullContext.includes('terraform') || fullContext.includes('blast radius') || fullContext.includes('flight recorder') || fullContext.includes('vertex arena')) {
    domainWhatItDoes = isMutating
      ? `Executes Cloud Flight-Deck action "${displayLabel}"${targetPhrase} against live Google Cloud APIs after gatekeeper confirmation.`
      : `Runs read-only Cloud Flight-Deck analysis "${displayLabel}"${targetPhrase} against live Google Cloud telemetry.`;
    domainEnterpriseValue =
      'Unifies drift detection, blast-radius analysis, model benchmarking and incident replay in one cockpit.';
  } else if (fullContext.includes('emulator') || fullContext.includes('127.0.0.1') || fullContext.includes('_emulator_host')) {
    domainWhatItDoes = isMutating
      ? `Executes local 127.0.0.1 emulator action "${displayLabel}"${targetPhrase} without mutating live Google Cloud production resources.`
      : `Switches or inspects "${displayLabel}"${targetPhrase} inside the Local Cloud Emulators Studio on 127.0.0.1.`;
    domainEnterpriseValue =
      'Runs official Google Cloud wire-compatible emulators locally at $0.00/hr compute cost with zero risk to live cloud environments.';
  } else {
    domainWhatItDoes = isMutating
      ? `Executes "${displayLabel}"${targetPhrase}${studioPhrase}${codeSnippet ? ` (\`${codeSnippet.slice(0, 68)}\`)` : ''} against live Google Cloud REST APIs with pre-execution gatekeeper verification.`
      : `Loads "${displayLabel}"${targetPhrase}${studioPhrase}${codeSnippet ? ` (\`${codeSnippet.slice(0, 68)}\`)` : ''} and refreshes the live Google Cloud telemetry view in real time.`;
    domainEnterpriseValue = isMutating
      ? `Applies the live infrastructure change directly via Google Cloud REST APIs and records a verifiable receipt in the Flight Recorder.`
      : `Provides instant, read-only visibility into your live Google Cloud resources at $0.00 cost and zero mutation risk.`;
  }

  const primaryExplanation =
    meaningfulTitle ||
    buttonInnerDescription ||
    domainWhatItDoes;

  const secondaryValue =
    (buttonInnerDescription && meaningfulTitle && buttonInnerDescription !== meaningfulTitle
      ? buttonInnerDescription
      : cardDescription && cardDescription !== primaryExplanation
      ? cardDescription
      : null) || domainEnterpriseValue;

  return {
    badge: domainBadge,
    title: contextSubject,
    whatItDoes: primaryExplanation,
    enterpriseValue: secondaryValue,
    gcpApis: inferredApi,
    safetyMode: isMutating ? 'LIVE_MUTATION' : 'READ_ONLY',
  };
}

/**
 * Pattern-based and DOM-context lookup for buttons with or without an explicit `data-feature-id`.
 * Matches explicit feature IDs first, then top-level studio launchers, then synthesizes
 * context-aware real engineering use cases for EVERY `<button>` in the platform (0 nulls!).
 */
function resolveEmulatorScopedHover(explicitId, buttonEl) {
  const ctxEl = buttonEl.closest?.('[data-emulator-type]');
  const emuType = ctxEl?.getAttribute('data-emulator-type');
  if (!emuType) return null;

  const port = ctxEl?.getAttribute('data-emulator-port') || '';
  const mode = ctxEl?.getAttribute('data-emulator-mode') || '';

  const ENGINE_SPECS = {
    PUBSUB: {
      name: 'Cloud Pub/Sub Emulator',
      portLabel: `127.0.0.1:${port || '8085'}`,
      env: `PUBSUB_EMULATOR_HOST=127.0.0.1:${port || '8085'}`,
      dockerImg: 'gcr.io/google.com/cloudsdktool/google-cloud-cli:emulators',
      dockerTrack: 'Shared 4-in-1 Cloud SDK Emulators Container (powers Pub/Sub, Firestore, Datastore & Bigtable)',
      startHow:
        mode === 'DOCKER'
          ? `Runs docker run -p 127.0.0.1:${port || '8085'}:${port || '8085'} -v .../pubsub:/emulator-data gcr.io/google.com/cloudsdktool/google-cloud-cli:emulators gcloud beta emulators pubsub start --host-port=0.0.0.0:${port || '8085'}.`
          : `Spawns native gcloud beta emulators pubsub start on 127.0.0.1:${port || '8085'} (<1s startup) for local topic creation, JSON/Base64 publishing, pull subscriptions, and ack testing.`,
      probeHow: `Opens a live TCP & HTTP v1 probe to 127.0.0.1:${port || '8085'} to measure Pub/Sub loopback RTT and verify the topic/subscription REST listener.`,
      cloneHow: `Reads live Pub/Sub topics and pull subscriptions from pubsub.googleapis.com/v1 in read-only mode and mirrors them into 127.0.0.1:${port || '8085'}.`,
      wbHow: 'Opens the Pub/Sub Workbench to create topics/subscriptions, publish JSON events with attributes, and pull/acknowledge messages.',
      persistHow: 'Binds --data-dir (mounted to /emulator-data in DOCKER mode) so local Pub/Sub configuration persists on disk until you click Reset Emulator State.',
      runtimeHow: 'GCLOUD_CLI runs natively on your host Java 25+ JRE in <1s; DOCKER runs Google’s official shared gcr.io/google.com/cloudsdktool/google-cloud-cli:emulators container (zero host Java or .deb packages needed—pulling once powers Pub/Sub, Firestore, Datastore & Bigtable).',
      cloudBurn: '$0.05/hr throughput & dev topic noise -> $0.00/hr',
    },
    FIRESTORE: {
      name: 'Cloud Firestore Emulator (Standard / Enterprise)',
      portLabel: `127.0.0.1:${port || '8086'}`,
      env: `FIRESTORE_EMULATOR_HOST=127.0.0.1:${port || '8086'}`,
      dockerImg: 'gcr.io/google.com/cloudsdktool/google-cloud-cli:emulators',
      dockerTrack: 'Shared 4-in-1 Cloud SDK Emulators Container (with /emulator-data & firestore.rules bind-mounted)',
      startHow:
        mode === 'DOCKER'
          ? `Runs gcr.io/google.com/cloudsdktool/google-cloud-cli:emulators on 127.0.0.1:${port || '8086'} with /emulator-data bind-mounted for firestore.rules enforcement, Enterprise edition, and REST :export snapshots.`
          : `Spawns native gcloud beta emulators firestore start on 127.0.0.1:${port || '8086'} (<1s startup) with optional SDK 595 Enterprise edition, --rules=firestore.rules enforcement, and REST :export/--import-data disk persistence.`,
      probeHow: `Probes 127.0.0.1:${port || '8086'} over TCP & HTTP to verify the local Firestore v1 REST & Rules listener and measure sub-millisecond loopback RTT.`,
      cloneHow: `Inspects live Cloud Firestore databases and root collection IDs via firestore.googleapis.com/v1 and seeds matching collection anchors into 127.0.0.1:${port || '8086'}.`,
      wbHow: 'Opens the Firestore Workbench to upsert/query JSON documents, hot-reload firestore.rules, and run the 4-Actor Zero-Trust JWT Attacker Matrix.',
      persistHow: 'Flushes a synchronous REST Admin :export snapshot to disk (via /emulator-data in DOCKER mode) on stop and reloads it via --import-data=<*.overall_export_metadata> on next start.',
      runtimeHow: 'GCLOUD_CLI runs natively on host Java 25+ JRE in <1s; DOCKER runs Google’s shared google-cloud-cli:emulators container with host bind-mounts for firestore.rules and disk snapshots (1 pull powers Pub/Sub, Firestore, Datastore & Bigtable).',
      cloudBurn: '$0.18/hr read/write document ops -> $0.00/hr',
    },
    DATASTORE: {
      name: 'Cloud Datastore Emulator (Strong Consistency 1.0)',
      portLabel: `127.0.0.1:${port || '8081'}`,
      env: `DATASTORE_EMULATOR_HOST=127.0.0.1:${port || '8081'}`,
      dockerImg: 'gcr.io/google.com/cloudsdktool/google-cloud-cli:emulators',
      dockerTrack: 'Shared 4-in-1 Cloud SDK Emulators Container (with /emulator-data volume mount)',
      startHow:
        mode === 'DOCKER'
          ? `Runs gcr.io/google.com/cloudsdktool/google-cloud-cli:emulators on 127.0.0.1:${port || '8081'} with --consistency=1.0 and /emulator-data volume persistence.`
          : `Spawns native gcloud beta emulators datastore start --consistency=1.0 on 127.0.0.1:${port || '8081'} (<1s startup) with optional on-disk entity persistence.`,
      probeHow: `Probes 127.0.0.1:${port || '8081'} to confirm the local Datastore v1 commit/runQuery HTTP endpoint is accepting connections.`,
      cloneHow: `Queries live __kind__ metadata from datastore.googleapis.com/v1 in read-only mode and seeds a Cloud-Parity manifest into 127.0.0.1:${port || '8081'}.`,
      wbHow: 'Opens the Datastore Workbench to commit typed entities by Kind/Key, inspect properties, and run local Kind queries.',
      persistHow: 'Toggles --store-on-disk vs --no-store-on-disk (bind-mounted to /emulator-data in DOCKER mode) so committed Datastore entities persist across restarts.',
      runtimeHow: 'GCLOUD_CLI runs natively on host Java 25+ JRE in <1s; DOCKER runs Google’s official shared google-cloud-cli:emulators container (1 pull powers Pub/Sub, Firestore, Datastore & Bigtable).',
      cloudBurn: '$0.12/hr entity operations -> $0.00/hr',
    },
    SPANNER: {
      name: 'Cloud Spanner Emulator (GoogleSQL, PG & Graph)',
      portLabel: `127.0.0.1:${port || '9010'} (gRPC) + :9020 (REST)`,
      env: `SPANNER_EMULATOR_HOST=127.0.0.1:${port || '9010'}`,
      dockerImg: 'gcr.io/cloud-spanner-emulator/emulator:latest',
      dockerTrack: 'Dedicated Standalone Google Spanner Container (~175 MB · gRPC :9010 + REST :9020 + Chaos Faults)',
      startHow:
        mode === 'DOCKER'
          ? `Runs Google’s standalone gcr.io/cloud-spanner-emulator/emulator:latest container mapping 127.0.0.1:${port || '9010'}->9010 (gRPC) and :9020->9020 (REST), passing ./gateway_main --hostname 0.0.0.0 --enable_fault_injection when Chaos Faults is enabled.`
          : `Spawns native gcloud beta emulators spanner start exposing gRPC on 127.0.0.1:${port || '9010'} and REST v1 on :9020 (with optional --enable-fault-injection transaction chaos testing).`,
      probeHow: `Probes both Spanner gRPC (:${port || '9010'}) and REST (:9020) sockets to confirm HTTP 200 readiness on /v1/projects/{project}/instances.`,
      cloneHow: `Reads live Spanner instances, databases, and full CREATE TABLE / INDEX / PROPERTY GRAPH DDL from spanner.googleapis.com/v1 and recreates them locally on :9020.`,
      wbHow: 'Opens the Spanner Workbench to bootstrap GoogleSQL or PostgreSQL-dialect databases, create Property Graphs, and execute DML/SQL.',
      runtimeHow: 'GCLOUD_CLI uses the native Linux cloud-spanner-emulator binary; DOCKER runs Google’s lightweight standalone gcr.io/cloud-spanner-emulator/emulator:latest image (~175 MB, official cross-platform Linux/macOS/ARM container) with full gRPC + REST + Chaos Fault Injection parity.',
      cloudBurn: '$0.90/hr Cloud Spanner node burn -> $0.00/hr',
    },
    BIGTABLE: {
      name: 'Cloud Bigtable Emulator (gRPC + cbt CLI)',
      portLabel: `127.0.0.1:${port || '8089'}`,
      env: `BIGTABLE_EMULATOR_HOST=127.0.0.1:${port || '8089'}`,
      dockerImg: 'gcr.io/google.com/cloudsdktool/google-cloud-cli:emulators',
      dockerTrack: 'Shared 4-in-1 Cloud SDK Emulators Container (in-memory Go gRPC cbtemulator)',
      startHow:
        mode === 'DOCKER'
          ? `Runs gcr.io/google.com/cloudsdktool/google-cloud-cli:emulators on 127.0.0.1:${port || '8089'} exposing the Go gRPC Bigtable listener to host cbt and client SDKs.`
          : `Spawns the official native Go gRPC Cloud Bigtable emulator on 127.0.0.1:${port || '8089'} (<0.5s startup) for wide-column cbt and client SDK testing.`,
      probeHow: `Verifies instant gRPC HTTP/2 binary socket reachability and sub-millisecond loopback RTT on 127.0.0.1:${port || '8089'} without HTTP/1.1 timeout lag.`,
      cloneHow: `Reads live Bigtable table & column-family schemas from bigtableadmin.googleapis.com/v2 and mirrors them into 127.0.0.1:${port || '8089'} via cbt.`,
      wbHow: 'Opens the Bigtable Workbench to create wide-column tables & column families, write cells, and run row-prefix scans via cbt.',
      runtimeHow: 'GCLOUD_CLI runs the native Go cbtemulator binary directly in <0.5s; DOCKER runs inside Google’s shared google-cloud-cli:emulators container while host cbt and SDKs connect to the exact same 127.0.0.1:8089 gRPC port.',
      cloudBurn: '$0.65/hr Bigtable dev node burn -> $0.00/hr',
    },
    ALLOYDB_OMNI: {
      name:
        mode === 'DOCKER'
          ? 'AlloyDB Omni Official Container (google/alloydbomni)'
          : 'Zero-Daemon Native PostgreSQL 18 (AlloyDB Express Twin)',
      portLabel: `127.0.0.1:${port || '5433'}`,
      env: `ALLOYDB_OMNI_DATABASE_URL=postgresql://postgres:***@127.0.0.1:${port || '5433'}/postgres`,
      dockerImg: 'google/alloydbomni:<selected-tag>',
      dockerTrack: 'Dedicated Google AlloyDB Omni Container (PostgreSQL + alloydb_scann + vector + google_columnar_engine)',
      startHow:
        mode === 'DOCKER'
          ? `Launches google/alloydbomni on 127.0.0.1:${port || '5433'} with real alloydb_scann, vector, google_columnar_engine, and google_ml_integration extensions and verifies SELECT 1 via /usr/bin/psql.`
          : `Initializes an isolated unprivileged PostgreSQL 18 PGDATA cluster (with pg_stat_statements preloaded) and starts postmaster on 127.0.0.1:${port || '5433'} with zero Docker daemon required.`,
      probeHow: `Executes pg_isready -h 127.0.0.1 -p ${port || '5433'} to verify PostgreSQL wire-protocol readiness in <5 ms with zero protocol log noise.`,
      cloneHow: `Reads live Cloud AlloyDB clusters from alloydb.googleapis.com/v1beta in read-only mode and syncs cluster parity metadata into _cloudpulse_alloydb_parity on 127.0.0.1:${port || '5433'}.`,
      wbHow: 'Opens the AlloyDB Omni / PG Workbench to run /usr/bin/psql queries, alloydb_scann + pgvector similarity, pg_stat_statements hot queries, 43k+ TPS pgbench tests, and pg_dump exports.',
      persistHow: 'Preserves the PGDATA directory (/tmp/cloudpulse-emulators/alloydb_omni-{project}/pgdata, bind-mounted in DOCKER mode) across stops and restarts.',
      runtimeHow: 'DOCKER runs Google’s official google/alloydbomni container (the only way to get real Google alloydb_scann & google_columnar_engine locally); NATIVE_PG18 runs an unprivileged host PostgreSQL 18 cluster in <1s without Docker.',
      cloudBurn: '$0.38/hr Cloud AlloyDB Express burn -> $0.00/hr',
    },
  };

  const s = ENGINE_SPECS[emuType];
  if (!s) return null;

  if (explicitId === 'EMU_BTN_START_EMULATOR' || explicitId === 'EMU_BTN_START_SELECTED') {
    return {
      badge: `START ${emuType.replace('_', ' ')} · $0.00/HR`,
      title: `Start Local ${s.name} on ${s.portLabel}`,
      whatItDoes: s.startHow,
      enterpriseValue: `Eliminates ${s.cloudBurn} while keeping 100% wire-protocol parity via ${s.env}.`,
      gcpApis: `POST /api/project/{project}/emulators/start (${emuType} -> ${s.portLabel})`,
      safetyMode: 'READ_ONLY',
    };
  }
  if (explicitId === 'EMU_BTN_STOP_EMULATOR') {
    return {
      badge: `STOP ${emuType.replace('_', ' ')}`,
      title: `Stop Local ${s.name} (${s.portLabel})`,
      whatItDoes: `Cleanly stops the local ${s.name} process on ${s.portLabel} (flushing disk snapshots if enabled) and releases the localhost TCP port after Gatekeeper confirmation.`,
      enterpriseValue: 'Frees workstation RAM and ports cleanly while leaving live Google Cloud resources 100% untouched.',
      gcpApis: `POST /api/project/{project}/emulators/stop ({ emulatorType: "${emuType}" })`,
      safetyMode: 'LIVE_MUTATION',
    };
  }
  if (explicitId === 'EMU_BTN_RESET_EMULATOR') {
    return {
      badge: `WIPE LOCAL ${emuType.replace('_', ' ')} DATA`,
      title: `Purge Local State & Reset ${s.name}`,
      whatItDoes: `Stops ${s.name} if running, wipes its isolated /tmp/cloudpulse-emulators/${emuType.toLowerCase()}-{project} directory, and restarts cleanly from an empty baseline.`,
      enterpriseValue: 'Guarantees repeatable zero-state integration test runs without touching any cloud data.',
      gcpApis: `POST /api/project/{project}/emulators/reset-data ({ emulatorType: "${emuType}" })`,
      safetyMode: 'LIVE_MUTATION',
    };
  }
  if (explicitId === 'EMU_BTN_OPEN_WORKBENCH') {
    return {
      badge: `OPEN ${emuType.replace('_', ' ')} WORKBENCH`,
      title: `Open ${s.name} in Interactive Workbench (${s.portLabel})`,
      whatItDoes: s.wbHow,
      enterpriseValue: `Test live ${emuType} payloads and schemas directly against ${s.portLabel} at $0.00 API cost.`,
      gcpApis: `${s.env}`,
      safetyMode: 'READ_ONLY',
    };
  }
  if (explicitId === 'EMU_BTN_PROBE_PORT') {
    return {
      badge: `WIRE PROBE · ${s.portLabel}`,
      title: `Probe ${s.name} Listener (${s.portLabel})`,
      whatItDoes: s.probeHow,
      enterpriseValue: 'Confirms instant local port health, protocol banner, and sub-millisecond loopback RTT.',
      gcpApis: `POST /api/project/{project}/emulators/workbench (${emuType} · PROBE_PORT)`,
      safetyMode: 'READ_ONLY',
    };
  }
  if (explicitId === 'EMU_BTN_CLONE_SCHEMA') {
    return {
      badge: `CLOUD -> LOCAL SYNC · ${emuType.replace('_', ' ')}`,
      title: `Mirror Live Cloud Schema into Local ${s.name}`,
      whatItDoes: s.cloneHow,
      enterpriseValue: `Replicates real project schema topology onto ${s.portLabel} in 100% read-only cloud mode (${s.cloudBurn}).`,
      gcpApis: `POST /api/project/{project}/emulators/clone-cloud-schema (${emuType})`,
      safetyMode: 'READ_ONLY',
    };
  }
  if (explicitId === 'EMU_BTN_REFRESH_LOGS') {
    return {
      badge: `REFRESH LOGS · ${emuType.replace('_', ' ')}`,
      title: `Fetch Latest Stdout/Stderr Log Buffer for ${s.name}`,
      whatItDoes: `Pulls the latest process stdout/stderr lines, live PID, RSS memory (MB), and socket RTT for ${s.name} on ${s.portLabel}.`,
      enterpriseValue: 'Surfaces startup flags, port bindings, and protocol diagnostics in real time.',
      gcpApis: `GET /api/project/{project}/emulators/${emuType}/logs`,
      safetyMode: 'READ_ONLY',
    };
  }
  if (explicitId === 'EMU_OPT_PERSIST_DISK' && s.persistHow) {
    return {
      badge: `DISK PERSISTENCE · ${emuType.replace('_', ' ')}`,
      title:
        emuType === 'ALLOYDB_OMNI'
          ? `Persist PostgreSQL 18 PGDATA Volume Across Restarts (${s.portLabel})`
          : `Persist Local ${s.name} State on Disk`,
      whatItDoes: s.persistHow,
      enterpriseValue:
        'Keeps your local tables, documents, entities, or topics intact across stops and restarts until you explicitly click Reset Emulator State.',
      gcpApis: `/tmp/cloudpulse-emulators/${emuType.toLowerCase()}-{project}`,
      safetyMode: 'READ_ONLY',
    };
  }
  if (explicitId === 'EMU_OPT_RUNTIME_MODE' && s.runtimeHow) {
    return {
      badge: `DUAL RUNTIME · ${emuType.replace('_', ' ')}`,
      title: `Native Process vs Official Container (${s.name})`,
      whatItDoes: s.runtimeHow,
      enterpriseValue: `Container track: ${s.dockerTrack}. Both runtimes bind the exact same ${s.portLabel} socket and ${s.env.split('=')[0]}.`,
      gcpApis: `${s.dockerImg} · ${s.env}`,
      safetyMode: 'READ_ONLY',
    };
  }
  if (explicitId === 'EMU_OPT_DOCKER_CACHE_BADGE') {
    return {
      badge: `DOCKER CACHE · ${emuType.replace('_', ' ')}`,
      title: `Local Container Cache Status for ${s.name}`,
      whatItDoes: `Checks local docker/podman images for ${s.dockerImg} (${s.dockerTrack}). Cached images launch in ~1–3 seconds with zero network download.`,
      enterpriseValue:
        s.dockerImg === 'gcr.io/google.com/cloudsdktool/google-cloud-cli:emulators'
          ? 'Pulling google-cloud-cli:emulators once unlocks containerized DOCKER mode for Pub/Sub, Firestore, Datastore, and Bigtable simultaneously.'
          : `Ensures instant, deterministic container startup on ${s.portLabel}.`,
      gcpApis: `docker images ${s.dockerImg}`,
      safetyMode: 'READ_ONLY',
    };
  }
  if (explicitId === 'EMU_BTN_PULL_IMAGE') {
    return {
      badge: `DOCKER PULL · ${emuType.replace('_', ' ')}`,
      title: `Pull ${s.dockerImg} into Local Docker Cache`,
      whatItDoes: `Executes docker pull ${s.dockerImg} via POST /api/project/:id/emulators/pull-image so ${s.name} can launch in DOCKER container mode on ${s.portLabel} without startup timeouts.`,
      enterpriseValue:
        s.dockerImg === 'gcr.io/google.com/cloudsdktool/google-cloud-cli:emulators'
          ? '1-time pull shared across all 4 Cloud SDK emulators (Pub/Sub, Firestore, Datastore & Bigtable) — zero host Java or .deb emulator packages required.'
          : `Pre-fetches Google’s official ${s.name} container image into local disk cache.`,
      gcpApis: `POST /api/project/{project}/emulators/pull-image (${s.dockerImg})`,
      safetyMode: 'READ_ONLY',
    };
  }
  if (explicitId === 'EMU_OPT_PORT_INPUT') {
    return {
      badge: `LOOPBACK PORT · ${s.portLabel}`,
      title: `Configure Localhost TCP Port for ${s.name}`,
      whatItDoes: `Sets the 127.0.0.1 TCP port for ${s.name} (currently ${s.portLabel}) and automatically updates Probe TCP Port, Workbench queries, and exported ${s.env.split('=')[0]} snippets.`,
      enterpriseValue:
        'Prevents local port conflicts and lets you point Workbench at any custom or externally started local listener.',
      gcpApis: `${s.env}`,
      safetyMode: 'READ_ONLY',
    };
  }
  return null;
}

async function resolveFeatureExplanation(buttonEl) {
  if (!buttonEl) return null;

  const explicitId = buttonEl.getAttribute('data-feature-id');

  // 1. Dynamic Studio-Specific Left-Rail Pin Star
  if (explicitId === 'RAIL_PIN_STUDIO') {
    const tip =
      buttonEl.getAttribute('data-original-title') ||
      buttonEl.getAttribute('title') ||
      '';
    const isUnpin = /^unpin\b/i.test(tip);
    const studioMatch = tip.match(/^(?:Pin|Unpin)\s+(.+?)\s+(?:to|from)\s+/i);
    const studioLabel = studioMatch ? studioMatch[1] : 'This Studio';
    return {
      badge: isUnpin ? 'UNPIN FAVORITE STUDIO' : 'PIN FAVORITE STUDIO',
      title: isUnpin
        ? `Remove "${studioLabel}" from Pinned Studios`
        : `Pin "${studioLabel}" to Top of Left Navigation Rail`,
      whatItDoes: isUnpin
        ? `Removes "${studioLabel}" from your Pinned Studios quick-access bar while keeping it in its domain section below.`
        : `Pins "${studioLabel}" to the very top of the left navigation rail so it stays 1 click away across reloads.`,
      enterpriseValue:
        'Persists your personalized daily-driver Google Cloud studio layout in localStorage.',
      gcpApis: 'Workspace Favorites · Persisted in localStorage',
      safetyMode: 'READ_ONLY',
    };
  }

  // 2. Dynamic PostgreSQL 18 Extension Chip (+ <extname>)
  if (explicitId === 'EMU_BTN_OMNI_ENABLE_EXT') {
    const extName = buttonEl.getAttribute('data-omni-ext') || 'extension';
    return {
      badge: `PG 18 MODULE · ${extName.toUpperCase()}`,
      title: `Stage CREATE EXTENSION IF NOT EXISTS "${extName}"`,
      whatItDoes: `Loads CREATE EXTENSION IF NOT EXISTS "${extName}" into the PostgreSQL 18 SQL runner so you can enable "${extName}" on 127.0.0.1:5433 via /usr/bin/psql.`,
      enterpriseValue: `Activates real PostgreSQL 18 "${extName}" capabilities locally at $0.00/hr before deploying to Cloud AlloyDB Express.`,
      gcpApis: `/usr/bin/psql -> CREATE EXTENSION "${extName}"`,
      safetyMode: 'READ_ONLY',
    };
  }

  // 3. Engine-Specific Local Emulator Fleet, Options, Workbench, Probe & Cloud-Sync Controls
  if (explicitId && (explicitId.startsWith('EMU_BTN_') || explicitId.startsWith('EMU_OPT_'))) {
    const scoped = resolveEmulatorScopedHover(explicitId, buttonEl);
    if (scoped) return scoped;
  }

  if (explicitId) {
    const curated = getCachedHoverExplainer(explicitId) || (await loadHoverExplainer(explicitId));
    if (curated) return curated;
  }

  // Dynamic MCP Studio Context Resolvers (Tool Selector Pills, 48 Server Cards, GA 591 Probes, Drift Remediations, IDE Export Toggles)
  const mcpToolName = buttonEl.getAttribute('data-mcp-tool-name');
  if (mcpToolName) {
    const toolDesc = buttonEl.getAttribute('data-mcp-tool-desc') || '';
    const isReadOnly = buttonEl.getAttribute('data-mcp-tool-readonly') === 'true';
    const isDestructive = buttonEl.getAttribute('data-mcp-tool-destructive') === 'true';
    const endpoint = buttonEl.getAttribute('data-mcp-tool-endpoint') || 'https://*.googleapis.com/mcp';
    return {
      badge: isDestructive
        ? 'DESTRUCTIVE-GATED MCP TOOL (destructiveHint=true)'
        : isReadOnly
        ? 'READ-ONLY SAFE MCP TOOL (readOnlyHint=true)'
        : 'OFFICIAL GOOGLE CLOUD MCP TOOL SCHEMA',
      title: `Inspect & Load MCP Tool Schema: "${mcpToolName}"`,
      whatItDoes:
        toolDesc.slice(0, 260) ||
        `Loads the JSON-RPC 2.0 inputSchema, parameter documentation, and project-scoped default arguments for "${mcpToolName}" on ${endpoint}.`,
      enterpriseValue: isDestructive
        ? `Carries annotations.destructiveHint=true — protected by CloudPulse's Human-in-the-Loop Safety Gate and blocked if your IDE uses the mcp-agent-readonly Service Account.`
        : `Carries annotations.readOnlyHint=true — 100% safe for autonomous AI agent execution and compatible with the mcp-agent-readonly Service Account.`,
      gcpApis: `POST ${endpoint} (JSON-RPC 2.0 tools/call -> ${mcpToolName})`,
      safetyMode: 'READ_ONLY',
    };
  }

  const mcpServerCardId = buttonEl.getAttribute('data-mcp-server-card');
  if (mcpServerCardId) {
    const srvName = buttonEl.getAttribute('data-mcp-server-name') || mcpServerCardId;
    const srvEndpoint = buttonEl.getAttribute('data-mcp-server-endpoint') || `https://${mcpServerCardId}.googleapis.com/mcp`;
    const srvDesc = buttonEl.getAttribute('data-mcp-server-desc') || '';
    const srvStage = buttonEl.getAttribute('data-mcp-server-stage') || 'GA';
    const srvTools = buttonEl.getAttribute('data-mcp-server-tools') || 'live';
    return {
      badge: `OFFICIAL GCP REMOTE MCP · ${srvStage} (${srvTools} TOOLS)`,
      title: `${srvName} (${srvEndpoint})`,
      whatItDoes: `Executes a live JSON-RPC 2.0 tools/list call against ${srvEndpoint} to introspect all available tools, inputSchema parameters, and readOnlyHint/destructiveHint annotations. ${srvDesc}`,
      enterpriseValue:
        'Connects directly to Google-managed Remote MCP infrastructure over HTTPS TLS 1.3 with zero local proxy binary required.',
      gcpApis: `POST ${srvEndpoint} (JSON-RPC 2.0 tools/list & tools/call)`,
      safetyMode: 'READ_ONLY',
    };
  }

  const mcpProbeCli = buttonEl.getAttribute('data-mcp-probe-cli');
  if (mcpProbeCli) {
    const probeLabel = buttonEl.getAttribute('data-mcp-probe-label') || 'GA Agent Registry Probe';
    const probeDesc =
      buttonEl.getAttribute('data-mcp-probe-desc') ||
      `Executes live read-only gcloud probe "${mcpProbeCli}" bridged with your active OAuth2 access token.`;
    return {
      badge: 'LIVE GCLOUD 591.0.0 READ-ONLY PROBE',
      title: `Probe Live: ${probeLabel}`,
      whatItDoes: `${probeDesc} Runs \`${mcpProbeCli}\` and parses the structured JSON response.`,
      enterpriseValue:
        'Verifies real Google Cloud Agent Registry and cryptographic AGENT_IDENTITY state without leaving the browser.',
      gcpApis: mcpProbeCli,
      safetyMode: 'READ_ONLY',
    };
  }

  const mcpCopyCli = buttonEl.getAttribute('data-mcp-copy-cli');
  if (mcpCopyCli) {
    const probeLabel = buttonEl.getAttribute('data-mcp-probe-label') || 'gcloud CLI Command';
    return {
      badge: 'COPY GCLOUD CLI COMMAND',
      title: `Copy CLI for "${probeLabel}"`,
      whatItDoes: `Copies \`${mcpCopyCli}\` directly to your clipboard so you can run or script it in Cloud Shell or CI/CD.`,
      enterpriseValue:
        'Gives cloud architects an exact, reproducible gcloud CLI one-liner for every MCP & Agent Registry operation.',
      gcpApis: mcpCopyCli,
      safetyMode: 'READ_ONLY',
    };
  }

  const mcpFindingTitle = buttonEl.getAttribute('data-mcp-finding-title');
  if (mcpFindingTitle) {
    const evidence = buttonEl.getAttribute('data-mcp-finding-evidence') || '';
    const cli = buttonEl.getAttribute('data-mcp-finding-cli') || 'POST /api/project/{project}/mcp/remediate-finding';
    return {
      badge: '1-CLICK LIVE MCP DRIFT REMEDIATION',
      title: mcpFindingTitle,
      whatItDoes: `Executes a live remediation action to resolve the architectural drift detected by the 4-server MCP Triage Chain: ${evidence}`,
      enterpriseValue:
        'Turns passive MCP telemetry into closed-loop cloud security and FinOps remediation in a single click.',
      gcpApis: cli,
      safetyMode: 'LIVE_MUTATION',
    };
  }

  const mcpExportServer = buttonEl.getAttribute('data-mcp-export-server');
  if (mcpExportServer) {
    const srvName = buttonEl.getAttribute('data-mcp-export-name') || mcpExportServer;
    const srvEndpoint = buttonEl.getAttribute('data-mcp-export-endpoint') || `https://${mcpExportServer}.googleapis.com/mcp`;
    const isChecked = buttonEl.getAttribute('data-mcp-export-checked') === 'true';
    return {
      badge: isChecked ? 'INCLUDED IN IDE MCP BUNDLE' : 'CLICK TO ADD TO IDE MCP BUNDLE',
      title: `${isChecked ? 'Remove' : 'Include'} "${srvName}" (${srvEndpoint}) in IDE & Doctor Stack`,
      whatItDoes: `${
        isChecked ? 'Removes' : 'Adds'
      } ${srvEndpoint} in your selected MCP stack for the MCP Stack Readiness Doctor, Least-Privilege Agent SA Minter, and Local Workstation IDE Config Injector (.mcp.json / ~/.gemini/settings.json / Cursor).`,
      enterpriseValue:
        'Lets you tailor the exact set of official Google Cloud Remote MCP endpoints exposed to your AI coding agents.',
      gcpApis: srvEndpoint,
      safetyMode: 'READ_ONLY',
    };
  }

  const rawText = (buttonEl.textContent || '').replace(/\s+/g, ' ').trim();
  const rawTitle =
    buttonEl.getAttribute('data-original-title') ||
    buttonEl.getAttribute('data-hud-tip') ||
    buttonEl.getAttribute('data-tooltip') ||
    buttonEl.getAttribute('title') ||
    buttonEl.getAttribute('aria-label') ||
    '';
  const combined = `${rawText} ${rawTitle}`.toLowerCase();
  const textLower = rawText.toLowerCase();

  // Only match top-level studio launcher cards when the button itself is a studio launcher tab
  const isInnerActionBtn =
    textLower.includes('probe') ||
    textLower.includes('workbench') ||
    textLower.includes('validate') ||
    textLower.includes('copy') ||
    textLower.includes('download') ||
    textLower.includes('refresh') ||
    textLower.includes('execute') ||
    textLower.includes('run ') ||
    textLower.includes('open ') ||
    textLower.includes('provision') ||
    textLower.includes('deploy') ||
    textLower.includes('manpage') ||
    textLower.includes('json payload') ||
    textLower.includes('anatomy');

  if (!isInnerActionBtn) {
    if (textLower.includes('startup 10x') || textLower.includes('google for startups')) {
      return await loadHoverExplainer('STARTUP_10X');
    }
    if ((textLower.includes('cloud flight-deck') || textLower.includes('terraform & vertex eval')) && textLower.length < 60) {
      return await loadHoverExplainer('CLOUD_NEXUS');
    }
    if (textLower.includes('local cloud emulators') && textLower.length < 48) {
      return await loadHoverExplainer('LOCAL_EMULATORS');
    }
    if (textLower.includes('wave 16') && textLower.length < 45) {
      return await loadHoverExplainer('WAVE16_ENTERPRISE_MOONSHOT');
    }
    if ((textLower.includes('10-persona') || textLower.includes('review board')) && textLower.length < 55) {
      return await loadHoverExplainer('FIVE_PERSONA_COUNCIL');
    }
    if ((textLower.includes('wave 15') || textLower.includes('dyson')) && textLower.length < 45) {
      return await loadHoverExplainer('WAVE15_DYSON_MOONSHOT');
    }
    if ((textLower.includes('wave 14') || textLower.includes('quantum doctor')) && textLower.length < 45) {
      return await loadHoverExplainer('WAVE14_QUANTUM_DOCTOR');
    }
    if ((textLower.includes('wave 13') || textLower.includes('starlink')) && textLower.length < 45) {
      return await loadHoverExplainer('WAVE13_STARLINK_NEURALINK');
    }
    if ((textLower.includes('wave 12') || textLower.includes('roadster')) && textLower.length < 45) {
      return await loadHoverExplainer('WAVE12_ROADSTER');
    }
    if (textLower.includes('wave 11') && textLower.length < 45) {
      return await loadHoverExplainer('WAVE11_MOONSHOT');
    }
    if ((textLower.includes('cli 591.0.0') || textLower.includes('sdk 591.0.0') || textLower.includes('cli 592.0.0') || textLower.includes('sdk 592.0.0')) && textLower.length < 45) {
      return await loadHoverExplainer('GCLOUD_ALPHA_BETA');
    }
    if (textLower.includes('quantum nexus') && textLower.length < 40) {
      return await loadHoverExplainer('QUANTUM_NEXUS');
    }
  }
  if (combined.includes('30-day billing') || combined.includes('time-crystal')) {
    return {
      badge: 'PRE-CRIME BILLING FORECASTER',
      title: '"Pre-Crime" 30-Day Billing Time-Crystal & Anomaly Simulator',
      whatItDoes:
        'Projects your 30-day cumulative Google Cloud bill hour-by-hour, simulates 22 real-world runaway cost anomalies (leaked Gemini API keys, recursive Cloud Run loops, unpartitioned BigQuery scans, NAT egress floods), and provisions a 24/7 server-side GCP Spend Cap.',
      enterpriseValue:
        'Forecasts the exact date and hour your monthly budget will breach before the invoice arrives and gives you 1-click remediation commands.',
      gcpApis: 'billingbudgets.googleapis.com/v1 · pubsub.googleapis.com/v1 · Cloud Billing SKU Engine',
      safetyMode: 'READ_ONLY',
    };
  }
  if (combined.includes('what-if') && combined.includes('blast-radius')) {
    return {
      badge: 'DEPENDENCY & COST X-RAY',
      title: '"What-If" Resource Blast-Radius & Cost-Impact X-Ray',
      whatItDoes:
        'Selects any live VM, Cloud Run service, Storage bucket, BigQuery dataset, or VPC in your project and models the exact financial savings ($/mo) vs. operational outage impact of stopping, deleting, or migrating it.',
      enterpriseValue:
        'Prevents accidental production outages before tearing down or resizing cloud infrastructure.',
      gcpApis: 'Live Cross-Service Dependency Graph & FinOps Impact Calculator',
      safetyMode: 'SIMULATION',
    };
  }
  if (combined.includes('dream stack') && (combined.includes('compiler') || combined.includes('synthesizer'))) {
    return {
      badge: 'AI ARCHITECTURE COMPILER',
      title: '"Dream Stack" Multi-Region Architecture & Cost Compiler',
      whatItDoes:
        'Synthesizes a complete, production-hardened Google Cloud architecture from your workload requirements, ranking all 40 GCP regions by monthly TCO and Carbon-Free Energy (CFE %) and generating a 1-click gcloud provisioning script.',
      enterpriseValue:
        'Turns plain-English system requirements into an audited, cost-optimized deployment blueprint in seconds.',
      gcpApis: '40-Region SKU & Carbon Engine · gcloud CLI Blueprint Compiler',
      safetyMode: 'READ_ONLY',
    };
  }
  if (!isInnerActionBtn && (textLower.includes('pre-crime') || textLower.includes('dream stack'))) {
    return await loadHoverExplainer('DREAM_BRAIN');
  }
  if (combined.includes('24/7 gcp spend cap') || combined.includes('provisions a permanent 24/7 google cloud spend cap')) {
    return {
      badge: '24/7 SERVER-SIDE SPEND CAP',
      title: 'Permanent 24/7 Google Cloud Billing Spend Cap & Kill-Switch',
      whatItDoes:
        'Provisions a real GoogleCloudBillingBudgetsV1SpendCap (inputState: CONFIGURED) in Cloud Billing plus a dedicated Pub/Sub kill-switch topic (cloudpulse-budget-killswitch).',
      enterpriseValue:
        'Enforces your monthly dollar ceiling 24/7 on Google’s servers—even when your laptop and browser are turned off.',
      gcpApis: 'billingbudgets.googleapis.com/v1 · pubsub.googleapis.com/v1',
      safetyMode: 'LIVE_MUTATION',
    };
  }
  if (combined.includes('park compute') || combined.includes('emergency park compute')) {
    return {
      badge: 'NIGHT-MODE COMPUTE HIBERNATION',
      title: 'Park Active Compute Fleet ($0/hr vCPU & GPU Mode)',
      whatItDoes:
        'Stops all running Compute Engine VMs and scales warm Cloud Run services down to minInstances=0 so active compute billing drops to $0.00/hr.',
      enterpriseValue:
        'Eliminates overnight and weekend compute waste in 1 click (note: persistent boot disks and reserved static IPs still incur standard GCP storage rates).',
      gcpApis: 'compute.instances.stop · run.services.patch (minInstances=0)',
      safetyMode: 'LIVE_MUTATION',
    };
  }
  if (combined.includes('wake fleet')) {
    return {
      badge: 'FLEET RESUME',
      title: 'Wake Parked Compute Engine VMs & Cloud Run Fleet',
      whatItDoes:
        'Restarts stopped Compute Engine VMs and restores Cloud Run services for active daytime engineering workloads.',
      enterpriseValue:
        'Brings your entire development or staging environment back online in seconds after overnight hibernation.',
      gcpApis: 'compute.instances.start · run.services.patch',
      safetyMode: 'LIVE_MUTATION',
    };
  }
  if (combined.includes('probe all 48 official mcp')) {
    return {
      badge: '48-ENDPOINT LIVE DISCOVERY',
      title: 'Probe All 48 Official *.googleapis.com/mcp Endpoints Live',
      whatItDoes:
        'Executes parallel JSON-RPC 2.0 tools/list discovery probes across all 48 Google-managed Remote MCP servers to verify endpoint reachability and tool schemas.',
      enterpriseValue:
        'Gives AI platform teams a real-time readiness census of all 505+ official Google Cloud MCP tools available to your project.',
      gcpApis: 'https://*.googleapis.com/mcp (JSON-RPC 2.0 tools/list)',
      safetyMode: 'READ_ONLY',
    };
  }
  if (combined.includes('run selected multi-mcp triage chain')) {
    return {
      badge: '4-SERVER PARALLEL MCP CHAIN',
      title: 'Execute 4-Server Coordinated MCP Triage Chain',
      whatItDoes:
        'Invokes 4 official Google Cloud Remote MCP servers in parallel (e.g., Cloud Billing + BigQuery + Storage + Developer Knowledge) via JSON-RPC 2.0 tools/call.',
      enterpriseValue:
        'Automates cross-service incident triage, IAM zero-trust auditing, and FinOps inspection in a single correlated workflow.',
      gcpApis: 'cloudbilling · bigquery · storage · logging · iam · developerknowledge (/mcp)',
      safetyMode: 'READ_ONLY',
    };
  }
  if (combined.includes('execute grounded multi-mcp review')) {
    return {
      badge: 'GEMINI + 5 LIVE MCP SERVERS',
      title: 'Gemini 4 Neon Grounded Multi-MCP Architecture Review',
      whatItDoes:
        'Calls 5 official *.googleapis.com/mcp servers live, feeds their real JSON-RPC outputs into Vertex AI Gemini 4 Neon, and synthesizes a zero-hallucination review with gcloud commands.',
      enterpriseValue:
        'Guarantees that AI recommendations are 100% grounded on your live billing, buckets, datasets, and audit logs.',
      gcpApis: '5 Official *.googleapis.com/mcp Servers + Vertex AI Gemini 4 Neon',
      safetyMode: 'READ_ONLY',
    };
  }

  // Universal button, role="button" & tab semantic explainer fallback across all studios
  // Uses button label, inner card context, table row subject, nearby CLI/API snippet & action verb.
  const roleAttr = buttonEl.getAttribute('role');
  if (buttonEl.tagName === 'BUTTON' || roleAttr === 'tab' || roleAttr === 'button') {
    const domCtx = extractButtonDomContext(buttonEl);
    const cleanLabel = inferIconOrSingleCharButtonLabel(rawText, rawTitle, domCtx);
    if (!cleanLabel) return null;
    const isMutating =
      /\b(delete|destroy|terminate|purge|wipe|revoke|disable|remove|drop|kill|stop|park|reset|patch|apply|deploy|create|provision|upgrade|rotate|quarantine|freeze|shun|lockdown|empty|sweep|eject|reap)\b/i.test(
        combined
      );
    const synthesized = synthesizeRealUseCaseExplanation(
      buttonEl,
      cleanLabel,
      rawText,
      rawTitle,
      combined,
      isMutating,
      domCtx
    );
    if (synthesized && synthesized.__deferredFeatureId) {
      return await loadHoverExplainer(synthesized.__deferredFeatureId);
    }
    return synthesized;
  }

  return null;
}

/**
 * Global Hover Explainer mounted once in App.jsx.
 * Listens for mouseover on `data-feature-id`, `data-kpi-id`, `data-hover-explain`,
 * and all interactive `<button>` / `[role="tab"]` elements across every studio
 * (including GCE, Cloud Run, GKE, Storage, BigQuery, IAM, and SOC).
 */
export default function GlobalInnovationHoverExplainer() {
  const [hoverState, setHoverState] = useState(null);
  const timerRef = useRef(null);
  const activeTargetRef = useRef(null);
  const lastClosedAtRef = useRef(0);
  const isOpenRef = useRef(false);
  const hoverSeqRef = useRef(0);

  useEffect(() => {
    const HOVER_SELECTOR =
      '[data-feature-id], [data-kpi-id], [data-hover-explain], button, [role="tab"], [role="button"]';
    // NN/g & Radix UI HoverCard ergonomics:
    // - 650ms initial intent delay prevents accidental popups while passing the mouse over controls
    // - 280ms warm delay when gliding directly from one already-open explainer to an adjacent sibling within 300ms
    const OPEN_DELAY_MS = 650;
    const WARM_OPEN_DELAY_MS = 280;
    const WARM_WINDOW_MS = 300;

    const closeHover = () => {
      hoverSeqRef.current += 1;
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      if (isOpenRef.current) {
        lastClosedAtRef.current = Date.now();
        isOpenRef.current = false;
      }
      activeTargetRef.current = null;
      setHoverState(null);
    };

    const handleMouseOver = (e) => {
      const target = e.target?.closest?.(HOVER_SELECTOR);
      if (!target || target.closest?.('[data-no-hover-explainer]')) {
        closeHover();
        return;
      }

      // Moving between child nodes inside the same target shouldn't reset the intent timer
      if (activeTargetRef.current === target) return;
      activeTargetRef.current = target;
      const seq = ++hoverSeqRef.current;

      // Preserve and suppress native browser title so it doesn't overlap our custom popover
      const nativeTitle = target.getAttribute('title');
      if (nativeTitle) {
        target.setAttribute('data-original-title', nativeTitle);
        target.removeAttribute('title');
      }

      const rect = target.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) return;

      if (timerRef.current) clearTimeout(timerRef.current);

      const isWarm =
        isOpenRef.current || Date.now() - lastClosedAtRef.current <= WARM_WINDOW_MS;
      const delay = isWarm ? WARM_OPEN_DELAY_MS : OPEN_DELAY_MS;

      // Kick off lazy shard lookup immediately in parallel with the hover-intent delay
      // so the explainer data is already resolved before the popover opens (zero flicker).
      const infoPromise = resolveFeatureExplanation(target)
        .then((rawInfo) => humanizeHoverExplanation(rawInfo))
        .catch(() => null);

      timerRef.current = setTimeout(async () => {
        // Verify this hover sequence is still current and pointer is still resting on target
        if (hoverSeqRef.current !== seq || activeTargetRef.current !== target || !target.isConnected) {
          return;
        }
        const info = await infoPromise;
        if (hoverSeqRef.current !== seq || activeTargetRef.current !== target || !target.isConnected) {
          return;
        }
        if (!info) {
          closeHover();
          return;
        }
        const freshRect = target.getBoundingClientRect();
        if (freshRect.width === 0 && freshRect.height === 0) return;

        const viewportW = window.innerWidth;
        const viewportH = window.innerHeight;
        const cardWidth = Math.min(352, viewportW - 24);

        // Center horizontally on the target, clamped cleanly to viewport edges
        let left = freshRect.left + freshRect.width / 2 - cardWidth / 2;
        left = Math.max(12, Math.min(left, viewportW - cardWidth - 12));

        // Prefer placing below unless too close to bottom of screen
        const placeAbove = freshRect.bottom + 210 > viewportH && freshRect.top > 210;
        const top = placeAbove ? freshRect.top - 10 : freshRect.bottom + 10;

        isOpenRef.current = true;
        setHoverState({
          info,
          left,
          top,
          placeAbove,
          cardWidth,
        });
      }, delay);
    };

    const handleMouseOut = (e) => {
      const related = e.relatedTarget?.closest?.(HOVER_SELECTOR);
      if (!related) {
        closeHover();
      } else if (related !== activeTargetRef.current) {
        hoverSeqRef.current += 1;
        if (timerRef.current) clearTimeout(timerRef.current);
        if (isOpenRef.current) {
          lastClosedAtRef.current = Date.now();
          isOpenRef.current = false;
        }
        activeTargetRef.current = null;
        setHoverState(null);
      }
    };

    const handleScrollDismiss = (e) => {
      if (
        !activeTargetRef.current ||
        e.target === document ||
        e.target === window ||
        e.target?.contains?.(activeTargetRef.current)
      ) {
        closeHover();
      }
    };

    const handleDismiss = () => {
      closeHover();
    };

    document.addEventListener('mouseover', handleMouseOver, true);
    document.addEventListener('mouseout', handleMouseOut, true);
    window.addEventListener('scroll', handleScrollDismiss, true);
    window.addEventListener('mousedown', handleDismiss, true);
    window.addEventListener('keydown', handleDismiss, true);

    return () => {
      hoverSeqRef.current += 1;
      activeTargetRef.current = null;
      if (timerRef.current) clearTimeout(timerRef.current);
      document.removeEventListener('mouseover', handleMouseOver, true);
      document.removeEventListener('mouseout', handleMouseOut, true);
      window.removeEventListener('scroll', handleScrollDismiss, true);
      window.removeEventListener('mousedown', handleDismiss, true);
      window.removeEventListener('keydown', handleDismiss, true);
    };
  }, []);

  if (!hoverState) return null;

  const { info, left, top, placeAbove, cardWidth } = hoverState;
  const isMutation = info.safetyMode === 'LIVE_MUTATION';
  const isSimulation = info.safetyMode === 'SIMULATION';

  return (
    <div
      role="tooltip"
      style={{
        position: 'fixed',
        left: `${left}px`,
        top: `${top}px`,
        width: `${cardWidth}px`,
        transform: placeAbove ? 'translateY(-100%)' : 'none',
        zIndex: 9999,
      }}
      className="pointer-events-none rounded-xl border border-zinc-200 dark:border-zinc-600/80 bg-white dark:bg-[#141a26] ring-1 ring-black/5 dark:ring-white/10 text-zinc-900 dark:text-zinc-100 shadow-[0_18px_45px_rgba(15,23,42,0.18)] dark:shadow-[0_20px_55px_rgba(0,0,0,0.68)] overflow-hidden text-xs"
    >
      {/* Semantic 2px Top Accent Strip */}
      <div
        className={`h-[2px] w-full ${
          isMutation
            ? 'bg-amber-500'
            : isSimulation
            ? 'bg-blue-500'
            : 'bg-emerald-500'
        }`}
      />
      <div className="p-3 space-y-2">
        {/* Top Row: Category Badge & Crisp Safety Pill */}
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800/90 text-zinc-700 dark:text-zinc-200 border border-zinc-200 dark:border-zinc-700 text-[11px] font-bold uppercase tracking-wider min-w-0">
            <Sparkles className="w-2.5 h-2.5 text-amber-500 shrink-0" />
            <span className="truncate">{info.badge}</span>
          </span>
          <span
            className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[11px] font-bold shrink-0 border ${
              isMutation
                ? 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/40'
                : isSimulation
                ? 'bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-500/35'
                : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/35'
            }`}
          >
            {isMutation ? (
              <>
                <ShieldCheck className="w-2.5 h-2.5 shrink-0" />
                <span>Live Change</span>
              </>
            ) : isSimulation ? (
              <>
                <Info className="w-2.5 h-2.5 shrink-0" />
                <span>Preview</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="w-2.5 h-2.5 shrink-0" />
                <span>Read-Only</span>
              </>
            )}
          </span>
        </div>

        {/* Title */}
        <div className="text-[12.5px] font-extrabold text-zinc-950 dark:text-white leading-snug tracking-tight">
          {info.title}
        </div>

        {/* Direct Concise Explanation */}
        <p className="text-[11px] text-zinc-600 dark:text-zinc-300 leading-relaxed">
          {info.whatItDoes}
        </p>

        {/* Compact Impact Callout */}
        {info.enterpriseValue && (
          <div className="px-2.5 py-1.5 rounded-lg bg-zinc-50 dark:bg-[#0d121c] border border-zinc-200/80 dark:border-zinc-800 text-[10.5px] text-zinc-600 dark:text-zinc-300 leading-snug">
            <span className="font-bold uppercase text-[11px] text-emerald-700 dark:text-emerald-400 mr-1.5">
              Impact:
            </span>
            <span>{info.enterpriseValue}</span>
          </div>
        )}

        {/* Compact GCP APIs Footer */}
        {info.gcpApis && (
          <div className="pt-1.5 border-t border-zinc-200/80 dark:border-zinc-800 flex items-center gap-1.5 text-[10px] text-zinc-500 dark:text-zinc-400">
            <Terminal className="w-3 h-3 text-blue-500 dark:text-blue-400 shrink-0" />
            <span className="truncate">{info.gcpApis}</span>
          </div>
        )}
      </div>
    </div>
  );
}
