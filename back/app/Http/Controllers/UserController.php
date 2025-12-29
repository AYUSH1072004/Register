<?php

namespace App\Http\Controllers;

use App\Models\User;

class UserController extends Controller
{
    // 🔹 GET ALL USERS WITH PAYMENTS
    public function index()
    {
        return response()->json([
            'success' => true,
            'data' => User::with('payments')->latest()->get()
        ]);
    }

    // 🔹 GET SINGLE USER WITH PAYMENTS
    public function show($id)
    {
        $user = User::with('payments')->findOrFail($id);

        return response()->json([
            'success' => true,
            'data' => $user
        ]);
    }
}
