<?php
declare(strict_types=1);

/**
 * Online Application / Registration Form Handler
 * Validates submitted data and returns JSON for AJAX requests
 * or renders a formatted HTML receipt for standard POST requests.
 */

$isAjax = !empty($_SERVER['HTTP_X_REQUESTED_WITH'])
    && strtolower($_SERVER['HTTP_X_REQUESTED_WITH']) === 'xmlhttprequest';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    if ($isAjax) {
        http_response_code(405);
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode([
            'status'  => 'error',
            'message' => 'Method not allowed. Please submit the form via POST.'
        ]);
        exit;
    }
    header('Location: /index.html');
    exit;
}

/**
 * Helper to clean a scalar string input.
 */
function cleanInput(string $key): string
{
    $value = $_POST[$key] ?? '';
    return is_string($value) ? trim($value) : '';
}

/**
 * Helper to escape HTML output safely.
 */
function e(string $value): string
{
    return htmlspecialchars($value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

// Collect inputs
$fullName      = cleanInput('full_name');
$email         = cleanInput('email');
$phone         = cleanInput('phone');
$dob           = cleanInput('dob');
$gender        = cleanInput('gender');
$program       = cleanInput('program');
$qualification = cleanInput('qualification');
$studyMode     = cleanInput('study_mode');
$address       = cleanInput('address');
$city          = cleanInput('city');
$postalCode    = cleanInput('postal_code');
$statement     = cleanInput('statement');
$terms         = isset($_POST['terms']) && $_POST['terms'] === '1';

$rawInterests = $_POST['interests'] ?? [];
$interests = [];
if (is_array($rawInterests)) {
    foreach ($rawInterests as $item) {
        if (is_string($item) && trim($item) !== '') {
            $interests[] = trim($item);
        }
    }
}

// Server-side validation
$errors = [];

if (mb_strlen($fullName) < 2) {
    $errors['full_name'] = 'Full name must be at least 2 characters.';
}

if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    $errors['email'] = 'Please provide a valid email address.';
}

if (!preg_match('/^[+]?[\d\s\-()]{7,20}$/', $phone)) {
    $errors['phone'] = 'Please provide a valid phone number.';
}

if ($dob === '') {
    $errors['dob'] = 'Date of birth is required.';
} else {
    $dobDate = DateTimeImmutable::createFromFormat('Y-m-d', $dob);
    $today   = new DateTimeImmutable('today');
    if (!$dobDate || $dobDate >= $today) {
        $errors['dob'] = 'Date of birth must be a valid date in the past.';
    }
}

if ($gender === '') {
    $errors['gender'] = 'Please select a gender.';
}

if ($program === '') {
    $errors['program'] = 'Please select a program or course.';
}

if ($qualification === '') {
    $errors['qualification'] = 'Please select your highest qualification.';
}

if ($studyMode === '') {
    $errors['study_mode'] = 'Please select a preferred study mode.';
}

if (mb_strlen($address) < 5) {
    $errors['address'] = 'Please enter a valid street address.';
}

if (mb_strlen($city) < 2) {
    $errors['city'] = 'Please enter your city.';
}

if (mb_strlen($postalCode) < 3) {
    $errors['postal_code'] = 'Please enter a valid postal / ZIP code.';
}

if (!$terms) {
    $errors['terms'] = 'You must confirm the declaration before submitting.';
}

if (!empty($errors)) {
    if ($isAjax) {
        http_response_code(422);
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode([
            'status'  => 'error',
            'message' => 'Validation failed. Please check the highlighted fields.',
            'errors'  => $errors,
        ]);
        exit;
    }

    http_response_code(422);
    header('Content-Type: text/html; charset=utf-8');
    echo '<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><title>Submission Error</title>';
    echo '<link rel="stylesheet" href="/style.css"></head><body><main class="container"><section class="card">';
    echo '<div class="alert-banner error" style="display:block;"><strong>Submission Error:</strong> Please correct the following issues:</div>';
    echo '<ul style="margin-left:1.5rem; margin-bottom:1.5rem;">';
    foreach ($errors as $msg) {
        echo '<li>' . e($msg) . '</li>';
    }
    echo '</ul><a href="/index.html" class="btn btn-primary" style="text-decoration:none;">Back to Form</a>';
    echo '</section></main></body></html>';
    exit;
}

// Build response payload
$referenceId = 'APP-' . date('Ymd') . '-' . strtoupper(substr(bin2hex(random_bytes(3)), 0, 6));
$submittedAt = date('F j, Y \a\t g:i A');

$data = [
    'full_name'     => $fullName,
    'email'         => $email,
    'phone'         => $phone,
    'dob'           => $dob,
    'gender'        => $gender,
    'program'       => $program,
    'qualification' => $qualification,
    'study_mode'    => $studyMode,
    'interests'     => $interests,
    'address'       => $address,
    'city'          => $city,
    'postal_code'   => $postalCode,
    'statement'     => $statement,
    'submitted_at'  => $submittedAt,
];

if ($isAjax) {
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode([
        'status'       => 'success',
        'reference_id' => $referenceId,
        'data'         => $data,
    ]);
    exit;
}

// Non-AJAX fallback: render full formatted HTML confirmation page
header('Content-Type: text/html; charset=utf-8');
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Application Confirmation - <?php echo e($referenceId); ?></title>
    <link rel="stylesheet" href="/style.css">
</head>
<body>
    <main class="container">
        <section class="card">
            <div class="success-banner">
                <div class="success-banner-text">
                    <h2>Application Submitted Successfully</h2>
                    <p>Your registration details have been recorded and formatted below.</p>
                </div>
                <div class="ref-badge">
                    <span>Reference ID</span>
                    <strong><?php echo e($referenceId); ?></strong>
                </div>
            </div>

            <div class="summary-block">
                <h3>Personal Information</h3>
                <table class="summary-table">
                    <tr><th>Full Name</th><td><?php echo e($data['full_name']); ?></td></tr>
                    <tr><th>Email Address</th><td><?php echo e($data['email']); ?></td></tr>
                    <tr><th>Phone Number</th><td><?php echo e($data['phone']); ?></td></tr>
                    <tr><th>Date of Birth</th><td><?php echo e($data['dob']); ?></td></tr>
                    <tr><th>Gender</th><td><?php echo e($data['gender']); ?></td></tr>
                </table>
            </div>

            <div class="summary-block">
                <h3>Program &amp; Academic Details</h3>
                <table class="summary-table">
                    <tr><th>Program / Course</th><td><?php echo e($data['program']); ?></td></tr>
                    <tr><th>Highest Qualification</th><td><?php echo e($data['qualification']); ?></td></tr>
                    <tr><th>Preferred Study Mode</th><td><?php echo e($data['study_mode']); ?></td></tr>
                    <tr>
                        <th>Areas of Interest</th>
                        <td>
                            <?php if (!empty($data['interests'])): ?>
                                <div class="tag-list">
                                    <?php foreach ($data['interests'] as $interest): ?>
                                        <span class="tag"><?php echo e($interest); ?></span>
                                    <?php endforeach; ?>
                                </div>
                            <?php else: ?>
                                <em>None selected</em>
                            <?php endif; ?>
                        </td>
                    </tr>
                </table>
            </div>

            <div class="summary-block">
                <h3>Address &amp; Statement</h3>
                <table class="summary-table">
                    <tr><th>Street Address</th><td><?php echo e($data['address']); ?></td></tr>
                    <tr><th>City</th><td><?php echo e($data['city']); ?></td></tr>
                    <tr><th>Postal / ZIP Code</th><td><?php echo e($data['postal_code']); ?></td></tr>
                    <tr>
                        <th>Statement of Purpose</th>
                        <td>
                            <?php echo $data['statement'] !== '' ? nl2br(e($data['statement'])) : '<em>Not provided</em>'; ?>
                        </td>
                    </tr>
                    <tr><th>Submitted On</th><td><?php echo e($data['submitted_at']); ?></td></tr>
                </table>
            </div>

            <div class="form-actions no-print">
                <a href="/index.html" class="btn btn-secondary" style="text-decoration:none;">Submit Another Application</a>
                <button type="button" onclick="window.print()" class="btn btn-success">Print / Save as PDF</button>
            </div>
        </section>
    </main>
</body>
</html>
