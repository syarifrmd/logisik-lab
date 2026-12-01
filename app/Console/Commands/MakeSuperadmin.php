<?php

namespace App\Console\Commands;

use App\Enums\UserRole;
use App\Models\User;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;

#[Signature('app:make-superadmin {email : Email akun Superadmin baru} {--name=Superadmin : Nama akun}')]
#[Description('Buat akun Superadmin baru dengan kata sandi acak')]
class MakeSuperadmin extends Command
{
    public function handle(): int
    {
        $email = $this->argument('email');
        $name = $this->option('name');
        if (! is_string($email) || ! is_string($name)) {
            $this->error('Email dan nama Superadmin harus berupa teks.');

            return self::FAILURE;
        }

        $email = Str::lower(trim($email));
        $name = trim($name);
        $validator = Validator::make(['email' => $email, 'name' => $name], [
            'email' => ['required', 'email', 'max:255', 'unique:users,email'],
            'name' => ['required', 'string', 'max:255'],
        ]);
        if ($validator->fails()) {
            $this->error($validator->errors()->first());

            return self::FAILURE;
        }

        $password = Str::password(24);
        $user = new User(['name' => $name, 'email' => $email, 'password' => $password]);
        $user->role = UserRole::Superadmin;
        $user->save();
        Password::broker()->deleteToken($user);

        $this->info('Akun Superadmin dibuat untuk '.$email);
        $this->line('Kata sandi awal: '.$password);

        return self::SUCCESS;
    }
}
