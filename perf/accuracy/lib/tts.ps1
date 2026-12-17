# Tạo tệp WAV (PCM 16 kHz, 16 bit, mono) bằng giọng Windows (System.Speech) từ một tệp JSON liệt kê [{text, file, voice}].
# Dùng bởi make-tts-samples.py:  powershell -File lib/tts.ps1 -Manifest <manifest.json>
param([Parameter(Mandatory = $true)][string]$Manifest)
Add-Type -AssemblyName System.Speech
$items = Get-Content -Raw -Encoding UTF8 $Manifest | ConvertFrom-Json
$fmt = New-Object System.Speech.AudioFormat.SpeechAudioFormatInfo(16000, [System.Speech.AudioFormat.AudioBitsPerSample]::Sixteen, [System.Speech.AudioFormat.AudioChannel]::Mono)
foreach ($it in $items) {
    $s = New-Object System.Speech.Synthesis.SpeechSynthesizer
    $s.SelectVoice($it.voice)
    $s.Rate = 0
    $s.SetOutputToWaveFile($it.file, $fmt)
    $s.Speak($it.text)
    $s.Dispose()
}
Write-Host ("Đã tạo {0} tệp WAV" -f @($items).Count)
