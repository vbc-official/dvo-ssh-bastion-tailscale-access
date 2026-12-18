#!/usr/bin/env python3
"""Python runner and input validator for dvo-ssh-bastion-tailscale-access."""

import argparse
import json
import sys
from pathlib import Path
from typing import Any, Dict, List

SKILL_SPEC: Dict[str, Any] = json.loads(r"""{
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
}""")


def build_template() -> Dict[str, str]:
    """Create starter JSON keyed by every required field."""
    return {item["field"]: "" for item in SKILL_SPEC["inputsRequired"]}


def validate_payload(payload: Dict[str, Any]) -> Dict[str, Any]:
    """Validate input JSON against required fields."""
    missing: List[str] = []
    present: List[str] = []
    for item in SKILL_SPEC["inputsRequired"]:
        field = item["field"]
        val = payload.get(field)
        if val is None or (isinstance(val, str) and not val.strip()):
            missing.append(field)
        else:
            present.append(field)
    total = len(SKILL_SPEC["inputsRequired"])
    score = round((len(present) / total) * 100, 1) if total else 100.0
    return {
        "skill": SKILL_SPEC["slug"],
        "ready": len(missing) == 0,
        "readinessPercent": score,
        "presentFields": present,
        "missingFields": missing,
    }


def render_runbook(payload: Dict[str, Any]) -> str:
    """Render structured Markdown runbook from supplied inputs."""
    lines = [
        f"# Runbook: [{SKILL_SPEC['id']}] {SKILL_SPEC['title']}",
        f"- Category: {SKILL_SPEC['category']}",
        "",
        "## Provided Inputs",
    ]
    for item in SKILL_SPEC["inputsRequired"]:
        field = item["field"]
        lines.append(f"- **{field}**: {payload.get(field, '<missing>')}")
    lines.append("")
    lines.append("## Workflow Steps")
    for idx, step in enumerate(SKILL_SPEC["workflowSteps"], start=1):
        lines.append(f"{idx}. **{step['stepTitle']}**")
        for act in step["actions"]:
            lines.append(f"   - {act}")
    lines.append("")
    lines.append("## Checklist")
    for chk in SKILL_SPEC["checklist"]:
        lines.append(f"- [ ] {chk}")
    return "\n".join(lines)


def main() -> int:
    parser = argparse.ArgumentParser(description=f"Runner for {SKILL_SPEC['slug']}")
    parser.add_argument("--info", action="store_true")
    parser.add_argument("--checklist", action="store_true")
    parser.add_argument("--template", metavar="FILE")
    parser.add_argument("--validate", metavar="FILE")
    parser.add_argument("--runbook", metavar="FILE")
    args = parser.parse_args()

    if args.template:
        out_path = Path(args.template)
        out_path.write_text(json.dumps(build_template(), indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        print(f"Wrote starter input template to {out_path}")
        return 0
    if args.validate:
        data = json.loads(Path(args.validate).read_text(encoding="utf-8"))
        report = validate_payload(data)
        print(json.dumps(report, indent=2, ensure_ascii=False))
        return 0 if report["ready"] else 2
    if args.runbook:
        data = json.loads(Path(args.runbook).read_text(encoding="utf-8"))
        print(render_runbook(data))
        return 0
    if args.checklist:
        for idx, chk in enumerate(SKILL_SPEC["checklist"], start=1):
            print(f"{idx}. [ ] {chk}")
        return 0

    print(json.dumps({
        "id": SKILL_SPEC["id"],
        "slug": SKILL_SPEC["slug"],
        "title": SKILL_SPEC["title"],
        "category": SKILL_SPEC["category"],
        "requiredInputCount": len(SKILL_SPEC["inputsRequired"]),
        "workflowStepCount": len(SKILL_SPEC["workflowSteps"]),
    }, indent=2, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    sys.exit(main())
