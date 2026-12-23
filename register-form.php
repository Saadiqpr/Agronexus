<?php
// register-form.php
// Simple, beginner-friendly registration form for AgroNexus
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Register | AgroNexus</title>

    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css" rel="stylesheet">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.0/css/all.min.css">
    <link rel="stylesheet" href="css/style.css">

    <style>
        /* Small, page-scoped tweaks to keep the form centered and clean */
        .auth-card { max-width: 520px; margin: 36px auto; }
        .brand-link { text-decoration: none; color: inherit; }
        @media (max-width: 576px) { .auth-card { margin: 20px 16px; } }
    </style>
</head>
<body>

    <!-- Navbar (consistent with existing pages) -->
    <nav class="navbar navbar-expand-lg navbar-dark bg-success">
        <div class="container">
            <a class="navbar-brand fw-bold" href="index.html"><i class="fa-solid fa-seedling me-2"></i>AgroNexus</a>
            <button class="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#navbarMain" aria-controls="navbarMain" aria-expanded="false" aria-label="Toggle navigation">
                <span class="navbar-toggler-icon"></span>
            </button>

            <div class="collapse navbar-collapse" id="navbarMain">
                <ul class="navbar-nav ms-auto">
                    <li class="nav-item"><a class="nav-link" href="index.html">Home</a></li>
                    <li class="nav-item"><a class="nav-link" href="pages/dashboard.html">Dashboard</a></li>
                    <li class="nav-item"><a class="nav-link" href="pages/market.html">Market</a></li>
                    <li class="nav-item"><a class="nav-link" href="pages/disease.html">Disease</a></li>
                    <li class="nav-item"><a class="nav-link" href="pages/weather.html">Weather</a></li>
                    <li class="nav-item ms-lg-2">
                        <a class="btn btn-success btn-sm fw-semibold px-3 text-white" href="register-form.php">Register</a>
                    </li>
                </ul>
            </div>
        </div>
    </nav>

    <main>
        <section class="auth-card">
            <div class="card shadow-sm">
                <div class="card-body p-4">
                    <h4 class="card-title text-center mb-2">Create your account</h4>
                    <p class="text-center text-muted mb-4">Register to access AgroNexus tools and insights.</p>

                    <form method="POST" action="register.php" novalidate>
                        <div class="mb-3">
                            <label for="username" class="form-label">Username</label>
                            <input type="text" class="form-control" id="username" name="username" placeholder="Choose a username" required>
                        </div>

                        <div class="mb-3">
                            <label for="email" class="form-label">Email</label>
                            <input type="email" class="form-control" id="email" name="email" placeholder="you@example.com" required>
                        </div>

                        <div class="mb-3">
                            <label for="password" class="form-label">Password</label>
                            <input type="password" class="form-control" id="password" name="password" placeholder="Create a password" required>
                        </div>

                        <div class="d-grid mt-3">
                            <button type="submit" class="btn btn-success">Register</button>
                        </div>
                    </form>

                    <div class="text-center mt-3">
                        <small class="text-muted">Already have an account? <a href="pages/dashboard.html" class="text-success">Go to Dashboard</a></small>
                    </div>
                </div>
            </div>
        </section>
    </main>

    <footer class="py-4">
        <div class="container text-center text-muted">
            <small>AgroNexus smart agriculture project</small>
        </div>
    </footer>

    <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/js/bootstrap.bundle.min.js"></script>
</body>
</html>
