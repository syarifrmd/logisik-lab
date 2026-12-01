<?php

namespace App\Console\Commands;

use App\Enums\UserRole;
use App\Models\User;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;
use Illuminate\Validation\Rules\Password as PasswordRule;

#[Signature('app:make-superadmin {email : Email akun Superadmin baru} {--name=Superadmin : Nama akun} {--generate-password : Buat dan tampilkan kata sandi acak sekali}')]
#[Description('Buat akun Superadmin baru')]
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

        $generatePassword = $this->option('generate-password') === true;
        $password = $generatePassword ? Str::password(24) : $this->secret('Kata sandi awal');
        $confirmation = $generatePassword ? $password : $this->secret('Ulangi kata sandi');
        $validator = Validator::make(['password' => $password, 'password_confirmation' => $confirmation], [
            'password' => ['required', 'string', PasswordRule::default(), 'confirmed'],
        ]);
        if ($validator->fails()) {
            $this->error($validator->errors()->first());

            return self::FAILURE;
        }

        DB::transaction(function () use ($name, $email, $password): void {
            $user = new User(['name' => $name, 'email' => $email, 'password' => $password]);
            $user->role = UserRole::Superadmin;
            $user->save();
            Password::broker()->deleteToken($user);
        });

        $this->info('Akun Superadmin dibuat untuk '.$email);
        if ($generatePassword) {
            $this->line('Kata sandi awal: '.$password);
        }

        return self::SUCCESS;
    }
}
