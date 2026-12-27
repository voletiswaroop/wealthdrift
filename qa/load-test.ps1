param(
  [Parameter(Mandatory = $true)][string]$Url,
  [Parameter(Mandatory = $true)][int]$RequestsPerSecond,
  [Parameter(Mandatory = $true)][int]$DurationSeconds
)

$ErrorActionPreference = 'Stop'
$source = @'
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Linq;
using System.Net;
using System.Net.Http;
using System.Threading.Tasks;

public sealed class WealthdriftLoadSample
{
    public int? StatusCode { get; set; }
    public long Milliseconds { get; set; }
    public long Bytes { get; set; }
    public string Error { get; set; }
}

public static class WealthdriftLoadProbe
{
    private static async Task<WealthdriftLoadSample> Send(HttpClient client, string url)
    {
        var timer = Stopwatch.StartNew();
        try
        {
            using var response = await client.GetAsync(url, HttpCompletionOption.ResponseHeadersRead);
            var payload = await response.Content.ReadAsByteArrayAsync();
            timer.Stop();
            return new WealthdriftLoadSample { StatusCode = (int)response.StatusCode, Milliseconds = timer.ElapsedMilliseconds, Bytes = payload.LongLength };
        }
        catch (Exception error)
        {
            timer.Stop();
            return new WealthdriftLoadSample { Milliseconds = timer.ElapsedMilliseconds, Error = error.GetType().Name + ": " + error.Message };
        }
    }

    public static async Task<WealthdriftLoadSample[]> Run(string url, int requestsPerSecond, int durationSeconds)
    {
        var handler = new SocketsHttpHandler { MaxConnectionsPerServer = Math.Max(64, Math.Min(requestsPerSecond * 2, 4096)), PooledConnectionLifetime = TimeSpan.FromMinutes(2) };
        using var client = new HttpClient(handler) { Timeout = TimeSpan.FromSeconds(30) };
        client.DefaultRequestHeaders.UserAgent.ParseAdd("Wealthdrift-QA-LoadProbe/1.0");
        var requests = new List<Task<WealthdriftLoadSample>>(requestsPerSecond * durationSeconds);
        for (var second = 0; second < durationSeconds; second++)
        {
            var start = Stopwatch.GetTimestamp();
            for (var request = 0; request < requestsPerSecond; request++) requests.Add(Send(client, url));
            var elapsed = Stopwatch.GetElapsedTime(start);
            if (elapsed < TimeSpan.FromSeconds(1)) await Task.Delay(TimeSpan.FromSeconds(1) - elapsed);
        }
        return await Task.WhenAll(requests);
    }
}
'@

if (-not ('WealthdriftLoadProbe' -as [type])) {
  Add-Type -TypeDefinition $source -Language CSharp
}

$started = [DateTimeOffset]::UtcNow
$timer = [Diagnostics.Stopwatch]::StartNew()
$samples = [WealthdriftLoadProbe]::Run($Url, $RequestsPerSecond, $DurationSeconds).GetAwaiter().GetResult()
$timer.Stop()
$latencies = @($samples | Where-Object { $null -ne $_.StatusCode } | ForEach-Object { $_.Milliseconds } | Sort-Object)
$success = @($samples | Where-Object { $_.StatusCode -ge 200 -and $_.StatusCode -lt 400 }).Count
$errors = @($samples | Where-Object { $null -eq $_.StatusCode }).Count
$nonSuccess = @($samples | Where-Object { $null -ne $_.StatusCode -and ($_.StatusCode -lt 200 -or $_.StatusCode -ge 400) }).Count
$percentile = { param([double]$Percent) if ($latencies.Count) { $latencies[[Math]::Min($latencies.Count - 1, [Math]::Ceiling($Percent * $latencies.Count) - 1)] } else { $null } }
[pscustomobject]@{
  Url = $Url
  StartedUtc = $started.ToString('o')
  OfferedRequestsPerSecond = $RequestsPerSecond
  DurationSeconds = $DurationSeconds
  OfferedRequests = $RequestsPerSecond * $DurationSeconds
  CompletedResponses = $samples.Count - $errors
  SuccessfulResponses = $success
  NonSuccessResponses = $nonSuccess
  TransportErrors = $errors
  ActualRequestsPerSecond = [Math]::Round($samples.Count / $timer.Elapsed.TotalSeconds, 2)
  ElapsedSeconds = [Math]::Round($timer.Elapsed.TotalSeconds, 2)
  P50Milliseconds = & $percentile 0.50
  P95Milliseconds = & $percentile 0.95
  P99Milliseconds = & $percentile 0.99
  MaxMilliseconds = if ($latencies.Count) { $latencies[-1] } else { $null }
  ResponseBytesTotal = ($samples | Measure-Object -Property Bytes -Sum).Sum
  ErrorSamples = @($samples | Where-Object { $_.Error } | Select-Object -First 5 -ExpandProperty Error)
} | ConvertTo-Json -Depth 5
