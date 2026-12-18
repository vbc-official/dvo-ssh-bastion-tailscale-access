---
name: dvo-ssh-bastion-tailscale-access
description: >-
  Use when: Production servers or databases expose port 22/3389/5432 directly to 0.0.0.0/0 on the public internet. Replaces exposed public SSH ports and shared VPNs with zero-trust private access using Tailscale, AWS SSM Session Manager, or hardened SSH bastions with MFA and audit logs. Produces: Public SSH/DB ports closed in firewall and security groups. | Kích hoạt khi cần: Truy cập quản trị nội bộ Zero-Trust với Tailscale và SSH Bastion - Thay thế cổng SSH công khai và VPN truyền thống bằng truy cập Zero-Trust qua Tailscale, AWS SSM Session Manager hoặc SSH bastion tăng cường kèm MFA và nhật ký kiểm toán..
---

# Zero-Trust Private Admin Access with Tailscale and SSH Bastions (Truy cập quản trị nội bộ Zero-Trust với Tailscale và SSH Bastion)

> **Language Rule / Quy tắc ngôn ngữ:** Respond in the user's language (English or Vietnamese) or bilingually when requested.
> **Category / Danh mục:** Cloud, DevOps & Platform | **Repository:** `vbc-official/dvo-ssh-bastion-tailscale-access`
> **VI Summary:** Thay thế cổng SSH công khai và VPN truyền thống bằng truy cập Zero-Trust qua Tailscale, AWS SSM Session Manager hoặc SSH bastion tăng cường kèm MFA và nhật ký kiểm toán.

## 1. When to Use / Khi nào kích hoạt
- Production servers or databases expose port 22/3389/5432 directly to 0.0.0.0/0 on the public internet.
- Managing SSH authorized_keys across dozens of servers when engineers join or leave the team.
- Implementing Identity-Aware Proxy (IAP), Tailscale ACLs, or AWS SSM Session Manager with session recording.

## 2. Core Principles & Standards / Nguyên tắc & Tiêu chuẩn
- Zero public SSH ports in production: close port 22 to 0.0.0.0/0 and require identity-authenticated private tunnels (Tailscale, SSM, or IAP).
- Authenticate users via SSO/OIDC + MFA with short-lived SSH certificates or ACLs instead of static long-lived SSH keys.
- Log every administrative session (who, when, target host, commands) to an immutable audit sink.

## 3. Required Inputs / Dữ liệu đầu vào
| Input Field | Requirement & Format |
| :--- | :--- |
| **Access Mechanism** | Tailscale (mesh + Tailscale SSH), AWS SSM Session Manager, GCP IAP, or hardened Bastion. |
| **Identity Provider** | SSO/OIDC provider (Google Workspace, Okta, GitHub, Entra ID) and MFA enforcement. |
| **Target Resources** | Private VMs, Kubernetes API servers, internal admin dashboards, and RDS/DB tunnels. |
| **ACL & Audit Policy** | Group-to-tag access matrix (SRE vs Dev vs ReadOnly) and session log retention. |

## 4. Step-by-Step Workflow / Quy trình thực hiện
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

## 5. Rules, Formulas & Guardrails / Quy tắc kiểm soát
- Production SSH rule: 0.0.0.0/0 -> port 22 MUST be closed; use SSM/IAP/Tailscale or a single MFA-gated bastion.
- Never share a single SSH private key across team members; use per-user IdP identity or short-lived SSH certs.
- Keep break-glass credentials offline/hardware-backed and alert immediately if used.

## 6. Common Pitfalls & Verification Checklist / Lỗi thường gặp & Checklist nghiệm thu
### Common Pitfalls to Avoid
- [!] Locking yourself out of a cloud VM by closing port 22 before verifying SSM/Tailscale/console access works.
- [!] Granting overly broad Tailscale ACLs (* -> *:*) that let compromised developer laptops reach production databases.
- [!] Leaving SSH PasswordAuthentication yes enabled in cloud-init or drop-in /etc/ssh/sshd_config.d/ files.

### Verification Checklist
- [ ] Public SSH/DB ports closed in firewall and security groups
- [ ] Zero-trust access configured (Tailscale/SSM/IAP) with IdP + MFA
- [ ] Declarative least-privilege ACLs or IAM session policies
- [ ] Session audit logging and documented break-glass recovery procedure
