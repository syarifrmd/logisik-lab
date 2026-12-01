<?php

use App\Http\Controllers\Admin\ClassroomController;
use App\Http\Controllers\Admin\ClassroomTaskController;
use App\Http\Controllers\Admin\StudentController;
use App\Http\Controllers\Practice\BarcodeController;
use App\Http\Controllers\Practice\CatalogController;
use App\Http\Controllers\Practice\ClassroomEnrollmentController;
use App\Http\Controllers\Practice\HomeController;
use App\Http\Controllers\Practice\InboundController;
use App\Http\Controllers\Practice\OutboundController;
use App\Http\Controllers\Practice\ProductController;
use App\Http\Controllers\Practice\ReportController;
use App\Http\Controllers\Practice\ShipmentController;
use App\Http\Controllers\Practice\TaskController;
use App\Http\Controllers\Superadmin\TeacherController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

Route::inertia('/', 'welcome')->name('home');

// Legacy dashboard redirects to practice home
Route::get('/dashboard', fn (Request $request) => redirect(route($request->user()->dashboardRoute(), absolute: false)))->middleware('auth')->name('dashboard');

Route::middleware(['auth', 'superadmin', 'cache.headers:private;no_store'])->prefix('superadmin/guru')->name('superadmin.teachers.')->group(function (): void {
    Route::get('/', [TeacherController::class, 'index'])->name('index');
    Route::post('/', [TeacherController::class, 'store'])->name('store');
    Route::patch('{teacher}', [TeacherController::class, 'update'])->name('update');
    Route::patch('{teacher}/akses', [TeacherController::class, 'access'])->name('access');
});

Route::middleware(['auth', 'teacher'])->prefix('admin')->name('admin.')->group(function (): void {
    Route::get('/', [ClassroomController::class, 'index'])->name('dashboard');
    Route::post('kelas', [ClassroomController::class, 'store'])->name('classrooms.store');
    Route::get('kelas/{classroom}', [ClassroomController::class, 'show'])->name('classrooms.show');
    Route::patch('kelas/{classroom}', [ClassroomController::class, 'update'])->name('classrooms.update');
    Route::post('kelas/{classroom}/siswa', [StudentController::class, 'store'])->name('classrooms.students.store');
    Route::get('siswa/{student}', [StudentController::class, 'show'])->middleware('cache.headers:private;no_store')->name('students.show');
    Route::delete('siswa/{student}/reset-progres', [StudentController::class, 'resetProgress'])->name('students.reset-progress');

    Route::prefix('kelas/{classroom}/tugas')->name('classrooms.tasks.')->scopeBindings()->middleware('cache.headers:private;no_store')->group(function (): void {
        Route::get('/', [ClassroomTaskController::class, 'index'])->name('index');
        Route::post('/', [ClassroomTaskController::class, 'store'])->name('store');
        Route::get('{task}', [ClassroomTaskController::class, 'show'])->name('show');
        Route::patch('{task}', [ClassroomTaskController::class, 'update'])->name('update');
        Route::post('{task}/terbitkan', [ClassroomTaskController::class, 'publish'])->name('publish');
        Route::patch('{task}/pengumpulan/{submission}', [ClassroomTaskController::class, 'review'])->name('review');
    });
});

Route::middleware(['auth', 'workspace'])->prefix('praktik')->name('practice.')->group(function () {
    // Beranda
    Route::get('/', [HomeController::class, 'index'])->name('home');
    Route::post('kelas', [ClassroomEnrollmentController::class, 'store'])->name('classroom.join');
    Route::get('tugas', [TaskController::class, 'index'])->middleware('cache.headers:private;no_store')->name('tasks.index');
    Route::post('tugas/{task}/kumpulkan', [TaskController::class, 'submit'])->name('tasks.submit');

    // Data Barang
    Route::get('barang/{product}/foto', [ProductController::class, 'photo'])->name('products.photo');
    Route::resource('barang', ProductController::class)
        ->parameters(['barang' => 'product'])
        ->names('products');
    Route::post('barang/{product}/archive', [ProductController::class, 'archive'])->name('products.archive');
    Route::post('barang/{product}/reactivate', [ProductController::class, 'reactivate'])->name('products.reactivate');

    // Barang Masuk
    Route::resource('barang-masuk', InboundController::class)
        ->only(['index', 'create', 'store', 'show'])
        ->parameters(['barang-masuk' => 'transaction'])
        ->names('inbound');
    Route::post('barang-masuk/{transaction}/void', [InboundController::class, 'void'])->name('inbound.void');

    // Barang Keluar
    Route::resource('barang-keluar', OutboundController::class)
        ->only(['index', 'create', 'store', 'show'])
        ->parameters(['barang-keluar' => 'transaction'])
        ->names('outbound');
    Route::post('barang-keluar/{transaction}/void', [OutboundController::class, 'void'])->name('outbound.void');

    // Katalog Barang (FR-08)
    Route::get('katalog', [CatalogController::class, 'index'])->name('catalog.index');
    Route::get('katalog/brosur', [CatalogController::class, 'brochure'])->name('catalog.brochure');

    // Barcode & Pemindai Mobile (FR-09)
    Route::get('barcode', [BarcodeController::class, 'index'])->name('barcode.index');
    Route::get('barcode/lookup', [BarcodeController::class, 'lookup'])->name('barcode.lookup');
    Route::get('barcode/{product}/download', [BarcodeController::class, 'download'])->name('barcode.download');
    Route::get('barcode/{product}/cetak', [BarcodeController::class, 'print'])->name('barcode.print');

    // Transportasi & Pengiriman (FR-07)
    Route::get('transportasi/resi', [ShipmentController::class, 'index'])->name('shipments.receipts');
    Route::get('transportasi/lacak', [ShipmentController::class, 'track'])->name('shipments.track');
    Route::get('transportasi/{shipment}/resi', [ShipmentController::class, 'printReceipt'])->name('shipments.print');
    Route::patch('transportasi/{shipment}/resi', [ShipmentController::class, 'updateReceipt'])->name('shipments.update-receipt');
    Route::resource('transportasi', ShipmentController::class)
        ->only(['index', 'create', 'store', 'show'])
        ->parameters(['transportasi' => 'shipment'])
        ->names('shipments');
    Route::post('transportasi/{shipment}/status', [ShipmentController::class, 'updateStatus'])->name('shipments.status');
    Route::post('transportasi/{shipment}/batal', [ShipmentController::class, 'cancel'])->name('shipments.cancel');
    Route::post('transportasi/{shipment}/dokumen', [ShipmentController::class, 'storeDocument'])->name('shipments.document');

    // Laporan & Ekspor Excel (FR-10)
    Route::get('laporan', [ReportController::class, 'index'])->name('reports.index');
    Route::get('laporan/export', [ReportController::class, 'export'])->name('reports.export');

    // Profil Siswa
    Route::redirect('profil', '/settings/profile')->name('profile');
});

require __DIR__.'/settings.php';
