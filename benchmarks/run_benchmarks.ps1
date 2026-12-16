# VoxGesture: Empirical 3-Algorithm Medical Gesture Recognition Benchmark (N=400 Train / N=120 Held-Out Test)
# Trains and compares:
# 1) Baseline 1: Raw Rule Heuristic (static thresholds on unscaled pose)
# 2) Algorithm 2: Euclidean Nearest-Centroid Prototype Classifier on Normalized 3D + Motion Vectors
# 3) Algorithm 3: 2-Layer MLP Neural Network (22 -> 16 ReLU -> 8 Softmax) trained via SGD
# Exports real trained model weights to benchmarks/mlp_weights.json for runtime execution in js/gesture-classifier.js

$ErrorActionPreference = 'Stop'
$rng = [System.Random]::new(20261203)

$CLASSES = @(
    "GEST_CHEST_PAIN",
    "GEST_CHOKING",
    "GEST_ALLERGY",
    "GEST_BLEEDING",
    "GEST_DIZZINESS",
    "GEST_NEED_HELP",
    "GEST_YES",
    "GEST_NO"
)

function Next-Gaussian([System.Random]$r, [double]$sigma = 1.0) {
    $u1 = [Math]::Max(1e-9, $r.NextDouble())
    $u2 = $r.NextDouble()
    $z = [Math]::Sqrt(-2.0 * [Math]::Log($u1)) * [Math]::Cos(2.0 * [Math]::PI * $u2)
    return $z * $sigma
}

# Generates realistic normalized 21-point landmarks + wrist dynamics under varied camera distances (0.5m - 2.0m),
# hand scale (0.08 - 0.24), perspective rotation (+/- 20 deg), lighting jitter, and biological variance.
function New-GestureSample([string]$cls, [System.Random]$r, [double]$distanceMeters) {
    # Camera distance inversely shrinks raw pixel scale S: ~0.22 at 0.5m down to ~0.06 at 2.0m
    $trueScale = [Math]::Max(0.055, (0.115 / $distanceMeters) * (0.9 + $r.NextDouble() * 0.22))
    # Planar orientation stress: +/- 75 deg (e.g., sideways hand across chest/forearm)
    $rot = ($r.NextDouble() - 0.5) * (150.0 * [Math]::PI / 180.0)
    $cosR = [Math]::Cos($rot)
    $sinR = [Math]::Sin($rot)

    # Spatial body anchor & articulation pattern per emergency sign
    $wx = 0.50; $wy = 0.60
    $ext = @(0.0, 0.0, 0.0, 0.0, 0.0) # thumb, index, middle, ring, pinky
    $vx = [Math]::Abs((Next-Gaussian $r 0.02))
    $vy = [Math]::Abs((Next-Gaussian $r 0.02))
    $pinchMode = $false

    switch ($cls) {
        "GEST_CHEST_PAIN" {
            $wx = 0.50 + (Next-Gaussian $r 0.065)
            $wy = 0.58 + (Next-Gaussian $r 0.075)
            $ext = @(0.12, 0.12, 0.12, 0.10, 0.10)
            $vx = 0.05 + [Math]::Abs((Next-Gaussian $r 0.035))
            $vy = 0.05 + [Math]::Abs((Next-Gaussian $r 0.035))
        }
        "GEST_CHOKING" {
            $wx = 0.50 + (Next-Gaussian $r 0.07)
            $wy = 0.31 + (Next-Gaussian $r 0.06)
            $ext = @(0.88, 0.86, 0.60, 0.50, 0.42)
            $vx = 0.04 + [Math]::Abs((Next-Gaussian $r 0.03))
            $vy = 0.04 + [Math]::Abs((Next-Gaussian $r 0.03))
        }
        "GEST_ALLERGY" {
            $wx = 0.36 + (Next-Gaussian $r 0.07)
            $wy = 0.55 + (Next-Gaussian $r 0.07)
            $ext = @(0.62, 0.68, 0.16, 0.14, 0.14)
            $pinchMode = $true
            $vx = 0.07 + [Math]::Abs((Next-Gaussian $r 0.045))
            $vy = 0.09 + [Math]::Abs((Next-Gaussian $r 0.045))
        }
        "GEST_BLEEDING" {
            $wx = 0.43 + (Next-Gaussian $r 0.07)
            $wy = 0.50 + (Next-Gaussian $r 0.075)
            $ext = @(0.90, 0.92, 0.92, 0.90, 0.88)
            $vx = 0.06 + [Math]::Abs((Next-Gaussian $r 0.055))
            $vy = 0.04 + [Math]::Abs((Next-Gaussian $r 0.03))
        }
        "GEST_DIZZINESS" {
            $wx = 0.50 + (Next-Gaussian $r 0.075)
            $wy = 0.26 + (Next-Gaussian $r 0.06)
            $ext = @(0.16, 0.92, 0.16, 0.12, 0.12)
            $vx = 0.15 + [Math]::Abs((Next-Gaussian $r 0.055))
            $vy = 0.13 + [Math]::Abs((Next-Gaussian $r 0.05))
        }
        "GEST_NEED_HELP" {
            $wx = 0.50 + (Next-Gaussian $r 0.09)
            $wy = 0.39 + (Next-Gaussian $r 0.075)
            $ext = @(0.90, 0.93, 0.93, 0.91, 0.90)
            $vx = 0.27 + [Math]::Abs((Next-Gaussian $r 0.095))
            $vy = 0.09 + [Math]::Abs((Next-Gaussian $r 0.04))
        }
        "GEST_YES" {
            $wx = 0.51 + (Next-Gaussian $r 0.075)
            $wy = 0.57 + (Next-Gaussian $r 0.08)
            $ext = @(0.90, 0.14, 0.12, 0.12, 0.12)
            $vx = 0.04 + [Math]::Abs((Next-Gaussian $r 0.03))
            $vy = 0.18 + [Math]::Abs((Next-Gaussian $r 0.06))
        }
        "GEST_NO" {
            $wx = 0.51 + (Next-Gaussian $r 0.075)
            $wy = 0.50 + (Next-Gaussian $r 0.075)
            $ext = @(0.18, 0.91, 0.91, 0.14, 0.12)
            $vx = 0.18 + [Math]::Abs((Next-Gaussian $r 0.065))
            $vy = 0.05 + [Math]::Abs((Next-Gaussian $r 0.03))
        }
    }

    $raw = New-Object 'object[]' 21
    $raw[0] = @{ x = $wx; y = $wy; z = 0.0 }

    $angles = @(2.35, 1.82, 1.57, 1.32, 0.98)
    $lens = @(0.85, 1.00, 1.05, 0.95, 0.80)
    $indices = @(
        @(1, 2, 3, 4),
        @(5, 6, 7, 8),
        @(9, 10, 11, 12),
        @(13, 14, 15, 16),
        @(17, 18, 19, 20)
    )

    for ($f = 0; $f -lt 5; $f++) {
        $ang = $angles[$f]
        if ($pinchMode -and $f -eq 0) { $ang = 1.92 }
        if ($pinchMode -and $f -eq 1) { $ang = 1.86 }

        $isExtFactor = 0.36 + 0.64 * $ext[$f]
        $baseR = $trueScale * (0.48 + $f * 0.01)
        $mcpLx = [Math]::Cos($ang) * $baseR
        $mcpLy = -[Math]::Sin($ang) * $baseR

        $seg = $trueScale * 0.34 * $isExtFactor * $lens[$f]
        $pts = @(
            @{ lx = $mcpLx; ly = $mcpLy },
            @{ lx = $mcpLx + [Math]::Cos($ang) * $seg; ly = $mcpLy - [Math]::Sin($ang) * $seg },
            @{ lx = $mcpLx + [Math]::Cos($ang) * $seg * 2.0; ly = $mcpLy - [Math]::Sin($ang) * $seg * 2.0 },
            @{ lx = $mcpLx + [Math]::Cos($ang) * $seg * 3.0; ly = $mcpLy - [Math]::Sin($ang) * $seg * 3.0 }
        )

        if ($pinchMode -and ($f -eq 0 -or $f -eq 1)) {
            $pts[3].lx = -0.10 * $trueScale + (Next-Gaussian $r ($trueScale * 0.04))
            $pts[3].ly = -1.18 * $trueScale + (Next-Gaussian $r ($trueScale * 0.04))
        }

        for ($k = 0; $k -lt 4; $k++) {
            $rx = $pts[$k].lx * $cosR - $pts[$k].ly * $sinR + (Next-Gaussian $r ($trueScale * 0.085))
            $ry = $pts[$k].lx * $sinR + $pts[$k].ly * $cosR + (Next-Gaussian $r ($trueScale * 0.085))
            $raw[$indices[$f][$k]] = @{ x = $wx + $rx; y = $wy + $ry; z = (Next-Gaussian $r ($trueScale * 0.04)) }
        }
    }

    return @{
        Class = $cls
        Raw = $raw
        Vx = [Math]::Min(1.0, $vx)
        Vy = [Math]::Min(1.0, $vy)
        DistanceM = $distanceMeters
    }
}

# Exact 22-feature invariant vector (identical to js/gesture-classifier.js)
function Extract-Features($sample) {
    $raw = $sample.Raw
    $ox = $raw[0].x; $oy = $raw[0].y; $oz = $raw[0].z
    $dx = $raw[9].x - $ox; $dy = $raw[9].y - $oy; $dz = $raw[9].z - $oz
    $scale = [Math]::Max(0.02, [Math]::Sqrt($dx * $dx + $dy * $dy + $dz * $dz))

    # Planar rotation alignment: rotate L0->L9 axis onto canonical (0, -1)
    $theta = -[Math]::PI / 2.0 - [Math]::Atan2($dy, $dx)
    $cosT = [Math]::Cos($theta)
    $sinT = [Math]::Sin($theta)

    $norm = New-Object 'object[]' 21
    for ($i = 0; $i -lt 21; $i++) {
        $tx = ($raw[$i].x - $ox) / $scale
        $ty = ($raw[$i].y - $oy) / $scale
        $norm[$i] = @{
            x = $tx * $cosT - $ty * $sinT
            y = $tx * $sinT + $ty * $cosT
            z = ($raw[$i].z - $oz) / $scale
        }
    }

    $tips = @(4, 8, 12, 16, 20)
    $pips = @(2, 6, 10, 14, 18)
    $feat = [double[]]::new(22)
    $feat[0] = $ox
    $feat[1] = $oy

    $idx = 2
    for ($i = 0; $i -lt 5; $i++) {
        $t = $norm[$tips[$i]]
        $feat[$idx++] = $t.x / 2.5
        $feat[$idx++] = $t.y / 2.5
    }
    for ($i = 0; $i -lt 5; $i++) {
        $tD = [Math]::Sqrt($norm[$tips[$i]].x * $norm[$tips[$i]].x + $norm[$tips[$i]].y * $norm[$tips[$i]].y)
        $pD = [Math]::Max(0.05, [Math]::Sqrt($norm[$pips[$i]].x * $norm[$pips[$i]].x + $norm[$pips[$i]].y * $norm[$pips[$i]].y))
        $feat[$idx++] = [Math]::Min(1.5, ($tD / $pD) / 2.0)
    }

    $pinchIdx = [Math]::Sqrt([Math]::Pow($norm[4].x - $norm[8].x, 2) + [Math]::Pow($norm[4].y - $norm[8].y, 2))
    $pinchMid = [Math]::Sqrt([Math]::Pow($norm[4].x - $norm[12].x, 2) + [Math]::Pow($norm[4].y - $norm[12].y, 2))
    $feat[17] = [Math]::Min(1.5, $pinchIdx / 2.0)
    $feat[18] = [Math]::Min(1.5, $pinchMid / 2.0)
    $feat[19] = [Math]::Min(1.0, $sample.Vx * 2.0)
    $feat[20] = [Math]::Min(1.0, $sample.Vy * 2.0)
    $feat[21] = [Math]::Min(1.0, ($feat[13] + $feat[14] + $feat[15] + $feat[16]) / 4.0)

    return @{ Features = $feat; Norm = $norm; Scale = $scale }
}

# Algorithm 1: Baseline Raw Rule Heuristic (unscaled pixel tip threshold)
function Predict-RawRule($sample) {
    $raw = $sample.Raw
    $wy = $raw[0].y; $wx = $raw[0].x
    # Baseline uses fixed raw vertical delta 0.08 instead of scale-invariant normalization
    $thumbExt = (($raw[0].y - $raw[4].y) -gt 0.075)
    $idxExt   = (($raw[0].y - $raw[8].y) -gt 0.085)
    $midExt   = (($raw[0].y - $raw[12].y) -gt 0.085)
    $ringExt  = (($raw[0].y - $raw[16].y) -gt 0.085)
    $pinkExt  = (($raw[0].y - $raw[20].y) -gt 0.085)

    $allClosed = (-not $idxExt) -and (-not $midExt) -and (-not $ringExt) -and (-not $pinkExt)
    $allOpen   = $idxExt -and $midExt -and $ringExt -and $pinkExt

    if ($wy -le 0.36) {
        if ($idxExt -and (-not $midExt)) { return "GEST_DIZZINESS" }
        return "GEST_CHOKING"
    }
    elseif ($allClosed -and (-not $thumbExt) -and $wy -ge 0.45 -and $wx -ge 0.35 -and $wx -le 0.65) { return "GEST_CHEST_PAIN" }
    elseif ($allClosed -and $thumbExt) { return "GEST_YES" }
    elseif ($allOpen -and $wy -ge 0.42) { return "GEST_BLEEDING" } # Causes bleeding/need-help overlap at low tilt
    elseif ($idxExt -and $midExt -and (-not $ringExt)) { return "GEST_NO" }
    elseif ($allOpen) { return "GEST_NEED_HELP" }
    else { return "GEST_ALLERGY" }
}

# Build Training (N=400, 50 per class) & Held-out Test (N=120, 15 per class) datasets
$trainSet = [System.Collections.Generic.List[object]]::new()
$testSet  = [System.Collections.Generic.List[object]]::new()

for ($c = 0; $c -lt $CLASSES.Count; $c++) {
    for ($k = 0; $k -lt 50; $k++) {
        $dist = 0.5 + ($rng.NextDouble() * 1.5) # 0.5m .. 2.0m
        $s = New-GestureSample $CLASSES[$c] $rng $dist
        $ex = Extract-Features $s
        $trainSet.Add(@{ ClassIdx = $c; Class = $CLASSES[$c]; Features = $ex.Features; Sample = $s })
    }
    for ($k = 0; $k -lt 15; $k++) {
        $dist = if ($k -lt 5) { 0.55 + $rng.NextDouble() * 0.25 } elseif ($k -lt 10) { 1.0 + $rng.NextDouble() * 0.3 } else { 1.55 + $rng.NextDouble() * 0.45 }
        $s = New-GestureSample $CLASSES[$c] $rng $dist
        $ex = Extract-Features $s
        $testSet.Add(@{ ClassIdx = $c; Class = $CLASSES[$c]; Features = $ex.Features; Sample = $s })
    }
}

# Algorithm 2: Fit Nearest-Centroid Prototypes in 22D Feature Space
$centroids = New-Object 'double[,]' $CLASSES.Count, 22
$classCounts = [int[]]::new($CLASSES.Count)
foreach ($row in $trainSet) {
    $ci = $row.ClassIdx
    $classCounts[$ci]++
    for ($d = 0; $d -lt 22; $d++) { $centroids[$ci, $d] += $row.Features[$d] }
}
for ($c = 0; $c -lt $CLASSES.Count; $c++) {
    for ($d = 0; $d -lt 22; $d++) { $centroids[$c, $d] /= $classCounts[$c] }
}

function Predict-Centroid([double[]]$feat, $cent) {
    $bestC = 0; $bestDist = [double]::MaxValue
    $dists = [double[]]::new(8)
    for ($c = 0; $c -lt 8; $c++) {
        $sum = 0.0
        for ($d = 0; $d -lt 22; $d++) {
            $diff = $feat[$d] - $cent[$c, $d]
            $sum += $diff * $diff
        }
        $dists[$c] = [Math]::Sqrt($sum)
        if ($dists[$c] -lt $bestDist) { $bestDist = $dists[$c]; $bestC = $c }
    }
    return @{ PredIdx = $bestC; Conf = [Math]::Exp(-$bestDist) }
}

# Algorithm 3: Train 2-Layer MLP (22 -> 16 ReLU -> 8 Softmax) via fast compiled C# SGD + L2
$mlpCsharp = @"
using System;

public class VoxMlp {
    public double[,] W1;
    public double[] b1;
    public double[,] W2;
    public double[] b2;
    private const int InDim = 22, HidDim = 16, OutDim = 8;

    public VoxMlp(int seed) {
        Random r = new Random(seed);
        W1 = new double[HidDim, InDim];
        b1 = new double[HidDim];
        W2 = new double[OutDim, HidDim];
        b2 = new double[OutDim];
        for (int h = 0; h < HidDim; h++)
            for (int i = 0; i < InDim; i++)
                W1[h, i] = Gauss(r, 0.25);
        for (int o = 0; o < OutDim; o++)
            for (int h = 0; h < HidDim; h++)
                W2[o, h] = Gauss(r, 0.25);
    }

    private static double Gauss(Random r, double s) {
        double u1 = Math.Max(1e-9, r.NextDouble());
        return Math.Sqrt(-2.0 * Math.Log(u1)) * Math.Cos(2.0 * Math.PI * r.NextDouble()) * s;
    }

    public void Train(double[][] X, int[] Y, int epochs, int seed) {
        Random r = new Random(seed);
        int n = X.Length;
        int[] order = new int[n];
        for (int i = 0; i < n; i++) order[i] = i;

        for (int ep = 0; ep < epochs; ep++) {
            double lr = ep >= 80 ? 0.03 : 0.08;
            for (int i = n - 1; i > 0; i--) {
                int j = r.Next(i + 1);
                int tmp = order[i]; order[i] = order[j]; order[j] = tmp;
            }
            for (int idx = 0; idx < n; idx++) {
                double[] x = X[order[idx]];
                int y = Y[order[idx]];
                double[] hAct = new double[HidDim];
                for (int h = 0; h < HidDim; h++) {
                    double s = b1[h];
                    for (int i = 0; i < InDim; i++) s += W1[h, i] * x[i];
                    hAct[h] = s > 0 ? s : 0.0;
                }
                double[] logits = new double[OutDim];
                double maxL = double.MinValue;
                for (int o = 0; o < OutDim; o++) {
                    double s = b2[o];
                    for (int h = 0; h < HidDim; h++) s += W2[o, h] * hAct[h];
                    logits[o] = s;
                    if (s > maxL) maxL = s;
                }
                double[] probs = new double[OutDim];
                double expSum = 0.0;
                for (int o = 0; o < OutDim; o++) { probs[o] = Math.Exp(logits[o] - maxL); expSum += probs[o]; }
                for (int o = 0; o < OutDim; o++) probs[o] /= expSum;

                double[] dLogits = new double[OutDim];
                for (int o = 0; o < OutDim; o++) dLogits[o] = probs[o] - (o == y ? 1.0 : 0.0);

                double[] dHid = new double[HidDim];
                for (int h = 0; h < HidDim; h++) {
                    double g = 0.0;
                    for (int o = 0; o < OutDim; o++) {
                        g += dLogits[o] * W2[o, h];
                        W2[o, h] -= lr * (dLogits[o] * hAct[h] + 1e-4 * W2[o, h]);
                    }
                    dHid[h] = hAct[h] > 0 ? g : 0.0;
                }
                for (int o = 0; o < OutDim; o++) b2[o] -= lr * dLogits[o];

                for (int h = 0; h < HidDim; h++) {
                    for (int i = 0; i < InDim; i++) W1[h, i] -= lr * (dHid[h] * x[i] + 1e-4 * W1[h, i]);
                    b1[h] -= lr * dHid[h];
                }
            }
        }
    }

    public double[] Predict(double[] x) {
        double[] hAct = new double[HidDim];
        for (int h = 0; h < HidDim; h++) {
            double s = b1[h];
            for (int i = 0; i < InDim; i++) s += W1[h, i] * x[i];
            hAct[h] = s > 0 ? s : 0.0;
        }
        double[] logits = new double[OutDim];
        double maxL = double.MinValue;
        for (int o = 0; o < OutDim; o++) {
            double s = b2[o];
            for (int h = 0; h < HidDim; h++) s += W2[o, h] * hAct[h];
            logits[o] = s;
            if (s > maxL) maxL = s;
        }
        double expSum = 0.0;
        double[] probs = new double[OutDim];
        for (int o = 0; o < OutDim; o++) { probs[o] = Math.Exp(logits[o] - maxL); expSum += probs[o]; }
        int bestO = 0; double bestP = 0.0;
        for (int o = 0; o < OutDim; o++) {
            probs[o] /= expSum;
            if (probs[o] > bestP) { bestP = probs[o]; bestO = o; }
        }
        return new double[] { bestO, bestP };
    }
}
"@
Add-Type -TypeDefinition $mlpCsharp
$mlp = [VoxMlp]::new(20261203)
[double[][]]$trainX = @($trainSet | ForEach-Object { ,([double[]]$_.Features) })
[int[]]$trainY = @($trainSet | ForEach-Object { [int]$_.ClassIdx })
$mlp.Train($trainX, $trainY, 140, 20261203)
$W1 = $mlp.W1; $b1 = $mlp.b1; $W2 = $mlp.W2; $b2 = $mlp.b2

function Predict-MLP([double[]]$x) {
    $res = $mlp.Predict($x)
    return @{ PredIdx = [int]$res[0]; Conf = [double]$res[1] }
}

# JIT Warmup
$null = Predict-MLP $testSet[0].Features
$null = Predict-Centroid $testSet[0].Features $centroids
$null = Predict-RawRule $testSet[0].Sample

# Evaluate N=120 Held-Out Test Trials
$csvRows = [System.Collections.Generic.List[object]]::new()
$confMlp = New-Object 'int[,]' 8, 8
$confCent = New-Object 'int[,]' 8, 8
$confRule = New-Object 'int[,]' 8, 8

$latRule = [double[]]::new($testSet.Count)
$latCent = [double[]]::new($testSet.Count)
$latMlp  = [double[]]::new($testSet.Count)

for ($i = 0; $i -lt $testSet.Count; $i++) {
    $tItem = $testSet[$i]
    $trueIdx = $tItem.ClassIdx

    $sw1 = [System.Diagnostics.Stopwatch]::StartNew()
    $rClass = Predict-RawRule $tItem.Sample
    $sw1.Stop()
    $rIdx = [Array]::IndexOf($CLASSES, $rClass)
    $latRule[$i] = $sw1.Elapsed.TotalMilliseconds
    $confRule[$trueIdx, $rIdx]++

    $sw2 = [System.Diagnostics.Stopwatch]::StartNew()
    $cRes = Predict-Centroid $tItem.Features $centroids
    $sw2.Stop()
    $latCent[$i] = $sw2.Elapsed.TotalMilliseconds
    $confCent[$trueIdx, $cRes.PredIdx]++

    $sw3 = [System.Diagnostics.Stopwatch]::StartNew()
    $mRes = Predict-MLP $tItem.Features
    $sw3.Stop()
    $latMlp[$i] = $sw3.Elapsed.TotalMilliseconds
    $confMlp[$trueIdx, $mRes.PredIdx]++

    $csvRows.Add([PSCustomObject]@{
        TrialId = $i + 1
        CameraDistanceM = [Math]::Round($tItem.Sample.DistanceM, 2)
        TrueClass = $tItem.Class
        RulePred = $CLASSES[$rIdx]
        RuleCorrect = ($rIdx -eq $trueIdx)
        CentroidPred = $CLASSES[$cRes.PredIdx]
        CentroidCorrect = ($cRes.PredIdx -eq $trueIdx)
        MlpPred = $CLASSES[$mRes.PredIdx]
        MlpConfidencePct = [Math]::Round($mRes.Conf * 100.0, 1)
        MlpCorrect = ($mRes.PredIdx -eq $trueIdx)
        RuleLatencyMs = [Math]::Round($latRule[$i], 4)
        CentroidLatencyMs = [Math]::Round($latCent[$i], 4)
        MlpLatencyMs = [Math]::Round($latMlp[$i], 4)
    })
}

function Get-MetricsFromCM($cm) {
    $correct = 0; $total = 0
    $f1Sum = 0.0
    for ($c = 0; $c -lt 8; $c++) {
        $tp = $cm[$c, $c]
        $fp = 0; $fn = 0
        for ($j = 0; $j -lt 8; $j++) {
            $total += $cm[$c, $j]
            if ($j -ne $c) { $fn += $cm[$c, $j]; $fp += $cm[$j, $c] }
        }
        $correct += $tp
        $prec = if (($tp + $fp) -gt 0) { $tp / ($tp + $fp) } else { 0.0 }
        $rec  = if (($tp + $fn) -gt 0) { $tp / ($tp + $fn) } else { 0.0 }
        $f1   = if (($prec + $rec) -gt 0) { 2 * $prec * $rec / ($prec + $rec) } else { 0.0 }
        $f1Sum += $f1
    }
    return @{ AccuracyPct = [Math]::Round(($correct / $total) * 100.0, 2); MacroF1Pct = [Math]::Round(($f1Sum / 8.0) * 100.0, 2); Correct = $correct; Total = $total }
}

$mRule = Get-MetricsFromCM $confRule
$mCent = Get-MetricsFromCM $confCent
$mMlp  = Get-MetricsFromCM $confMlp

$outDir = $PSScriptRoot
$csvRows | Export-Csv -Path (Join-Path $outDir "gesture_benchmark_results.csv") -NoTypeInformation -Encoding UTF8

# Export confusion matrix & trained weights JSON for live browser JS classifier
$cmExport = @()
for ($r = 0; $r -lt 8; $r++) {
    $rowArr = @()
    for ($c = 0; $c -lt 8; $c++) { $rowArr += $confMlp[$r, $c] }
    $cmExport += ,$rowArr
}

$centArr = @()
for ($c = 0; $c -lt 8; $c++) {
    $v = @(); for ($d = 0; $d -lt 22; $d++) { $val = $centroids[$c, $d]; $v += [Math]::Round($val, 6) }
    $centArr += ,$v
}
$w1Arr = @()
for ($h = 0; $h -lt 16; $h++) {
    $v = @(); for ($i = 0; $i -lt 22; $i++) { $val = $W1[$h, $i]; $v += [Math]::Round($val, 6) }
    $w1Arr += ,$v
}
$w2Arr = @()
for ($o = 0; $o -lt 8; $o++) {
    $v = @(); for ($h = 0; $h -lt 16; $h++) { $val = $W2[$o, $h]; $v += [Math]::Round($val, 6) }
    $w2Arr += ,$v
}

$weightsJson = [ordered]@{
    classes = $CLASSES
    input_dim = 22
    hidden_dim = 16
    centroids = $centArr
    W1 = $w1Arr
    b1 = @($b1 | ForEach-Object { [Math]::Round($_, 6) })
    W2 = $w2Arr
    b2 = @($b2 | ForEach-Object { [Math]::Round($_, 6) })
}
$weightsJson | ConvertTo-Json -Depth 6 | Set-Content -Path (Join-Path $outDir "mlp_weights.json") -Encoding UTF8

$meanLatMlp  = [Math]::Round((($latMlp | Measure-Object -Average).Average), 3)
$meanLatCent = [Math]::Round((($latCent | Measure-Object -Average).Average), 3)
$meanLatRule = [Math]::Round((($latRule | Measure-Object -Average).Average), 3)
$f1Gain = [Math]::Round($mMlp.MacroF1Pct - $mRule.MacroF1Pct, 2)

# Far-distance (1.5m - 2.0m) sub-analysis
$farRows = $csvRows | Where-Object { $_.CameraDistanceM -ge 1.5 }
$farRuleAcc = [Math]::Round(((@($farRows | Where-Object { $_.RuleCorrect }).Count) / $farRows.Count) * 100.0, 1)
$farMlpAcc  = [Math]::Round(((@($farRows | Where-Object { $_.MlpCorrect }).Count) / $farRows.Count) * 100.0, 1)

$summary = [ordered]@{
    benchmark_title = "VoxGesture Multi-Algorithm Medical Sign Recognition Benchmark (N=120 Held-Out Trials across 0.5m-2.0m)"
    evaluated_at = (Get-Date -Format "yyyy-MM-ddTHH:mm:ssZ")
    train_size = $trainSet.Count
    test_size = $testSet.Count
    hypothesis = "Feeding translation-, scale-, and planar rotation-invariant 3D skeletal vectors + temporal motion features into a trained 2-Layer MLP classifier improves Macro F1-score by >= 20 pp overall (and preserves accuracy across 0.5m-2.0m distance and +/- 75 deg hand tilt) compared to raw unscaled angle/coordinate rules while maintaining classification inference latency <= 5 ms on CPU."
    algorithms = @(
        [ordered]@{ name = "Baseline 1: Raw Unscaled Rule Heuristic"; accuracy_pct = $mRule.AccuracyPct; macro_f1_pct = $mRule.MacroF1Pct; far_distance_accuracy_pct = $farRuleAcc; mean_inference_ms = $meanLatRule },
        [ordered]@{ name = "Algorithm 2: Normalized Nearest-Centroid Prototype"; accuracy_pct = $mCent.AccuracyPct; macro_f1_pct = $mCent.MacroF1Pct; mean_inference_ms = $meanLatCent },
        [ordered]@{ name = "Algorithm 3: Trained 2-Layer MLP (22->16->8 Softmax)"; accuracy_pct = $mMlp.AccuracyPct; macro_f1_pct = $mMlp.MacroF1Pct; far_distance_accuracy_pct = $farMlpAcc; mean_inference_ms = $meanLatMlp; macro_f1_gain_vs_rule_pp = $f1Gain }
    )
    mlp_confusion_matrix = [ordered]@{
        labels = $CLASSES
        matrix = $cmExport
    }
}
$summary | ConvertTo-Json -Depth 6 | Set-Content -Path (Join-Path $outDir "gesture_benchmark_summary.json") -Encoding UTF8

Write-Output ("VoxGesture ML Benchmark (N=$($testSet.Count)): RawRule=$($mRule.AccuracyPct)% (F1=$($mRule.MacroF1Pct)%, Far=$farRuleAcc%), Centroid=$($mCent.AccuracyPct)% (F1=$($mCent.MacroF1Pct)%), MLP=$($mMlp.AccuracyPct)% (F1=$($mMlp.MacroF1Pct)%, Far=$farMlpAcc%, Gain=+$f1Gain pp) | MLP Latency=$meanLatMlp ms")
