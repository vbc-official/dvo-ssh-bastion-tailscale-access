import fs from "node:fs";
import path from "node:path";

export interface SkillInputSpec {
  field: string;
  detail: string;
}

export interface WorkflowStepSpec {
  stepTitle: string;
  actions: string[];
}

export interface SkillSpecification {
  id: string;
  slug: string;
  title: string;
  description: string;
  category: string;
  language: string;
  inputsRequired: SkillInputSpec[];
  workflowSteps: WorkflowStepSpec[];
  rules: string[];
  pitfalls: string[];
  checklist: string[];
}

export interface ValidationSummary {
  slug: string;
  ready: boolean;
  readinessPercent: number;
  presentFields: string[];
  missingFields: string[];
}

export const SKILL_SPEC: SkillSpecification = {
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

export function createInputTemplate(): Record<string, string> {
  const template: Record<string, string> = {};
  for (const item of SKILL_SPEC.inputsRequired) {
    template[item.field] = "";
  }
  return template;
}

export function validateSkillInput(payload: Record<string, unknown>): ValidationSummary {
  const presentFields: string[] = [];
  const missingFields: string[] = [];
  for (const item of SKILL_SPEC.inputsRequired) {
    const raw = payload[item.field];
    const hasValue = raw !== undefined && raw !== null && String(raw).trim().length > 0;
    if (hasValue) presentFields.push(item.field);
    else missingFields.push(item.field);
  }
  const total = SKILL_SPEC.inputsRequired.length;
  const readinessPercent = total > 0 ? Math.round((presentFields.length / total) * 1000) / 10 : 100;
  return { slug: SKILL_SPEC.slug, ready: missingFields.length === 0, readinessPercent, presentFields, missingFields };
}

function runCli(): void {
  const args = process.argv.slice(2);
  if (args.includes("--checklist")) {
    console.log(SKILL_SPEC.checklist.map((item, idx) => `${idx + 1}. [ ] ${item}`).join("\n"));
    return;
  }
  const tplIdx = args.indexOf("--template");
  if (tplIdx !== -1 && args[tplIdx + 1]) {
    const outPath = path.resolve(args[tplIdx + 1]);
    fs.writeFileSync(outPath, JSON.stringify(createInputTemplate(), null, 2) + "\n", "utf8");
    console.log("Wrote template:", outPath);
    return;
  }
  const valIdx = args.indexOf("--validate");
  if (valIdx !== -1 && args[valIdx + 1]) {
    const parsed = JSON.parse(fs.readFileSync(path.resolve(args[valIdx + 1]), "utf8")) as Record<string, unknown>;
    const result = validateSkillInput(parsed);
    console.log(JSON.stringify(result, null, 2));
    if (!result.ready) process.exitCode = 2;
    return;
  }
  console.log(JSON.stringify({
    id: SKILL_SPEC.id,
    slug: SKILL_SPEC.slug,
    title: SKILL_SPEC.title,
    category: SKILL_SPEC.category,
    inputs: SKILL_SPEC.inputsRequired.map((x) => x.field),
  }, null, 2));
}

if (process.argv[1] && process.argv[1].endsWith("skill_runner.ts")) {
  runCli();
}
