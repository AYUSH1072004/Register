<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('users', function (Blueprint $table) {
            $table->id();

            // Basic identity
            $table->string('surname');
            $table->string('name');

            // Contact
            $table->string('email')->unique();
            $table->string('mobile', 10);

            // Personal details
            $table->date('dob');
            $table->enum('gender', ['Male', 'Female']);

            // Security
            $table->string('password');

            // Address
            $table->text('address');
            $table->string('state');
            $table->string('city');
            $table->string('pincode', 10);

            // Optional
            $table->string('ciap')->nullable();

            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('users');
    }
};
