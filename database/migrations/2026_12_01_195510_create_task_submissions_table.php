<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('task_submissions', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('classroom_task_id')->constrained()->cascadeOnDelete();
            $table->foreignId('student_id')->constrained('users')->cascadeOnDelete();
            $table->text('note');
            $table->string('status', 16);
            $table->text('feedback')->nullable();
            $table->unsignedInteger('attempt')->default(1);
            $table->timestamp('submitted_at');
            $table->timestamps();

            $table->unique(['classroom_task_id', 'student_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('task_submissions');
    }
};
