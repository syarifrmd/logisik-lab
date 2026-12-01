<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('classroom_tasks', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('classroom_id')->constrained()->cascadeOnDelete();
            $table->string('title', 120);
            $table->text('instructions');
            $table->string('module', 24);
            $table->date('due_date')->nullable();
            $table->timestamp('published_at')->nullable();
            $table->timestamps();

            $table->index(['classroom_id', 'published_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('classroom_tasks');
    }
};
