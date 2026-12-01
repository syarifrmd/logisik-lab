<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('classroom_tasks', function (Blueprint $table): void {
            $table->unsignedSmallInteger('required_activity_count')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('classroom_tasks', function (Blueprint $table): void {
            $table->dropColumn('required_activity_count');
        });
    }
};
