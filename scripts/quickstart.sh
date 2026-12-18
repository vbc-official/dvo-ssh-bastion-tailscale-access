#!/usr/bin/env bash
set -euo pipefail

SKILL_ID="148"
SKILL_SLUG="dvo-ssh-bastion-tailscale-access"
REPO_URL="https://github.com/vbc-official/dvo-ssh-bastion-tailscale-access.git"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

show_help() {
  cat <<EOF
Usage: bash scripts/quickstart.sh [--info | --inputs | --checklist | --template FILE | --validate FILE | --install DIR]
Skill: [${SKILL_ID}] ${SKILL_SLUG}
EOF
}

show_info() {
  printf 'Skill ID: %s\n' "${SKILL_ID}"
  printf 'Slug:     %s\n' "${SKILL_SLUG}"
  printf 'Repo:     %s\n' "${REPO_URL}"
}

show_inputs() {
  printf 'Required inputs for %s:\n' "${SKILL_SLUG}"
  printf '  - %s: %s\n' "Access Mechanism" "Tailscale (mesh + Tailscale SSH), AWS SSM Session Manager, GCP IAP, or hardened Bastion."
  printf '  - %s: %s\n' "Identity Provider" "SSO/OIDC provider (Google Workspace, Okta, GitHub, Entra ID) and MFA enforcement."
  printf '  - %s: %s\n' "Target Resources" "Private VMs, Kubernetes API servers, internal admin dashboards, and RDS/DB tunnels."
  printf '  - %s: %s\n' "ACL & Audit Policy" "Group-to-tag access matrix (SRE vs Dev vs ReadOnly) and session log retention."
}

show_checklist() {
  printf 'Verification checklist for %s:\n' "${SKILL_SLUG}"
  printf '%s\n' "1. [ ] Public SSH/DB ports closed in firewall and security groups"
  printf '%s\n' "2. [ ] Zero-trust access configured (Tailscale/SSM/IAP) with IdP + MFA"
  printf '%s\n' "3. [ ] Declarative least-privilege ACLs or IAM session policies"
  printf '%s\n' "4. [ ] Session audit logging and documented break-glass recovery procedure"
}

MODE="${1:---info}"
case "${MODE}" in
  --help|-h) show_help ;;
  --info) show_info ;;
  --inputs) show_inputs ;;
  --checklist) show_checklist ;;
  --template)
    OUT_FILE="${2:-input-template.json}"
    if command -v python >/dev/null 2>&1; then python "${SCRIPT_DIR}/run_skill.py" --template "${OUT_FILE}"; else node "${SCRIPT_DIR}/validate_skill.js" --template "${OUT_FILE}"; fi
    ;;
  --validate)
    IN_FILE="${2:?Missing input JSON file path}"
    if command -v python >/dev/null 2>&1; then python "${SCRIPT_DIR}/run_skill.py" --validate "${IN_FILE}"; else node "${SCRIPT_DIR}/validate_skill.js" --validate "${IN_FILE}"; fi
    ;;
  --install)
    TARGET_DIR="${2:-.agents/skills/${SKILL_SLUG}}"
    git clone "${REPO_URL}" "${TARGET_DIR}"
    ;;
  *)
    show_help
    exit 1
    ;;
esac
