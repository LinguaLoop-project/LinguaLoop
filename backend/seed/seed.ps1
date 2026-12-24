# Nạp dữ liệu mẫu vào Postgres. Cần backend đã chạy một lần để Flyway tạo schema.
#   .\seed\seed.ps1                       nạp tất cả: lessons, dictionary, vocabulary
#   .\seed\seed.ps1 lessons dictionary    chỉ nạp các phần được nêu
# Mặc định nạp vào container "postgres" của compose.yaml; đặt $env:DATABASE_URL để nạp DB khác (cần psql).
# Chạy lại an toàn: mọi câu INSERT đều có ON CONFLICT.
# Lưu UTF-8 có BOM: Windows PowerShell 5.1 đọc tệp .ps1 không BOM bằng bảng mã ANSI nên chữ có dấu bị vỡ.
$ErrorActionPreference = "Stop"
$here = $PSScriptRoot
$compose = Join-Path $here "..\compose.yaml"
$env:PGCLIENTENCODING = "UTF8"

# Mỗi phần: các tệp nạp theo thứ tự, và câu SQL kiểm tra chữ ngoài ASCII (tiếng Việt, IPA) còn nguyên sau khi nạp.
$datasets = [ordered]@{
    lessons    = @{
        files = @("lessons-1-topics-and-lessons.sql.gz", "lessons-2-sentences.sql.gz")
        check = "SELECT count(*) FROM sentences WHERE text_vi ~ '[^\x01-\x7f]' AND ipa_us ~ '[^\x01-\x7f]'"
    }
    dictionary = @{
        files = @("dictionary-words.sql.gz", "dictionary-pos-pronunciations.sql.gz")
        check = "SELECT count(*) FROM dictionary_words WHERE meanings::text ~ '[^\x01-\x7f]'"
    }
    vocabulary = @{
        files = @("vocabulary-decks.sql.gz")
        check = "SELECT count(*) FROM vocab_cards WHERE meaning_vi ~ '[^\x01-\x7f]' AND ipa_us ~ '[^\x01-\x7f]'"
    }
}

$parts = if ($args.Count -gt 0) { $args } else { @($datasets.Keys) }
foreach ($part in $parts) {
    if (-not $datasets.Contains($part)) { throw "Không có phần '$part'. Chọn: lessons, dictionary, vocabulary" }
}

function Invoke-Sql([string[]]$psqlArgs) {
    if ($env:DATABASE_URL) {
        psql $env:DATABASE_URL @psqlArgs
    } else {
        docker compose -f $compose exec -T -e PGCLIENTENCODING=UTF8 postgres psql -U lingualoop -d lingualoop @psqlArgs
    }
}

function Import-SeedFile([string]$name) {
    Write-Host "Nạp $name ..."
    $tmp = Join-Path ([IO.Path]::GetTempPath()) ([IO.Path]::GetFileNameWithoutExtension($name))
    $in = [IO.File]::OpenRead((Join-Path $here $name))
    $gz = New-Object IO.Compression.GZipStream($in, [IO.Compression.CompressionMode]::Decompress)
    $out = [IO.File]::Create($tmp)
    $gz.CopyTo($out); $out.Close(); $gz.Close(); $in.Close()
    $remote = "/tmp/" + [IO.Path]::GetFileName($tmp)
    try {
        if ($env:DATABASE_URL) {
            psql $env:DATABASE_URL -v ON_ERROR_STOP=1 -q -f $tmp
        } else {
            # Không đưa dữ liệu qua pipe của PowerShell: 5.1 mã hoá pipe bằng ASCII khi chưa chỉnh $OutputEncoding, làm mọi
            # chữ có dấu và IPA thành "?" mà không báo lỗi gì. Chép tệp vào container rồi psql -f ngay trong đó.
            docker compose -f $compose cp $tmp "postgres:$remote"
            if ($LASTEXITCODE -ne 0) { throw "Không chép được $name vào container" }
            docker compose -f $compose exec -T -e PGCLIENTENCODING=UTF8 postgres psql -U lingualoop -d lingualoop -v ON_ERROR_STOP=1 -q -f $remote
        }
        if ($LASTEXITCODE -ne 0) { throw "psql thất bại ($name)" }
    } finally {
        Remove-Item $tmp -ErrorAction SilentlyContinue
        if (-not $env:DATABASE_URL) {
            docker compose -f $compose exec -T postgres rm -f $remote 2>$null | Out-Null
        }
    }
}

foreach ($part in $parts) {
    foreach ($name in $datasets[$part].files) { Import-SeedFile $name }
    # Mã hoá hỏng giữa đường thì chữ có dấu thành "?" mà psql vẫn báo thành công, nên phải tự kiểm tra.
    $ok = Invoke-Sql @("-At", "-c", $datasets[$part].check)
    if ([int]($ok | Select-Object -First 1) -le 0) {
        throw "Phần $part đã nạp nhưng mất hết ký tự ngoài ASCII (tiếng Việt, IPA): bị hỏng mã hoá."
    }
}
Write-Host "Xong."
