<?php
// connection.php
// Simple MySQLi (object-oriented) connection for the AgroNexus project

$host = 'db';
$username = 'root';
$password = 'root';
$database = 'agronexus';

// Create a new MySQLi instance
$mysqli = new mysqli($host, $username, $password, $database);

// Check for a connection error and show a concise message if it fails
if ($mysqli->connect_errno) {
    die('Database connection failed: (' . $mysqli->connect_errno . ') ' . $mysqli->connect_error);
}

// Use UTF-8 for proper encoding
$mysqli->set_charset('utf8mb4');

// Now you can `require_once 'connection.php';` and use the `$mysqli` object
?>
