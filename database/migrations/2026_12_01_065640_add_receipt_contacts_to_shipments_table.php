<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('shipments', function (Blueprint $table) {
            $table->string('sender_name', 150)->nullable();
            $table->string('sender_address', 500)->nullable();
            $table->string('sender_phone', 32)->nullable();
            $table->string('recipient_name', 150)->nullable();
            $table->string('recipient_address', 500)->nullable();
            $table->string('recipient_phone', 32)->nullable();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('shipments', function (Blueprint $table) {
            $table->dropColumn(['sender_name', 'sender_address', 'sender_phone', 'recipient_name', 'recipient_address', 'recipient_phone']);
        });
    }
};
