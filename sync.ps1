param(
    [Parameter(Mandatory, Position = 0)]
    [string]$Name
)

$ErrorActionPreference = 'Stop'
$PSNativeCommandUseErrorActionPreference = $false

function Invoke-Git([string]$Directory, [string[]]$Arguments) {
    & git -C $Directory @Arguments
    if ($LASTEXITCODE -ne 0) {
        throw "Git failed in '$Directory' (git $($Arguments[0]), exit $LASTEXITCODE)."
    }
}

$references = Get-Content -LiteralPath (Join-Path $PSScriptRoot 'references.json') -Raw | ConvertFrom-Json
$matchesByName = @($references | Where-Object { $_.name -eq $Name })
if ($matchesByName.Count -ne 1) {
    throw "Select one reference by name. Available names are $($references.name -join ', ')."
}
$reference = $matchesByName[0]
$revision = $reference.revision
$sparsePath = if ($reference.PSObject.Properties['sparsePath']) { $reference.sparsePath }
if ($revision -cnotmatch '^[0-9a-f]{40}$' -or $reference.path -notmatch '^[a-z0-9][a-z0-9_-]*$' -or
    ($sparsePath -and $sparsePath -notmatch '^[a-z0-9][a-z0-9_-]*$')) {
    throw "Invalid revision or directory in the manifest for '$Name'."
}
$target = Join-Path $PSScriptRoot $reference.path

function Set-PinnedRevision([string]$Directory) {
    & git -C $Directory rev-parse --verify --quiet "$revision^{commit}" | Out-Null
    if ($LASTEXITCODE -ne 0) {
        $fetch = @('fetch', '--no-tags', '--no-recurse-submodules', '--depth=1')
        if ($sparsePath) { $fetch += '--filter=blob:none' }
        Invoke-Git $Directory ($fetch + @('origin', $revision))
    }
    Invoke-Git $Directory @('checkout', '--quiet', '--detach', '--no-overwrite-ignore', '--no-recurse-submodules', $revision)
    if ((Invoke-Git $Directory @('rev-parse', 'HEAD')) -cne $revision) {
        throw "The checked-out commit differs from the manifest pin for '$Name'."
    }
}

if (Test-Path -LiteralPath $target) {
    $item = Get-Item -LiteralPath $target -Force
    if (!$item.PSIsContainer -or ($item.Attributes -band [IO.FileAttributes]::ReparsePoint) -or
        !(Test-Path -LiteralPath (Join-Path $target '.git'))) {
        throw "'$target' already exists. An independent Git checkout is required here."
    }
    $root = Invoke-Git $target @('rev-parse', '--show-toplevel')
    if ((Convert-Path -LiteralPath $root) -ne (Convert-Path -LiteralPath $target)) {
        throw "'$target' belongs to a different Git worktree."
    }
    $origins = @(& git -C $target config --local --get-all remote.origin.url)
    if ($LASTEXITCODE -ne 0 -or $origins.Count -ne 1 -or $origins[0] -cne $reference.url) {
        throw "The origin of '$target' differs from references.json."
    }
    $sparseEnabled = (Invoke-Git $target @('config', '--bool', '--default', 'false', '--get', 'core.sparseCheckout')) -eq 'true'
    if ($sparseEnabled -ne [bool]$sparsePath) {
        throw "The sparse checkout configuration in '$target' differs from references.json."
    }
    if ($sparsePath) {
        $cone = Invoke-Git $target @('config', '--bool', '--default', 'false', '--get', 'core.sparseCheckoutCone')
        $directories = @(Invoke-Git $target @('sparse-checkout', 'list'))
        if ($cone -ne 'true' -or $directories.Count -ne 1 -or $directories[0] -cne $sparsePath) {
            throw "Expected '$target' to have only '$sparsePath' selected in cone mode."
        }
    }
    if (Invoke-Git $target @('status', '--porcelain', '--untracked-files=all', '--ignore-submodules=none')) {
        throw "'$target' has local changes. Save them before syncing."
    }
    if ((Invoke-Git $target @('rev-parse', 'HEAD')) -cne $revision) {
        $branch = & git -C $target symbolic-ref --quiet --short HEAD
        if ($LASTEXITCODE -eq 0) {
            throw "'$target' is on branch '$branch'. To keep that branch and switch this checkout to the pin, detach HEAD there and rerun sync."
        }
        if ($LASTEXITCODE -ne 1) { throw "Could not identify the current branch in '$target'." }
        Set-PinnedRevision $target
    }
} else {
    $stageName = '.horsemen-sync-' + [guid]::NewGuid().ToString('N')
    $stage = Join-Path $PSScriptRoot $stageName
    New-Item -ItemType Directory -Path $stage | Out-Null
    try {
        Invoke-Git $stage @('init', '--quiet')
        Invoke-Git $stage @('remote', 'add', 'origin', $reference.url)
        if ($sparsePath) {
            Invoke-Git $stage @('config', 'remote.origin.promisor', 'true')
            Invoke-Git $stage @('config', 'remote.origin.partialclonefilter', 'blob:none')
            Invoke-Git $stage @('sparse-checkout', 'set', '--cone', '--', $sparsePath)
        }
        Set-PinnedRevision $stage
        Rename-Item -LiteralPath $stage -NewName $reference.path
    } finally {
        if (Test-Path -LiteralPath $stage) {
            $leftover = Get-Item -LiteralPath $stage -Force
            if ($leftover.Parent.FullName -eq (Convert-Path -LiteralPath $PSScriptRoot) -and
                $leftover.Name -ceq $stageName -and !($leftover.Attributes -band [IO.FileAttributes]::ReparsePoint)) {
                Remove-Item -LiteralPath $leftover.FullName -Recurse -Force
            }
        }
    }
}
Write-Output "$($reference.name) is ready at $revision in '$target'."
