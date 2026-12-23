<?php
// register.php
// Simple registration handler for AgroNexus (beginner-friendly)

require_once 'connection.php';

// Only accept POST requests
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    header('Location: register-form.php');
    exit;
}

// Read and clean inputs
$username = isset($_POST['username']) ? htmlspecialchars(trim($_POST['username']), ENT_QUOTES, 'UTF-8') : '';
$email = isset($_POST['email']) ? htmlspecialchars(trim($_POST['email']), ENT_QUOTES, 'UTF-8') : '';
$password = isset($_POST['password']) ? trim($_POST['password']) : '';

// Minimal check for empty fields
if ($username === '' || $email === '' || $password === '') {
    $error = 'Please fill in all required fields.';
} else {
    // Hash the password (basic, recommended)
    $password_hash = password_hash($password, PASSWORD_DEFAULT);

    // Use a prepared statement to insert into `users` table
    $stmt = $mysqli->prepare("INSERT INTO users (username, email, password) VALUES (?, ?, ?)");

    if ($stmt === false) {
        $error = 'Database error: failed to prepare statement.';
    } else {
        $stmt->bind_param('sss', $username, $email, $password_hash);
        if ($stmt->execute()) {
            $success = 'Registration successful. You can now log in.';
        } else {
            $error = 'Registration failed. Please try again.';
        }
        $stmt->close();
    }
}

$mysqli->close();
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Register Result | AgroNexus</title>
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css" rel="stylesheet">
</head>
<body>
    <nav class="navbar navbar-expand-lg navbar-dark bg-success">
        <div class="container">
            <a class="navbar-brand fw-bold" href="index.html"><i class="fa-solid fa-seedling me-2"></i>AgroNexus</a>
            <a class="btn btn-success btn-sm fw-semibold px-3 text-white" href="register-form.php">Register</a>
        </div>
    </nav>

    <main class="container py-5">
        <div class="row justify-content-center">
            <div class="col-md-8 col-lg-6">
                <?php if (!empty($success)): ?>
                    <div class="alert alert-success" role="alert"><?php echo $success; ?></div>
                    <p><a href="pages/dashboard.html" class="btn btn-success">Go to Dashboard</a></p>
                <?php else: ?>
                    <div class="alert alert-danger" role="alert"><?php echo isset($error) ? $error : 'Unknown error.'; ?></div>
                    <p><a href="register-form.php" class="btn btn-outline-secondary">Back to Register</a></p>
                <?php endif; ?>
            </div>
        </div>
    </main>

    <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/js/bootstrap.bundle.min.js"></script>
</body>
</html>
