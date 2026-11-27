<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');

// Accept POST requests only
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode([
        'success' => false,
        'errors'  => ['general' => 'Method not allowed. Please submit via POST.'],
    ]);
    exit;
}

/**
 * Trim and strip HTML tags from a scalar string input.
 */
function sanitizeText(string $key): string
{
    $raw = $_POST[$key] ?? '';
    if (!is_string($raw)) {
        return '';
    }
    return trim(strip_tags($raw));
}

$allowedTracks = [
    'Artificial Intelligence',
    'Web Development',
    'Mobile Apps',
    'Game Design',
    'Open Innovation',
];

$allowedSkills = [
    'Frontend',
    'Backend',
    'Database',
    'UI/UX',
    'Machine Learning',
    'Data Analysis',
    'Mobile',
    'DevOps',
];

// Collect and sanitize inputs
$teamName     = sanitizeText('team_name');
$projectIdea  = sanitizeText('project_idea');
$track        = sanitizeText('track');
$teamSizeRaw  = sanitizeText('team_size');
$teamSize     = ctype_digit($teamSizeRaw) ? (int) $teamSizeRaw : 0;

$leadName     = sanitizeText('lead_name');
$college      = sanitizeText('college');
$leadEmail    = sanitizeText('lead_email');
$mobile       = sanitizeText('mobile');
$portfolioUrl = sanitizeText('portfolio_url');
$rulesAgreed  = sanitizeText('rules_agreed') === '1';

$rawSkills = $_POST['skills'] ?? [];
$skills = [];
if (is_array($rawSkills)) {
    foreach ($rawSkills as $skill) {
        if (is_string($skill)) {
            $cleanSkill = trim(strip_tags($skill));
            if (in_array($cleanSkill, $allowedSkills, true) && !in_array($cleanSkill, $skills, true)) {
                $skills[] = $cleanSkill;
            }
        }
    }
}

$errors = [];

// Validate team details
if (mb_strlen($teamName) < 2 || mb_strlen($teamName) > 40) {
    $errors['team_name'] = 'Team name must be between 2 and 40 characters.';
}

if (mb_strlen($projectIdea) > 300) {
    $errors['project_idea'] = 'Project idea must be 300 characters or fewer.';
}

if (!in_array($track, $allowedTracks, true)) {
    $errors['track'] = 'Please select a valid hackathon track.';
}

if (!in_array($teamSize, [2, 3, 4], true)) {
    $errors['team_size'] = 'Team size must be 2, 3, or 4.';
}

// Validate team lead
if (!preg_match('/^[A-Za-z\s]{2,60}$/', $leadName)) {
    $errors['lead_name'] = 'Enter a valid full name (2 to 60 letters).';
}

if (mb_strlen($college) < 2 || mb_strlen($college) > 120) {
    $errors['college'] = 'Please enter your college or organisation (2 to 120 characters).';
}

if (!filter_var($leadEmail, FILTER_VALIDATE_EMAIL)) {
    $errors['lead_email'] = 'Please enter a valid email address.';
}

if (!preg_match('/^[6-9]\d{9}$/', $mobile)) {
    $errors['mobile'] = 'Mobile number must be 10 digits starting with 6, 7, 8, or 9.';
}

if ($portfolioUrl !== '') {
    if (strpos($portfolioUrl, 'https://') !== 0 || !filter_var($portfolioUrl, FILTER_VALIDATE_URL)) {
        $errors['portfolio_url'] = 'Link must be a valid URL starting with https://';
    }
}

// Track unique emails across the team
$seenEmails = [];
if (filter_var($leadEmail, FILTER_VALIDATE_EMAIL)) {
    $seenEmails[strtolower($leadEmail)] = true;
}

// Validate only the member blocks required by team_size
$members = [];
$effectiveSize = in_array($teamSize, [2, 3, 4], true) ? $teamSize : 2;

for ($i = 2; $i <= $effectiveSize; $i++) {
    $nameKey   = "member{$i}_name";
    $emailKey  = "member{$i}_email";
    $skillsKey = "member{$i}_skills";

    $mName   = sanitizeText($nameKey);
    $mEmail  = sanitizeText($emailKey);
    $mSkills = sanitizeText($skillsKey);

    if (!preg_match('/^[A-Za-z\s]{2,60}$/', $mName)) {
        $errors[$nameKey] = 'Enter a valid name (2 to 60 letters).';
    }

    if (!filter_var($mEmail, FILTER_VALIDATE_EMAIL)) {
        $errors[$emailKey] = 'Please enter a valid email address.';
    } else {
        $lowerEmail = strtolower($mEmail);
        if (isset($seenEmails[$lowerEmail])) {
            $errors[$emailKey] = 'Duplicate email: each team member must have a unique email.';
        } else {
            $seenEmails[$lowerEmail] = true;
        }
    }

    $members[] = [
        'name'   => $mName,
        'email'  => $mEmail,
        'skills' => $mSkills,
    ];
}

// Validate skills checkboxes and rules confirmation
if (empty($skills)) {
    $errors['skills'] = 'Please select at least one team skill.';
}

if (!$rulesAgreed) {
    $errors['rules_agreed'] = 'You must confirm that all members agree to the event rules.';
}

if (!empty($errors)) {
    http_response_code(422);
    echo json_encode([
        'success' => false,
        'errors'  => $errors,
    ]);
    exit;
}

// Generate unique reference and Asia/Kolkata timestamp
$reference = 'HK-' . strtoupper(bin2hex(random_bytes(4)));
$now = new DateTimeImmutable('now', new DateTimeZone('Asia/Kolkata'));
$submittedAt = $now->format('d M Y, h:i A T');

$sanitisedData = [
    'team_name'     => $teamName,
    'project_idea'  => $projectIdea,
    'track'         => $track,
    'team_size'     => $teamSize,
    'lead_name'     => $leadName,
    'college'       => $college,
    'lead_email'    => $leadEmail,
    'mobile'        => $mobile,
    'portfolio_url' => $portfolioUrl,
    'members'       => $members,
    'skills'        => $skills,
];

$record = [
    'reference'   => $reference,
    'submittedAt' => $submittedAt,
    'data'        => $sanitisedData,
];

// Persist registration as a JSON line in data/registrations.jsonl
// (falls back to system temp directory on read-only serverless hosts like Vercel)
$dataDir = __DIR__ . '/data';
if (!is_dir($dataDir)) {
    @mkdir($dataDir, 0755, true);
}

$logDir = (is_dir($dataDir) && is_writable($dataDir)) ? $dataDir : sys_get_temp_dir();
$logFile = $logDir . '/registrations.jsonl';
$jsonLine = json_encode($record, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE) . PHP_EOL;

if (file_put_contents($logFile, $jsonLine, FILE_APPEND | LOCK_EX) === false) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'errors'  => ['general' => 'Could not save registration. Please try again later.'],
    ]);
    exit;
}

echo json_encode([
    'success'     => true,
    'reference'   => $reference,
    'submittedAt' => $submittedAt,
    'data'        => $sanitisedData,
]);
