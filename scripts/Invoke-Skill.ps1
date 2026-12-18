<#
.SYNOPSIS
PowerShell runner for standalone skill repository dvo-ssh-bastion-tailscale-access.
#>
[CmdletBinding()]
param(
    [ValidateSet('Info', 'Checklist', 'Template', 'Validate', 'InstallLocal')]
    [string]$Mode = 'Info',
    [string]$Path = '',
    [string]$TargetDir = '.agents/skills/dvo-ssh-bastion-tailscale-access'
)

$ErrorActionPreference = 'Stop'
$SkillId = '148'
$SkillSlug = 'dvo-ssh-bastion-tailscale-access'
$RepoUrl = 'https://github.com/vbc-official/dvo-ssh-bastion-tailscale-access.git'

$RequiredInputs = @(
    @{ Field = 'Access Mechanism'; Detail = 'Tailscale (mesh + Tailscale SSH), AWS SSM Session Manager, GCP IAP, or hardened Bastion.' },
    @{ Field = 'Identity Provider'; Detail = 'SSO/OIDC provider (Google Workspace, Okta, GitHub, Entra ID) and MFA enforcement.' },
    @{ Field = 'Target Resources'; Detail = 'Private VMs, Kubernetes API servers, internal admin dashboards, and RDS/DB tunnels.' },
    @{ Field = 'ACL & Audit Policy'; Detail = 'Group-to-tag access matrix (SRE vs Dev vs ReadOnly) and session log retention.' }
)
$Checklist = @(
    'Public SSH/DB ports closed in firewall and security groups',
    'Zero-trust access configured (Tailscale/SSM/IAP) with IdP + MFA',
    'Declarative least-privilege ACLs or IAM session policies',
    'Session audit logging and documented break-glass recovery procedure'
)

switch ($Mode) {
    'Info' {
        [PSCustomObject]@{
            Id = $SkillId
            Slug = $SkillSlug
            Title = 'Zero-Trust Private Admin Access with Tailscale and SSH Bastions'
            Category = 'Cloud, DevOps & Platform'
            RequiredInputs = $RequiredInputs.Count
            ChecklistItems = $Checklist.Count
            CloneCommand = "git clone $RepoUrl $TargetDir"
        } | Format-List
    }
    'Checklist' {
        for ($i = 0; $i -lt $Checklist.Count; $i++) {
            Write-Output ("{0}. [ ] {1}" -f ($i + 1), $Checklist[$i])
        }
    }
    'Template' {
        $outPath = if ($Path) { $Path } else { "$SkillSlug-input.json" }
        $tpl = [ordered]@{}
        foreach ($item in $RequiredInputs) { $tpl[$item.Field] = '' }
        $tpl | ConvertTo-Json -Depth 4 | Set-Content -Path $outPath -Encoding UTF8
        Write-Output "Created template at $outPath"
    }
    'Validate' {
        if (-not $Path -or -not (Test-Path $Path)) { throw "Provide an existing JSON file via -Path." }
        $payload = Get-Content -Path $Path -Raw -Encoding UTF8 | ConvertFrom-Json
        $missing = @()
        $present = @()
        foreach ($item in $RequiredInputs) {
            $f = $item.Field
            $val = $payload.$f
            if ($null -eq $val -or [string]::IsNullOrWhiteSpace([string]$val)) { $missing += $f } else { $present += $f }
        }
        [PSCustomObject]@{ Skill = $SkillSlug; Ready = ($missing.Count -eq 0); Present = $present; Missing = $missing } | ConvertTo-Json -Depth 4
        if ($missing.Count -gt 0) { exit 2 }
    }
    'InstallLocal' {
        git clone $RepoUrl $TargetDir
    }
}
