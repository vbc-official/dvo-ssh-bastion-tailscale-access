#!/usr/bin/env node
"use strict";

const fs = require("fs");
const path = require("path");

const SKILL_SPEC = {
  "id": "148",
  "slug": "dvo-ssh-bastion-tailscale-access",
  "title": "Zero-Trust Private Admin Access with Tailscale and SSH Bastions",
  "description": "Replaces exposed public SSH ports and shared VPNs with zero-trust private access using Tailscale, AWS SSM Session Manager, or hardened SSH bastions with MFA and audit logs.",
  "category": "Cloud, DevOps & Platform",
  "language": "en",
  "nd30Compliant": false,
  "inputsRequired": [
    {
      "field": "Access Mechanism",
      "detail": "Tailscale (mesh + Tailscale SSH), AWS SSM Session Manager, GCP IAP, or hardened Bastion."
    },
    {
      "field": "Identity Provider",
      "detail": "SSO/OIDC provider (Google Workspace, Okta, GitHub, Entra ID) and MFA enforcement."
    },
    {
      "field": "Target Resources",
      "detail": "Private VMs, Kubernetes API servers, internal admin dashboards, and RDS/DB tunnels."
    },
    {
      "field": "ACL & Audit Policy",
      "detail": "Group-to-tag access matrix (SRE vs Dev vs ReadOnly) and session log retention."
    }
  ],
  "workflowSteps": [
    {
      "stepTitle": "Close Public Admin Ports",
      "actions": [
        "Remove 0.0.0.0/0 ingress rules for SSH (22), RDP (3389), and DB ports from cloud security groups and host firewalls.",
        "Disable PasswordAuthentication and PermitRootLogin in /etc/ssh/sshd_config."
      ]
    },
    {
      "stepTitle": "Deploy Identity-Backed Private Access",
      "actions": [
        "Configure Tailscale (with Tailscale SSH or subnet routers), AWS SSM Agent, or GCP IAP TCP forwarding.",
        "Tie node/session authentication to the organization IdP with hardware/app MFA."
      ]
    },
    {
      "stepTitle": "Define Least-Privilege ACLs and Tagging",
      "actions": [
        "Write declarative Tailscale ACLs (or IAM Session Manager policies) mapping groups (group:sre, group:backend) to tagged hosts (tag:prod-app, tag:staging).",
        "Require session approval or time-bound elevation for production database access."
      ]
    },
    {
      "stepTitle": "Enable Session Recording and Audit Logging",
      "actions": [
        "Enable Tailscale SSH session recording / SSM session logging to an encrypted S3 bucket or SIEM.",
        "Verify offboarding a user in the IdP immediately revokes private network and SSH access."
      ]
    },
    {
      "stepTitle": "Verify Break-Glass and Connectivity",
      "actions": [
        "Test access to staging/prod hosts through the zero-trust path and confirm direct public SSH times out.",
        "Document a hardware-secured break-glass procedure in case the IdP or Tailscale control plane is unreachable."
      ]
    }
  ],
  "rules": [
    "Production SSH rule: 0.0.0.0/0 -> port 22 MUST be closed; use SSM/IAP/Tailscale or a single MFA-gated bastion.",
    "Never share a single SSH private key across team members; use per-user IdP identity or short-lived SSH certs.",
    "Keep break-glass credentials offline/hardware-backed and alert immediately if used."
  ],
  "pitfalls": [
    "Locking yourself out of a cloud VM by closing port 22 before verifying SSM/Tailscale/console access works.",
    "Granting overly broad Tailscale ACLs (* -> *:*) that let compromised developer laptops reach production databases.",
    "Leaving SSH PasswordAuthentication yes enabled in cloud-init or drop-in /etc/ssh/sshd_config.d/ files."
  ],
  "checklist": [
    "Public SSH/DB ports closed in firewall and security groups",
    "Zero-trust access configured (Tailscale/SSM/IAP) with IdP + MFA",
    "Declarative least-privilege ACLs or IAM session policies",
    "Session audit logging and documented break-glass recovery procedure"
  ]
};

function buildTemplate() {
  const tpl = {};
  for (const item of SKILL_SPEC.inputsRequired) {
    tpl[item.field] = "";
  }
  return tpl;
}

function validateInput(payload) {
  const present = [];
  const missing = [];
  for (const item of SKILL_SPEC.inputsRequired) {
    const val = payload[item.field];
    if (val === undefined || val === null || String(val).trim() === "") missing.push(item.field);
    else present.push(item.field);
  }
  const total = SKILL_SPEC.inputsRequired.length;
  const score = total > 0 ? Math.round((present.length / total) * 1000) / 10 : 100;
  return { slug: SKILL_SPEC.slug, ready: missing.length === 0, readinessPercent: score, presentFields: present, missingFields: missing };
}

function renderFullPlaybook(payload) {
  const val = validateInput(payload || {});
  const out = [
    `# Playbook: [${SKILL_SPEC.id}] ${SKILL_SPEC.title}`,
    `Ready: ${val.ready} (${val.readinessPercent}%)`,
    "",
    "## Steps",
  ];
  SKILL_SPEC.workflowSteps.forEach((s, i) => {
    out.push(`${i + 1}. ${s.stepTitle}`);
    s.actions.forEach((a) => out.push(`   - ${a}`));
  });
  out.push("", "## Rules");
  SKILL_SPEC.rules.forEach((r) => out.push(`- ${r}`));
  return out.join("\n");
}

function main() {
  const args = process.argv.slice(2);
  const tplIdx = args.indexOf("--template");
  if (tplIdx !== -1 && args[tplIdx + 1]) {
    const target = path.resolve(args[tplIdx + 1]);
    fs.writeFileSync(target, JSON.stringify(buildTemplate(), null, 2) + "\n", "utf8");
    console.log("Created template:", target);
    return;
  }
  const valIdx = args.indexOf("--validate");
  if (valIdx !== -1 && args[valIdx + 1]) {
    const result = validateInput(JSON.parse(fs.readFileSync(path.resolve(args[valIdx + 1]), "utf8")));
    console.log(JSON.stringify(result, null, 2));
    if (!result.ready) process.exitCode = 2;
    return;
  }
  if (args.includes("--checklist")) {
    SKILL_SPEC.checklist.forEach((item, i) => console.log(`${i + 1}. [ ] ${item}`));
    return;
  }
  console.log(JSON.stringify({
    id: SKILL_SPEC.id,
    slug: SKILL_SPEC.slug,
    title: SKILL_SPEC.title,
    category: SKILL_SPEC.category,
    requiredFields: SKILL_SPEC.inputsRequired.map((x) => x.field),
  }, null, 2));
}

if (require.main === module) {
  main();
}

module.exports = { SKILL_SPEC, buildTemplate, validateInput };
