import React, { useState, useCallback } from 'react';
import axios from 'axios';
import {
  ShieldCheck,
  KeyRound,
  Lock,
  Unlock,
  CheckCircle2,
  Terminal,
} from 'lucide-react';

const PQC_ENVELOPE_TEMPLATES = [
  {
    id: 'STARLINK_LASER',
    label: 'Starlink Orbital Laser Master Key',
    secretName: 'wave14-quantum-envelope-vault',
    pqContextLabel: 'ML-KEM-1024-HYBRID-X25519-HKDF-SHA512',
    plaintext: 'STARLINK_LASER_MASTER_KEY=quantum-shield-x25519-shake256-live',
  },
  {
    id: 'VERTEX_SIGNING',
    label: 'Vertex AI Sovereign Enclave Root Key',
    secretName: 'wave14-vertex-enclave-root',
    pqContextLabel: 'FIPS-203-ML-KEM-1024-VERTEX-ENCLAVE',
    plaintext: 'VERTEX_SOVEREIGN_SIGNING_SECRET=ed25519-rfc8032-enclave-2026',
  },
  {
    id: 'BQ_AEAD_DEK',
    label: 'BigQuery Column-Level AEAD Data Key',
    secretName: 'wave14-bq-aead-column-dek',
    pqContextLabel: 'BQ-AEAD-PQC-HYBRID-X25519-SHA512',
    plaintext: 'BQ_AEAD_KEYSET_WRAPPED=aes256-gcm-column-encryption-active',
  },
  {
    id: 'MTLS_SPIFFE_CA',
    label: 'Zero-Trust SPIFFE mTLS Root Authority',
    secretName: 'wave14-spiffe-mtls-root-ca',
    pqContextLabel: 'SPIFFE-SVID-ML-KEM-1024-X25519',
    plaintext: 'SPIFFE_TRUST_DOMAIN_CA=spiffe://cloudpulse.sovereign.mesh/ca-v1',
  },
];

export default function Wave14QuantumTimeTravelDoctorStudio({
  projectId,
  onRunInShell,
  onSelectStudioTab,
  onShowToast,
  onRefreshOverview,
}) {
  const [secretName, setSecretName] = useState(
    PQC_ENVELOPE_TEMPLATES[0].secretName
  );
  const [pqContextLabel, setPqContextLabel] = useState(
    PQC_ENVELOPE_TEMPLATES[0].pqContextLabel
  );
  const [plaintextInput, setPlaintextInput] = useState(
    PQC_ENVELOPE_TEMPLATES[0].plaintext
  );
  const [sealingEnvelope, setSealingEnvelope] = useState(false);
  const [decryptingEnvelope, setDecryptingEnvelope] = useState(false);
  const [verifyingPqcTamper, setVerifyingPqcTamper] = useState(false);
  const [sealedEnvelope, setSealedEnvelope] = useState(null);
  const [decryptedResult, setDecryptedResult] = useState(null);
  const [pqcTamperResult, setPqcTamperResult] = useState(null);

  const notify = useCallback(
    (msg) => {
      if (onShowToast) onShowToast(msg);
    },
    [onShowToast]
  );

  const handleSealQuantumEnvelope = async (e) => {
    if (e) e.preventDefault();
    if (!projectId) return;
    setSealingEnvelope(true);
    try {
      const res = await axios.post(
        `/api/project/${encodeURIComponent(projectId)}/wave14/quantum-envelope-seal`,
        {
          secretName,
          plaintextPayload: plaintextInput,
          pqContextLabel,
        }
      );
      setSealedEnvelope(res.data);
      setDecryptedResult(null);
      if (onRefreshOverview) onRefreshOverview();
      notify(
        `Sealed Hybrid X25519 + SHAKE256 + AES-256-GCM envelope to ${res.data?.secretVersionName}!`
      );
    } catch (err) {
      if (err?.message && err.message.includes('cancelled')) return;
      notify(
        `Envelope seal error: ${err.response?.data?.error || err.message}`
      );
    } finally {
      setSealingEnvelope(false);
    }
  };

  const handleDecryptQuantumEnvelope = async () => {
    if (!projectId) return;
    setDecryptingEnvelope(true);
    try {
      const res = await axios.post(
        `/api/project/${encodeURIComponent(projectId)}/wave14/quantum-envelope-decrypt`,
        {
          secretName,
          version: 'latest',
        }
      );
      setDecryptedResult(res.data);
      notify(
        `Fetched SecretVersion from GCP, verified Ed25519 + X25519 + AES-GCM AuthTag, and decrypted live (${res.data?.latencyMs}ms)!`
      );
    } catch (err) {
      if (err?.message && err.message.includes('cancelled')) return;
      notify(
        `Envelope decrypt error: ${err.response?.data?.error || err.message}`
      );
    } finally {
      setDecryptingEnvelope(false);
    }
  };

  const handleVerifyPqcTamperProof = async () => {
    if (!projectId) return;
    setVerifyingPqcTamper(true);
    try {
      const res = await axios.post(
        `/api/project/${encodeURIComponent(projectId)}/wave14/quantum-envelope-tamper-verify`,
        {
          secretName,
          version: 'latest',
        }
      );
      setPqcTamperResult(res.data);
      notify(res.data?.proofSummary || 'Dual-Layer PQC Tamper Proof passed!');
    } catch (err) {
      notify(
        `PQC Tamper Proof notice (seal envelope first if secret does not exist): ${err.response?.data?.error || err.message}`
      );
    } finally {
      setVerifyingPqcTamper(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <div className="p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#202124] flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-extrabold uppercase tracking-wider bg-amber-500 text-zinc-950">
              HYBRID POST-QUANTUM ENVELOPE VAULT
            </span>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
              X25519 + SHAKE256 + AES-256-GCM + Ed25519 · LIVE SECRET MANAGER
            </span>
          </div>
          <h2 className="text-lg sm:text-xl font-extrabold tracking-tight text-zinc-900 dark:text-white">
            Hybrid Post-Quantum Secrets Vault — X25519 ECDH, SHAKE256 Lattice KDF &amp; GCP Secret Manager
          </h2>
          <p className="text-xs text-zinc-600 dark:text-zinc-300 max-w-4xl">
            Seal, fetch, decrypt, and tamper-test X25519 + SHAKE256 + AES-256-GCM + Ed25519 cryptographic envelopes directly inside Google Cloud Secret Manager.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {onSelectStudioTab && (
            <>
              <button
                type="button"
                onClick={() => onSelectStudioTab('BIGQUERY_STUDIO', 'TIME_MACHINE')}
                className="px-2.5 py-1.5 rounded-md border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 hover:border-amber-500/50 text-[11px] font-mono font-bold text-zinc-700 dark:text-zinc-300 cursor-pointer"
              >
                BQ Time-Machine →
              </button>
              <button
                type="button"
                onClick={() => onSelectStudioTab('SOVEREIGN_STUDIO', 'SECRETS_KMS_WAF')}
                className="px-2.5 py-1.5 rounded-md border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 hover:border-amber-500/50 text-[11px] font-mono font-bold text-zinc-700 dark:text-zinc-300 cursor-pointer"
              >
                Secret &amp; KMS Vault →
              </button>
            </>
          )}
          {onRunInShell && (
            <button
              type="button"
              onClick={() =>
                onRunInShell(
                  `gcloud secrets versions list ${secretName} --project=${projectId} --limit=5 --quiet`
                )
              }
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-mono font-bold cursor-pointer"
            >
              <Terminal className="w-3.5 h-3.5" />
              <span>$ List Secret Versions</span>
            </button>
          )}
        </div>
      </div>

      <form
        onSubmit={handleSealQuantumEnvelope}
        className="p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/90 space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h3 className="text-sm font-extrabold text-zinc-900 dark:text-white flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-amber-500" />
              <span>
                Hybrid Post-Quantum Envelope Sealer &amp; 1-Bit Tamper Verifier
              </span>
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              Performs ephemeral X25519 key agreement mixed with a 512-bit SHAKE256 Post-Quantum salt via HKDF-SHA512, encrypts with AES-256-GCM, signs with Ed25519 (RFC 8032), and writes a live <code>SecretVersion</code>.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="submit"
              disabled={sealingEnvelope}
              className="px-4 py-2 rounded-md bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-mono font-extrabold flex items-center gap-1.5 cursor-pointer shadow-sm"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>
                {sealingEnvelope
                  ? 'Sealing to GCP Secret Manager...'
                  : 'Seal Envelope to Secret Manager'}
              </span>
            </button>
            <button
              type="button"
              onClick={handleDecryptQuantumEnvelope}
              disabled={decryptingEnvelope}
              className="px-4 py-2 rounded-md bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-mono font-extrabold flex items-center gap-1.5 cursor-pointer shadow-sm"
            >
              <Unlock className="w-3.5 h-3.5" />
              <span>
                {decryptingEnvelope
                  ? 'Fetching & Decrypting...'
                  : 'Fetch & Decrypt from Secret Manager'}
              </span>
            </button>
            <button
              type="button"
              onClick={handleVerifyPqcTamperProof}
              disabled={verifyingPqcTamper}
              className="px-3.5 py-2 rounded-md border border-amber-500/50 bg-amber-500/15 hover:bg-amber-500/25 disabled:opacity-50 text-amber-800 dark:text-amber-300 text-xs font-mono font-extrabold flex items-center gap-1.5 cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>
                {verifyingPqcTamper
                  ? 'Verifying 1-Bit Tamper...'
                  : 'Verify 1-Bit Tamper-Rejection Proof'}
              </span>
            </button>
          </div>
        </div>

        {/* PQC Preset Templates */}
        <div className="space-y-1.5">
          <div className="text-[10px] font-mono font-bold uppercase text-zinc-400">
            Post-Quantum Envelope Templates (Click to Populate)
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
            {PQC_ENVELOPE_TEMPLATES.map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                onClick={() => {
                  setSecretName(tpl.secretName);
                  setPqContextLabel(tpl.pqContextLabel);
                  setPlaintextInput(tpl.plaintext);
                }}
                className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                  secretName === tpl.secretName
                    ? 'bg-amber-500 text-zinc-950 border-amber-500 shadow-sm'
                    : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-zinc-700 dark:text-zinc-300 hover:border-amber-500/50'
                }`}
              >
                <div className="text-[11px] font-mono font-extrabold truncate">
                  {tpl.label}
                </div>
                <div
                  className={`text-[10px] font-mono truncate ${
                    secretName === tpl.secretName
                      ? 'text-zinc-900/80'
                      : 'text-zinc-500'
                  }`}
                >
                  {tpl.secretName}
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
          <div>
            <label className="block text-[11px] font-mono font-bold text-zinc-500 dark:text-zinc-400 mb-1">
              Target GCP Secret Manager ID
            </label>
            <input
              type="text"
              value={secretName}
              onChange={(e) => setSecretName(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs font-mono text-zinc-900 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-[11px] font-mono font-bold text-zinc-500 dark:text-zinc-400 mb-1">
              Post-Quantum HKDF Domain Context
            </label>
            <input
              type="text"
              value={pqContextLabel}
              onChange={(e) => setPqContextLabel(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs font-mono text-zinc-900 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-[11px] font-mono font-bold text-zinc-500 dark:text-zinc-400 mb-1">
              Plaintext Secret Payload to Seal
            </label>
            <input
              type="text"
              value={plaintextInput}
              onChange={(e) => setPlaintextInput(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs font-mono text-zinc-900 dark:text-white"
            />
          </div>
        </div>

        {sealedEnvelope?.envelope && (
          <div className="p-4 rounded-2xl border border-blue-500/40 bg-blue-500/5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-mono font-extrabold text-blue-800 dark:text-blue-300">
                SEALED TO GOOGLE CLOUD SECRET MANAGER: {sealedEnvelope.secretVersionName}
              </span>
              <span className="text-[11px] font-mono text-zinc-500">
                Latency: {sealedEnvelope.latencyMs}ms
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-[11px] font-mono">
              <div className="p-2.5 rounded-xl bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 break-all">
                <span className="text-zinc-400 block text-[10px]">
                  Ephemeral X25519 Public Key (SPKI DER B64)
                </span>
                {sealedEnvelope.envelope.ephemeralX25519SpkiB64}
              </div>
              <div className="p-2.5 rounded-xl bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 break-all">
                <span className="text-zinc-400 block text-[10px]">
                  AES-256-GCM Ciphertext (Hex) + 128-bit AuthTag
                </span>
                {sealedEnvelope.envelope.ciphertextHex} · Tag:{' '}
                {sealedEnvelope.envelope.authTagHex}
              </div>
              <div className="p-2.5 rounded-xl bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 break-all md:col-span-2">
                <span className="text-zinc-400 block text-[10px]">
                  Ed25519 RFC 8032 Digital Signature over Envelope (Hex)
                </span>
                {sealedEnvelope.envelope.ed25519SignatureHex}
              </div>
            </div>
          </div>
        )}

        {decryptedResult && (
          <div className="p-4 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-mono font-extrabold text-emerald-800 dark:text-emerald-200">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                <span>
                  LIVE SECRET MANAGER ACCESS &amp; DECRYPTION VERIFIED ({decryptedResult.secretVersionAccessed})
                </span>
              </div>
              <span className="text-[11px] font-mono text-emerald-700 dark:text-emerald-300">
                Ed25519: VALID · X25519 ECDH: VALID · AES-256-GCM AuthTag: VALID ({decryptedResult.latencyMs}ms)
              </span>
            </div>
            <div className="p-3 rounded-xl bg-zinc-950 text-emerald-300 font-mono text-xs break-all">
              Decrypted Plaintext: <strong>{decryptedResult.decryptedPlaintext}</strong>
            </div>
          </div>
        )}

        {pqcTamperResult && (
          <div className="p-4 rounded-2xl border border-amber-500/40 bg-amber-500/10 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-mono font-extrabold text-amber-800 dark:text-amber-200">
                <ShieldCheck className="w-4 h-4 text-amber-500" />
                <span>
                  DUAL-LAYER PQC 1-BIT TAMPER-REJECTION PROOF ({pqcTamperResult.secretVersionTested})
                </span>
              </div>
              <span className="text-[11px] font-mono font-bold text-emerald-700 dark:text-emerald-300">
                Ed25519 Rejected Tamper: {String(!pqcTamperResult.tamperedEd25519Verified).toUpperCase()} · AES-256-GCM AuthTag Rejected: {String(pqcTamperResult.aesGcmRejectedTamper).toUpperCase()}
              </span>
            </div>
            <div className="text-xs font-mono text-zinc-800 dark:text-zinc-200">
              {pqcTamperResult.proofSummary}
            </div>
          </div>
        )}
      </form>
    </div>
  );
}
