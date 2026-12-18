# Zero-Trust Private Admin Access with Tailscale and SSH Bastions (Truy cập quản trị nội bộ Zero-Trust với Tailscale và SSH Bastion)

> **Category / Danh mục:** Cloud, DevOps & Platform | **Repository:** `vbc-official/dvo-ssh-bastion-tailscale-access` | **License:** MIT

- **EN:** Replaces exposed public SSH ports and shared VPNs with zero-trust private access using Tailscale, AWS SSM Session Manager, or hardened SSH bastions with MFA and audit logs.
- **VI:** **Truy cập quản trị nội bộ Zero-Trust với Tailscale và SSH Bastion** - Thay thế cổng SSH công khai và VPN truyền thống bằng truy cập Zero-Trust qua Tailscale, AWS SSM Session Manager hoặc SSH bastion tăng cường kèm MFA và nhật ký kiểm toán.

---

## 1. Overview & Core Capabilities / Tổng quan & Chức năng

This bilingual SEO skill equips AI agents and practitioners with a complete, repeatable execution workflow for **Zero-Trust Private Admin Access with Tailscale and SSH Bastions** (**Truy cập quản trị nội bộ Zero-Trust với Tailscale và SSH Bastion**):
1. **Input Schema Enforcement / Kiểm tra đầu vào:** Validates 4 required input fields before execution begins.
2. **Structured 5-Step Workflow / Quy trình 5 bước chuẩn:** Guides execution from discovery and standards checks through final deliverable generation.
3. **Guardrails & Quality Gate / Kiểm soát chất lượng:** Enforces domain rules, highlights common failure modes, and provides a 4-item verification checklist.

## 2. When to Use & Sample Prompts / Khi nào sử dụng & Câu lệnh mẫu

- Production servers or databases expose port 22/3389/5432 directly to 0.0.0.0/0 on the public internet.
- Managing SSH authorized_keys across dozens of servers when engineers join or leave the team.
- Implementing Identity-Aware Proxy (IAP), Tailscale ACLs, or AWS SSM Session Manager with session recording.

**Sample Prompts (EN / VI):**
- *"Use `dvo-ssh-bastion-tailscale-access` to execute Zero-Trust Private Admin Access with Tailscale and SSH Bastions for my current project."*
- *"Áp dụng skill `dvo-ssh-bastion-tailscale-access` (Truy cập quản trị nội bộ Zero-Trust với Tailscale và SSH Bastion) cho dự án hiện tại và xuất checklist nghiệm thu."*
- *"Generate the required input template and verification checklist for Zero-Trust Private Admin Access with Tailscale and SSH Bastions."*

## 3. Core Principles & Standards / Nguyên tắc & Tiêu chuẩn

- Zero public SSH ports in production: close port 22 to 0.0.0.0/0 and require identity-authenticated private tunnels (Tailscale, SSM, or IAP).
- Authenticate users via SSO/OIDC + MFA with short-lived SSH certificates or ACLs instead of static long-lived SSH keys.
- Log every administrative session (who, when, target host, commands) to an immutable audit sink.

## 4. Required Inputs / Dữ liệu đầu vào

| Input Field | Requirement & Format |
| :--- | :--- |
| **Access Mechanism** | Tailscale (mesh + Tailscale SSH), AWS SSM Session Manager, GCP IAP, or hardened Bastion. |
| **Identity Provider** | SSO/OIDC provider (Google Workspace, Okta, GitHub, Entra ID) and MFA enforcement. |
| **Target Resources** | Private VMs, Kubernetes API servers, internal admin dashboards, and RDS/DB tunnels. |
| **ACL & Audit Policy** | Group-to-tag access matrix (SRE vs Dev vs ReadOnly) and session log retention. |

**Sample JSON Payload (`input.json`):**
```json
{
  "Access Mechanism": "<Tailscale (mesh + Tailscale SSH), AWS SSM Sessio>",
  "Identity Provider": "<SSO/OIDC provider (Google Workspace, Okta, GitHu>",
  "Target Resources": "<Private VMs, Kubernetes API servers, internal ad>",
  "ACL & Audit Policy": "<Group-to-tag access matrix (SRE vs Dev vs ReadOn>"
}
```

## 5. Step-by-Step Workflow / Quy trình thực hiện từng bước

### Step 1: Close Public Admin Ports
  - Remove 0.0.0.0/0 ingress rules for SSH (22), RDP (3389), and DB ports from cloud security groups and host firewalls.
  - Disable PasswordAuthentication and PermitRootLogin in /etc/ssh/sshd_config.

### Step 2: Deploy Identity-Backed Private Access
  - Configure Tailscale (with Tailscale SSH or subnet routers), AWS SSM Agent, or GCP IAP TCP forwarding.
  - Tie node/session authentication to the organization IdP with hardware/app MFA.

### Step 3: Define Least-Privilege ACLs and Tagging
  - Write declarative Tailscale ACLs (or IAM Session Manager policies) mapping groups (group:sre, group:backend) to tagged hosts (tag:prod-app, tag:staging).
  - Require session approval or time-bound elevation for production database access.

### Step 4: Enable Session Recording and Audit Logging
  - Enable Tailscale SSH session recording / SSM session logging to an encrypted S3 bucket or SIEM.
  - Verify offboarding a user in the IdP immediately revokes private network and SSH access.

### Step 5: Verify Break-Glass and Connectivity
  - Test access to staging/prod hosts through the zero-trust path and confirm direct public SSH times out.
  - Document a hardware-secured break-glass procedure in case the IdP or Tailscale control plane is unreachable.

## 6. Rules, Formulas & Guardrails / Quy tắc & Định mức kiểm soát

- Production SSH rule: 0.0.0.0/0 -> port 22 MUST be closed; use SSM/IAP/Tailscale or a single MFA-gated bastion.
- Never share a single SSH private key across team members; use per-user IdP identity or short-lived SSH certs.
- Keep break-glass credentials offline/hardware-backed and alert immediately if used.

## 7. Common Pitfalls & Verification Checklist / Lỗi thường gặp & Checklist nghiệm thu

### Common Pitfalls to Avoid
- [!] Locking yourself out of a cloud VM by closing port 22 before verifying SSM/Tailscale/console access works.
- [!] Granting overly broad Tailscale ACLs (* -> *:*) that let compromised developer laptops reach production databases.
- [!] Leaving SSH PasswordAuthentication yes enabled in cloud-init or drop-in /etc/ssh/sshd_config.d/ files.

### Verification Checklist
- [ ] Public SSH/DB ports closed in firewall and security groups
- [ ] Zero-trust access configured (Tailscale/SSM/IAP) with IdP + MFA
- [ ] Declarative least-privilege ACLs or IAM session policies
- [ ] Session audit logging and documented break-glass recovery procedure

## 8. Installation & Repository Layout / Hướng dẫn Cài đặt & Cấu trúc Kho

### Quick Install / Cài đặt nhanh
```bash
git clone https://github.com/vbc-official/dvo-ssh-bastion-tailscale-access.git
```

- **Antigravity Plugin:** Copy this repository into `%USERPROFILE%\.gemini\config\plugins\dvo-ssh-bastion-tailscale-access` (Windows) or `~/.gemini/config/plugins/dvo-ssh-bastion-tailscale-access` (macOS/Linux).
- **Standalone Skill (Antigravity / Claude Code / Codex / Cursor / Gemini CLI):** Copy `skills/dvo-ssh-bastion-tailscale-access/` into `.agents/skills/dvo-ssh-bastion-tailscale-access` or `.claude/skills/dvo-ssh-bastion-tailscale-access`.

### Repository Layout / Cấu trúc tệp
```text
dvo-ssh-bastion-tailscale-access/
├── SKILL.md                              # Bilingual EN/VI agent instruction specification
├── skills/dvo-ssh-bastion-tailscale-access/SKILL.md         # Plugin-compatible skill path
├── plugin.json                           # Antigravity plugin manifest
├── README.md                             # Bilingual EN/VI user & SEO guide
└── assets/icon.svg
```

## License / Giấy phép

MIT License - Copyright (c) 2026 Vietnam Enterprise Community Development Co., Ltd. (VBC).
